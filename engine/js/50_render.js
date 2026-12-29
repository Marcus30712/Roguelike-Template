/* ======================= render ======================= */
function resize() {
  DPR = LOW ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.max(1, innerWidth || 0),
    ch = Math.max(1, innerHeight || 0);
  const tgt =
    {
      big: 160,
      mid: 200,
      small: 260
    }[meta.set.scale] || 200;
  S = Math.max(1, Math.floor(Math.min(cw, ch) / tgt));
  W = Math.max(1, Math.ceil(cw / S));
  H = Math.max(1, Math.ceil(ch / S));
  const hk = hdOn() ? 2 : 1;
  buf.width = W * hk;
  buf.height = H * hk;
  cvs.width = Math.max(1, Math.round(cw * DPR));
  cvs.height = Math.max(1, Math.round(ch * DPR));
  vig = keepCanvas();
  vig.width = W;
  vig.height = H;
  const v = vig.getContext('2d');
  const g = v.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.hypot(W, H) * 0.55);
  g.addColorStop(0, 'rgba(10,6,20,0)');
  g.addColorStop(1, 'rgba(10,6,20,0.82)');
  v.fillStyle = g;
  v.fillRect(0, 0, W, H);
}

addEventListener('resize', resize);

resize();

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function drawGround(cx, cy) {
  if (vfxGroundChunks(cx, cy)) return;
  const st = curStg(),
    gr = st.gr,
    T = 16;
  b.fillStyle = gr[0];
  b.fillRect(0, 0, W, H);
  const tx0 = Math.floor(cx / T),
    ty0 = Math.floor(cy / T),
    tx1 = Math.floor((cx + W) / T),
    ty1 = Math.floor((cy + H) / T);
  for (let ty = ty0; ty <= ty1; ty++)
    for (let tx = tx0; tx <= tx1; tx++) {
      const h = hash(tx, ty),
        sx = tx * T - cx,
        sy = ty * T - cy;
      if (st.paved) {
        b.fillStyle = h < 0.4 ? gr[1] : gr[0];
        b.fillRect(sx, sy, T, T);
        b.fillStyle = gr[2];
        b.fillRect(sx, sy + T - 1, T, 1);
        b.fillRect(sx + (ty & 1 ? 8 : 0), sy, 1, T);
        if (h > 0.85) {
          b.fillRect(sx + 4, sy + 5, 5, 1);
          b.fillRect(sx + 8, sy + 6, 1, 3);
        }
      } else {
        if (h < 0.3) {
          b.fillStyle = gr[1];
          b.fillRect(sx, sy, T, T);
        }
        if (h > 0.82) {
          b.fillStyle = gr[3];
          b.fillRect(sx + 3, sy + 5, 2, 1);
          b.fillRect(sx + 10, sy + 11, 1, 1);
        }
        if (h > 0.6 && h < 0.66) {
          b.fillStyle = gr[3];
          b.fillRect(sx + 6, sy + 8, 1, 3);
          b.fillRect(sx + 8, sy + 7, 1, 4);
        }
      }
    }
}

function drawObstacles(cx, cy) {
  const k = curStg().ob;
  if (!k) return;
  const tx0 = Math.floor(cx / OT) - 1,
    ty0 = Math.floor(cy / OT) - 1,
    tx1 = Math.floor((cx + W) / OT) + 1,
    ty1 = Math.floor((cy + H) / OT) + 1;
  for (let ty = ty0; ty <= ty1; ty++)
    for (let tx = tx0; tx <= tx1; tx++) {
      const o = obstAt(tx, ty);
      if (!o) continue;
      b.fillStyle = 'rgba(0,0,0,0.35)';
      b.fillRect(R(o.x - o.r), R(o.y), R(o.r * 2), 2);
      OBST[k](b, R(o.x), R(o.y), o.r);
    }
}

function drawSpr(s, x, y, flip, fl, sc = 1, alpha = 1) {
  const img = fl ? (flip ? s.hf : s.h) : flip ? s.f : s.n;
  const pd = (s.pad || 0) * sc,
    w = s.w * sc,
    h = s.hgt * sc;
  if (alpha < 1) b.globalAlpha = alpha;
  b.drawImage(img, R(x - w / 2 - pd), R(y - h - pd), w + pd * 2, h + pd * 2);
  if (alpha < 1) b.globalAlpha = 1;
}

function shadow(x, y, r) {
  b.fillStyle = 'rgba(0,0,0,0.35)';
  b.fillRect(R(x - r), R(y - 1), R(r * 2), 2);
}

const DITH = {},
  EMB = {},
  LITE = {};

function mixHex(c, t, k) {
  const h = x => parseInt(x, 16),
    a = [1, 3, 5].map(i => h(c.substr(i, 2))),
    bb = [1, 3, 5].map(i => h(t.substr(i, 2)));
  return (
    '#' +
    a
      .map((v, i) =>
        Math.round(v + (bb[i] - v) * k)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
}

function lite(c) {
  return LITE[c] || (LITE[c] = c.length === 7 ? mixHex(c, '#ffffff', 0.55) : c);
}

function dith(c, dense) {
  const k = c + (dense ? 1 : 0);
  if (DITH[k]) return DITH[k];
  const cv = keepCanvas();
  cv.width = cv.height = 4;
  const x = cv.getContext('2d');
  x.fillStyle = c;
  const pts = dense
    ? [
        [0, 0],
        [2, 0],
        [1, 1],
        [3, 1],
        [0, 2],
        [2, 2],
        [1, 3],
        [3, 3]
      ]
    : [
        [0, 0],
        [2, 2],
        [3, 0],
        [1, 2]
      ];
  for (const [i, j] of pts) x.fillRect(i, j, 1, 1);
  return (DITH[k] = b.createPattern(cv, 'repeat'));
}

function pxRing(x, y, rx, ry, col, ph, dash, on) {
  if (rx < 1) return;
  const n = Math.max(12, Math.round((TAU * Math.sqrt((rx * rx + ry * ry) / 2)) / 1.3)),
    off = Math.floor(ph);
  b.fillStyle = col;
  b.beginPath();
  for (let i = 0; i < n; i++) {
    if (dash && (((i + off) % dash) + dash) % dash >= on) continue;
    const a = (i / n) * TAU;
    b.rect(R(x + Math.cos(a) * rx), R(y + Math.sin(a) * ry), 1, 1);
  }
  b.fill();
}

let EMQ = [],
  RCX = 0,
  RCY = 0;

const BUBQ = [],
  EDGEQ = [];

function emblem(src, x, y, a) {
  if (!src) return;
  if (src !== 'boss') a *= meta.set.fxA;
  if (a <= 0.05) return;
  x -= RCX;
  y -= RCY;
  if (src === 'boss')
    for (let i = 0; i < EMQ.length; i += 4)
      if (EMQ[i] === src && Math.abs(EMQ[i + 1] - x) < 13 && Math.abs(EMQ[i + 2] - y) < 13) return;
  EMQ.push(src, x, y, Math.min(1, a));
}

function drawEmblems() {
  if (!EMQ.length) return;
  const k = S * DPR,
    sz = 12 * k,
    hb = G && G.P ? heroBox() : null;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < EMQ.length; i += 4) {
    const inf = embInfo(EMQ[i]);
    if (!inf) continue;
    const x = Math.round(EMQ[i + 1] * k - sz / 2),
      y = Math.round(EMQ[i + 2] * k - sz / 2);
    const wx = EMQ[i + 1] + RCX,
      wy = EMQ[i + 2] + RCY,
      over = hb && wx + 6 > hb.x0 && wx - 6 < hb.x1 && wy + 6 > hb.y0 && wy - 6 < hb.y1;
    ctx.globalAlpha = EMQ[i + 3] * (over ? 0.25 : 1);
    ctx.fillStyle = '#0a080c';
    ctx.fillRect(x, y, sz, sz);
    ctx.fillStyle = inf.bd;
    ctx.fillRect(x + k, y + k, sz - 2 * k, sz - 2 * k);
    ctx.fillStyle = inf.bg;
    ctx.fillRect(x + 2 * k, y + 2 * k, sz - 4 * k, sz - 4 * k);
    if (inf.ic) ctx.drawImage(inf.ic, x + 2 * k, y + 2 * k, 8 * k, 8 * k);
    else if (inf.bang) {
      ctx.fillStyle = '#fff6d0';
      ctx.fillRect(x + 5 * k, y + 3 * k, 2 * k, 4 * k);
      ctx.fillRect(x + 5 * k, y + 8 * k, 2 * k, k);
    } else {
      ctx.font = `bold ${Math.round(7.5 * k)}px ${FD()}`;
      ctx.fillStyle = '#0a080c';
      ctx.fillText(inf.g, x + sz / 2 + Math.max(1, k / 3), y + sz / 2 + Math.max(1, k / 3));
      ctx.fillStyle = '#fff6d0';
      ctx.fillText(inf.g, x + sz / 2, y + sz / 2);
    }
  }
  ctx.restore();
  EMQ.length = 0;
}

/* 인물 그림은 졸개의 두 배쯤 된다 → 「캐릭터 크기 2배」에서도 1.5배까지만. heroU = 둘레 고리·빛·그림자의 크기 단위 */
function heroK() {
  return entK() > 1 ? 1.5 : 1;
}

const heroU = () => heroK() * 1.45;

function heroBox() {
  const P = G.P,
    ps = heroFrames(playerLook()).stand,
    k = heroK(),
    w = ps.w * k,
    h = ps.hgt * k;
  return {
    x0: R(P.x - w / 2) - 1,
    y0: R(P.y - h) - 2,
    x1: R(P.x + w / 2) + 1,
    y1: R(P.y + 2) + 3
  };
}

/* 플레이어 둘레의 따뜻한 빛: 크기(hk)마다 한 번만 그려 두고 다시 쓴다(매 장면 그라디언트를 만들지 않게) */
const GLOW_RES = 4,
  glowCache = {};

function heroGlow(hk) {
  if (glowCache[hk]) return glowCache[hk];
  const w = 52 * hk,
    h = 32 * hk,
    c = keepCanvas();
  c.width = Math.ceil(w * GLOW_RES);
  c.height = Math.ceil(h * GLOW_RES);
  const g = c.getContext('2d');
  g.scale(GLOW_RES, GLOW_RES);
  const lg = g.createRadialGradient(w / 2, h / 2 - 2 * hk, 3 * hk, w / 2, h / 2 - 2 * hk, 26 * hk);
  lg.addColorStop(0, 'rgba(255,230,160,0.14)');
  lg.addColorStop(1, 'rgba(255,230,160,0)');
  g.fillStyle = lg;
  g.beginPath();
  g.ellipse(w / 2, h / 2, 26 * hk, 16 * hk, 0, 0, TAU);
  g.fill();
  return (glowCache[hk] = c);
}

/* 적을 그릴 차례: 졸개와 옹기는 위쪽부터 그려 아래쪽이 앞에 온다. 엘리트와 보스는 커진 졸개에 가리지 않게 그 위에, 있던 차례로.
   싸움의 차례(G.enemies)는 건드리지 않는다 */
const FOE_ROW = [],
  FOE_TOP = [];

function foesInOrder() {
  FOE_ROW.length = FOE_TOP.length = 0;
  for (const e of G.enemies) (e.elite || e.boss || (!e.prop && EN[e.kind].c !== 'n') ? FOE_TOP : FOE_ROW).push(e);
  FOE_ROW.sort((a, c) => a.y - c.y);
  for (const e of FOE_TOP) FOE_ROW.push(e);
  return FOE_ROW;
}

/* 발밑의 고리: 언 것은 푸른 테, 변종은 제 빛깔의 점선 */
function drawFoeRings(e) {
  if (e.frz > 0) {
    b.strokeStyle = 'rgba(143,211,255,0.8)';
    b.lineWidth = 1;
    b.beginPath();
    b.ellipse(e.x, e.y, (e.r + 1) * entK(e), (e.r + 1) * 0.45 * entK(e), 0, 0, TAU);
    b.stroke();
  }
  if (e.vr) {
    b.globalAlpha = 0.9;
    pxRing(e.x, e.y, (e.r + 2) * entK(e), (e.r + 2) * 0.45 * entK(e), VARIANTS[e.vr].col, G.time * 8, 3, 2);
    b.globalAlpha = 1;
  }
}

function drawHero() {
  drawHeroBody();
  drawHpBar();
}

function drawHeroBody() {
  const P = G.P,
    M = G.hm,
    q = M && hmPose(M),
    F = M ? hmFrames(playerLook(), M) : heroFrames(playerLook()),
    k = heroK(),
    mo = meta.set.shake,
    // 「화면 흔들림」을 끄면 기울기·잔상도 끔
    hold = !!G.morph,
    now = hold ? G.time - G.morph.max + G.morph.t : G.time,
    wf = Math.floor(now * 9) % 4;
  let s = F.stand,
    dx = 0,
    dy = 0;
  if (P.hitT > 0 && mo) {
    s = F.leanB;
    dx = -(P.face || 1) * k;
  } else if (P.turnT > 0 && mo) s = F.leanF;
  else if (M && M.m === 'kick' && q.p > 0.18 && q.p < 0.62) s = F.walk[3];
  else if (P.moving) s = F.walk[wf];
  else if (M) s = mo && q.bx > 1.1 ? F.leanF : mo && q.bx < -1.1 ? F.leanB : q.by > 0.7 ? F.breathe : F.stand;
  else if (now % 1.4 > 0.95) s = F.breathe;
  if (P.hopT > 0) {
    const t = 1 - P.hopT / HOP_T;
    dy = -Math.round(Math.sin(t * Math.PI) * 5) * k;
    if (P.hopT < 0.05) s = F.breathe;
  }
  if (P.fast && mo && P.trail && !LOW)
    P.trail.forEach(([tx, ty], i) => drawSpr(F.walk[(wf + 3 - i) % 4], tx, ty, P.face < 0, false, k, 0.28 - i * 0.08));
  if (P.iframe > 0 && !hold && Math.floor(G.time * 20) % 2) return;
  // 맞은 뒤 깜빡임
  if (M && mo) {
    dx += q.bx * q.s * k;
    dy += Math.min(0, Math.round(q.by)) * k;
  }
  if (M) drawHeroMotion(M, q, P.x + dx, P.y + dy, k, false);
  drawSpr(s, P.x + dx, P.y + dy, (M ? q.s : P.face) < 0, P.iframe > 0.3 && !hold, k);
  if (M) drawHeroMotion(M, q, P.x + dx, P.y + dy, k, true);
}

function drawHpBar() {
  const P = G.P;
  const w = 14,
    x = R(P.x - w / 2),
    y = R(P.y + 2);
  b.fillStyle = '#000';
  b.fillRect(x - 1, y - 1, w + 2, 4);
  b.fillStyle = '#5a1a14';
  b.fillRect(x, y, w, 2);
  b.fillStyle = '#d24a34';
  b.fillRect(x, y, R(w * clamp(P.hp / P.maxHp, 0, 1)), 2);
}

function chev(x, y, a, col) {
  b.fillStyle = col;
  for (let i = 0; i < 3; i++) {
    const px = x + Math.cos(a) * -i + Math.cos(a + 1.57) * i,
      py = y + Math.sin(a) * -i + Math.sin(a + 1.57) * i,
      qx = x + Math.cos(a) * -i - Math.cos(a + 1.57) * i,
      qy = y + Math.sin(a) * -i - Math.sin(a + 1.57) * i;
    b.fillRect(R(px), R(py), 1, 1);
    b.fillRect(R(qx), R(qy), 1, 1);
  }
}

/* 적 머리 위의 표시: 독·피 빨기 점, 표적 표식. top = 그림 꼭대기 */
function drawFoeSigns(e, top) {
  if (e.dotT > 0) {
    b.fillStyle = e.drain ? '#ff5a5a' : '#b07fd0';
    b.fillRect(R(e.x - 1), R(top - 3), 2, 2);
  }
  if (e.mark > G.time) {
    b.fillStyle = '#ff5a3a';
    b.fillRect(R(e.x - 2), R(top - 6), 4, 1);
    b.fillRect(R(e.x - 1), R(top - 8), 2, 4);
  }
}

function edgeArrow(tx, ty, cx, cy, c) {
  const sx = tx - cx,
    sy = ty - cy;
  if (sx > 4 && sx < W - 4 && sy > 4 && sy < H - 4) return;
  const a = Math.atan2(sy - H / 2, sx - W / 2);
  const ex = clamp(W / 2 + Math.cos(a) * W, 8, W - 8),
    ey = clamp(H / 2 + Math.sin(a) * H, 14, H - 8);
  b.save();
  b.translate(R(ex), R(ey));
  b.rotate(a);
  b.fillStyle = c;
  b.beginPath();
  b.moveTo(5, 0);
  b.lineTo(-3, -4);
  b.lineTo(-3, 4);
  b.fill();
  b.restore();
}

/* 내 효과 진하기: 내 효과를 그리는 동안에만 붓의 투명도에 진하기를 곱한다.
   (따로 그린 뒤 얹는 방식은 휴대폰에서 프레임마다 그리기가 멈춰 느려졌다) */
const ALPHA_D =
  typeof CanvasRenderingContext2D !== 'undefined' &&
  Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha');

function fxLayer(draw) {
  const A = meta.set.fxA;
  if (!(A < 1) || !ALPHA_D) {
    draw();
    return;
  }
  Object.defineProperty(b, 'globalAlpha', {
    configurable: true,
    get() {
      return ALPHA_D.get.call(this) / A;
    },
    set(v) {
      ALPHA_D.set.call(this, v * A);
    }
  });
  b.globalAlpha = 1;
  try {
    draw();
  } finally {
    delete b.globalAlpha;
    ALPHA_D.set.call(b, 1);
  }
}

function drawNum(f, k) {
  b.globalAlpha = clamp(k * 2, 0, 1);
  const u = f.fe ? (1 - k) * f.max : 1;
  b.font =
    (f.big ? 10 : 8) + (u < 0.035 ? 6 : u < 0.075 ? 3 : 0) + (f.fe && f.crit ? 2 : 0) + 'px Silkscreen, monospace';
  b.textAlign = 'center';
  b.fillStyle = '#000';
  b.fillText(f.v, R(f.x) + 1, R(f.y) + 1);
  b.fillStyle = f.crit ? '#ff9a4a' : f.big ? '#ffd76a' : '#efe6d2';
  b.fillText(f.v, R(f.x), R(f.y));
  b.globalAlpha = 1;
}

function render() {
  if (!buf.width || !buf.height) return;
  {
    const hk = buf.width > W ? 2 : 1;
    b.setTransform(hk, 0, 0, hk, 0, 0);
  }
  b.imageSmoothingEnabled = false;
  if (!G) return drawTitleBg();
  bossWarm();
  mobWarm();
  const P = G.P;
  feSnap(buf.width > W ? 2 : 1);
  let cx = R(P.x - W / 2),
    cy = R(P.y - H / 2);
  const shk = Math.max(G.shake, FE.shake);
  if (shk > 0 && meta.set.shake) {
    cx += R(vrnd(-shk, shk));
    cy += R(vrnd(-shk, shk));
  }
  RCX = cx;
  RCY = cy;
  EMQ.length = 0;
  BUBQ.length = 0;
  EDGEQ.length = 0;
  drawGround(cx, cy);
  vfxGround(cx, cy);
  b.save();
  b.translate(-cx, -cy);
  drawScars();
  fxLayer(() => {
    drawZones();
    for (const w of wAll())
      if (w.R) {
        // 둘레를 지키는 무기의 고리: w.R 반지름 · w.pulse 친 뒤의 번쩍임
        const c = WD[w.id].auraCol || '#e0b048';
        w.pulse = (w.pulse || 0) - 0.016;
        b.globalAlpha = w.evo ? 0.85 : 0.55;
        pxRing(P.x, P.y - 3, w.R, w.R * 0.8, c, G.time * 8, 5, 3);
        if (w.pulse > 0) {
          b.globalAlpha = w.pulse * 1.2;
          b.fillStyle = dith(c, true);
          b.beginPath();
          b.ellipse(P.x, P.y - 3, w.R, w.R * 0.8, 0, 0, TAU);
          b.fill();
        }
        b.globalAlpha = 1;
      }
  });
  ruleRun('under');
  drawEZones(G.ezones, false);
  const warns = zWarns();
  for (const w of warns) drawWarn(w, 1);
  // depth-sorted: obstacles, enemies, player
  drawObstacles(cx, cy);
  for (const g of G.gems) {
    if (g.x < cx - 4 || g.x > cx + W + 4 || g.y < cy - 4 || g.y > cy + H + 4) continue;
    const c = g.v < 4 ? '#6fd3c1' : g.v < 15 ? '#7fb0ff' : '#ff7a8a';
    const x = R(g.x),
      y = R(g.y);
    b.fillStyle = c;
    b.fillRect(x - 1, y, 3, 1);
    b.fillRect(x, y - 1, 1, 3);
    b.fillStyle = '#fff';
    b.fillRect(x, y - 1, 1, 1);
  }
  for (const it of G.items) {
    if (it.x < cx - 10 || it.x > cx + W + 10 || it.y < cy - 12 || it.y > cy + H + 10) continue;
    const s = ICS[it.k];
    const bob = R(Math.sin(G.time * 4 + it.x));
    if (it.k === 'chest') {
      b.fillStyle = 'rgba(224,176,72,0.25)';
      b.fillRect(R(it.x - 7), R(it.y - 9 + bob), 14, 12);
    }
    b.drawImage(s, R(it.x - s.width / 2), R(it.y - s.height + bob));
  }
  const vx0 = cx - 40,
    vx1 = cx + W + 40,
    vy0 = cy - 16,
    vy1 = cy + H + 60;
  if (!LOW) {
    b.fillStyle = 'rgba(0,0,0,0.35)';
    b.beginPath();
    for (const e of G.enemies) {
      if (e.hidden || e.x < vx0 || e.x > vx1 || e.y < vy0 || e.y > vy1) continue;
      if (newElite(e.kind) || (e.boss && bigBoss(e.kind))) continue;
      // 그림자를 저마다 따로 그림
      const w = mobLook(e) ? mobPic(e.kind, 0).w * e.sc * 0.3 : 0,
        r = e.prop ? 4 : Math.max(e.r, w) * entK(e);
      b.rect(R(e.x - r), R(e.y - 1), R(r * 2), 2);
    }
    b.fill();
  }
  const foes = foesInOrder(),
    rings = () => {
      for (const e of foes) {
        if (e === FOE_TOP[0]) break;
        if (!e.hidden && !e.prop && e.x >= vx0 && e.x <= vx1 && e.y >= vy0 && e.y <= vy1) drawFoeRings(e);
      }
    };
  let row = true;
  // 졸개를 그리는 동안
  for (const e of foes) {
    if (e === FOE_TOP[0]) rings(), (row = false);
    if (e.hidden) continue;
    if (!e.boss && (e.x < vx0 || e.x > vx1 || e.y < vy0 || e.y > vy1)) continue;
    if (e.prop) {
      b.drawImage(ICS.pot, R(e.x - ICS.pot.width / 2), R(e.y - ICS.pot.height + 1));
      continue;
    }
    if (e.boss && bigBoss(e.kind)) {
      drawFoeSigns(e, drawBigBoss(e));
      continue;
    }
    const fr = eliteFrame(e),
      mob = mobLook(e),
      s = mob ? mobPic(e.kind, fr) : elitePic(e.kind, fr),
      nel = newElite(e.kind),
      esc = e.sc * entK(e);
    if (nel) {
      b.fillStyle = 'rgba(0,0,0,0.36)';
      b.beginPath();
      b.ellipse(e.x, e.y + 1, s.w * 0.34, 3.6, 0, 0, TAU);
      b.fill();
    }
    const flip = mob ? mobFlip(e) : e.left ? e.vx > 0 : e.vx < 0;
    const bob = e.fly ? Math.sin(e.bob) * 1.5 - 2 : (mob ? fr === 1 : Math.sin(e.bob) > 0) ? -1 : 0;
    if (e.boss && e.act && BSK[e.act].mv === 0 && Math.floor(G.time * 10) % 2) {
      b.fillStyle = 'rgba(255,60,40,0.35)';
      b.beginPath();
      b.ellipse(e.x, e.y, (e.r + 4) * entK(e), (e.r + 4) * 0.5 * entK(e), 0, 0, TAU);
      b.fill();
    }
    if (e.cs === 'wind' && Math.floor(G.time * 12) % 2) {
      b.fillStyle = 'rgba(255,90,60,0.5)';
      b.fillRect(R(e.x - 1), R(e.y - Math.max(e.r * 2, mob ? s.hgt : 0) * esc - 5), 2, 3);
    }
    const body = () =>
      drawSpr(
        s,
        e.x,
        e.y + bob + (nel ? 3 + s.foot : 0),
        flip,
        e.flash > 0,
        esc,
        e.fly && !e.boss ? 0.85 : 1
      );
    if (e.fe) feBody(e, body);
    else body();
    if (e.frz > 0) {
      const tp = e.y - s.hgt * esc - 2;
      b.fillStyle = '#cfefff';
      b.fillRect(R(e.x - 3), R(tp), 1, 1);
      b.fillRect(R(e.x + 2), R(tp + 1), 1, 1);
      b.fillRect(R(e.x), R(tp - 1), 1, 1);
    }
    if (!row) drawFoeRings(e);
    drawFoeSigns(e, e.y - s.hgt * esc);
    if (e.elite) {
      const w = nel ? 22 : 16,
        y = R(e.y) + (nel ? 6 : 2);
      b.fillStyle = '#000';
      b.fillRect(R(e.x - w / 2), y, w, 2);
      b.fillStyle = '#e0b048';
      b.fillRect(R(e.x - w / 2), y, R(w * Math.max(0, e.hp / e.maxHp)), 2);
    }
  }
  if (row) rings();
  feHalves();
  drawBits();
  const hk = heroU();
  shadow(P.x, P.y, 5 * hk);
  if (!LOW) {
    const g = heroGlow(hk);
    b.drawImage(
      g,
      R(P.x - g.width / (2 * GLOW_RES)),
      R(P.y - 3 * hk - g.height / (2 * GLOW_RES)),
      g.width / GLOW_RES,
      g.height / GLOW_RES
    );
  }
  const look = playerLook();
  if (look.aura) {
    b.globalAlpha = 0.25 + Math.sin(G.time * 3) * 0.1;
    b.fillStyle = look.aura;
    b.beginPath();
    b.ellipse(P.x, P.y - 7 * hk, 9 * hk, 10 * hk, 0, 0, TAU);
    b.fill();
    b.globalAlpha = 1;
    if (!LOW && vrand() < 0.15) particle(P.x + vrnd(-5, 5) * hk, P.y - vrnd(2, 12) * hk, look.aura, 1, 8, 0.6);
  }
  fxLayer(() => {
    for (const w of wAll()) {
      if (w.pos && w.pos.length)
        for (const [x, y, a] of w.pos) (SHOTS[w.look] || SHOT_BASE[w.look] || SHOT_BASE.dot)(b, w, R(x), R(y), a);
      for (const [a, len] of w.beams || []) {
        const r0 = Math.min(10, len * 0.5);
        b.globalAlpha = 0.55;
        b.strokeStyle = w.beamCol || '#bfe8ff';
        b.lineWidth = 3;
        b.beginPath();
        b.moveTo(P.x + Math.cos(a) * r0, P.y - 3 + Math.sin(a) * r0);
        b.lineTo(P.x + Math.cos(a) * len, P.y - 3 + Math.sin(a) * len);
        b.stroke();
        b.globalAlpha = 1;
        b.strokeStyle = '#ffffff';
        b.lineWidth = 1;
        b.stroke();
      }
    }
    for (const p of G.projs) {
      const f = SHOTS[p.kind] || SHOT_BASE[p.kind] || SHOT_BASE.dot;
      f(b, p, R(p.x), R(p.y), Math.atan2(p.vy, p.vx));
    }
  });
  drawHeroBody();
  fxLayer(() => {
    for (const f of G.fx) {
      if (f.t === 'num') continue;
      const k = f.max ? f.life / f.max : 1;
      if (f.t === 'p') {
        b.globalAlpha = clamp(k, 0, 1);
        b.fillStyle = f.col;
        b.fillRect(R(f.x), R(f.y), 1, 1);
        b.globalAlpha = 1;
      } else if (f.t === 'num') drawNum(f, k);
      else if (f.t === 'slash') {
        if (f.life > f.max) continue;
        if (f.fe) {
          feSlash(f, k);
          continue;
        }
        b.globalAlpha = clamp(k, 0, 1);
        b.strokeStyle = f.col || '#efe6d2';
        b.lineWidth = 3;
        b.beginPath();
        b.arc(f.x, f.y - 3, f.r * 0.8, f.a - f.half, f.a + f.half);
        b.stroke();
        b.strokeStyle = '#c23b2a';
        b.lineWidth = 1;
        b.beginPath();
        b.arc(f.x, f.y - 3, f.r * 0.95, f.a - f.half * 0.8, f.a + f.half * 0.8);
        b.stroke();
        b.globalAlpha = 1;
      } else if (f.t === 'ring') {
        const r = Math.max(0.5, f.r + (f.maxR - f.r) * (1 - k));
        b.globalAlpha = clamp(k, 0, 1);
        b.strokeStyle = f.col;
        b.lineWidth = 2;
        b.beginPath();
        b.ellipse(f.x, f.y, r, r * 0.8, 0, 0, TAU);
        b.stroke();
        b.globalAlpha = 1;
      } else if (f.t === 'wave') {
        if (f.r <= 3) continue;
        b.strokeStyle = f.col || '#c23b2a';
        b.globalAlpha = 0.8;
        b.lineWidth = 3;
        b.beginPath();
        b.ellipse(f.x, f.y, f.r, f.r * 0.8, 0, 0, TAU);
        b.stroke();
        b.strokeStyle = 'rgba(224,176,72,0.9)';
        b.lineWidth = 1;
        b.beginPath();
        b.ellipse(f.x, f.y, f.r - 3, (f.r - 3) * 0.8, 0, 0, TAU);
        b.stroke();
        b.globalAlpha = 1;
      } else if (f.t === 'bolt') {
        b.globalAlpha = clamp(k, 0, 1);
        b.strokeStyle = f.col || '#fff6c0';
        b.lineWidth = 2;
        b.beginPath();
        let x = f.x,
          y = f.y - H;
        b.moveTo(x, y);
        let sd = f.seed;
        while (y < f.y) {
          y += 8;
          sd = (sd * 9301 + 49297) % 233280;
          x += (sd / 233280 - 0.5) * 10;
          b.lineTo(x, Math.min(y, f.y));
        }
        b.stroke();
        b.fillStyle = 'rgba(255,246,192,0.5)';
        b.beginPath();
        b.ellipse(f.x, f.y, 8, 6, 0, 0, TAU);
        b.fill();
        b.globalAlpha = 1;
      } else if (f.t === 'chain') {
        b.globalAlpha = clamp(k, 0, 1);
        b.strokeStyle = f.col;
        b.lineWidth = 2;
        b.beginPath();
        f.pts.forEach((p, i) => (i ? b.lineTo(p[0], p[1]) : b.moveTo(p[0], p[1])));
        b.stroke();
        b.strokeStyle = '#ffd0c0';
        b.lineWidth = 1;
        b.stroke();
        b.globalAlpha = 1;
      } else if (f.t === 'beam') {
        b.save();
        b.translate(f.x, f.y);
        b.rotate(f.a);
        b.globalAlpha = clamp(k, 0, 1) * 0.6;
        b.fillStyle = f.col;
        b.fillRect(0, -f.w / 2, f.len, f.w);
        b.globalAlpha = clamp(k, 0, 1);
        b.fillStyle = f.col === '#1a1418' ? '#3a3540' : '#fff';
        b.fillRect(0, -1, f.len, 2);
        b.restore();
        b.globalAlpha = 1;
      } else if (f.t === 'crack') {
        const k = f.life / f.max,
          grow = Math.min(1, (1 - k) * 4);
        b.globalAlpha = Math.min(1, k * 2);
        b.beginPath();
        for (let i = 0; i < f.n; i++) {
          const a = f.a0 + (i / f.n) * TAU,
            L = f.R * grow * (0.75 + 0.25 * Math.sin(i * 7.3));
          b.moveTo(R(f.x), R(f.y));
          b.lineTo(R(f.x + Math.cos(a + 0.25) * L * 0.4), R(f.y + Math.sin(a + 0.25) * L * 0.4 * 0.7));
          b.lineTo(R(f.x + Math.cos(a - 0.2) * L * 0.75), R(f.y + Math.sin(a - 0.2) * L * 0.75 * 0.7));
          b.lineTo(R(f.x + Math.cos(a + 0.1) * L), R(f.y + Math.sin(a + 0.1) * L * 0.7));
        }
        b.strokeStyle = '#1e1208';
        // 어두운 틈
        b.lineWidth = 4;
        b.stroke();
        b.strokeStyle = '#e8cfa0';
        // 밝은 흙 가장자리(갈색 땅 위에서 보이게)
        b.lineWidth = 1.5;
        b.stroke();
        b.globalAlpha = 1;
      } else if (f.t === 'glyph') {
        b.font = (f.big ? 'bold 16px ' : 'bold 13px ') + FD();
        b.textAlign = 'center';
        b.fillStyle = 'rgba(0,0,0,0.3)';
        b.fillRect(R(f.x - 3), R(f.y), 6, 2);
        b.fillStyle = '#0a080c';
        b.fillText(f.ch, R(f.x) + 1, R(f.y - f.h) + 1);
        b.fillStyle = f.big ? '#ffd76a' : '#efe6d2';
        b.fillText(f.ch, R(f.x), R(f.y - f.h));
      }
    }
  });
  vfxLight(cx, cy);
  // 테와 선만 어둠과 적 위에 그린다(vfx_read). 바닥은 위에서 인물 밑에 이미 그렸다
  drawEZoneRims();
  for (const w of warns) drawWarn(w, 2);
  feDraw();
  for (const f of G.fx) if (f.t === 'num') drawNum(f, f.max ? f.life / f.max : 1);
  for (const q of G.ebul) {
    if (q.spr) {
      drawBossBul(q);
      continue;
    }
    const x = R(q.x),
      y = R(q.y);
    b.fillStyle = 'rgba(18,4,12,0.6)';
    b.fillRect(x - 3, y - 1, 6, 2);
    b.fillRect(x - 1, y - 3, 2, 6);
    b.fillRect(x - 2, y - 2, 4, 4);
    b.fillStyle = q.col || '#ff5a8a';
    b.fillRect(x - 2, y - 1, 4, 2);
    b.fillRect(x - 1, y - 2, 2, 4);
    b.fillStyle = '#fff';
    b.fillRect(x, y - 1, 1, 1);
  }
  drawHpBar();
  ruleRun('over');
  b.restore();
  if (vig.width && vig.height) b.drawImage(vig, 0, 0);
  if (G.dark > 0) {
    const px = P.x - cx,
      py = P.y - cy - 6,
      g = b.createRadialGradient(px, py, 22, px, py, 64);
    g.addColorStop(0, 'rgba(4,2,8,0)');
    g.addColorStop(1, `rgba(4,2,8,${Math.min(0.96, G.dark * 0.5)})`);
    b.fillStyle = g;
    b.fillRect(0, 0, W, H);
  }
  const bt = G.boss || G.mid;
  if (bt && !bt.hidden) edgeArrow(bt.x, bt.y, cx, cy, '#ff5a3a');
  if (G.flash) {
    b.fillStyle = `rgba(${G.flash.c},${Math.min(0.6, G.flash.t)})`;
    b.fillRect(0, 0, W, H);
  }
  if (P.hp / P.maxHp < 0.3) {
    b.fillStyle = `rgba(160,20,10,${0.12 + Math.sin(G.time * 6) * 0.06})`;
    b.fillRect(0, 0, W, H);
  }
  if (G.pull) {
    b.fillStyle = !G.pull.mag
      ? 'rgba(255,90,170,0.08)'
      : G.pull.spd > 0
        ? 'rgba(90,140,255,0.10)'
        : 'rgba(255,120,80,0.10)';
    b.fillRect(0, 0, W, H);
  }
  feInk(cx, cy);
  blit();
  if (!feBusy()) {
    drawEmblems();
    drawBubbles();
  }
  feStamp();
  if (joy && joy.active && !modal && meta.set.joy) {
    ctx.save();
    ctx.scale(DPR, DPR);
    ctx.strokeStyle = 'rgba(239,230,210,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(joy.ox, joy.oy, 36, 0, TAU);
    ctx.stroke();
    const dx = joy.x - joy.ox,
      dy = joy.y - joy.oy,
      d = Math.hypot(dx, dy),
      m = Math.min(d, 36) / (d || 1);
    ctx.fillStyle = 'rgba(239,230,210,0.35)';
    ctx.beginPath();
    ctx.arc(joy.ox + dx * m, joy.oy + dy * m, 14, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function blit() {
  if (!buf.width || !buf.height || !cvs.width || !cvs.height) return;
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const v = feView();
  if (v) ctx.drawImage(buf, v[0], v[1], v[2], v[3], 0, 0, W * S * DPR, H * S * DPR);
  else ctx.drawImage(buf, 0, 0, buf.width, buf.height, 0, 0, W * S * DPR, H * S * DPR);
}

/* 효과의 임자를 알리는 작은 패: 무기는 아이콘, 직업 기술은 글자, 보스는 느낌표 */
function embInfo(src) {
  if (src === 'boss') return {bg: '#7a2018', bd: '#ff5a3a', bang: 1};
  if (src === 'call') return {bg: '#4a3a30', bd: '#fff6d0', g: GAME.callMark || '!'};
  if (src === 'ult') return {bg: '#7a2018', bd: '#e0b048', g: ULT[G.cid].g || '!'};
  const d = WD[src];
  if (!d) return null;
  if (d.type === 'c') return {bg: d.col, bd: '#e0b048', g: d.g || d.name[0]};
  return {bg: '#2a2228', bd: '#e0b048', ic: ICS[src]};
}
/* 두루 쓰는 탄의 모습. 테마는 defShot(이름, (b, p, x, y, a) => …)으로 더한다. p.col = 색, p.r = 반지름 */
const SHOT_BASE = {
  dot(b, p, x, y) {
    b.fillStyle = p.col || '#e0b048';
    b.fillRect(x - 1, y - 1, 3, 3);
    b.fillStyle = '#fff3c0';
    b.fillRect(x, y, 1, 1);
  },
  orb(b, p, x, y) {
    const r = Math.max(2, R(p.r || 3));
    b.fillStyle = p.col || '#8fd3ff';
    b.beginPath();
    b.arc(x, y, r, 0, TAU);
    b.fill();
    b.fillStyle = '#ffffff';
    b.fillRect(x - 1, y - 1, 1, 1);
  },
  line(b, p, x, y, a) {
    b.strokeStyle = p.col || '#dfe6f0';
    b.lineWidth = 1;
    b.beginPath();
    b.moveTo(x - Math.cos(a) * 6, y - Math.sin(a) * 6);
    b.lineTo(x, y);
    b.stroke();
    b.fillStyle = '#ffffff';
    b.fillRect(x, y, 1, 1);
  },
  blade(b, p, x, y, a) {
    const s = R(p.r || 6);
    b.save();
    b.translate(x, y);
    b.rotate(p.spin || a);
    b.fillStyle = p.col || '#dfe6f0';
    b.fillRect(-s, -1, s * 2, 2);
    b.fillStyle = '#4a3a30';
    b.fillRect(-1, -s * 0.6, 2, s * 1.2);
    b.restore();
  },
  wind(b, p, x, y, a) {
    b.globalAlpha = clamp((p.life || 1) * 2, 0, 1);
    b.strokeStyle = p.col || '#efe6d2';
    b.lineWidth = 1;
    for (const [d, h] of [[0.5, 0.9], [1, 0.6]]) {
      b.beginPath();
      b.arc(x - Math.cos(a) * p.r * d, y - Math.sin(a) * p.r * d, p.r, a - h, a + h);
      b.stroke();
    }
    b.globalAlpha = 1;
  }
};
/* 보스와 물건의 말풍선: 화면 글자로, 화면 안에 들게. 인물을 가리면 위나 아래로 비킨다 */
const BUBW = new Map();
function drawBubbles() {
  if (!BUBQ.length) return;
  const k = S * DPR,
    fs = clamp(6.5 * S, 12, 18) * DPR,
    u = fs / 6.5,
    d = Math.max(1, Math.round(u)),
    VW = W * k,
    VH = H * k,
    px = (G.P.x - RCX) * k,
    py = (G.P.y - RCY) * k,
    hh = 30 * heroK() * k,
    hw = 12 * heroK() * k;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `bold ${Math.round(fs)}px ${FD()}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  for (const q of BUBQ) {
    const ck = q.txt + '|' + fs;
    if (!BUBW.has(ck)) {
      if (BUBW.size > 80) BUBW.clear();
      BUBW.set(ck, ctx.measureText(q.txt).width);
    }
    const pw = Math.round(BUBW.get(ck) + 8 * u),
      ph = Math.round(fs + 5 * u),
      bx = Math.round(clamp(q.x * k - pw / 2, 4 * u, VW - pw - 4 * u));
    let by = clamp(Math.round(q.y * k - ph - 5 * u), 56 * DPR, VH - ph - 4 * u);
    if (bx < px + hw && bx + pw > px - hw && by < py && by + ph > py - hh) by = clamp(q.y * k > py ? py + 6 * u : py - hh - ph - 6 * u, 4 * u, VH - ph - 4 * u);
    const tx = Math.round(clamp(q.x * k, bx + 3 * u, bx + pw - 3 * u));
    ctx.globalAlpha = q.a == null ? 1 : q.a;
    ctx.fillStyle = '#0a080c';
    ctx.fillRect(bx - d, by - d, pw + 2 * d, ph + 2 * d);
    ctx.fillRect(tx - 2 * d, by + ph, 4 * d, 2 * d);
    ctx.fillStyle = q.col || '#c8402c';
    ctx.fillRect(bx, by, pw, ph);
    ctx.fillStyle = '#f4ecd8';
    ctx.fillRect(bx + d, by + d, pw - 2 * d, ph - 2 * d);
    ctx.fillRect(tx - d, by + ph - d, 2 * d, 2 * d);
    ctx.fillStyle = '#2a1a14';
    ctx.fillText(q.txt, bx + pw / 2, by + ph / 2 + d * 0.5);
  }
  ctx.restore();
}
/* 두루 쓰는 장애물 */
const OBST_BASE = {
  rock(b, x, y, r) {
  b.fillStyle = '#5a5448';
  b.beginPath();
  b.ellipse(x, y - r * 0.6, r, r * 0.8, 0, 0, TAU);
  b.fill();
  b.fillStyle = '#7a7262';
  b.fillRect(x - r * 0.5, y - r * 1.2, r * 0.6, 2);
},
  tree(b, x, y, r) {
  b.fillStyle = '#4a3a30';
  b.fillRect(x - 1, y - 6, 2, 6);
  b.fillStyle = '#2a4a3a';
  for (let i = 0; i < 3; i++) {
    b.beginPath();
    b.moveTo(x, y - 26 + i * 6);
    b.lineTo(x - r + i, y - 12 + i * 4);
    b.lineTo(x + r - i, y - 12 + i * 4);
    b.fill();
  }
}
};
for (const k in OBST_BASE) if (!OBST[k]) OBST[k] = OBST_BASE[k];
/* 줍는 물건과 깨는 항아리. 테마는 defGame의 icons = {heal: g => …}로 바꾼다(10×10) */
const ITEM_BASE = {
  heal: g => g.e(5, 6, 4.4, 3, '#8a5424').e(5, 5, 4, 2.6, '#e0a860').r(3, 4, 1, 2, '#fff0c8').r(6, 4, 1, 2, '#8a5424'),
  coin: g => g.e(5, 5.4, 3, 3, '#8a6414').e(5, 5, 2.6, 2.6, '#ffd040').r(4, 3, 1, 3, '#fff6c0'),
  pouch: g => g.e(5, 6.4, 4, 3.2, '#7a4ab0').e(4, 6, 2, 2, '#a878e0').r(3, 2, 4, 2, '#c9a24a').r(4, 0, 1, 2, '#7a4ab0').r(6, 1, 1, 1, '#7a4ab0'),
  chest: g => g.r(0, 3, 10, 7, '#3a2414').r(1, 4, 8, 5, '#a8703a').r(1, 4, 8, 1, '#d8a060').r(0, 6, 10, 1, '#3a2414').r(4, 5, 2, 3, '#ffd040'),
  pot: g => g.e(5, 6.4, 3.6, 3.2, '#5a3018').e(5, 6, 3.2, 2.8, '#a8643a').r(3, 1, 4, 2, '#7a4424').r(3, 5, 1, 2, '#d8986a')
};
for (const k in ITEM_BASE) if (!ICS[k]) regIcon(k, (GAME.icons || {})[k] || ITEM_BASE[k], 10);
