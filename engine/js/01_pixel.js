/* ======================= v23.0 도트 붓 =======================
   글자 격자 대신 도형(점·네모·선·타원·고리·다각형)으로 도트를 칠하는 도구. 격자의 칸마다 색을 담아 두고, 다 칠한 뒤 캔버스로 굳힌다.
   PX = 실제 칸 좌표로 칠함 · SPX = 큰 시안 좌표로 칠하면 배율 k로 줄여 칠함(줄여도 도트가 뭉개지지 않게 도형째 다시 칠함)
   어둠 퇴마록(같은 저작자)의 그리기 도구를 옮겨 왔다. */
class PX {
  constructor(w, h) {
    this.w = w;
    this.h = h || w;
    this.m = new Array(this.w * this.h).fill('');
  }
  // 점
  d(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.m[y * this.w + x] = c;
    return this;
  }
  // 네모
  r(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.d(x + i, y + j, c);
    return this;
  }
  // 선(굵기 t)
  l(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++)
      this.r(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), t, t, c);
    return this;
  }
  // 타원
  e(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 <= 1) this.d(x, y, c);
    return this;
  }
  // 고리
  o(cx, cy, rx, ry, c) {
    const n = Math.ceil((rx + ry) * 4);
    for (let i = 0; i < n; i++) this.d(cx + Math.cos((i / n) * TAU) * rx, cy + Math.sin((i / n) * TAU) * ry, c);
    return this;
  }
  // 다각형
  p(pts, c) {
    for (let y = 0; y < this.h; y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i],
          [x1, y1] = pts[(i + 1) % pts.length];
        if (y0 <= y + 0.5 !== y1 <= y + 0.5) xs.push(x0 + ((y + 0.5 - y0) * (x1 - x0)) / (y1 - y0));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.d(x, y, c);
    }
    return this;
  }
}

const pxHex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

/* 두 빛깔을 t(0~1)만큼 섞는다 */
function pxMix(a, b, t) {
  const A = pxHex(a),
    B = pxHex(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0')
    ).join('')
  );
}

/* 색이 담긴 칸 배열 → 캔버스 */
function pxCanvas(cells, w, h) {
  const c = keepCanvas();
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  cells.forEach((v, i) => {
    if (!v) return;
    x.fillStyle = v;
    x.fillRect(i % w, (i / w) | 0, 1, 1);
  });
  return c;
}

class SPX {
  constructor(w, h, k) {
    this.g = new PX(Math.ceil(w * k) + 2, Math.ceil(h * k) + 2);
    this.k = k;
  }
  p(pts, c) {
    this.g.p(
      pts.map(([x, y]) => [x * this.k + 1, y * this.k + 1]),
      c
    );
    return this;
  }
  // 타원: 왼쪽 위(x0, y0) ~ 오른쪽 아래(x1, y1)
  e(x0, y0, x1, y1, c) {
    const k = this.k;
    this.g.e(((x0 + x1) / 2) * k + 1, ((y0 + y1) / 2) * k + 1, ((x1 - x0) / 2) * k, ((y1 - y0) / 2) * k, c);
    return this;
  }
  l(x0, y0, x1, y1, c, t = 1) {
    const k = this.k;
    this.g.l(x0 * k + 1, y0 * k + 1, x1 * k + 1, y1 * k + 1, c, Math.max(1, Math.round(t * k)));
    return this;
  }
  paint(line) {
    const {w, h, m} = this.g,
      a = m.slice();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!m[i] && ((x && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y && m[i - w]) || (y < h - 1 && m[i + w])))
          a[i] = line;
      }
    return pxCanvas(a, w, h);
  }
}

/* ======================= pixel sprite toolkit ======================= */
const PAL = {
  k: '#1a1418',
  w: '#efe6d2',
  s: '#e8b98f',
  r: '#c23b2a',
  R: '#7a2018',
  g: '#3f9a5a',
  G: '#1d4d42',
  b: '#3a5f9e',
  B: '#1a2b4a',
  y: '#e0b048',
  o: '#b0702e',
  n: '#4a3a30',
  x: '#8a8494',
  X: '#4a4552',
  c: '#8fd3ff',
  p: '#b07fd0'
};

function mk(rows, pal = PAL) {
  const h = rows.length,
    w = Math.max(...rows.map(r => r.length));
  const c = keepCanvas();
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) {
      const ch = r[i];
      if (ch !== '.' && pal[ch]) {
        x.fillStyle = pal[ch];
        x.fillRect(i, j, 1, 1);
      }
    }
  });
  return c;
}

/* v18.6 그림 다듬기(설계 docs/specs/2026-11-02-그림-다듬기.md): 둘레 1칸 여백 · 바깥 빈칸에만 테두리 · 안에 갇힌 빈칸과 1칸 골목은 비움.
   v20.5부터 테두리·가장자리 색은 색조 이동(아래 hueShift): 위·왼쪽 가장자리는 밝게, 아래·오른쪽은 어둡게, 짙은 칸·한 칸 무늬는 그대로 */
const REFINE_RIM = [122, 100, 108];

// v18.6.1 검은 요괴 테두리: 붉은 기 도는 밝은 회색(밤 바닥 위에서 보이게)
/* v20.5 은은한 색조 이동(설계 docs/specs/2026-11-03-그림-다듬기-v20.5.md · 생각은 github.com/mankidev/codixel(MIT)의
   hueRamp·selout·rimLight에서 빌리고 코드는 새로 씀): 밝게 할수록 노랑(50°) 쪽, 어둡게 할수록 파랑(250°) 쪽으로 조금 돌리고 채도를 줄인다 */
const REFINE_LIT = 0.1,
  // 빛 받는 가장자리(위·왼쪽) 밝기 +
  REFINE_SHADE = -0.12,
  // 그림자 가장자리(아래·오른쪽) 밝기 −
  REFINE_OUT_LIT = 0.55,
  // 빛 쪽 테두리(몸이 오른쪽·아래): 밝기 × (예전 테두리 × 0.45와 비슷한 짙기)
  REFINE_OUT_SHADE = 0.4,
  // 그림자 쪽 테두리: 밝기 ×
  REFINE_HUE_MAX = 15 / 360;

// 색조는 15°까지만(은은하게 — 주황 테두리가 빨갛게 돌지 않게)
function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const M = Math.max(r, g, b),
    m = Math.min(r, g, b),
    l = (M + m) / 2;
  if (M === m) return [0, 0, l];
  const d = M - m,
    s = l > 0.5 ? d / (2 - M - m) : d / (M + m);
  let h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h, s, l) {
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s,
    p = 2 * l - q,
    f = t => {
      t = (t + 1) % 1;
      return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
    };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

/* dl: 밝기 변화(+ 노랑 쪽, − 파랑 쪽). lMul을 주면 밝기는 곱으로(테두리), 색조·채도는 dl 세기로.
   같은 색·같은 세기는 한 번만 계산해 기억(v20.5: 그림을 처음 만드는 시간이 1.9배로 늘어 설계의 대비책대로) */
const HUE_MEMO = new Map();

function hueShift(c, dl, lMul) {
  const r0 = Math.round(c[0]),
    g0 = Math.round(c[1]),
    b0 = Math.round(c[2]),
    key = (r0 + g0 * 256 + b0 * 65536) * 4 + (dl > 0 ? 0 : lMul === undefined ? 1 : lMul === REFINE_OUT_LIT ? 2 : 3),
    // 수로 된 열쇠(글자 열쇠는 느림)
    hit = HUE_MEMO.get(key);
  if (hit) return hit;
  const out = hueShiftRaw([r0, g0, b0], dl, lMul);
  HUE_MEMO.set(key, out);
  return out;
}

function hueShiftRaw(c, dl, lMul) {
  let [h, s, l] = rgbToHsl(c[0], c[1], c[2]);
  const a = Math.abs(dl),
    dh = (((dl < 0 ? 250 / 360 : 50 / 360) - h + 1.5) % 1) - 0.5;
  // 목표까지 가까운 쪽으로
  if (s > 0) h = (h + Math.max(-REFINE_HUE_MAX, Math.min(REFINE_HUE_MAX, dh * Math.min(1, a * 1.6) * 0.35)) + 1) % 1;
  // 목표 쪽으로 최대 35%, 15°까지
  s *= 1 - a * 0.5;
  l = Math.min(1, Math.max(0, lMul !== undefined ? l * lMul : l + dl));
  const c0 = (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2])) / 255,
    k = 1 - Math.abs(2 * l - 1);
  if (k > 0 && s * k > c0) s = c0 / k;
  return hslToRgb(h, s, l);
}

// rim = false: 「검은 요괴용 밝은 테두리」를 두르지 않는다(v23.0 퇴마사와 든 물건 — 동작에 따라 켜졌다 꺼졌다 하지 않게)
function refinePix(src, w, h, rim = true) {
  const W = w + 2,
    H = h + 2,
    d = new Uint8ClampedArray(W * H * 4),
    A = new Uint8Array(W * H),
    out = new Uint8Array(W * H);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const p = (j * w + i) * 4;
      if (src[p + 3] > 0) {
        const q = (j + 1) * W + i + 1;
        A[q] = 1;
        d.set([src[p], src[p + 1], src[p + 2], src[p + 3]], q * 4);
      }
    }
  let nOp = 0,
    nDk = 0;
  for (let i = 0; i < w * h; i++)
    if (src[i * 4 + 3] > 0) {
      nOp++;
      if (0.2126 * src[i * 4] + 0.7152 * src[i * 4 + 1] + 0.0722 * src[i * 4 + 2] < 60) nDk++;
    }
  const darkSpr = rim && nOp > 0 && nDk > nOp * 0.6;
  // 몸의 60% 넘게 짙으면 검은 요괴
  const st = [];
  for (let i = 0; i < W; i++) {
    st.push(i, (H - 1) * W + i);
  }
  for (let j = 0; j < H; j++) {
    st.push(j * W, j * W + W - 1);
  }
  while (st.length) {
    const q = st.pop();
    if (out[q] || A[q]) continue;
    out[q] = 1;
    const x = q % W,
      y = (q - x) / W;
    if (x > 0) st.push(q - 1);
    if (x < W - 1) st.push(q + 1);
    if (y > 0) st.push(q - W);
    if (y < H - 1) st.push(q + W);
  }
  const isA = (x, y) => x >= 0 && y >= 0 && x < W && y < H && A[y * W + x] === 1,
    isO = (x, y) => x < 0 || y < 0 || x >= W || y >= H || out[y * W + x] === 1;
  const res = new Uint8ClampedArray(d);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const q = y * W + x,
        p = q * 4;
      if (out[q]) {
        const L = isA(x - 1, y),
          Rr = isA(x + 1, y),
          U = isA(x, y - 1),
          D = isA(x, y + 1);
        if (!(L || Rr || U || D) || (L && Rr) || (U && D)) continue;
        let r = 0,
          g = 0,
          bb = 0,
          n = 0,
          lit = false;
        for (const [a, b2, li] of [
          [x - 1, y, 0],
          [x + 1, y, 1],
          [x, y - 1, 0],
          [x, y + 1, 1]
        ])
          if (isA(a, b2)) {
            const k = (b2 * W + a) * 4;
            if (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2] < 60) continue;
            r += d[k];
            g += d[k + 1];
            bb += d[k + 2];
            n++;
            if (li) lit = true;
          }
        if (!n) {
          if (darkSpr) {
            res[p] = REFINE_RIM[0];
            res[p + 1] = REFINE_RIM[1];
            res[p + 2] = REFINE_RIM[2];
            res[p + 3] = 255;
          }
          continue;
        }
        // 짙은 색에만 닿으면 테두리 없음(갓·눈처럼 이미 짙은 가장자리가 두꺼워져 뭉개지지 않게). 단 검은 요괴는 밝은 테두리
        const oc = hueShift([r / n, g / n, bb / n], -0.4, lit ? REFINE_OUT_LIT : REFINE_OUT_SHADE);
        res[p] = oc[0];
        res[p + 1] = oc[1];
        res[p + 2] = oc[2];
        res[p + 3] = 255;
        continue;
      }
      if (!A[q]) continue;
      const lum = 0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2];
      if (lum < 60) continue;
      // 짙은 칸(갓·눈·머리카락)은 그대로
      const lt = isO(x, y - 1) || isO(x - 1, y),
        sh = !lt && (isO(x, y + 1) || isO(x + 1, y));
      if (!lt && !sh) continue;
      // 한 칸 무늬(입·볼·단추): 몸 이웃 셋 이상이 다른 색이면 그대로
      const dif = (a, b2) => {
        if (!isA(a, b2)) return 0;
        const k = (b2 * W + a) * 4;
        return d[k] !== d[p] || d[k + 1] !== d[p + 1] || d[k + 2] !== d[p + 2] ? 1 : 0;
      };
      if (dif(x - 1, y) + dif(x + 1, y) + dif(x, y - 1) + dif(x, y + 1) >= 3) continue;
      const c = hueShift([d[p], d[p + 1], d[p + 2]], lt ? REFINE_LIT : REFINE_SHADE);
      res[p] = c[0];
      res[p + 1] = c[1];
      res[p + 2] = c[2];
    }
  return {
    data: res,
    w: W,
    h: H
  };
}

const REFINE_ERR = [];

// 실제 브라우저에서 다듬기가 실패하면 숨기지 않고 모아 둔다(브라우저 시험이 비어 있는지 본다)
function refineCanvas(c, rim = true) {
  const o = keepCanvas();
  o.width = c.width + 2;
  o.height = c.height + 2;
  const x = o.getContext('2d'),
    cx = c.getContext('2d');
  if (typeof cx.getImageData !== 'function' || typeof x.createImageData !== 'function') {
    x.drawImage(c, 1, 1);
    return o;
  }
  // 점 읽기가 없는 곳(시험용 가짜 화면)만 여백만 둔 그림
  try {
    const s = cx.getImageData(0, 0, c.width, c.height),
      r = refinePix(s.data, c.width, c.height, rim),
      im = x.createImageData(r.w, r.h);
    im.data.set(r.data);
    x.putImageData(im, 0, 0);
  } catch (e) {
    REFINE_ERR.push(String((e && e.message) || e));
    x.clearRect(0, 0, o.width, o.height);
    x.drawImage(c, 1, 1);
  }
  return o;
}

function refineOn() {
  return !(typeof meta !== 'undefined' && meta.set && meta.set.refine === 'off');
}

/* 좌우를 뒤집은 그림 */
function flipCanvas(c) {
  const f = keepCanvas();
  f.width = c.width;
  f.height = c.height;
  const fx = f.getContext('2d');
  fx.translate(c.width, 0);
  fx.scale(-1, 1);
  fx.drawImage(c, 0, 0);
  return f;
}

function variants(c, rim = true) {
  const wh = c2 => {
    const h = keepCanvas();
    h.width = c2.width;
    h.height = c2.height;
    const hx = h.getContext('2d');
    hx.drawImage(c2, 0, 0);
    hx.globalCompositeOperation = 'source-atop';
    hx.fillStyle = '#fff';
    hx.fillRect(0, 0, c2.width, c2.height);
    return h;
  };
  const f = flipCanvas(c),
    R0 = {
      n: c,
      f,
      h: wh(c),
      hf: wh(f)
    };
  let R1 = null;
  const ref = () => {
      if (!R1) {
        const rc = refineCanvas(c, rim),
          rf = refineCanvas(f, rim);
        R1 = {
          n: rc,
          f: rf,
          h: wh(rc),
          hf: wh(rf)
        };
      }
      return R1;
    },
    pick = k => () => (refineOn() ? ref() : R0)[k];
  return Object.defineProperties(
    {
      w: c.width,
      hgt: c.height,
      raw: R0
    },
    {
      ref: {
        get: ref
      },
      n: {
        get: pick('n'),
        enumerable: true
      },
      f: {
        get: pick('f'),
        enumerable: true
      },
      h: {
        get: pick('h'),
        enumerable: true
      },
      hf: {
        get: pick('hf'),
        enumerable: true
      },
      pad: {
        get: () => (refineOn() ? 1 : 0),
        enumerable: true
      }
    }
  );
}

function big(c, s) {
  const o = keepCanvas();
  o.width = c.width * s;
  o.height = c.height * s;
  const x = o.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.drawImage(c, 0, 0, o.width, o.height);
  return o.toDataURL();
}

const ICS = {}, // 물건의 작은 그림
  ICON = {}; // 창에 쓰는 아이콘(주소)

/* ======================= v23.2 제1~5막 보스의 그림 =======================
   보스마다 세 모습, 모습마다 두 장면. 도형으로 칠하는 붓(01c의 SPX)으로 그린다. 싸움 화면에 그리는 일은 13f에 있다.
   그림의 근거(뿔 없는 도깨비, 뿔 없는 이무기, 꽝철이의 불, 장옷 …): docs/superpowers/specs/2026-12-24-act-bosses-design.md §7
   그리는 함수는 부를 때마다 새로 그린다(한 장에 14밀리초쯤). 처음 쓸 때 한 번 만들어 기억하는 일은 맨 아래의 bossPic · bitPic이 한다.
   02_data(요괴 그림 표 ESPR) 뒤, 시작 화면을 여는 13_render 앞에 있어야 한다(과업 배지가 보스 얼굴을 쓴다) */
/* 큰 그림 붓: 모든 점을 (dx, dy)만큼 밀어 칠한다(머리 위로 솟은 뿔과 불을 음수 자리로 그릴 수 있게).
   k = 시안 좌표를 줄이는 배율 · side·top·foot = 양옆·위·발밑에 더 두는 칸(불꽃이나 물보라 끝이 잘리지 않게) */
class BPX extends SPX {
  constructor(w, h, k, dx = 0, dy = 0, side = 0, top = 0, foot = 0) {
    super(w, h, k);
    this.g = new PX(this.g.w + side * 2, this.g.h + top + foot);
    this.at = (x, y) => [(x + dx) * k + 1 + side, (y + dy) * k + 1 + top];
  }
  p(pts, c) {
    this.g.p(
      pts.map(([x, y]) => this.at(x, y)),
      c
    );
    return this;
  }
  e(x0, y0, x1, y1, c) {
    const [x, y] = this.at((x0 + x1) / 2, (y0 + y1) / 2);
    this.g.e(x, y, ((x1 - x0) / 2) * this.k, ((y1 - y0) / 2) * this.k, c);
    return this;
  }
  l(x0, y0, x1, y1, c, t = 1) {
    this.g.l(...this.at(x0, y0), ...this.at(x1, y1), c, Math.max(1, Math.round(t * this.k)));
    return this;
  }
  // 점 하나
  d(x, y, c) {
    this.g.d(...this.at(x, y), c);
    return this;
  }
  // 네모: 아무리 작아도 한 칸은 칠한다
  r(x, y, w, h, c) {
    const [X, Y] = this.at(x, y),
      u = v => Math.max(1, Math.round(v * this.k));
    this.g.r(Math.round(X), Math.round(Y), u(w), u(h), c);
    return this;
  }
  rows(x, y, s, P) {
    s.trim()
      .split(/\s+/)
      .forEach((r, j) => {
        for (let i = 0; i < r.length; i++) if (P[r[i]]) this.d(x + i, y + j, P[r[i]]);
      });
    return this;
  }
}

/* 보스 그림 한 장: fn(붓, 장면 0·1)은 테두리 색을 돌려준다. size = 도형째 더 줄이는 배율 */
const bigArt =
  (w, h, k, dx, dy, fn, side = 0, top = 0, foot = 0) =>
  (f, size = 1) => {
    const c = new BPX(w, h, k * size, dx, dy, side, top, foot),
      line = fn(c, f),
      s = variants(c.paint(line));
    s.foot = foot;
    // 발을 딛는 줄 아래로 더 내려간 칸(이무기의 물보라)
    return s;
  };

/* 작은 물건 한 장 */
const bitArt =
  (w, h, k, line, fn, side = 0, top = 0) =>
  () => {
    const c = new BPX(w, h, k, 0, 0, side, top);
    fn(c);
    return variants(c.paint(line));
  };

/* 졸병의 그림(점 하나가 한 칸)과 엘리트의 그림(0.82배). fn(붓, 장면) → 테두리 색. 장면 0·1 걷기, 2 행동, 3 돌진 */
const mobArt = (w, h, fn, side, top, foot) => bigArt(w, h, 1, 0, 0, fn, side, top, foot),
  eliteArt = (w, h, fn, side, top, foot) => bigArt(w, h, 0.82, 0, 0, fn, side, top, foot);
const darken = (c, t = 0.4) => pxMix(c, '#06050c', t),
  lighten = (c, t = 0.25) => pxMix(c, '#fff2dc', t);
