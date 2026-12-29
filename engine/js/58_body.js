/* ======================= 인물의 몸 =======================
   defHero의 look과 defPart의 조각으로 26×28칸(창)과 21×23칸(싸움터) 그림을 만든다. 늘 오른쪽을 본다.
   look = {hat item back face body 조각 이름, A 옷 색, T 덧옷·띠 색, H 모자 색, h 모자 장식 색, skin, hair, pants, shoe, wide 다리를 벌림, cape 자락 색, aura 둘레의 빛}
   조각 함수의 자리: 얼굴 (10,7)~(15,11) · 몸통 y 12~21 · 다리 21~27 · 손 (19,16). q = {L, A 옷, D 짙은 옷, B 밝은 옷, T, skin, sw 자락 흔들림, arm 뒷손 높이, hand 앞손을 그리나} */
const HK = 0.8,
  HDY = 0.6; // 신발 밑창이 맨 아랫줄에 닿도록
/* 싸움터 그림: 큰 그림을 줄이면 도트가 뭉개지므로 같은 도형을 0.8배 자리에 다시 칠한다 */
class HeroPX extends PX {
  constructor() {
    super(21, 23);
  }
  d(x, y, c) {
    return super.d(Math.floor(x * HK + 0.01), Math.floor(y * HK + HDY), c);
  }
  r(x, y, w, h, c) {
    const x0 = Math.round(x * HK),
      y0 = Math.round(y * HK + HDY),
      x1 = Math.max(x0 + 1, Math.round((x + w) * HK)),
      y1 = Math.max(y0 + 1, Math.round((y + h) * HK + HDY));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) super.d(i, j, c);
    return this;
  }
  l(x0, y0, x1, y1, c, t = 1) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * HK),
      m = Math.max(1, Math.round(t * HK));
    for (let i = 0; i <= n; i++) {
      const x = Math.round((x0 + ((x1 - x0) * i) / n) * HK),
        y = Math.round((y0 + ((y1 - y0) * i) / n) * HK + HDY);
      for (let j = 0; j < m; j++) for (let k = 0; k < m; k++) super.d(x + k, y + j, c);
    }
    return this;
  }
  e(cx, cy, rx, ry, c) {
    cx *= HK;
    cy = cy * HK + HDY;
    rx *= HK;
    ry *= HK;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 <= 1) super.d(x, y, c);
    return this;
  }
  o(cx, cy, rx, ry, c) {
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      super.d(Math.round((cx + Math.cos(a) * rx) * HK), Math.round((cy + Math.sin(a) * ry) * HK + HDY), c);
    }
    return this;
  }
  p(pts, c) {
    const q = pts.map(([x, y]) => [x * HK, y * HK + HDY]);
    for (let y = 0; y < this.h; y++) {
      const xs = [];
      for (let i = 0; i < q.length; i++) {
        const [x0, y0] = q[i],
          [x1, y1] = q[(i + 1) % q.length];
        if (y0 <= y + 0.5 !== y1 <= y + 0.5) xs.push(x0 + ((y + 0.5 - y0) * (x1 - x0)) / (y1 - y0));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) super.d(x, y, c);
    }
    return this;
  }
}
const LOOK_BASE = {A: '#5a6a8a', skin: '#e6b993', hair: '#2a2028', pants: '#3a3440', shoe: '#1b1620', face: 'plain', body: 'coat', hat: 'none'},
  EYE = '#1a1418';
/* 뼈대에 든 조각. 같은 이름을 테마가 등록하면 테마 것을 쓴다 */
const PART_BASE = {
  hat: {
    none: (g, x, y, L) => g.r(x - 1, y - 2, 8, 2, L.hair).r(x, y - 3, 6, 1, L.hair).r(x - 1, y, 2, 4, L.hair).d(x + 1, y - 2, lighten(L.hair, 0.3)),
    cap: (g, x, y, L) => g.r(x - 1, y - 3, 8, 3, L.H).r(x, y - 4, 6, 1, lighten(L.H)).r(x + 5, y - 1, 4, 1, darken(L.H)).r(x - 1, y - 1, 7, 1, L.h).r(x - 1, y, 1, 3, L.hair),
    helm: (g, x, y, L) => g.r(x - 1, y - 2, 8, 2, L.H).r(x, y - 4, 6, 2, L.H).r(x + 1, y - 5, 4, 1, L.H).r(x + 1, y - 4, 1, 3, lighten(L.H, 0.45)).r(x - 1, y - 1, 8, 1, L.h).r(x - 1, y, 2, 4, darken(L.H, 0.25)).p([[x + 3, y - 5], [x - 1, y - 7], [x - 4, y - 5], [x - 3, y - 2], [x, y - 4]], L.h),
    hood: (g, x, y, L) => g.r(x - 1, y - 3, 8, 3, L.H).r(x, y - 4, 6, 1, lighten(L.H)).r(x - 2, y - 1, 3, 8, L.H).r(x + 6, y - 1, 1, 4, darken(L.H)).r(x + 1, y - 1, 5, 1, darken(L.H, 0.6))
  },
  face: {
    plain: g => g.d(12, 9, EYE).d(15, 9, EYE).d(12, 8, EYE).d(15, 8, EYE),
    beard: (g, L) => g.d(12, 9, EYE).d(15, 9, EYE).d(12, 8, EYE).d(15, 8, EYE).p([[11, 10.4], [16.4, 10.4], [15, 14], [13, 14]], L.hair)
  },
  body: {
    /* 짧은 겉옷 */
    coat: (g, {sw, arm, hand, A, D, B, T, skin}) => {
      g.r(5, 13 + arm, 3, 6, D).r(5, 19 + arm, 2, 2, skin);
      g.p([[8, 12], [18, 12], [19, 22], [7, 22]], A).p([[8, 12], [10, 12], [9, 22], [7, 22]], D).l(17, 13, 18, 21, B);
      g.r(7, 18, 12, 2, T).r(12, 18, 2, 2, lighten(T, 0.4)).l(13, 12, 14, 17, darken(A, 0.5));
      if (hand) g.r(16, 13, 3, 4, B).r(17, 15, 3, 2, A);
    },
    /* 발목까지 오는 긴 옷 */
    robe: (g, {sw, arm, hand, A, D, B, T, skin}) => {
      g.r(5, 13 + arm, 3, 7, D).r(5, 20 + arm, 2, 1, skin);
      g.p([[8, 12], [18, 12], [20 + sw, 25], [6 + sw, 25]], A).p([[8, 12], [10, 12], [9 + sw, 25], [6 + sw, 25]], D).l(17, 13, 19 + sw, 24, B);
      g.r(7, 17, 12, 2, T).l(13, 12, 13 + sw, 24, darken(A, 0.4)).r(6 + sw, 24, 15, 1, T);
      if (hand) g.r(16, 13, 3, 4, B).r(16, 15, 4, 3, A);
    },
    /* 쇠붙이 갑옷 */
    armor: (g, {sw, arm, hand, A, D, B, T, skin}) => {
      g.r(5, 13 + arm, 3, 6, D).r(5, 19 + arm, 2, 2, skin);
      g.p([[8, 12], [18, 12], [19, 23], [7, 23]], A).p([[8, 12], [10, 12], [9, 23], [7, 23]], D);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) g.d(10 + i * 2, 13 + j * 2, B);
      g.r(7, 18, 12, 2, T).r(7 + sw, 22, 12, 1, T).e(8, 13, 2.6, 2, B).e(18, 13, 2.6, 2, B);
      if (hand) g.r(17, 14, 3, 3, A);
    }
  },
  item: {},
  back: {}
};
const heroPart = (kind, id) => HERO_PART[kind][id] || PART_BASE[kind][id];
function heroLegs(g, L, up) {
  const w = L.wide ? 4 : 3;
  (L.wide ? [8, 14] : [9, 14]).forEach((x0, i) => {
    const on = up === i + 1,
      x = x0 + (on ? 1 : 0),
      y = on ? -2 : 0;
    g.r(x, 21 + y, w, 5, L.pants).r(x, 21 + y, 1, 5, darken(L.pants, 0.3));
    g.r(x, 25 + y, w + 1, 2, L.shoe).r(x, 27 + y, w + 1, 1, '#0a080c');
  });
}
function heroUpper(g, L, sw, arm) {
  const q = {L, sw, arm, hand: !L.noarm, A: L.A, D: darken(L.A, 0.3), B: lighten(L.A, 0.3), T: L.T || '#c9a24a', skin: L.skin},
    part = (kind, ...a) => {
      const f = heroPart(kind, L[kind]);
      if (f) f(g, ...a);
    };
  if (L.cape) g.p([[7, 11], [17, 11], [22 + sw, 25], [2 + sw, 25]], darken(L.cape, 0.35)).r(2 + sw, 25, 20, 1, L.cape);
  if (L.back && !L.noback) part('back', L);
  part('body', q);
  g.r(10, 7, 6, 5, L.skin).r(10, 7, 1, 5, darken(L.skin, 0.2)).r(11, 12, 4, 1, darken(L.skin, 0.2));
  part('face', L);
  part('hat', 10, 7, L);
  if (L.noarm) return;
  if (L.item) part('item', 20, 16, L);
  g.r(19, 16, 2, 2, L.skin);
}
/* 한 장: up 든 발 · sw 자락 · arm 뒷손 · bob 윗몸이 내려온 칸 · lean 윗몸이 앞뒤로 옮긴 칸. 양옆 한 칸은 기울 때의 자리 */
function heroPic(look, small, up, sw, arm, bob, lean) {
  const L = {...LOOK_BASE, H: '#3a3440', h: '#c9a24a', ...look},
    mkp = () => (small ? new HeroPX() : new PX(26, 28)),
    lo = mkp(),
    hi = mkp(),
    {w, h} = lo,
    cells = [];
  heroLegs(lo, L, up);
  heroUpper(hi, L, sw, arm);
  for (let y = 0; y < h; y++)
    for (let x = -1; x <= w; x++) {
      const uy = y - bob,
        ux = x - lean;
      cells.push((uy >= 0 && ux >= 0 && ux < w && hi.m[uy * w + ux]) || (x >= 0 && x < w && lo.m[y * w + x]) || '');
    }
  return variants(pxCanvas(cells, w + 2, h), true);
}
const charCache = {},
  heroCache = {},
  HOP_T = 0.35; // 레벨업 깡충 길이(초)
/* 창에 쓰는 큰 그림 */
function charSpr(L) {
  const key = JSON.stringify(L);
  return charCache[key] || (charCache[key] = heroPic(L, false, 0, 0, 0, 0, 0));
}
/* 싸움터의 움직임: 서 있기 · 걷기 넉 장 · 숨쉬기 · 앞으로 기욺 · 뒤로 젖혀짐 */
function heroFrames(L) {
  const key = JSON.stringify(L);
  if (heroCache[key]) return heroCache[key];
  const f = (...a) => heroPic(L, true, ...a);
  return (heroCache[key] = {
    stand: f(0, 0, 0, 0, 0),
    walk: [f(0, 1, 0, 0, 0), f(1, 0, -1, 1, 0), f(0, -1, 0, 0, 0), f(2, 0, 1, 1, 0)],
    breathe: f(0, 0, 0, 1, 0),
    leanF: f(0, -1, 0, 0, 1),
    leanB: f(0, 1, 0, 0, -1)
  });
}
