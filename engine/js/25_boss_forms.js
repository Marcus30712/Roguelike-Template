/* ======================= 보스의 변신 =======================
   막 보스는 체력 70%와 40%에서, 중간 보스는 50%에서 모습이 바뀐다. 그동안(1.5초 · 1.1초) 모두 멈춘다.
   defFoe의 forms = [{name, col, drop 빠지는 기술, add 새 기술, ult 필살기, say 한마디, hint 피하는 법}, …]. 막 보스는 0~2개, 중간 보스는 0~1개.
   체력·피해·맞는 자리·빠르기는 바뀌지 않는다 */
const PHASE_AT = [0.7, 0.4],
  PHASE_CAP = [0.06, 0.04, 0.03],
  // 단계마다 1초에 깎일 수 있는 최대 체력
  CAP_SAVE = 3,
  //                  안 쓴 몫을 몇 초까지 모아 두는가. 1초마다 셈을 새로 하면 가끔 크게 때리는 무기의 한 방이 잘려 1막 보스전이 1.6배 길어졌다
  MORPH_T = 1.5,
  MID_AT = 0.5,
  MORPH_MID = 1.1,
  SAY_T = 2.6;

// 새 모습이 하는 말이 떠 있는 시간
/* 모습을 바꾸는 체력과 그때의 표 [[체력, 표], …] */
const formsOf = D => (D.m2 ? [[MID_AT, D.m2]] : [D.p2, D.p3].filter(Boolean).map((f, i) => [PHASE_AT[i], f]));

/* 두 번 변하는 막 보스가 중간 보스로 나오면 변하지 않는다. 한 번 변하는 중간 보스는 막 보스 자리(원정)에서도 변한다 */
const phases = e => (!e.def || (e.mid && e.def.p2) ? [] : formsOf(e.def));

const hasPhase = e => phases(e).length > 0;

/* 지금 모습의 표(첫 모습이면 null). e.pn = 지금까지 변신한 횟수 */
const phaseDef = e => (e.pn ? (formsOf(e.def)[e.pn - 1] || [])[1] || null : null);

const phaseNext = e => {
  const q = phases(e)[e.pn || 0];
  return q && e.hp / e.maxHp <= q[0] ? q[1] : null;
};

/* 1초에 깎일 수 있는 최대 체력. 단계마다 다르고 안 쓴 몫을 모아 두는 것은 두 번 변하는 막 보스뿐 */
const capSaves = e => hasPhase(e) && !!e.def.p2;

const bossCap = e => (e.mid ? MID_CAP : capSaves(e) ? PHASE_CAP[e.pn || 0] : BOSS_CAP);

/* 필살기를 쓰는 체력. 중간 보스는 어려움에서만 쓰는데, 절반에서 모습을 바꾸는 중간 보스는 그 자리를 비켜 25%에 */
function bossUlts(D, mid) {
  if (mid) return G.mods.midUlt ? [D.m2 ? 0.25 : 0.5] : [];
  const l = D.p2 ? [0.85, 0.6, 0.25] : [0.6, 0.25];
  return l;
}

/* 체력 막대 위의 이름 */
const bossName = e => (phaseDef(e) || EN[e.bossKind]).n;

/* 보스가 벌여 놓은 것을 거둔다. 졸개와, 엘리트가 스스로 벌인 것은 남긴다(엘리트는 제 시간표대로 움직이므로 예고만 지우면 말없이 때리게 된다) */
function bossClear(e) {
  e.act = null;
  e.first = null;
  e.ulting = false;
  e.inv = e.hidden = false;
  bLand(e);
  bossHold(e);
  G.bits.length = 0;
  G.pull = null;
  G.wind = null;
  G.dark = 0;
  G.ebul.length = 0;
  G.warns = G.warns.filter(w => w.friendly || w.own || w.el || G.enemies.some(q => q.w === w));
  G.ezones = G.ezones.filter(z => z.owner);
}

function morphStart(e) {
  const n = e.pn || 0,
    [at, to] = phases(e)[n],
    t = e.def.m2 ? MORPH_MID : MORPH_T;
  e.ults = e.ults.filter(u => u <= at);
  // 쓰지 못하고 지나간 필살기는 버린다
  bossClear(e);
  e.flash = 0;
  G.morph = {
    e,
    t,
    max: t,
    to,
    n: n + 1
  };
  toastMorph(bnm(e), to.n, to.hint);
  flash('255,240,220', 0.35);
  snd(70, 1.2, 'sawtooth', 0.07);
}

/* hint = 새 기술을 피하는 법 한 줄(중간 보스만) */
function toastMorph(who, name, hint) {
  const d = document.createElement('div');
  d.className = 'ult';
  d.innerHTML =
    _t('<small>{who}, 모습을 바꾸다</small>{name}', {
      who: who,
      name: name
    }) + (hint ? `<em>${hint}</em>` : '');
  const box = $('#toast');
  box.innerHTML = '';
  box.appendChild(d);
}

/* update가 변신하는 동안 이것만 부른다. 흩날리는 빛 말고는 아무것도 움직이지 않는다(퇴마사의 자세는 13_render의 drawHeroBody가 멈춰 그림) */
function morphTick(dt) {
  const M = G.morph,
    e = M.e,
    was = M.t;
  M.t -= dt;
  G.shake = Math.max(0, G.shake - dt * 20);
  if (vrand() < 0.7) particle(e.x + vrnd(-26, 26), e.y - vrnd(0, 60), M.to.col, 1, 46, 0.5);
  for (const p of G.fx) {
    if (p.t !== 'p') continue;
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  G.fx = G.fx.filter(p => p.life > 0);
  if (G.flash) {
    G.flash.t -= dt;
    if (G.flash.t <= 0) G.flash = null;
  }
  if (was > M.max * 0.4 && M.t <= M.max * 0.4) {
    e.pn = M.n;
    // 여기서부터 새 모습
    e.sayT = G.time + SAY_T;
    particle(e.x, e.y - 30, M.to.col, 40, 150, 0.8);
    snd(140, 0.7, 'square', 0.06);
  }
  if (M.t > 1e-6) return;
  const D = M.to,
    drop = e.def.m2 ? [] : D.drop || e.def.skills;
  // 막 보스의 3단계에는 1단계 기술이 하나도 남지 않는다. 빌린 기술은 남는다. 중간 보스는 모두 남는다
  G.morph = null;
  e.pn = M.n;
  e.skills = D.add.concat(e.skills.filter(k => !drop.includes(k) && !D.add.includes(k)));
  e.si = 0;
  e.last = null;
  e.first = G.mods.bossOrder ? null : D.add[(rand() * D.add.length) | 0];
  // 새 모습은 새 기술부터(차례대로 쓰는 쉬움은 목록 맨 앞이 새 기술)
  e.cd = 0.9;
  e.capD = 0;
  e.capT = G.time;
}

const ez = t => t * (G.diff === 'easy' ? 1.3 : 1);

// 쉬움에서는 새 기술의 예고와 사이 시간이 길다
/* 되풀이하는 기술: n번, gap초마다(수나 i => 수), 마지막 뒤 end초 쉬고 끝 · fn(e, i) · o.first(e) 시작할 때 한 번 · o.hint() 안내 글 */
const bRep = (label, n, gap, end, mv, fn, o = {}) => ({
  label,
  mv,
  hint: o.hint,
  start(e) {
    e.k = 0;
    e.kt = 0.12;
    if (o.first) o.first(e);
  },
  tick(e, dt) {
    if (o.each) o.each(e, dt);
    e.kt -= dt;
    if (e.kt > 0) return false;
    if (e.k >= n) return !e.lp && !e.dash && true && true;
    const i = e.k++;
    e.kt += ez(i === n - 1 ? end : typeof gap === 'function' ? gap(i) : gap);
    fn(e, i);
    return false;
  }
});

/* 줄 경고: (x, y)에서 a쪽으로 len · bCross는 (x, y)가 가운데 */
const bBeam = (x, y, a, len, w, t, o) =>
  warn({
    kind: 'line',
    x,
    y,
    a,
    len,
    w,
    t,
    dmg: bdmg(),
    ...o
  });

const bCross = (x, y, a, len, w, t, o) =>
  bBeam(x - (Math.cos(a) * len) / 2, y - (Math.sin(a) * len) / 2, a, len, w, t, o);

/* 요괴 탄 하나. o: spr 그림 · face 가는 쪽으로 돌려 그림 · ghost 닿지 않음 · path(q, dt, P) 제 길 · ev초마다 emit(q) */
function bBul(x, y, a, sp, o) {
  ebul(x, y, a, sp, {
    r: 4,
    ...o
  });
  return G.ebul[G.ebul.length - 1];
}

function bBurst(x, y, n, sp, o, off = rand() * TAU) {
  for (let i = 0; i < n; i++) bBul(x, y, off + (i / n) * TAU, sp, o);
}

const bFire = (x, y, r, life) =>
  G.ezones.push({
    x,
    y,
    r,
    life,
    max: life,
    dmg: 6 + G.stage * 3,
    col: '#ff6a3a'
  });

/* 뛰어올라 (x, y)에 내려앉는다. 예고의 뒤쪽 절반 동안 날고(e.hop = 그림이 떠오른 높이), 떠 있는 동안에는 몸에 닿아도 다치지 않는다 */
function bHop(e, x, y, t, h = 46) {
  e.dash = e.at = null;
  e.lp = {
    x0: e.x,
    y0: e.y,
    x,
    y,
    t,
    max: t,
    h
  };
}

/* 뛰어내리며 내려앉는 원 안을 때린다 */
function bLeap(e, x, y, r, t, o, h) {
  bHop(e, x, y, t, h);
  warn({
    x,
    y,
    r,
    t,
    dmg: bdmg(),
    fx: 'slam',
    ...o
  });
}

function bPlace(e, x, y) {
  [e.x, e.y] = [x, y];
  if (e.segs) for (const s of e.segs) [s.x, s.y] = [x, y];
  e.at = null;
}

/* 줄을 따라 가로지른다: (x, y)로 옮겨 예고하고, 예고가 끝나면 sp 빠르기로 달린다. trail(x, y) = 지나간 자리마다(19칸) 할 일.
   앞의 질주가 아직 끝나지 않았으면 끝난 뒤에 옮겨 간다(e.at) */
function bDash(e, x, y, a, len, w, t, sp, o, trail) {
  const act = e.act;
  if (e.dash) e.at = [x, y];
  else bPlace(e, x, y);
  const on2 = q => {
    if (e.act !== act) return;
    // 그사이 필살기로 넘어갔으면 줄만 때리고 끝
    e.dash = {
      x,
      y,
      a,
      len,
      sp,
      d: 0,
      n: 0,
      trail
    };
    if (o.go) o.go(q);
  };
  bBeam(x, y, a, len, w, t, {
    ...o,
    on2
  });
}

/* 뛰기와 달리기는 여기서 나아간다 */
function bMove(e, dt) {
  const L = e.lp,
    D = e.dash;
  if (L) {
    L.t -= dt;
    const m = Math.max(0, 1 - Math.max(0, L.t) / L.max - 0.5) * 2;
    e.x = L.x0 + (L.x - L.x0) * m;
    e.y = L.y0 + (L.y - L.y0) * m;
    e.hop = L.t > 0 ? Math.sin(m * Math.PI) * L.h : 0;
    if (L.t <= 0) e.lp = null;
  }
  if (D) {
    const at = D.at || (d => [D.x + Math.cos(D.a) * d, D.y + Math.sin(D.a) * d]);
    D.d = Math.min(D.len, D.d + D.sp * dt);
    [e.x, e.y] = at(D.d);
    if (D.trail) for (; D.n * 19 <= D.d; D.n++) D.trail(...at(D.n * 19));
    if (D.d >= D.len) {
      e.dash = null;
      if (e.at) bPlace(e, ...e.at);
    }
  }
}

function bLand(e) {
  e.lp = e.dash = e.at = null;
  e.hop = 0;
}

/* 보이기만 하는 물건(규칙은 읽지 않는다). m = drop 떨어져 at초에 닿음 · fly (x, y)에서 (x1, y1)로 · stand 서 있음 · swing 휘둘러 at초에 내려침. off초 뒤부터 life초 */
const BIT_MAX = 80;

function bBit(o) {
  if (G.bits.length >= BIT_MAX) G.bits.shift();
  G.bits.push({
    ...o,
    t0: G.time + (o.off || 0),
    life: o.life || o.at + 0.35
  });
}

/* =================== v23.6 제6~10막 새 기술의 도구 ===================
   v23.2의 도구(08d: bRep · bBeam · bBul · bHop · bBit …)에 없는 것만 여기에 둔다.
   그림은 13h. 규칙은 모두 새 기술만 쓴다: 예전 기술의 값과 차례는 건드리지 않는다 */

const bArc = (x, y, r0, r, a, h, t, o) =>
  warn({
    kind: 'arc',
    x,
    y,
    r0,
    r,
    a,
    h,
    t,
    dmg: bdmg(),
    ...o
  });

const angDiff = (a, c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));

/* 몸 크기가 pr인 것이 (x, y)에 서면 맞는가. 꼭짓점에 겹쳐 서면 어느 쪽이든 맞는다 */
function arcHit(w, x, y, pr) {
  const dx = x - w.x,
    dy = y - w.y,
    d = Math.hypot(dx, dy);
  if (d > w.r + pr || d < w.r0 - pr) return false;
  return w.h >= Math.PI || d <= pr || angDiff(Math.atan2(dy, dx), w.a) < w.h + Math.asin(Math.min(1, pr / d));
}

/* 퇴마사에게 걸린 것을 모두 푼다. e = 기술이 끊긴 보스(변신·필살기·쓰러짐). 부적이나 회생으로 되살아날 때는 기술이 이어지므로 e 없이 부른다.
   예전 기술의 등불·바람·당김은 예전처럼 제 자리에서 치우므로, 새 기술이 건 것(shade · sky · hold · mag 표시)만 치운다 */
function bossHold(e) {
  const {wind, pull} = G;
  // 되살아날 때: 쌓인 추위·더위와 밀림을 지운다
  if (wind && wind.hold) G.wind = null;
  if (pull && pull.mag) G.pull = null;
  if (e) bDrop(e);
}

/* 기술에 붙어 있던 것(hold: 보스)을 거둔다: 맴도는 머리, 불 고리, 시곗바늘, 장자마리의 띠(e.sp)와 짝(e.tw),
   그리고 v23.7부터 기술이 벌여 놓은 장판(늪·암초·얼음 가시)과 지쳐 멈춘 시간 */
function bDrop(e) {
  for (const q of G.ebul) if (q.hold === e) q.life = 0;
  G.ezones = G.ezones.filter(z => z.hold !== e);
  e.dazeT = 0;
  for (const z of e.sp || []) z.life = 0;
  e.sp = e.tw = null;
  G.bits = G.bits.filter(f => f.hold !== e);
}

/* 퇴마사가 가는 쪽으로 d칸 앞(서 있으면 제자리) */
const ahead = d => {
  const P = G.P,
    k = P.moving ? d : 0;
  return [P.x + P.dirx * k, P.y + P.diry * k];
};

/* 표의 필살기에 기술의 이름을 붙인다(테마의 표는 기술보다 먼저 읽힌다) */
for (const id in BOSS)
  for (const u of [...(BOSS[id].ults || []), ...formsOf(BOSS[id]).map(q => q[1].ult)]) if (u && BSK[u.sk]) u.n = BSK[u.sk].label;
