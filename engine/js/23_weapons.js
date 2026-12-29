const START_TIER_B = 0.12,
  LB_STEP = 0.05;

/* 다 큰 뒤의 성장: 진화 무기는 진화 Lv 1~5(ev2), 직업 기술은 숙련 1~3(mas).
   힘은 한계 돌파처럼 실행 순간에만 붙였다 되돌린다 */
const EV2_MAX = 5,
  MAS_MAX = 3,
  EV2_STEP = 0.1,
  // 진화 Lv마다 피해 +10%
  MAS_STEP = 0.1; // 숙련마다 피해 +10%

function ev2CdMul(w) {
  const e = w.ev2 || 0,
    m = w.mas || 0;
  return (e >= 3 ? 0.95 : 1) * (e >= 5 ? 0.95 : 1) * (m >= 3 ? 0.9 : 1);
}

function runW(w, dt, P) {
  const d = WD[w.id],
    lb = w.lb || 0,
    gz = G.grazeT > 0,
    sb = w.id === CHARS[G.cid].start && G.P.tier ? 1 + START_TIER_B * Math.min(5, G.P.tier) : 1;
  const e2 = w.ev2 || 0,
    ms = w.mas || 0;
  if (!lb && !gz && sb === 1 && !e2 && !ms) {
    d.upd(w, dt, P);
    return;
  }
  const m = P.might,
    a = P.area,
    c = P.cd,
    am = P.amount,
    du = P.dur,
    ps = P.pspd;
  P.might *= sb * (1 + LB_STEP * lb) * (1 + EV2_STEP * e2) * (1 + MAS_STEP * ms);
  P.cd *= ev2CdMul(w);
  P.area *= (1 + 0.1 * Math.floor(lb / 5));
  if (gz) P.cd *= 0.85;
  try {
    d.upd(w, dt, P);
  } finally {
    P.might = m;
    P.area = a;
    P.cd = c;
    P.amount = am;
    P.dur = du;
    P.pspd = ps;
  }
}

/* t초 뒤에 할 일 */
function qpush(o) {
  o.src = CUR_SRC;
  G.later.push(o);
}
function laterTick(dt) {
  for (const o of G.later) {
    o.t -= dt;
    if (o.t > 0) continue;
    CUR_SRC = o.src;
    o.f();
    CUR_SRC = null;
  }
  G.later = G.later.filter(o => o.t > 0);
}

function zone(o) {
  G.zones.push(
    Object.assign(
      {
        tt: 0,
        tick: 0.35,
        heal: 0,
        max: o.life,
        src: CUR_SRC
      },
      o
    )
  );
}

function volley(n, dmg, pierce, kind = 'line', spd = 250, extra) {
  const P = G.P,
    o = rand();
  for (let i = 0; i < n; i++) shoot(P.x, P.y, ((i + o) / n) * TAU, spd, kind, dmg, pierce, 0.8, 2, extra);
}

function heal(v) {
  const P = G.P;
  P.hp = Math.min(P.maxHp, P.hp + v * P.healM);
}

function bolt(x, y, r, dmg) {
  aoe(x, y, r, dmg, 10);
  G.fx.push({
    t: 'bolt',
    x,
    y,
    life: 0.18,
    max: 0.18,
    seed: vrand() * 99
  });
}

const L5 = (w, a) => a[w.lv - 1];

/* 가진 무기의 보이는 이름: 진화면 evoName, 레벨마다 이름이 다른 무기(lvName)는 그 레벨 이름, 아니면 name */
function wName(w, lv) {
  const d = WD[w.id];
  if (!d) return '';
  if (w.evo && lv == null) return d.evoName || d.name;
  if (!d.lvName) return d.name;
  const l = Math.max(1, Math.min(d.lvName.length, (lv == null ? w.lv : lv) || 1));
  return d.lvName[l - 1];
}


function tagNew(f0, src) {
  for (let i = f0; i < G.fx.length; i++) if (!G.fx[i].src) G.fx[i].src = src;
}

/* 무기가 방금 만든 효과에 임자를 적는다(피해 몫을 세려고) */
function postW(w, dt, P, p0, z0, f0) {
  tagNew(f0, w.id);
}

/* 필살기: 정한 레벨(기본 15)부터 cd초(기본 24)마다 저절로 나간다 */
function updUlt(dt) {
  const u = ULT[G.cid];
  if (!u || G.P.lvl < u.lv) return;
  if (!G.ult) {
    G.ult = {t: 3};
    toast(_t('{n:을} 익혔다', {n: u.n}), 'big');
  }
  G.ult.t -= dt;
  if (G.ult.t > 0 || G.clearT !== undefined || G.bossDone) return;
  G.ult.t = u.cd;
  castUlt();
}
function castUlt() {
  const u = ULT[G.cid],
    pv = CUR_SRC;
  CUR_SRC = 'ult';
  toastUlt(className(), u.n);
  if (HM_ULT[G.cid]) heroMotion('ult', 'up', HM_ULT[G.cid], 0.8);
  flash('255,230,160', 0.25);
  snd(220, 0.5, 'sawtooth', 0.05);
  u.f(G.P, (60 + 45 * G.stage) * G.P.might);
  CUR_SRC = pv;
}

function slash(x, y, a, rng, dmg, half, delay, c) {
  G.fx.push({t: 'slash', x, y, a, r: rng, life: 0.18 + delay, max: 0.18, delay, half, col: c, fe: feOn() ? (FE.swing = -FE.swing) : 0});
  const pv = FE.in;
  FE.in = 'cut';
  for (const e of near(x, y, rng, TMP2).slice()) {
    let da = Math.atan2(e.y - y, e.x - x) - a;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) < half + 0.2) hurt(e, dmg, 40, x, y);
  }
  FE.in = pv;
  snd(320, 0.05, 'triangle', 0.03);
}

/* 튕긴 탄이 다음 적을 찾는다 */
function retarget(p) {
  let nx = null,
    bd = 100 * 100;
  for (const o of G.enemies) {
    if (o.dead || o.prop || o.inv || p.hit.has(o)) continue;
    const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
    if (d < bd) {
      bd = d;
      nx = o;
    }
  }
  if (!nx) return false;
  const a = Math.atan2(nx.y - p.y, nx.x - p.x),
    s = Math.max(120, Math.hypot(p.vx, p.vy));
  p.vx = Math.cos(a) * s;
  p.vy = Math.sin(a) * s;
  p.a = a;
  p.life = Math.max(p.life, 0.6);
  return true;
}

function steer(p, dt) {
  if (p.ret) return;
  const t = nearest(p.x, p.y, 130);
  if (!t) return;
  const ta = Math.atan2(t.y - p.y, t.x - p.x),
    ca = Math.atan2(p.vy, p.vx);
  const da = Math.atan2(Math.sin(ta - ca), Math.cos(ta - ca)),
    na = ca + clamp(da, -4 * dt, 4 * dt),
    s = Math.hypot(p.vx, p.vy);
  p.vx = Math.cos(na) * s;
  p.vy = Math.sin(na) * s;
}
