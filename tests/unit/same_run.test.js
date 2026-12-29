// 타격감 · 분위기 · 그리기를 켜고 꺼도 같은 씨앗이면 같은 판
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0];
  setLang('ko', false);
  const go = (set, draw) => {
    Object.assign(meta.set, set); newGame(CID, {seed: 77}); const o = [];
    for (let i = 0; i < 60 * 50; i++) { if (modal) { modal === 'chest' ? $('#chestOk').onclick() : show(null); continue; } keys.ArrowRight = i % 300 < 150; keys.ArrowLeft = !keys.ArrowRight; G.P.hp = G.P.maxHp; if (G.queue.length) { G.queue.length = 0; applyOpt(genOptions()[0]); } update(1 / 60); if (draw && i % 20 === 0) render(); if (i % 300 === 0) o.push([G.kills, G.enemies.length, +G.P.x.toFixed(2), Math.round(G.enemies.reduce((s, e) => s + e.hp, 0))].join()); }
    return o.join(' ');
  };
  const s0 = {...meta.set}, a = go({feel: 'full', vfx: 'on', nums: true, shake: true}, true), b2 = go({feel: 'off', vfx: 'off', nums: false, shake: false}, false);
  Object.assign(meta.set, s0); ok(a === b2, '달라짐\n' + a + '\n' + b2); ok(/^\d/.test(a) && !/NaN/.test(a), 'NaN');
  console.log(f.length ? 'FAIL same_run | ' + f.join(' | ') : 'PASS same_run');
  if (f.length) process.exitCode = 1;
}
