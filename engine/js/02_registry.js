/* ======================= 테마의 표와 등록 함수 =======================
   테마(themes/이름/*.js)는 아래 def… 함수로 표를 채운다. 표를 직접 고치지 않는다.
   칸의 뜻은 docs/테마-표-설명.md. 잘못 적은 것은 checkTheme()이 모아 시작할 때 화면에 보인다. */
const GAME = {id: '', title: '', langs: ['ko'], terms: {}, feats: {}};
const REG = {bad: []}; // 등록하며 찾은 문제 [{where, what}]
const EN = {}, // 적
  BOSS = {}, // 보스의 기술과 모습
  CHARS = {}, // 인물
  WD = {}, // 무기와 직업 기술
  PD = {}, // 보조 물건
  STATS = {}, // 능력치 → {물건: 레벨마다 더하는 값}
  ULT = {}, // 인물 → 필살기
  STAGES = [],
  STAGE_VFX = [],
  BOSS_HP = [],
  SHOTS = {}, // 탄의 모습
  OBST = {}, // 장애물의 모습
  RULES = [], // 고유 규칙
  BSK = {}; // 보스 기술(뼈대의 것은 24_boss.js가 채운다)
const MOB_ART = {},
  ELITE_ART = {},
  BOSS_ART = {},
  BIT_ART = {},
  HM_TAB = {},
  HM_ULT = {},
  HM_LEN = {},
  HM_ART = {},
  HERO_PART = {hat: {}, item: {}, back: {}, face: {}, body: {}};
const TITLE = {}; // 시작 화면의 그림
const regBad = (where, what) => REG.bad.push({where, what});
function regPut(table, fn, id, v) {
  if (table[id]) regBad(`${fn} ${id}`, '같은 이름표를 두 번 등록했습니다');
  table[id] = v;
  return v;
}
/* 게임 하나. terms = {ko: {foe: '적', …}, en: {…}} · langs의 첫 언어가 테마를 쓴 언어다 */
function defGame(o) {
  Object.assign(GAME, {tierLv: [10, 20, 30, 40, 50, 60], stageT: 120, midT: 60, feats: {}, ver: '0.1'}, o);
}
const EN_RANK = {mob: 'n', elite: 'e', mid: 'm', boss: 'b'};
function defFoe(id, o) {
  const e = regPut(EN, 'defFoe', id, {...o, n: o.name, d: o.desc || '', c: EN_RANK[o.rank]});
  if (!e.c) regBad(`defFoe ${id}`, `rank가 「${o.rank}」입니다. mob · elite · mid · boss 가운데 하나여야 합니다`);
  if (o.art) ({n: MOB_ART, e: ELITE_ART}[e.c] || BOSS_ART)[id] = Array.isArray(o.art) || /[ne]/.test(e.c) ? o.art : [o.art];
  if (o.rank === 'mid' || o.rank === 'boss') {
    const F = (o.forms || []).map(q => ({...q, n: q.name, add: q.add || [], ult: q.ult && {sk: q.ult}})),
      B = (BOSS[id] = {skills: o.skills || [], minion: o.minion, ult: o.ult, ults: (o.ults || []).map(sk => ({sk}))});
    if (!B.ults.length) delete B.ults;
    if (o.rank === 'mid') B.m2 = F[0];
    else [B.p2, B.p3] = F;
  }
  return e;
}
const defBossSkill = (id, o) => regPut(BSK, 'defBossSkill', id, {mv: 0.5, ...o});
/* 무기(w)와 직업 기술(c). desc는 레벨 1~5의 설명 다섯 줄. motion = [동작, 손에 든 물건] */
function defWeapon(id, o) {
  if (o.motion) HM_TAB[id] = o.motion;
  if (o.icon) regIcon(id, o.icon);
  return regPut(WD, 'defWeapon', id, {type: 'w', max: 5, ...o});
}
const defSkill = (id, o) => defWeapon(id, {type: 'c', col: '#4a5a7a', ...o});
/* 보조 물건. stats = {능력치: 레벨마다 더하는 값} (cd는 줄어드는 몫) */
function defRelic(id, o) {
  if (o.icon) regIcon(id, o.icon);
  for (const k in o.stats || {}) (STATS[k] = STATS[k] || {})[id] = o.stats[k];
  return regPut(PD, 'defRelic', id, {max: 5, desc: '', ...o});
}
const LOOK_BASE = {A: '#5a6a8a', skin: '#e6b993', hair: '#2a2028', pants: '#3a3440', shoe: '#1b1620', face: 'plain', body: 'coat', hat: 'none', H: '#3a3440', h: '#c9a24a'}; // 적지 않은 차림의 칸
function defHero(id, o) {
  const tag = (L, br, n) => ({...LOOK_BASE, ...L, b: id, br, n}),
    h = {...o, base: o.base || (() => {}), look: tag(o.look, -1, 0)};
  h.branches = (o.branches || []).map((B, bi) => ({...B, tiers: (B.tiers || []).map((t, i) => ({apply: () => {}, bonus: '', ...t, look: tag({...o.look, ...t.look}, bi, i + 1)}))}));
  if (o.ult) (ULT[id] = {n: o.ult.name, g: o.ult.mark || '', d: o.ult.desc || '', cd: o.ult.cd || 24, lv: o.ult.lv || 15, f: o.ult.run}), (HM_ULT[id] = o.ult.held);
  return regPut(CHARS, 'defHero', id, h);
}
/* 막. 등록한 차례가 곧 막의 차례다 */
function defStage(o) {
  const i = STAGES.length;
  STAGES.push({late: [], ob: null, ...o, gr: o.ground || ['#2e2a26', '#36312c', '#24201d', '#4a443c']});
  STAGE_VFX.push({night: 0.15, tint: '#141220', lamp: null, weather: null, ground: {k: 'road', c: ['#4a443c', '#5a5348', '#2a2622']}, grass: null, ...o.mood});
  BOSS_HP.push(o.bossHp || Math.round(700 * Math.pow(i + 1, 1.75)));
}
const defShot = (id, draw) => regPut(SHOTS, 'defShot', id, draw);
const defObstacle = (id, draw) => regPut(OBST, 'defObstacle', id, draw);
const defBit = (id, art) => regPut(BIT_ART, 'defBit', id, art);
/* 손에 드는 물건: 손이 (0, 0), 끝이 오른쪽. len = 날 끝까지의 길이 */
function defHeld(id, len, draw) {
  HM_LEN[id] = len;
  regPut(HM_ART, 'defHeld', id, draw);
}
/* 인물 그림의 조각: kind = hat · item · back · face · body */
const defPart = (kind, id, draw) => regPut(HERO_PART[kind], 'defPart ' + kind, id, draw);
const defTitle = o => Object.assign(TITLE, o);
/* 고유 규칙. 쓸 수 있는 자리: start tick kill hit button under over hud end (docs/테마-표-설명.md) */
const defRule = o => RULES.push(o);
function ruleRun(k, ...a) {
  for (const r of RULES) if (r[k]) r[k](G, ...a);
}
/* 받는 피해를 바꾸는 규칙은 돌려준 값을 이어받는다 */
function ruleHit(dmg) {
  for (const r of RULES)
    if (r.hit) {
      const v = r.hit(G, dmg);
      if (typeof v === 'number') dmg = v;
    }
  return dmg;
}
/* 아이콘: 8×8 글자 그림(색은 PAL) 또는 도형으로 칠하는 함수(g: 16×16 PX, 줍는 물건은 10×10) */
function regIcon(id, v, n = 16) {
  let c;
  if (typeof v === 'function') {
    const g = new PX(n, n);
    v(g);
    c = pxCanvas(g.m, n, n);
  } else c = mk(v);
  ICS[id] = c;
  ICON[id] = big(c, Math.round(32 / c.width));
}

/* ======================= 검사 ======================= */
const FOE_AI = ['zig', 'swarm', 'charge', 'shoot', 'leap', 'split', 'explode'];
const NEED_TERMS = ['foe', 'hero', 'coin', 'coinU', 'relic', 'run', 'stage', 'heal', 'call', 'start', 'pouch'];
function checkTheme() {
  const L = REG.bad.slice(),
    bad = (where, what) => L.push({where, what}),
    foe = (id, where, ranks) => {
      if (!EN[id]) bad(where, `적 「${id}」가 없습니다`);
      else if (ranks && !ranks.includes(EN[id].rank)) bad(where, `「${id}」의 rank가 ${EN[id].rank}입니다(${ranks.join('·')}이어야 함)`);
    };
  if (!GAME.id || !GAME.saveKey || !GAME.title) bad('defGame', 'id · title · saveKey가 있어야 합니다');
  for (const l of GAME.langs) for (const k of NEED_TERMS) if ((GAME.terms[l] || {})[k] == null) bad('defGame terms.' + l, `낱말 ${k}가 없습니다`);
  if (!STAGES.length) bad('defStage', '막이 하나도 없습니다');
  if (!Object.keys(CHARS).length) bad('defHero', '인물이 하나도 없습니다');
  for (const s of GAME.start || []) if (!CHARS[s]) bad('defGame start', `인물 「${s}」가 없습니다`);
  STAGES.forEach((s, i) => {
    const w = `defStage ${i + 1}`;
    if (!s.sub || !s.name) bad(w, 'sub · name이 있어야 합니다');
    if (!(s.early || []).length) bad(w, 'early(처음부터 나오는 적)가 비었습니다');
    for (const id of [...(s.early || []), ...s.late]) foe(id, w, ['mob']);
    foe(s.elite, w + ' elite', ['elite']);
    if (s.elite2) foe(s.elite2, w + ' elite2', ['elite']);
    foe(s.mid, w + ' mid', ['mid', 'boss']);
    foe(s.boss, w + ' boss', ['boss', 'mid']);
    const V = STAGE_VFX[i];
    if (V.weather && !VFX_WX[V.weather]) bad(w, `날씨 「${V.weather}」가 없습니다(${Object.keys(VFX_WX).join(' ')})`);
    if (V.lamp && !VFX_LAMP[V.lamp]) bad(w, `등불 「${V.lamp}」가 없습니다(${Object.keys(VFX_LAMP).join(' ')})`);
    if (s.ob && !OBST[s.ob]) bad(w, `장애물 「${s.ob}」가 없습니다`);
  });
  for (const id in EN) {
    const e = EN[id],
      w = `defFoe ${id}`;
    if (!e.n) bad(w, 'name이 없습니다');
    if (!(MOB_ART[id] || ELITE_ART[id] || BOSS_ART[id])) bad(w, 'art(그림)가 없습니다');
    if (e.ai && !FOE_AI.includes(e.ai)) bad(w, `ai 「${e.ai}」가 없습니다(${FOE_AI.join(' ')})`);
    if (e.mat && !WF[e.mat] && !WT[e.mat] && !ZE[e.mat]) bad(w, `재질 「${e.mat}」이 없습니다`);
    if (e.splitInto) foe(e.splitInto, w + ' splitInto');
    if (e.c === 'n' && !e.helper && !(e.hp > 0)) bad(w, 'hp가 없습니다');
    if (BOSS[id]) {
      const D = BOSS[id],
        F = [D.p2, D.p3, D.m2].filter(Boolean);
      if (!D.skills.length) bad(w, 'skills(보스 기술)가 비었습니다');
      F.forEach(q => q.add.length || (q.drop && q.drop.length < D.skills.length) || bad(w, `변신 「${q.n}」에 add(새 기술)가 없습니다`));
      if (e.segments && !BIT_ART[id + '_seg']) bad(w, `마디의 그림 defBit('${id}_seg', …)가 없습니다`);
      for (const k of [...D.skills, D.ult, ...(D.ults || []).map(u => u.sk), ...F.flatMap(f => [...f.add, f.ult && f.ult.sk])]) if (k && !BSK[k]) bad(w, `보스 기술 「${k}」가 없습니다`);
      if (D.minion) foe(D.minion, w + ' minion');
      if ([...D.skills, ...F.flatMap(f => f.add)].includes('summon') && !D.minion) bad(w, 'summon을 쓰려면 minion이 있어야 합니다');
      if (!D.ult && !D.ults) bad(w, 'ult 또는 ults(필살기)가 있어야 합니다');
      if (BOSS_ART[id] && BOSS_ART[id].length < F.length + 1) bad(w, `모습이 ${F.length + 1}가지인데 그림은 ${BOSS_ART[id].length}가지입니다`);
    }
  }
  for (const id in WD) {
    const d = WD[id],
      w = `${d.type === 'c' ? 'defSkill' : 'defWeapon'} ${id}`;
    if (!d.name || typeof d.upd !== 'function') bad(w, 'name · upd가 있어야 합니다');
    if ((d.desc || []).length !== d.max) bad(w, `desc가 ${(d.desc || []).length}줄입니다(${d.max}줄이어야 함)`);
    if (d.type === 'w' && !ICON[id]) bad(w, 'icon이 없습니다');
    if (d.evo && !PD[d.evo]) bad(w, `진화 짝 「${d.evo}」가 없습니다`);
    if (d.evo && !(d.evoName && d.evoDesc)) bad(w, 'evoName · evoDesc가 있어야 합니다');
    if (d.job && !CHARS[d.job]) bad(w, `인물 「${d.job}」가 없습니다`);
    if (HM_TAB[id]) {
      const [m, it] = HM_TAB[id];
      if (!HM_POSE[m]) bad(w, `동작 「${m}」가 없습니다(${Object.keys(HM_POSE).join(' ')})`);
      if (m !== 'push' && !HM_ART[it]) bad(w, `손에 드는 물건 「${it || ''}」가 없습니다(defHeld)`);
    }
    if (d.lock) bad(w, 'lock: 0.1에는 잠긴 무기를 여는 방법이 없습니다. 지우세요');
  }
  for (const id in PD) if (!PD[id].name || !ICON[id]) bad(`defRelic ${id}`, 'name · icon이 있어야 합니다');
  for (const id in CHARS) {
    const c = CHARS[id],
      w = `defHero ${id}`;
    if (!c.name || !WD[c.start]) bad(w, `name과 시작 무기(start)가 있어야 합니다. start: ${c.start}`);
    if (GAME.start && !GAME.start.includes(id)) bad(w, 'defGame의 start에 없습니다. 0.1에는 나중에 여는 방법이 없으니 넣으세요');
    if (c.branches.length > 2) bad(w, '갈래는 둘까지입니다');
    if (ULT[id] && (!ULT[id].n || typeof ULT[id].f !== 'function')) bad(w, 'ult에는 name과 run(P, 피해)이 있어야 합니다');
    if (HM_ULT[id] && !HM_ART[HM_ULT[id]]) bad(w, `필살기에 드는 물건 「${HM_ULT[id]}」가 없습니다(defHeld)`);
    for (const L of [c.look, ...c.branches.flatMap(B => B.tiers.map(t => t.look))]) for (const k of ['hat', 'item', 'back', 'face', 'body']) if (L[k] && !heroPart(k, L[k])) bad(w, `그림 조각 ${k} 「${L[k]}」가 없습니다(${[...Object.keys(PART_BASE[k]), ...Object.keys(HERO_PART[k])].join(' ')})`);
    c.branches.forEach(B => B.tiers.forEach((t, i) => t.skill && !WD[t.skill] && bad(w, `${B.name} ${i + 1}단계의 기술 「${t.skill}」가 없습니다`)));
  }
  return L;
}
