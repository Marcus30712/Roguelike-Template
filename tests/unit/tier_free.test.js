// 전직 단계가 0 · 1 · 6이어도 흐름이 이어진다
// @include tests/lib/bot.js
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0];
  setLang('ko', false);
  const C = CHARS[CID], B0 = C.branches, T0 = GAME.tierLv, one = B0[0].tiers[0];
  const run = (branches, lv) => {
    C.branches = branches; GAME.tierLv = lv;
    newGame(CID, {seed: 3}); G.enemies.length = 0; G.spawnT = G.eliteT = G.potT = 1e9;
    let adv = 0, up = 0; const oa = openAdv; openAdv = () => (adv++, oa());
    for (let i = 0; i < 4000 && G.P.lvl < 70; i++) { G.st = 0; G.P.hp = G.P.maxHp; gainXp(G.P.next); if (modal === 'levelup') up++; botStep(); while (modal) { if (modal === 'levelup') up++; botStep(); } }
    openAdv = oa; ok(G.P.lvl >= 70, '레벨이 막힘 ' + G.P.lvl); return {adv, tier: G.P.tier, up};
  };
  let r = run([], [10, 20, 30]); ok(r.adv === 0 && r.tier === 0 && r.up > 50, '단계 0: ' + JSON.stringify(r));
  r = run([{name: 'x', tiers: [one]}, {name: 'y', tiers: [one]}], [10, 20, 30]); ok(r.adv === 1 && r.tier === 1, '단계 1: ' + JSON.stringify(r));
  const six = Array.from({length: 6}, () => one); r = run([{name: 'x', tiers: six}, {name: 'y', tiers: six}], [10, 20, 30, 40, 50, 60]); ok(r.adv === 6 && r.tier === 6, '단계 6: ' + JSON.stringify(r));
  C.branches = B0; GAME.tierLv = T0;
  console.log(f.length ? 'FAIL tier_free | ' + f.join(' | ') : 'PASS tier_free');
  if (f.length) process.exitCode = 1;
}
