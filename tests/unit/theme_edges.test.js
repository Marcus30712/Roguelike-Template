// 테마가 칸을 비우거나 드물게 적어도 판이 멈추지 않고, 틀린 것은 시작할 때 말한다(0.1 검토에서 나온 것들)
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0], C = CHARS[CID];
  const T = (m, fn) => { try { fn(); } catch (e) { f.push(m + ' 터짐: ' + e.message); } };
  const has = w => checkTheme().some(p => (p.where + ' ' + p.what).includes(w));
  const step = n => { for (let i = 0; i < n; i++) { G.P.hp = G.P.maxHp; modal = null; G.queue.length = 0; update(1 / 60); } };
  setLang('ko', false);
  T('빈 갈래', () => { const B = C.branches; C.branches = [{name: '빈 길', tiers: []}, B[1]]; newGame(CID, {seed: 1}); openAdv(); ok(advPick.length === 1, '고를 수 있는 갈래 하나'); advPick[0](); ok(G.P.branch === 1 && G.P.tier === 1, '갈래 번호 ' + G.P.branch); C.branches = B; });
  T('기술 하나인 보스', () => { newGame(CID, {seed: 2}); const id = STAGES[0].boss, D = BOSS[id], s = D.skills; D.skills = ['slam']; spawnBoss(id, false); G.boss.hp = G.boss.maxHp = 1e9; step(60 * 14); ok(!has('빈') , ''); D.skills = s; });
  T('add 없는 변신', () => { const id = STAGES[STAGES.length - 1].boss, D = BOSS[id], a = D.p2.add; D.p2.add = []; newGame(CID, {seed: 2}); spawnBoss(id, false); const e = G.boss; e.hp = e.maxHp * 0.69; step(200); ok(e.pn === 1 && e.skills.length > 0, '기술이 비었음'); step(400); D.p2.add = a; });
  T('난이도 설명', () => { for (const l of GAME.langs) { setLang(l, false); for (const k in DIFFS) { diffSel = k; renderTitle(); ok(!/[{}]/.test($('#titleDiffDesc').textContent), `${l} ${k} 난이도 글에 자리가 남음`); } } diffSel = 'normal'; setLang('ko', false); });
  T('빈 칸들', () => {
    defRelic('zz_r', {name: '돌', icon: g => g.r(2, 2, 9, 9, '#888888'), stats: {amount: 1, luck: 1}});
    defHero('zz_h', {name: '빈사람', start: C.start, look: {}, branches: [{name: '길', tiers: [{name: '첫째'}]}]});
    ok(!/undefined/.test(charCard('zz_h')), '카드에 undefined'); newGame('zz_h', {seed: 1}); G.passives.zz_r = 1; recompute();
    ok(G.P.amount === 1 && G.P.luck === 1, `amount·luck ${G.P.amount} ${G.P.luck}`); ok(!/undefined/.test(decorate({k: 'pnew', id: 'zz_r'}).desc), '물건 설명'); stTab = 'p'; renderStatus(); ok(!/\{desc|undefined/.test($('#stBody').innerHTML), '상태 창');
    const mk0 = document.createElement, seen = []; document.createElement = t => { const e = mk0(t); seen.push(e); return e; }; openAdv(); document.createElement = mk0; ok(!seen.some(e => /undefined/.test(e.innerHTML)), '기술 없는 단계의 카드');
    show(null); heroMotion('x', 'swing', Object.keys(HM_ART)[0]); for (let i = 0; i < 20; i++) { step(1); render(); }
    delete CHARS.zz_h; delete PD.zz_r;
  });
  T('회복만 하는 장판', () => { newGame(CID, {seed: 1}); G.weapons.length = 0; G.spawnT = 1e9; const e = spawnEnemy(STAGES[0].early[0], G.P.x + 20, G.P.y); const h = e.hp; zone({x: e.x, y: e.y, r: 40, life: 2, heal: 1}); step(30); ok(e.hp === h, '체력 ' + e.hp); });
  T('장애물 없는 막', () => { const o = STAGES[0].ob; STAGES[0].ob = null; newGame(CID, {seed: 1}); let n = 0; for (let x = -20; x < 20; x++) for (let y = -20; y < 20; y++) if (obstAt(x, y)) n++; ok(n === 0, '보이지 않는 벽 ' + n); STAGES[0].ob = o; });
  T('짧은 막의 엘리트', () => { const t = [GAME.stageT, GAME.midT]; GAME.stageT = 40; GAME.midT = 20; newGame(CID, {seed: 1}); G.weapons.length = 0; let n = 0; const se = spawnElite; spawnElite = () => (n++, se()); step(60 * 19); spawnElite = se; ok(n > 0, '엘리트가 안 나옴'); [GAME.stageT, GAME.midT] = t; });
  T('보스 귀띔의 번역', () => { const L = Object.keys(BSK).filter(k => BSK[k].hint); for (const l of ['en', 'zh']) { setLang(l, false); for (const k of L) { const h = bossHint(BSK[k]); ok(h && !/[가-힣]/.test(h), `${l} ${k} 귀띔 ${h}`); } } setLang('ko', false); });
  T('판 도중 언어', () => { setLang('ko', false); newGame(CID, {seed: 1}); const k = $('#clsName').textContent; switchLang('en'); ok($('#clsName').textContent !== k, '위쪽 이름이 그대로'); switchLang('ko'); });
  T('번역이 이름표를 바꾸지 않음', () => { const id = STAGES[0].early[0]; I18N.zh[id] = '行者'; setLang('zh', false); ok(STAGES[0].early[0] === id, STAGES[0].early[0]); setLang('ko', false); STAGES[0].early[0] = id; delete I18N.zh[id]; });
  const m0 = [];
  const wrong = (name, set, undo, word) => T(name, () => { set(); ok(has(word), name + '를 말하지 않음'); undo(); });
  const w = C.start, M = HM_TAB[w], U = ULT[CID], F = STAGES[0].boss, E0 = STAGES[0].early[0];
  wrong('없는 동작', () => (HM_TAB[w] = ['slice', M[1]]), () => (HM_TAB[w] = M), 'slice');
  wrong('물건 없는 동작', () => (HM_TAB[w] = ['swing']), () => (HM_TAB[w] = M), '손에 드는');
  { const r = U.f; wrong('run 없는 필살기', () => (U.f = undefined), () => (U.f = r), 'run'); }
  { const h = HM_ULT[CID]; wrong('필살기의 물건', () => (HM_ULT[CID] = 'lantrn'), () => (HM_ULT[CID] = h), 'lantrn'); }
  wrong('마디 그림', () => (EN[F].segments = 5), () => delete EN[F].segments, '_seg');
  { const s = GAME.terms.ko.start; wrong('start 낱말', () => delete GAME.terms.ko.start, () => (GAME.terms.ko.start = s), 'start'); }
  { const a = EN[E0].ai; wrong('없는 ai', () => (EN[E0].ai = 'zigg'), () => (EN[E0].ai = a), 'zigg'); }
  { const x = STAGE_VFX[0].weather; wrong('없는 날씨', () => (STAGE_VFX[0].weather = 'rainn'), () => (STAGE_VFX[0].weather = x), 'rainn'); }
  { const x = C.look.hat; wrong('없는 모자', () => (C.look.hat = 'hoood'), () => (C.look.hat = x), 'hoood'); }
  { const D = BOSS[STAGES[STAGES.length - 1].boss], a = D.p2.add; wrong('add 없는 변신', () => (D.p2.add = []), () => (D.p2.add = a), 'add'); }
  { defWeapon('zz_l', {name: '잠긴 무기', icon: g => g.r(0, 0, 4, 4, '#ffffff'), desc: ['1', '2', '3', '4', '5'], lock: 1, upd() {}}); ok(has('zz_l'), '얻을 수 없는 무기를 말하지 않음'); delete WD.zz_l; }
  ok(checkTheme().length === 0, '되돌린 뒤 ' + JSON.stringify(checkTheme()).slice(0, 200));
  console.log(f.filter(Boolean).length ? 'FAIL theme_edges | ' + f.filter(Boolean).join('\n | ') : 'PASS theme_edges'); if (f.filter(Boolean).length) process.exitCode = 1;
}
