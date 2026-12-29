// 자동 조종이 끝까지 갈 수 있고, 가는 동안 오류가 없다(그리기까지 함께 돌림)
// @include tests/lib/bot.js
{
  const f = [], ok = (c, m) => c || f.push(m), errs = [], cid = Object.keys(CHARS)[0];
  const n0 = diagNote; diagNote = (k, m) => (errs.push(k + ' ' + m), n0(k, m));
  setLang('ko', false);
  let win = null;
  for (let s = 1; s <= 6 && !win; s++) {
    BOT_R = mulberry32(s);
    const r = botRun(cid, {seed: s, diff: 'easy', draw: 45});
    if (process.env.LOG) console.log(JSON.stringify(r));
    if (r.win) win = r;
  }
  ok(win, '쉬움 여섯 판에 한 번도 끝까지 못 감');
  ok(win && win.tier > 0, '전직을 못 함');
  ok(!errs.length, '오류 기록: ' + errs.slice(0, 3).join(' / '));
  console.log(f.length ? 'FAIL starter_run | ' + f.join(' | ') : 'PASS starter_run');
  if (f.length) process.exitCode = 1;
}
