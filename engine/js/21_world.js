/* ======================= world helpers ======================= */
const CELL = 24;

const grid = new Map();

function buildGrid() {
  grid.clear();
  for (const e of G.enemies) {
    if (e.dead || e.inv) continue;
    const k = Math.floor(e.x / CELL) * 100003 + Math.floor(e.y / CELL);
    let a = grid.get(k);
    if (!a) {
      a = [];
      grid.set(k, a);
    }
    a.push(e);
  }
}

function near(x, y, r, out) {
  out.length = 0;
  const m = r + 20;
  const x0 = Math.floor((x - m) / CELL),
    x1 = Math.floor((x + m) / CELL),
    y0 = Math.floor((y - m) / CELL),
    y1 = Math.floor((y + m) / CELL);
  for (let cx = x0; cx <= x1; cx++)
    for (let cy = y0; cy <= y1; cy++) {
      const a = grid.get(cx * 100003 + cy);
      if (!a) continue;
      for (const e of a) {
        if (e.dead) continue;
        const dx = e.x - x,
          dy = e.y - y,
          rr = r + e.r;
        if (dx * dx + dy * dy < rr * rr) out.push(e);
      }
    }
  return out;
}

function nearest(x, y, maxD) {
  let best = null,
    bd = maxD * maxD;
  for (const e of G.enemies) {
    if (e.dead || e.inv || e.prop) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}

function inView(e, m = 6) {
  const P = G.P;
  return Math.abs(e.x - P.x) < W / 2 + m && Math.abs(e.y - P.y) < H / 2 + m;
}

function randomEnemy(range) {
  const P = G.P,
    rx = range || W / 2,
    ry = range || H / 2;
  const l = [];
  for (const e of G.enemies) {
    if (!e.dead && !e.inv && !e.prop && Math.abs(e.x - P.x) < rx && Math.abs(e.y - P.y) < ry) l.push(e);
  }
  return l.length ? l[(rand() * l.length) | 0] : null;
}

function shoot(x, y, a, spd, kind, dmg, pierce, life, r = 2, extra) {
  const p = {
    x,
    y,
    vx: Math.cos(a) * spd,
    vy: Math.sin(a) * spd,
    a,
    kind,
    dmg,
    pierce,
    life,
    r,
    hit: new Set(),
    kb: 12,
    src: CUR_SRC
  };
  if (extra) Object.assign(p, extra);
  G.projs.push(p);
  return p;
}

function particle(x, y, c, n = 1, sp = 40, life = 0.4) {
  for (let i = 0; i < n && G.fx.length < CAP.p; i++) {
    const a = vrand() * TAU,
      s = vrnd(sp * 0.3, sp);
    G.fx.push({
      t: 'p',
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      col: c,
      life: vrnd(life * 0.5, life),
      max: life
    });
  }
}

function aoe(x, y, r, dmg, kb) {
  const pv = FE.in;
  FE.in = 'burst';
  for (const e of near(x, y, r, TMP2).slice()) hurt(e, dmg, kb, x, y);
  FE.in = pv;
}

function hurt(e, dmg, kb = 0, fx = 0, fy = 0, noCrit) {
  if (e.dead || e.inv) return;
  const P = G.P;
  let crit = false;
  if (e.prop) {
    kill(e);
    return;
  }
  if (!noCrit && rand() < P.crit) {
    dmg *= P.critDmg;
    crit = true;
  }
  if (e.mark > G.time) dmg *= 1.5;
  dmg = Math.max(1, Math.round(dmg * rnd(0.9, 1.1)));
  if (e.boss && !e.prop) {
    const cap = e.maxHp * bossCap(e),
      kT = 'capT',
      kD = 'capD';
    if (capSaves(e)) {
      e[kD] = Math.max(-(CAP_SAVE - 1) * cap, (e[kD] || 0) - cap * (G.time - (e[kT] ?? G.time)));
      e[kT] = G.time;
    } else if (G.time - (e[kT] ?? -9) >= 1) {
      e[kT] = G.time;
      e[kD] = 0;
    }
    dmg = Math.max(0, Math.min(dmg, Math.floor(cap - e[kD])));
    e[kD] += dmg;
    if (dmg <= 0) {
      e.flash = 0.04;
      return;
    }
  }
  if (!e.boss) G.dpsAcc = (G.dpsAcc || 0) + Math.min(dmg, Math.max(0, e.hp));
  {
    const hs = HSRC || CUR_SRC;
    if (hs && G.rs) {
      const D = G.rs.dmg || (G.rs.dmg = {});
      D[hs] = (D[hs] || 0) + Math.min(dmg, Math.max(0, e.hp));
    }
  }
  e.hp -= dmg;
  e.flash = 0.08;
  if (kb && !e.boss) {
    const dx = e.x - fx,
      dy = e.y - fy,
      d = Math.hypot(dx, dy) || 1,
      m = e.heavy ? 0.25 : e.elite ? 0.15 : 1;
    e.kx += (dx / d) * kb * m;
    e.ky += (dy / d) * kb * m;
  }
  if (!noCrit) {
    if (P.frzCh && !e.boss && rand() < P.frzCh) e.frz = Math.max(e.frz, 0.7);
    if (P.burnCh && rand() < P.burnCh) {
      (e.dotSrc = HSRC || CUR_SRC || e.dotSrc), (e.dot = Math.max(e.dot || 0, 8 * P.might));
      e.dotT = 2.5;
      e.hotT = G.time + 2.6;
    }
  }
  if (meta.set.nums && G.fx.length < CAP.n) {
    const [x, y] = e.boss && bigBoss(e.kind) ? bossNumAt(e) : [e.x + vrnd(-2, 2), mobNumY(e)];
    G.fx.push({
      t: 'num',
      x,
      y,
      v: dmg,
      life: 0.5,
      max: 0.5,
      big: crit || dmg >= 80,
      crit,
      fe: feOn()
    });
  }
  feHit(e, crit, kb, fx, fy, noCrit);
  const now = performance.now();
  if (now - lastHit > 45) {
    if (!feSound(crit, noCrit)) snd(520 + vrand() * 200, 0.03, 'square', 0.015);
    if (!feOn() || FE.in !== 'tick') lastHit = now;
  }
  if (e.hp <= 0 && !e.dead) kill(e);
}

const ITEM_CAP = 300;

function dropItem(k, x, y) {
  const it = {
    k,
    x,
    y
  };
  pushOut(it, G.P.r);
  pushOut(it, G.P.r);
  G.items.push(it);
  if (G.items.length > ITEM_CAP) {
    const i = G.items.findIndex(it => it.k !== 'chest');
    if (i >= 0) G.items.splice(i, 1);
  }
}

function kill(e) {
  if (e.dead) return;
  vfxDebris(e);
  e.dead = true;
  feKill(e);
  if (e.clT > 0) G.P.clingT = 0;
  if (e.w) G.warns = G.warns.filter(w => w !== e.w);
  if (e.prop) {
    G.rs.pots++;
    particle(e.x, e.y, '#b0702e', 8, 50, 0.4);
    snd(300, 0.08, 'square', 0.03);
    const r = rand();
    if (r < 0.35) dropItem('heal', e.x, e.y);
    else if (r < 0.7) {
      for (let i = 0; i < 3; i++) dropItem('coin', e.x + rnd(-4, 4), e.y + rnd(-3, 3));
    } else if (r < 0.82) dropItem('pouch', e.x, e.y);
    else
      G.gems.push({
        x: e.x,
        y: e.y,
        v: 10 + G.stage * 6,
        mag: false
      });
    return;
  }
  G.kills++;
  G.rs.kills++;
  cbKill();
  addCall(e.boss ? (e.mid ? 25 : 40) : e.elite ? 6 : 0.25);
  ruleRun('kill', e);
  if (!EN[e.kind].helper) {
    const sn =
      G.rs.seen[e.kind] ||
      (G.rs.seen[e.kind] = {
        s: 1,
        k: 0
      });
    sn.k++;
  }
  particle(e.x, e.y, EN[e.kind].spark || '#efe6d2', 5, 50, 0.35);
  if (e.vr) {
    G.rs.variants = (G.rs.variants || 0) + 1;
    if (e.vr === 'split') {
      for (let i = 0; i < 2; i++) {
        const c = spawnEnemy(e.kind, e.x + rnd(-6, 6), e.y + rnd(-6, 6), {
          novr: 1
        });
        c.hp = c.maxHp = e.maxHp * 0.35;
        c.sc = (c.sc || 1) * 0.8;
      }
    }
    if (e.vr === 'venom')
      G.ezones.push({
        x: e.x,
        y: e.y,
        r: 14,
        life: 3,
        max: 3,
        dmg: 4 + G.stage * 2,
        col: '#7fe07f'
      });
  }
  if (e.boss) {
    bossDown(e);
    return;
  }
  if (e.elite) {
    G.rs.elites++;
    if (e.rage) G.rs.rageKills = (G.rs.rageKills || 0) + 1;
    dropItem('chest', e.x, e.y);
  }
  if (e.ai === 'split' && !e.novr) {
    for (let i = 0; i < 2; i++) spawnEnemy(EN[e.kind].splitInto || e.kind, e.x + rnd(-6, 6), e.y + rnd(-6, 6), {novr: 1});
  }
  if (e.ai === 'explode') {
    const nb = 6;
    for (let i = 0; i < nb; i++)
      ebul(e.x, e.y, (i / nb) * TAU + rand(), 45, {
        dmg: e.dmg * 0.7,
        col: '#c080ff'
      });
  }
  G.gems.push({
    x: e.x,
    y: e.y,
    v: e.xp,
    mag: false
  });
  const r = rand() / G.P.drop;
  if (r < 0.025) dropItem('coin', e.x + 2, e.y);
  else if (r < 0.031) dropItem('heal', e.x, e.y);
  else if (r < 0.0328) dropItem('pouch', e.x, e.y);
}

function explode(p) {
  aoe(p.x, p.y, p.br, p.dmg, 30);
  G.fx.push({
    t: 'ring',
    x: p.x,
    y: p.y,
    r: 3,
    maxR: p.br,
    col: '#ff9a4a',
    life: 0.25,
    max: 0.25
  });
  particle(p.x, p.y, '#ffb04a', 8, 70, 0.4);
  G.shake = Math.max(G.shake, 1);
  snd(110, 0.12, 'sawtooth', 0.03);
}

function warn(o) {
  G.warns.push(
    Object.assign(
      {
        max: o.t,
        col: '#ff3a2a',
        src: CUR_SRC
      },
      o
    )
  );
}

const OT = 40;

function obstAt(tx, ty) {
  if (G && !curStg().ob) return null;
  if (Math.abs(tx) <= 1 && Math.abs(ty) <= 1) return null;
  const h = hash(tx * 3 + 7, ty * 5 - 11);
  if (h < 0.86) return null;
  const h2 = hash(tx - 91, ty + 33);
  return {
    x: tx * OT + 8 + h2 * 24,
    y: ty * OT + 8 + hash(tx + 5, ty + 9) * 24,
    r: 6 + h2 * 6
  };
}

function pushOut(o, r) {
  const tx = Math.floor(o.x / OT),
    ty = Math.floor(o.y / OT);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const ob = obstAt(tx + i, ty + j);
      if (!ob) continue;
      let dx = o.x - ob.x,
        dy = o.y - ob.y,
        d = Math.hypot(dx, dy);
      if (d < 0.01) {
        dx = 0;
        dy = 0.01;
        d = 0.01;
      }
      const ov = ob.r + r - d;
      if (ov > 0) {
        o.x += (dx / d) * ov;
        o.y += (dy / d) * ov;
      }
    }
}

function spawnPot() {
  const P = G.P,
    a = rand() * TAU,
    d = rnd(70, 130);
  const x = P.x + Math.cos(a) * d,
    y = P.y + Math.sin(a) * d * 0.8;
  G.enemies.push({
    kind: 'pot',
    prop: true,
    x,
    y,
    hp: 1,
    maxHp: 1,
    r: 4,
    spd: 0,
    dmg: 0,
    kx: 0,
    ky: 0,
    hc: {},
    flash: 0,
    slow: 0,
    frz: 0,
    dot: 0,
    dotT: 0,
    dotTick: 0,
    vx: 0,
    bob: 0,
    sc: 1
  });
}

function curStg() {
  return STAGES[G.stage];
}

function stageHpF(s) {
  return 1 + s + HP_MID_K * Math.pow(Math.max(0, s - 2), 2);
}

const HP_MID_K = 0.15,
  CURVE_BEND = 9; // 이 막부터는 적의 피해가 절반 기울기로만 오른다
const curved = k => Math.min(G.stage, CURVE_BEND) * k + Math.max(0, G.stage - CURVE_BEND) * k * 0.5;

function spawnEnemy(id, x, y, opt = {}) {
  const d = EN[id],
    s = G.stage,
    hpm = stageHpF(s) * (1 + (Math.min(G.st, GAME.stageT * 1.5) / GAME.stageT) * 0.6) * G.mods.eHp;
  if (x === undefined) {
    const a = rand() * TAU,
      R0 = Math.hypot(W / 2, H / 2) + 16;
    x = G.P.x + Math.cos(a) * R0;
    y = G.P.y + Math.sin(a) * R0;
  }
  const base =
    d.c === 'n'
      ? d
      : {
          ...ELITE_BASE,
          ...d
        };
  const e = {
    kind: id,
    x,
    y,
    hp: base.hp * hpm,
    maxHp: base.hp * hpm,
    spd: (base.spd || 24) * rnd(0.9, 1.1) * (1 + Math.min(s, CURVE_BEND + 1) * 0.05),
    dmg: (base.dmg || 12) * (1 + Math.min(s, CURVE_BEND) * 0.3 + Math.max(0, s - CURVE_BEND) * 0.15),
    r: base.r || 5,
    xp: Math.ceil((base.xp || 3) * (1 + s * 0.3)),
    heavy: d.heavy,
    ai: d.ai,
    fly: d.fly,
    kx: 0,
    ky: 0,
    flash: 0,
    hc: {},
    slow: 0,
    frz: 0,
    vx: 0,
    bob: rand() * TAU,
    sc: d.sc || 1,
    spr: id,
    dot: 0,
    dotT: 0,
    dotTick: 0
  };
  Object.assign(e, opt);
  G.enemies.push(e);
  if (d.c === 'n' && !d.helper && !e.boss && !e.prop && !opt.novr) maybeVariant(e);
  if (!G.rs.seen[id] && !EN[id].helper)
    G.rs.seen[id] = {
      s: 1,
      k: 0
    };
  return e;
}

function spawnElite() {
  const id = pickEliteId();
  const e = spawnEnemy(id);
  e.elite = true;
  (G.rs.eliteLog || (G.rs.eliteLog = [])).push({
    id,
    st: G.stage,
    t0: G.time,
    t1: null
  });
  e.hp = e.maxHp = e.maxHp * 10;
  e.et = 2;
  toast(
    _t('엘리트 {n} 출현', {
      n: EN[id].n
    }),
    'red'
  );
}

const bdmg = () => 14 + curved(6);

function ebul(x, y, a, sp, extra) {
  G.ebul.push(
    Object.assign(
      {
        own: EBUL_OWN,
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 3,
        life: 5,
        dmg: 8 + curved(3.5)
      },
      extra || {}
    )
  );
}

function ringB(e, n, sp, off = 0, gap) {
  EBUL_OWN = e.elite ? e.kind : null;
  try {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + off;
      if (gap !== undefined && Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < 0.55) continue;
      ebul(e.x, e.y - 6, a, sp);
    }
  } finally {
    EBUL_OWN = null;
  }
}

/* 균형 재기: 엘리트에게 받은 피해를 종류별로 센다(G.rs.eTake) · 나온 때·쓰러진 때(G.rs.eliteLog) */
let EBUL_OWN = null,
  DMG_FROM = null;

function damageFrom(src, dmg) {
  DMG_FROM = src;
  try {
    damagePlayer(dmg);
  } finally {
    DMG_FROM = null;
  }
}

const angTo = (a, b2) => Math.atan2(b2.y - a.y, b2.x - a.x);

function summonRing(c, kind, n, R0 = 26) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    spawnEnemy(kind, c.x + Math.cos(a) * R0, c.y + Math.sin(a) * R0 * 0.8);
  }
}

/* ======================= update ======================= */
function update(dt) {
  const P = G.P;
  G.time += dt;
  G.dtNow = dt;
  if (G.morph) {
    morphTick(dt);
    return;
  }
  if (G.clearT !== undefined) {
    G.clearT -= dt;
    if (G.clearT <= 0) {
      G.clearT = undefined;
      openChest(STAGE_CHEST, stageNext);
      if (modal) return;
    }
  } else if (!G.bossDone) {
    G.st += dt;
  }
  let mx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0),
    my = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if (joy && joy.active) {
    const dx = joy.x - joy.ox,
      dy = joy.y - joy.oy,
      d = Math.hypot(dx, dy);
    if (d > 6) {
      mx = dx / Math.max(d, 30);
      my = dy / Math.max(d, 30);
    }
  }
  const ml = Math.hypot(mx, my);
  if (ml > 1) {
    mx /= ml;
    my /= ml;
  }
  P.moving = ml > 0.05;
  const face0 = P.face;
  P.turnT = Math.max(0, (P.turnT || 0) - dt);
  P.hitT = Math.max(0, (P.hitT || 0) - dt);
  P.hopT = Math.max(0, (P.hopT || 0) - dt);
  hmTick(dt);
  if (P.moving) {
    P.dirx = mx / (ml || 1);
    P.diry = my / (ml || 1);
    if (Math.abs(mx) > 0.1) P.face = mx > 0 ? 1 : -1;
  }
  if (P.face !== face0 && face0 !== undefined && meta.set.shake) P.turnT = 0.15;
  // 방향 바꾸면 잠깐 앞으로 기욺
  P.slowT -= dt;
  P.clingT = Math.max(0, (P.clingT || 0) - dt);
  const sp = 62 * P.spd * (P.slowT > 0 ? 0.6 : 1) * (P.clingT > 0 ? 0.65 : 1) * (1 + 0.05 * cbTier());
  P.x += mx * sp * dt;
  P.y += my * sp * dt;
  P.fast = !!(meta.set.shake && P.moving && sp >= 62 * 1.4);
  if (P.fast) {
    P.trailT = (P.trailT || 0) - dt;
    if (P.trailT <= 0) {
      P.trailT = 0.05;
      (P.trail || (P.trail = [])).unshift([P.x, P.y]);
      if (P.trail.length > 3) P.trail.pop();
    }
  } else if (P.trail) P.trail.length = 0;
  if (G.pull && G.pull.src && !G.pull.src.dead) {
    const s = G.pull.src,
      dx = s.x - P.x,
      dy = s.y - P.y,
      d = Math.hypot(dx, dy) || 1;
    if (d > 14) {
      P.x += (dx / d) * G.pull.spd * dt;
      P.y += (dy / d) * G.pull.spd * dt;
    }
  }
  if (G.wind) {
    G.wind.t -= dt;
    P.x += G.wind.x * dt;
    P.y += G.wind.y * dt;
    if (G.wind.t <= 0) G.wind = null;
  }
  pushOut(P, P.r);
  G.dark = Math.max(0, G.dark - dt);
  P.iframe -= dt;
  if (P.hp < P.maxHp) heal(P.regen * dt);
  updDps(dt);
  updCombo(dt);
  updUlt(dt);

  if (!G.bossDone) {
    if (G.st >= GAME.midT && !G.midDone) {
      G.midDone = true;
      spawnBoss(curStg().mid, true);
    }
    if (G.st >= GAME.stageT && !G.boss) {
      if (G.midDone && !G.mid) spawnBoss(curStg().boss, false);
      else if (!G.gateMsg) {
        G.gateMsg = true;
        toast(_t('중간 보스를 쓰러뜨려야 {stage} 보스가 나타난다'), 'red');
      }
    }
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      G.spawnT = 0.25;
      const target = Math.min(CAP.e, (12 + Math.min(G.st, GAME.stageT) * 0.8 + G.stage * 20) * (G.boss ? 0.45 : 1));
      const alive = G.enemies.length;
      const s = curStg(),
        list = G.st > GAME.stageT * 0.375 ? s.early.concat(s.late) : s.early;
      let n = Math.min(8, Math.ceil((target - alive) * 0.3));
      for (let i = 0; i < n; i++) {
        const id = list[(rand() * list.length) | 0];
        if (EN[id].ai === 'swarm') {
          const a = rand() * TAU,
            R0 = Math.hypot(W / 2, H / 2) + 16,
            x = P.x + Math.cos(a) * R0,
            y = P.y + Math.sin(a) * R0;
          for (let j = 0; j < 3; j++) spawnEnemy(id, x + rnd(-8, 8), y + rnd(-8, 8));
          i += 2;
        } else spawnEnemy(id);
      }
    }
    G.eliteT -= dt * G.mods.elite;
    if (G.eliteT <= 0 && !G.boss && (G.mods.eliteWithMid || !G.mid)) {
      G.eliteT = eliteGap(45);
      spawnElite();
    }
    if (!G.swarmDone && G.st > GAME.stageT * 0.75) {
      G.swarmDone = true;
      const s = curStg();
      toast(_t('{foe} 떼가 몰려온다'), 'red');
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * TAU;
        spawnEnemy(s.early[i % s.early.length], P.x + Math.cos(a) * (W * 0.55), P.y + Math.sin(a) * (H * 0.6));
      }
    }
    G.potT -= dt;
    if (G.potT <= 0) {
      G.potT = 7;
      if (G.enemies.filter(e => e.prop).length < 6) spawnPot();
    }
  }
  buildGrid();
  laterTick(dt);
  const tmM = P.might,
    hmUsed = [],
    hmSoon = [];
  try {
    for (const w of G.weapons) {
      const d = WD[w.id];
      CUR_SRC = w.id;
      const p0 = G.projs.length,
        z0 = G.zones.length,
        f0 = G.fx.length,
        t0 = w.t;
      runW(w, dt, P);
      postW(w, dt, P, p0, z0, f0);
      hmSee(w, t0, hmUsed, hmSoon);
    }
    CUR_SRC = null;
  } finally {
    P.might = tmM;
  }
  hmPick(hmUsed, hmSoon);
  CUR_SRC = null;
  HSRC = null;
  updProjs(dt, P);
  for (const z of G.zones) {
    z.life -= dt;
    z.tt -= dt;
    if (z.follow) {
      z.x = P.x;
      z.y = P.y;
    }
    if (z.tt <= 0) {
      z.tt = z.tick;
      HSRC = z.src || null;
      for (const e of near(z.x, z.y, z.r, TMP).slice()) {
        if (z.dmg > 0) feTick(() => hurt(e, z.dmg, 0, 0, 0, true));
        if (z.slow) e.slow = 0.45;
        if (z.hold && !e.boss) e.frz = Math.max(e.frz, 0.35);
        if (z.vtx && !e.boss) {
          const dx = z.x - e.x,
            dy = z.y - e.y,
            d = Math.hypot(dx, dy) || 1;
          if (d > 4) {
            e.kx += (dx / d) * 70 * (z.vtxK || 1);
            e.ky += (dy / d) * 70;
          }
        }
      }
      HSRC = null;
    }
    if (z.heal && (P.x - z.x) ** 2 + (P.y - z.y) ** 2 < z.r * z.r) heal(z.heal * dt);
  }
  G.zones = G.zones.filter(z => z.life > 0);
  for (const z of G.ezones) {
    z.life -= dt;
    if (z.go) z.go(z);
    const inZ = (P.x - z.x) ** 2 + (P.y - z.y) ** 2 < z.r * z.r;
    if (z.slow) {
      if (inZ) P.slowT = Math.max(P.slowT || 0, 0.2);
      continue;
    }
    if (inZ && P.iframe <= 0) damageFrom(z.owner && z.owner.elite ? z.owner.kind : null, z.dmg);
  }
  G.ezones = G.ezones.filter(z => z.life > 0);
  for (const w of G.warns) {
    w.t -= dt;
    if (w.t <= 0) resolveWarn(w);
  }
  G.warns = G.warns.filter(w => w.t > 0);
  updEnemies(dt, P);
  for (const q of G.ebul) {
    if (q.hom) {
      const ta = Math.atan2(P.y - q.y, P.x - q.x),
        ca = Math.atan2(q.vy, q.vx);
      let da = Math.atan2(Math.sin(ta - ca), Math.cos(ta - ca));
      const na = ca + clamp(da, -1.6 * dt, 1.6 * dt),
        s = Math.hypot(q.vx, q.vy);
      q.vx = Math.cos(na) * s;
      q.vy = Math.sin(na) * s;
    }
    if (q.path) q.path(q, dt, P);
    if (q.emit && (q.et -= dt) <= 0) {
      q.et += q.ev;
      q.emit(q);
    }
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.life -= dt;
    if (q.life > 0 && !q.ghost) {
      const dd = (q.x - P.x) ** 2 + (q.y - P.y + 3) ** 2,
        hr = q.r + P.r - 1;
      if (dd < hr * hr) {
        q.hz = 1;
        if (P.iframe <= 0) {
          damageFrom(q.own, q.dmg);
          q.life = 0;
        }
      } else if (dd < (hr + 7) ** 2) q.nr = 1;
      else if (q.nr && !q.gz && !q.hz) {
        q.gz = 1;
        graze(q);
      }
    }
  }
  G.ebul = G.ebul.filter(q => q.life > 0);
  if (G.bits.length) G.bits = G.bits.filter(f => G.time - f.t0 < f.life);
  const mg = P.magnet;
  for (const g of G.gems) {
    const dx = P.x - g.x,
      dy = P.y - g.y,
      d = Math.hypot(dx, dy) || 1;
    if (d < mg) g.mag = true;
    if (g.mag) {
      const s = Math.max(160, d * 3);
      g.x += (dx / d) * s * dt;
      g.y += (dy / d) * s * dt;
    }
    if (d < 6) {
      gainXp(g.v);
      g.dead = true;
    }
  }
  G.gems = G.gems.filter(g => !g.dead);
  if (G.gems.length > 360) {
    const old = G.gems.splice(0, 120);
    const v = old.reduce((s, g) => s + g.v, 0);
    G.gems.push({
      x: old[0].x,
      y: old[0].y,
      v,
      mag: false
    });
  }
  for (const it of G.items) {
    const dx = P.x - it.x,
      dy = P.y - it.y,
      d = Math.hypot(dx, dy) || 1;
    if (it.k === 'coin' && d < mg) {
      it.x += (dx / d) * 150 * dt;
      it.y += (dy / d) * 150 * dt;
    }
    if (d < 8) {
      it.dead = true;
      if (it.k === 'coin') {
        G.coins += Math.round((1 + P.coinPlus) * G.mods.coin);
        snd(1200, 0.06, 'triangle', 0.03);
      } else if (it.k === 'heal') {
        heal(30 * P.foodM);
        G.rs.heals++;
        particle(P.x, P.y, '#7fe0a0', 8, 40);
        snd(660, 0.1, 'triangle');
      } else if (it.k === 'pouch') {
        for (const g of G.gems) g.mag = true;
        snd(880, 0.2, 'triangle');
        toast(_t('{pouch}: 구슬을 모두 끌어온다'));
      } else if (it.k === 'chest') {
        openChest(1);
      }
    }
  }
  G.items = G.items.filter(i => !i.dead);
  for (const f of G.fx) {
    f.life -= dt;
    HSRC = f.src || null;
    if (f.t === 'p') {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.9;
      f.vy *= 0.9;
    } else if (f.t === 'num') {
      f.y -= 18 * dt;
    } else if (f.t === 'glyph') {
      f.h -= (f.big ? 200 : 240) * dt;
      if (f.h <= 0) {
        aoe(f.x, f.y, f.r, f.dmg, 20);
        particle(f.x, f.y, '#efe6d2', 6, 60, 0.3);
        f.life = 0;
      }
    } else if (f.t === 'wave') {
      f.r += 200 * dt;
      if (f.r > 0)
        for (const e of near(f.x, f.y, f.r + 4, TMP).slice()) {
          if (f.hit.has(e)) continue;
          const dd = Math.hypot(e.x - f.x, e.y - f.y);
          if (dd > f.r - 10) {
            f.hit.add(e);
            hurt(e, f.dmg, f.kb || 120, f.x, f.y);
            if (f.frz && !e.boss) e.frz = Math.max(e.frz, 1);
            if (f.slow) e.slow = Math.max(e.slow, 1.2);
          }
        }
      if (f.r >= f.maxR) f.life = 0;
    }
  }
  HSRC = null;
  G.fx = G.fx.filter(f => f.life > 0);
  if (G.flash) {
    G.flash.t -= dt;
    if (G.flash.t <= 0) G.flash = null;
  }
  G.shake = Math.max(0, G.shake - dt * 20);
  ruleRun('tick', dt);
}

function resolveWarn(w) {
  const P = G.P;
  if (w.friendly) {
    HSRC = w.src || null;
    aoe(w.x, w.y, w.r, w.dmg, 60);
    if (w.on) w.on(w);
    HSRC = null;
    G.fx.push({
      t: 'ring',
      x: w.x,
      y: w.y,
      r: 4,
      maxR: w.r,
      col: w.col,
      life: 0.3,
      max: 0.3
    });
    particle(w.x, w.y, w.col, 12, 80, 0.5);
    G.shake = Math.max(G.shake, 2);
    snd(90, 0.2, 'sawtooth', 0.04);
    return;
  }
  let hit = false;
  if (w.kind === 'line')
    hit = segDist(P.x, P.y - 3, w.x, w.y, w.x + Math.cos(w.a) * w.len, w.y + Math.sin(w.a) * w.len) < w.w / 2 + P.r;
  else if (w.kind === 'arc') hit = arcHit(w, P.x, P.y, P.r);
  else hit = (P.x - w.x) ** 2 + (P.y - w.y) ** 2 < (w.r + P.r) ** 2;
  if (w.dmg && hit && P.iframe <= 0) {
    if (w.onHit) w.onHit(w);
    if (w.own) damageFrom(w.own, w.dmg);
    else damagePlayer(w.dmg);
  }
  if (w.kind === 'arc') {
    if (w.on2) w.on2(w);
    bBit({
      m: 'burst',
      w,
      life: 0.3
    });
    G.shake = Math.max(G.shake, 3);
    return;
  }
  if (!w.leap) pushScar(w);
  if (w.on2) w.on2(w);
  if (w.kind !== 'line') {
    G.fx.push({
      t: 'ring',
      x: w.x,
      y: w.y,
      r: 3,
      maxR: w.r,
      col: w.col,
      life: 0.25,
      max: 0.25
    });
    particle(w.x, w.y, w.col, 6, 60, 0.35);
  } else if (w.dmg)
    G.fx.push({
      t: 'beam',
      x: w.x,
      y: w.y,
      a: w.a,
      len: w.len,
      w: w.w,
      col: w.col,
      life: 0.2,
      max: 0.2
    });
  if (w.fx === 'bolt')
    G.fx.push({
      t: 'bolt',
      x: w.x,
      y: w.y,
      life: 0.15,
      max: 0.15,
      seed: vrand() * 99
    });
  if (w.fx === 'gold' && rand() < 0.25) dropItem('coin', w.x, w.y);
  if (w.fx === 'slam') G.shake = Math.max(G.shake, 3);
}

function updProjs(dt, P) {
  for (const p of G.projs) {
    if (p.dead) continue;
    p.life -= dt;
    HSRC = p.src || null;
    if (p.hm) steer(p, dt);
    if (p.home) {
      // 쫓아가는 탄: home = 몸을 트는 빠르기, homeMax = 가장 빠를 때
      if (p.tg && !p.tg.dead) {
        const ta = Math.atan2(p.tg.y - p.y, p.tg.x - p.x);
        p.a += Math.atan2(Math.sin(ta - p.a), Math.cos(ta - p.a)) * Math.min(1, p.home * dt);
      } else if (rand() < 0.1) p.tg = randomEnemy();
      const s = Math.min(p.homeMax || 260, Math.hypot(p.vx, p.vy) + 160 * dt);
      p.vx = Math.cos(p.a) * s;
      p.vy = Math.sin(p.a) * s;
    } else if (p.back) {
      // 갔다가 돌아오는 탄: back = 처음 빠르기
      p.tt = p.tt || 0;
      p.tt += dt;
      const s = p.back - p.back * 1.4 * p.tt;
      if (s < 0 && !p.ret) {
        p.ret = true;
        p.hit.clear();
      }
      if (p.ret) {
        const dx = P.x - p.x,
          dy = P.y - p.y,
          d = Math.hypot(dx, dy) || 1,
          v = Math.min(260, -s + 40);
        p.vx = (dx / d) * v;
        p.vy = (dy / d) * v;
        if (d < 6) {
          p.dead = true;
          continue;
        }
      } else {
        p.vx = Math.cos(p.a) * s;
        p.vy = Math.sin(p.a) * s;
      }
      p.spin = (p.spin || 0) + dt * 14;
    } else if (p.wall) {
      // 화면 가장자리에서 튕기는 탄
      p.clr = (p.clr || 0) - dt;
      if (p.clr <= 0) {
        p.clr = 0.45;
        p.hit.clear();
      }
      p.spin = (p.spin || 0) + dt * 16;
      if ((p.x < P.x - W / 2 + 4 && p.vx < 0) || (p.x > P.x + W / 2 - 4 && p.vx > 0)) p.vx *= -1;
      if ((p.y < P.y - H / 2 + 4 && p.vy < 0) || (p.y > P.y + H / 2 - 4 && p.vy > 0)) p.vy *= -1;
    } else if (p.spinV) {
      p.spin = (p.spin || 0) + dt * p.spinV;
    } else if (p.wave) {
      p.ph = (p.ph || 0) + dt * 9; // 물결치며 나아가는 탄
      const w = Math.cos(p.ph) * p.wave * dt;
      p.x += -Math.sin(p.a) * w;
      p.y += Math.cos(p.a) * w;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) {
      if (p.br) explode(p); // br = 터지는 반지름
      p.dead = true;
      continue;
    }
    for (const e of near(p.x, p.y, p.r, TMP)) {
      if (p.hit.has(e)) continue;
      if (p.br) {
        explode(p);
        p.dead = true;
        break;
      }
      p.hit.add(e);
      hurt(e, p.dmg, p.kb, p.x - p.vx * 0.05, p.y - p.vy * 0.05);
      if (p.dot) {
        (e.dotSrc = HSRC || CUR_SRC || e.dotSrc), (e.dot = Math.max(e.dot || 0, p.dot));
        e.dotT = p.dotT;
        e.dotSrc = p.src;
        if (p.drain) e.drain = p.drain;
      }
      if (p.bst) {
        aoe(p.x, p.y, 14 * G.P.area, p.dmg * 0.5, 10);
        if (rand() < 0.4) particle(p.x, p.y, '#ffb060', 3, 40, 0.25);
      }
      if (p.heal) {
        P.healAcc++;
        if (P.healAcc >= 12) {
          P.healAcc = 0;
          heal(1);
        }
      }
      if (p.bounces !== undefined) {
        if (p.boom) aoe(p.x, p.y, p.boom, p.dmg * 0.6, 20);
        let nx = null;
        if (p.bounces-- > 0) {
          let bd = 90 * 90;
          for (const o of G.enemies) {
            if (o.dead || o.prop || p.hit.has(o)) continue;
            const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
            if (d < bd) {
              bd = d;
              nx = o;
            }
          }
        }
        if (nx) {
          const a = Math.atan2(nx.y - p.y, nx.x - p.x),
            s = Math.hypot(p.vx, p.vy);
          p.vx = Math.cos(a) * s;
          p.vy = Math.sin(a) * s;
          p.life = Math.max(p.life, 0.6);
        } else p.dead = true;
        break;
      }
      if (--p.pierce <= 0) {
        if (p.bnc > 0 && retarget(p)) {
          p.bnc--;
          p.pierce = 1;
          break;
        }
        p.dead = true;
        break;
      }
    }
  }
  HSRC = null;
  G.projs = G.projs.filter(p => !p.dead);
}

function updEnemies(dt, P) {
  const farX = W / 2 + 60,
    farY = H / 2 + 60;
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (e.prop) {
      if (Math.abs(e.x - P.x) > W || Math.abs(e.y - P.y) > H) e.dead = true;
      continue;
    }
    e.flash -= dt;
    e.slow -= dt;
    e.frz -= dt;
    e.bob += dt * 6;
    if (e.dotT > 0) {
      e.dotT -= dt;
      e.dotTick -= dt;
      if (e.dotTick <= 0) {
        e.dotTick = 0.4;
        const d = e.dot * 0.4;
        if (e.drain) heal(d * e.drain * 0.15);
        HSRC = e.dotSrc || null;
        feTick(() => hurt(e, d, 0, 0, 0, true));
        HSRC = null;
        if (rand() < 0.5) particle(e.x, e.y - 4, e.drain ? '#ff5a5a' : '#b07fd0', 1, 15);
        if (e.dead) continue;
      }
    } else e.dot = 0;
    let mv = 1;
    if (e.boss) {
      CUR_SRC = 'boss';
      bossAI(e, dt);
      CUR_SRC = null;
      if (e.dead) continue;
      mv = e.dazeT > G.time ? 0 : e.act ? BSK[e.act].mv : 1;
      if (e.hidden) continue;
    }
    const dx = P.x - e.x,
      dy = P.y - e.y,
      d = Math.hypot(dx, dy) || 1;
    let spd = e.spd * (e.slow > 0 ? 0.5 : 1) * mv;
    if (e.frz > 0) spd = 0;
    let vx = (dx / d) * spd,
      vy = (dy / d) * spd;
    if (spd > 0)
      switch (e.ai) {
        case 'zig': {
          const s = Math.sin(e.bob * 0.8) * 0.8;
          vx += (-dy / d) * spd * s;
          vy += (dx / d) * spd * s;
          break;
        }
        case 'charge':
          if (e.ct === undefined) e.ct = rnd(1, 3);
          e.ct -= dt;
          if (e.cs === 'wind') {
            vx = vy = 0;
            if (e.ct <= 0) {
              e.cs = 'dash';
              e.ct = 0.4;
            }
          } else if (e.cs === 'dash') {
            vx = e.cdx * spd * 3.2;
            vy = e.cdy * spd * 3.2;
            if (e.ct <= 0) {
              e.cs = null;
              e.ct = rnd(2.5, 4);
            }
          } else if (e.ct <= 0 && d < 130) {
            e.cs = 'wind';
            e.ct = 0.45;
            e.cdx = dx / d;
            e.cdy = dy / d;
          }
          break;
        case 'shoot':
          if (d < 70) {
            vx *= -0.6;
            vy *= -0.6;
          }
          if (e.ct === undefined) e.ct = rnd(1, 2.6);
          e.ct -= dt;
          if (e.ct <= 0 && d < 170) {
            e.ct = 2.8;
            ebul(e.x, e.y - 4, Math.atan2(dy, dx), 70, {
              dmg: e.dmg * 0.8,
              r: 2.5,
              col: EN[e.kind].bullet || '#ffb0d8'
            });
          }
          break;
        case 'leap':
          if (e.ct === undefined) e.ct = rand();
          e.ct -= dt;
          if (e.ct <= 0) e.ct = 1.1;
          if (e.ct > 0.35) {
            vx *= 0.15;
            vy *= 0.15;
          } else {
            vx *= 2.6;
            vy *= 2.6;
          }
          break;
      }
    if (e.elite && e.invT > 0) {
      e.invT -= dt;
      if (e.invT <= 0) {
        e.inv = false;
        if (e.eact === 'rise') e.eact = null;
      }
    }
    if (e.elite) {
      const ai = EN[e.kind].act;
      if (ai) {
        if (e.frz > 0) {
          if (e.clT > 0) {
            e.clT = 0;
            e.eact = null;
            P.clingT = 0;
            e.cd = 6;
          }
        } else {
          const r = ai(e, dt, P, vx, vy);
          if (e.dead) continue;
          eliteRage(e, dt, P);
          if (r) {
            vx = r[0];
            vy = r[1];
          }
        }
      } else {
        e.et -= dt;
        if (e.et <= 0) {
          e.et = 3.5;
          ringB(e, 8, 55, rand());
        }
        eliteRage(e, dt, P);
      }
    }
    e.vx = vx;
    e.x += (vx + e.kx) * dt;
    e.y += (vy + e.ky) * dt;
    const kd = Math.max(0, 1 - 9 * dt);
    e.kx *= kd;
    e.ky *= kd;
    if (e.boss && e.segs) {
      let px = e.x,
        py = e.y;
      for (const s of e.segs) {
        const sx = px - s.x,
          sy = py - s.y,
          sd = Math.hypot(sx, sy);
        if (sd > 7) {
          s.x += (sx / sd) * (sd - 7);
          s.y += (sy / sd) * (sd - 7);
        }
        px = s.x;
        py = s.y;
      }
    }
    if (!e.boss) {
      for (const o of near(e.x, e.y, e.r, TMP)) {
        if (o === e || o.boss || o.prop) continue;
        const ox = e.x - o.x,
          oy = e.y - o.y,
          od = Math.hypot(ox, oy) || 0.01,
          ov = e.r + o.r - od;
        if (ov > 0) {
          const push = (ov * 0.35) / od;
          e.x += ox * push;
          e.y += oy * push;
        }
      }
      if (!e.fly) pushOut(e, e.r);
    }
    if (d < e.r + P.r && P.iframe <= 0 && e.frz <= 0 && !e.inv && !(e.clT > 0) && !(e.prepT > 0) && !(e.hop > 0)) {
      damageFrom(e.elite ? e.kind : e.ek || null, e.dmg);
      if (e.vr === 'hex') P.slowT = 1.5;
    }
    if (!e.boss && (Math.abs(e.x - P.x) > farX + 40 || Math.abs(e.y - P.y) > farY + 40)) {
      const a = Math.atan2(P.diry, P.dirx) + rnd(-1, 1),
        R0 = Math.hypot(W / 2, H / 2) + 12;
      e.x = P.x + Math.cos(a) * R0;
      e.y = P.y + Math.sin(a) * R0;
    }
    if (e.boss && !e.act && (Math.abs(e.x - P.x) > W || Math.abs(e.y - P.y) > H)) {
      const a = rand() * TAU;
      e.x = P.x + Math.cos(a) * W * 0.6;
      e.y = P.y + Math.sin(a) * H * 0.6;
    }
  }
  G.enemies = G.enemies.filter(e => !e.dead);
}

function damagePlayer(dmg) {
  const P = G.P;
  if (G.over) return;
  dmg = ruleHit(dmg);
  if (!(dmg > 0)) {
    P.iframe = 0.3; // 규칙이 막아 냈다
    return;
  }
  const d = Math.max(1, Math.round((dmg - P.armor) * G.mods.dmgIn * (1 - P.dmgRed)));
  P.hp -= d;
  if (DMG_FROM && G.rs) {
    const T = G.rs.eTake || (G.rs.eTake = {});
    T[DMG_FROM] = (T[DMG_FROM] || 0) + d;
  }
  P.iframe = 0.4 + P.iframeB;
  addCall(2);
  P.hitT = 0.18;
  if (meta.set.shake) G.shake = 2;
  snd(160, 0.08, 'sawtooth', 0.04);
  if (P.hp <= 0) {
    if (P.revive > 0) {
      P.revive--;
      P.hp = P.maxHp * 0.5;
      P.iframe = 2;
      toast(_t('다시 일어섰다'), 'big');
      for (const e of G.enemies)
        if (!e.boss) {
          const a = Math.atan2(e.y - P.y, e.x - P.x);
          e.kx += Math.cos(a) * 300;
          e.ky += Math.sin(a) * 300;
        }
      G.ebul.length = 0;
      bossHold();
      G.bits.length = 0;
      G.warns = G.warns.filter(w => w.friendly);
      return;
    }
    endGame(false);
  }
}

function gainXp(v) {
  const P = G.P;
  P.xp += v * P.xpGain * (1 + 0.1 * cbTier());
  snd(900 + vrand() * 300, 0.03, 'triangle', 0.012);
  while (P.xp >= P.next) {
    P.xp -= P.next;
    P.lvl++;
    P.hopT = HOP_T;
    P.next = xpNeed(P.lvl);
    G.rs.maxLevel = Math.max(G.rs.maxLevel, P.lvl);
    G.queue.push(
      GAME.tierLv.includes(P.lvl) && P.tier < tierMax(G.cid, P.branch) ? 'adv' : 'lvl'
    );
  }
}

function pulseRing(x, y, R0, dmg, c, kb = 40) {
  aoe(x, y, R0, dmg, kb);
  G.fx.push({
    t: 'ring',
    x,
    y,
    r: 4,
    maxR: R0,
    col: c,
    life: 0.35,
    max: 0.35
  });
}

function beam(x, y, a, len, wid, dmg, c) {
  const ex = x + Math.cos(a) * len,
    ey = y + Math.sin(a) * len;
  for (const e of G.enemies.slice()) {
    if (e.dead || e.inv) continue;
    if (segDist(e.x, e.y, x, y, ex, ey) < wid / 2 + e.r) hurt(e, dmg, 30, x, y);
  }
  G.fx.push({
    t: 'beam',
    x,
    y,
    a,
    len,
    w: wid,
    col: c,
    life: 0.3,
    max: 0.3
  });
}

function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1,
    dy = y2 - y1,
    l = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / l;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}
