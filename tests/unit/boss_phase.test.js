// 막 보스는 70%·40%에서 모습이 바뀌고 새 기술만 쓴다
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0];
  setLang('ko', false);
  const id = Object.keys(BOSS).find(k => BOSS[k].p2), D = BOSS[id], i = STAGES.findIndex(s => s.boss === id);
  newGame(CID, {seed: 5}); G.stage = i; G.spawnT = G.eliteT = G.potT = 1e9; spawnBoss(id, false); const e = G.boss, step = s => { for (let k = 0; k < s * 60; k++) { G.P.hp = 1e5; G.st = 0; G.spawnT = 1e9; modal = null; G.queue.length = 0; update(1 / 60); } };
  ok(formsOf(D).length === 2, 'forms 둘'); ok(!e.pn && e.skills.join() === D.skills.join(), '첫 모습');
  e.hp = e.maxHp * 0.69; step(0.1); ok(G.morph, '70%에서 변신'); const x = e.hp; step(2); ok(e.pn === 1 && !G.morph, '둘째 모습 ' + e.pn);
  ok(D.p2.add.every(k => e.skills.includes(k)) && !D.skills.some(k => e.skills.includes(k)), '둘째의 기술 ' + e.skills);
  ok(bossName(e) === D.p2.n, '이름'); e.hp = e.maxHp * 0.39; step(2.5); ok(e.pn === 2 && D.p3.add.every(k => e.skills.includes(k)), '셋째 모습 ' + e.pn);
  e.ults = [0.99]; step(0.2); ok(D.p3.ult.n && D.p3.ult.n === BSK[D.p3.ult.sk].label, '필살기 이름'); ok(e.ulting || e.act, '필살기'); render(); hud();
  console.log(f.length ? 'FAIL boss_phase | ' + f.join(' | ') : 'PASS boss_phase');
  if (f.length) process.exitCode = 1;
}
