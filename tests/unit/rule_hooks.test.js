// 고유 규칙이 제때 불리고, hit이 돌려준 값으로 피해가 바뀐다
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0];
  setLang('ko', false);
  const n = {}, c = k => () => void (n[k] = (n[k] || 0) + 1), keep = RULES.splice(0);
  let give = 7;
  RULES.push({start: c('start'), tick: c('tick'), kill: c('kill'), hit: (G, d) => (c('hit')(), give), button: c('button'), under: c('under'), over: c('over'), hud: c('hud'), end: c('end')});
  newGame(CID, {seed: 1});
  ok(n.start === 1, 'start');
  for (let i = 0; i < 10; i++) update(1 / 60);
  ok(n.tick === 10, 'tick ' + n.tick);
  const e = spawnEnemy(STAGES[0].early[0], G.P.x + 40, G.P.y);
  e.vr = null; hurt(e, 9999);
  ok(n.kill === 1, 'kill ' + n.kill);
  G.P.iframe = 0; G.P.armor = 0; const h = G.P.hp; damagePlayer(50);
  ok(Math.abs(h - G.P.hp - 7) < 0.6, '피해가 7이 아님: ' + (h - G.P.hp));
  give = 0; G.P.iframe = 0; const h2 = G.P.hp; damagePlayer(50);
  ok(G.P.hp === h2, '0이면 다치지 않음');
  castCall(); ok(!n.button, '덜 찬 단추'); G.call = 100; castCall(); ok(n.button === 1 && G.call === 0, 'button');
  render(); hud(); ok(n.under === 1 && n.over === 1 && n.hud === 1, 'under·over·hud');
  endGame(false); endGame(false); ok(n.end === 1, 'end ' + n.end);
  RULES.length = 0; newGame(CID, {seed: 1}); ok($('#callBtn').hidden === true && !hasButton(), '단추를 쓰는 규칙이 없으면 단추를 감춘다');
  RULES.push(...keep);
  console.log(f.length ? 'FAIL rule_hooks | ' + f.join(' | ') : 'PASS rule_hooks');
  if (f.length) process.exitCode = 1;
}
