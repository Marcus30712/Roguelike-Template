// 뼈대가 보여 주는 규칙: 경고 테 · 장판 · 탄이 그려져도 판이 멈추지 않는다
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0];
  setLang('ko', false);
  newGame(CID, {seed: 9}); const P = G.P;
  for (const m in ZD) zone({x: P.x, y: P.y, r: 24, life: 3, dmg: 1, mat: m, col: '#ff9a3a'}); for (const m in ZE) G.ezones.push({x: 400, y: 0, r: 20, life: 3, max: 3, dmg: 1, mat: m, col: '#7a3aa0'});
  for (const m of [...new Set([...Object.keys(WF), ...Object.keys(WT), 'claw'])]) warn({x: 300, y: 0, r: 20, t: 0.4, dmg: 1, mat: m}); warn({x: 200, y: 0, kind: 'line', a: 1, len: 80, w: 14, t: 0.4, dmg: 1}); warn({x: 200, y: 0, kind: 'arc', a: 1, h: 0.6, r0: 10, r: 50, t: 0.4, dmg: 1}); warn({x: 100, y: 0, r: 20, t: 0.4, dmg: 1, friendly: true, fall: 'letter', letters: '가나'});
  for (const k of [...Object.keys(SHOT_BASE), ...Object.keys(SHOTS), 'none']) shoot(P.x, P.y, 1, 50, k, 1, 9, 2, 3);
  for (const m in HM_POSE) { heroMotion('x', m, Object.keys(HM_ART)[0]); for (let i = 0; i < 40; i++) { update(1 / 60); modal = null; G.queue.length = 0; if (i % 4 === 0) render(); } }
  ok(G.time > 5, '진행');
  for (const k in BSK) { const id = Object.keys(BOSS).find(b => BOSS[b].minion); G.boss = null; G.st = 0; G.spawnT = 1e9; spawnBoss(id, false); const e = G.boss; e.act = k; BSK[k].start(e); let done = false; for (let i = 0; i < 60 * 14 && !done; i++) { P.hp = 1e5; done = BSK[k].tick(e, 1 / 60); G.warns.forEach(w => (w.t -= 1 / 60)); G.time += 1 / 60; laterTick(1 / 60); bMove(e, 1 / 60); if (i % 30 === 0) render(); } ok(done, `보스 기술 ${k}가 끝나지 않음`); e.dead = true; G.enemies.length = G.warns.length = G.ebul.length = G.ezones.length = 0; G.pull = G.wind = null; }
  console.log(f.length ? 'FAIL names_plain | ' + f.join(' | ') : 'PASS names_plain');
  if (f.length) process.exitCode = 1;
}
