// 싸움의 기준값 재기. 조선 진혼록과 이 뼈대에서 같은 식으로 잰다: node tests/harness.js <게임.html> tests/baseline/measure.js
function measureBase() {
  const cid = Object.keys(CHARS)[0], calm = () => { G.enemies.length = G.ebul.length = G.warns.length = G.items.length = 0; G.spawnT = G.potT = G.eliteT = 1e9; G.queue.length = 0; G.weapons.length = 0; show(null); };
  newGame(cid, undefined, 0); calm();
  G.base.spd = 1; G.base.maxHp = 100; G.base.armor = 0; recompute(); G.P.hp = 100;
  const o = {};
  G.P.x = G.P.y = 0; keys.ArrowRight = true;
  const ob = obstAt; obstAt = () => null;
  for (let i = 0; i < 60; i++) { calm(); update(1 / 60); }
  keys.ArrowRight = false; obstAt = ob;
  o.moveSpd = +G.P.x.toFixed(2);
  o.xpNeed = Array.from({length: 30}, (_, i) => xpNeed(i + 1));
  o.stageHp = Array.from({length: 10}, (_, i) => +stageHpF(i).toFixed(3));
  const s0 = G.stage; o.bossDmg = []; for (let i = 0; i < 10; i++) { G.stage = i; o.bossDmg.push(+bdmg().toFixed(2)); } G.stage = s0;
  G.P.iframe = 0; G.P.hp = 100; damagePlayer(20); o.hit20 = +(100 - G.P.hp).toFixed(2); o.iframe = +G.P.iframe.toFixed(3);
  o.pickup = +G.P.magnet.toFixed(2); o.crit = G.P.crit; o.critDmg = G.P.critDmg; o.heroR = G.P.r;
  o.bossCap = BOSS_CAP; o.capE = CAP.e;
  // 경고: 원 안의 한 점과 밖의 한 점
  const at = d => { calm(); G.P.iframe = 0; G.P.hp = 100; G.P.x = d; G.P.y = 0; resolveWarn({x: 0, y: 0, r: 20, t: 0, dmg: 10, col: '#ff0000'}); return G.P.hp < 100; };
  let r = 0; while (at(r + 0.5)) r += 0.5; o.warnReach = r;
  return o;
}
if (typeof process !== 'undefined' && process.env.OUT !== undefined) console.log(JSON.stringify(measureBase()));
