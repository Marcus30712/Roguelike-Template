// 자동 플레이 여러 판: RUNS=10 DIFF=normal node tests/harness.js 게임.html tests/sim.js → 판마다 한 줄
// @include tests/lib/bot.js
{
  setLang(GAME.langs[0], false);
  const L = Object.keys(CHARS);
  for (let s = 1; s <= +(process.env.RUNS || 10); s++) {
    BOT_R = mulberry32(s);
    const cid = process.env.HERO || L[s % L.length];
    console.log(JSON.stringify({cid, ...botRun(cid, {seed: s, diff: process.env.DIFF || 'normal'})}));
  }
}
