/* 자동 조종: 위험(경고·탄·가까운 적)에서 멀어지고, 안전하면 구슬과 물건을 줍는다. 창은 알아서 고른다 */
let BOT_R = mulberry32(+(process.env.BOTSEED || 1));
function botMove() {
  const P = G.P;
  let best = null, bs = 1e9;
  const danger = (x, y) => {
    let s = 0;
    for (const w of G.warns) {
      if (w.friendly || !w.dmg) continue;
      const hit = w.kind === 'line' ? segDist(x, y - 3, w.x, w.y, w.x + Math.cos(w.a) * w.len, w.y + Math.sin(w.a) * w.len) < w.w / 2 + P.r + 3 : w.kind === 'arc' ? arcHit(w, x, y, P.r + 3) : Math.hypot(x - w.x, y - w.y) < w.r + P.r + 4;
      if (hit) s += 60 / (0.3 + w.t);
    }
    for (const q of G.ebul) for (const t of [0.15, 0.35, 0.6]) { const d = Math.hypot(q.x + q.vx * t - x, q.y + q.vy * t - y); if (d < 14) s += 40; }
    for (const z of G.ezones) if (Math.hypot(x - z.x, y - z.y) < z.r + 4) s += 40;
    for (const e of G.enemies) { if (e.dead || e.prop || e.hidden) continue; const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < 22) s += (22 - d) * (e.boss ? 4 : 1.6); }
    return s;
  };
  let gx = 0, gy = 0, gd = 1e9;
  for (const g of [...G.items, ...G.gems]) { const d = Math.hypot(g.x - P.x, g.y - P.y) * (g.k === 'chest' ? 0.4 : 1); if (d < gd && d < 160) { gd = d; gx = g.x; gy = g.y; } }
  const foe = nearest(P.x, P.y, 300);
  for (let i = -1; i < 12; i++) {
    const a = (i / 12) * TAU, k = i < 0 ? 0 : 1, x = P.x + Math.cos(a) * 24 * k, y = P.y + Math.sin(a) * 24 * k;
    let s = danger(x, y) + BOT_R() * 0.5;
    if (gd < 1e9) s += Math.hypot(gx - x, gy - y) * 0.12;
    else if (foe) s += Math.abs(Math.hypot(foe.x - x, foe.y - y) - 30) * 0.1;
    if (s < bs) { bs = s; best = [Math.cos(a) * k, Math.sin(a) * k]; }
  }
  keys.ArrowRight = best[0] > 0.3; keys.ArrowLeft = best[0] < -0.3; keys.ArrowDown = best[1] > 0.3; keys.ArrowUp = best[1] < -0.3;
}
function botPick() {
  // 가진 것을 먼저 키우고, 진화 짝을 챙긴다
  const w = o => (o.pair ? 4 : 0) + ({wup: 3, evup: 3, mas: 3, pup: 2, wnew: 2.5, pnew: 1.5, lb: 1}[o.k] || 0) + BOT_R();
  let b = 0; curOpts.forEach((o, i) => { if (w(o) > w(curOpts[b])) b = i; });
  pickOpt(b);
}
function botStep(dt = 1 / 60) {
  armUntil = 0;
  if (modal === 'levelup') return botPick();
  if (modal === 'adv') return advPick[process.env.BR && G.P.tier === 0 ? +process.env.BR : (BOT_R() * advPick.length) | 0]();
  if (modal === 'chest') return $('#chestOk').onclick();
  if (modal) return show(null);
  if (((G.time * 60) | 0) % 6 === 0) botMove();
  if (G.call >= 100) castCall();
  update(dt);
  if (!modal && G.queue.length && !G.over && G.clearT === undefined) takeQueued() === 'adv' ? openAdv() : openLevel();
}
/* 한 판. {win, stage, time, lvl, bossT: 막 보스를 쓰러뜨린 초, share: 피해 몫 위 셋, taken} */
function botRun(cid, o = {}) {
  newGame(cid, o);
  const r = {bossT: [], bossMax: []};
  let b0 = null, taken = 0, hp = G.P.hp;
  for (let i = 0; i < 60 * 60 * 40 && !G.over; i++) {
    botStep();
    if (o.draw && i % o.draw === 0) render(), hud();
    if (G.P.hp < hp) taken += hp - G.P.hp;
    hp = G.P.hp;
    if (G.boss && !b0) b0 = {e: G.boss, t: G.time, s: G.stage};
    if (b0 && b0.e.dead) (r.bossT[b0.s] = +(G.time - b0.t).toFixed(1)), (b0 = null);
  }
  const D = G.rs.dmg || {}, tot = Object.values(D).reduce((a, x) => a + x, 0) || 1;
  return {...r, win: meta.best && G.over && G.P.hp > 0, stage: G.stage + 1, time: Math.round(G.time), lvl: G.P.lvl, tier: G.P.tier, evo: [...G.rs.evo], kills: G.kills, taken: Math.round(taken), boss: b0 && !b0.e.dead ? +(b0.e.hp / b0.e.maxHp).toFixed(2) : null, share: Object.entries(D).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => [k, +(v / tot).toFixed(2)])};
}
