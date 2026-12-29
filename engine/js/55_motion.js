/* ======================= 인물의 공격 모션 =======================
   무기·기술이 나가는 순간 그 물건을 손에 들고 움직인다. 보이기만 한다: 위력·범위·대기·판의 난수를 읽지도 바꾸지도 않는다.
   여럿이 한꺼번에 나가도 하나만, 가장 오래 못 보인 것부터 보인다. defWeapon의 motion = [동작, 물건(defHeld)].
   동작: swing 휘두르기 · thrust 내지르기 · shoot 쏘기 · throw 던지기 · spin 돌리기 · up 치켜들기 · push 밀치기 · draw 활 당기기 · play 연주 · kick 차 올리기
   모든 셈은 「오른쪽을 볼 때」로 하고, 왼쪽을 볼 때는 거울처럼 뒤집는다 */
let HM_ON = true;

/* 동작의 길이(초)와 물건이 나가는 때(길이의 몇 할) */
const HM_T = {
    swing: 0.52,
    thrust: 0.46,
    shoot: 0.4,
    throw: 0.46,
    spin: 0.62,
    up: 0.6,
    push: 0.32,
    draw: 0.52,
    play: 0.6,
    kick: 0.5
  },
  HM_HIT = {
    swing: 0.42,
    thrust: 0.4,
    shoot: 0.24,
    throw: 0.46,
    spin: 0.3,
    up: 0.36,
    push: 0.3,
    draw: 0.5,
    play: 0.3,
    kick: 0.34
  };

/* 보는 쪽: 겨누는 동작(HM_AIM)은 가장 가까운 요괴 쪽, 나머지는 걷는 쪽.
   먹탄·결 따라 베기·가죽 채찍·황소 들이받기는 요괴에게 나가지만 휘두르기·밀치기라 걷는 쪽을 그대로 본다(2026-12-24 사용자 결정: 나갈 때마다 좌우로 돌지 않게) */
const HM_AIM = new Set(['throw', 'shoot', 'thrust', 'draw']),
  HM_SEE = 200;

// 이 안에 요괴가 있어야 미리 준비 자세를 잡고, 그 요괴를 겨눈다
const HM_LINE = '#0b0912';

const HM_K = 0.62,
  // 물건 그림의 배율
  HM_C = 36,
  // 물건 그림 한가운데(손)
  HM_N = 48,
  // 한 바퀴를 몇 각도로 나누나
  HM_SPR = {};

// 물건 + 각도 → 그림. 처음 쓸 때 한 장만 만든다(물건마다 많아야 48장)
function hmSpr(art, a) {
  const i = ((Math.round((a / TAU) * HM_N) % HM_N) + HM_N) % HM_N,
    key = art + i;
  if (HM_SPR[key]) return HM_SPR[key];
  const c = new SPX(HM_C * 2, HM_C * 2, HM_K),
    C = Math.cos((i / HM_N) * TAU),
    S1 = Math.sin((i / HM_N) * TAU),
    at = (x, y) => [HM_C + x * C - y * S1, HM_C + x * S1 + y * C];
  const q = {
    p: (l, k) => (
      c.p(
        l.map(([x, y]) => at(x, y)),
        k
      ),
      q
    ),
    l: (x0, y0, x1, y1, k, t) => (c.l(...at(x0, y0), ...at(x1, y1), k, t), q),
    e: (x, y, r, k) => {
      const [X, Y] = at(x, y);
      c.e(X - r, Y - r, X + r, Y + r, k);
      return q;
    }
  };
  HM_ART[art](q);
  const n = c.paint(HM_LINE);
  let f = null;
  return (HM_SPR[key] = {
    w: n.width,
    hgt: n.height,
    pad: 0,
    n,
    get f() {
      return f || (f = flipCanvas(n));
    }
  });
}

/* ===== 언제 무엇을 보일지 ===== */
const hmOf = id => HM_TAB[id] || null;

/* 준비 자세를 시작할 때(나가기 몇 초 전) */
const hmLead = m => HM_HIT[m] * HM_T[m];

/* 무기 하나를 돌린 뒤: 재사용 대기(w.t)가 다시 찼으면 나간 것(used), 준비할 때가 됐거나 0.1초 안에 되면 곧 나갈 것(soon에 [이름, 남은 시간]) */
function hmSee(w, t0, used, soon) {
  const m = hmOf(w.id),
    out = w.t > (t0 || 0) + 0.05;
  if (!m) return;
  if (out) used.push(w.id);
  else if (w.t > 0 && w.t <= hmLead(m[0]) + 0.1) soon.push([w.id, w.t]);
}

/* 이 장면에 나간 것과 곧 나갈 것 가운데 하나를 골라 보인다 */
function hmPick(used, soon) {
  if (!HM_ON || !(used.length || soon.length)) return;
  const M = G.hm;
  if (M && (M.lock || 1 - M.t / M.max < (M.m === 'play' ? 0.72 : Math.min(0.78, HM_HIT[M.m] + 0.3)))) return;
  // 하던 동작을 거두는 중부터 다음 동작
  if (soon.length && !nearest(G.P.x, G.P.y, HM_SEE)) soon = [];
  const L = G.hmLast;
  let id = null,
    left = 0;
  for (const [k, t] of [...soon, ...used.map(k => [k, 0])]) {
    if (L[k] && G.time - L[k] < 0.3) continue;
    // 미리 시작한 동작을 나가는 순간에 되풀이하지 않게
    if (id === null || (L[k] || 0) < (L[id] || 0)) {
      id = k;
      left = t;
    }
  }
  if (id === null || left > hmLead(hmOf(id)[0])) return;
  // 오래 못 보인 것이 곧 준비할 참이면, 먼저 온 것에 자리를 내주지 않고 기다린다
  L[id] = G.time + 0.001;
  // 0은 「아직 안 보임」
  heroMotion(id, ...hmOf(id));
  G.hm.t = G.hm.max - Math.max(0, hmLead(G.hm.m) - left);
}

/* 동작 시작. long을 주면 그 길이로, 끝날 때까지 다른 동작이 끼어들지 못한다(필살기) */
function heroMotion(id, m, art, long) {
  if (!HM_ON) return;
  const P = G.P,
    old = G.hm && hmPose(G.hm),
    e = HM_AIM.has(m) && !(WD[id] && WD[id].ahead) ? nearest(P.x, P.y, HM_SEE) : null,
    s = e ? Math.sign(e.x - P.x) || P.face || 1 : 0,
    // 겨눈 쪽. 0이면 걷는 쪽(hmSide)
    a = e ? Math.atan2(e.y - P.y, Math.abs(e.x - P.x)) : 0,
    // 겨누는 높이(오른쪽을 볼 때)
    max = long || HM_T[m];
  G.hm = {
    id,
    m,
    art,
    s,
    a,
    t: max,
    max,
    lock: !!long,
    from: null
  };
  if (old && old.s === hmSide(G.hm)) G.hm.from = old;
}

/* 지금 보는 쪽: 겨눈 쪽을 지키고, 겨누지 않는 동작은 도중에 돌아서면 함께 돌아선다 */
const hmSide = M => M.s || G.P.face || 1;

function hmTick(dt) {
  if (G.hm && (G.hm.t -= dt) <= 0) G.hm = null;
}

/* ===== 자세 ===== */
const hmEase = (x, a, z) => {
  const v = clamp((x - a) / (z - a), 0, 1);
  return v * v * (3 - 2 * v);
};

/* 열쇠 자세 [[때, 값, 빠르기]...] 사이를 잇는다. 빠르기: 0 부드럽게 · 1 점점 빨라짐(내려칠 때) · 2 점점 느려짐(멈출 때) */
function hmKey(p, K) {
  let i = 0;
  while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const [t0, v0] = K[i],
    [t1, v1, q] = K[i + 1],
    v = clamp((p - t0) / (t1 - t0), 0, 1);
  return v0 + (v1 - v0) * (q === 1 ? v * v : q === 2 ? 1 - (1 - v) * (1 - v) : v * v * (3 - 2 * v));
}

const HM_REST = 0.95;

// 팔을 내린 각도(아래가 +)
/* 동작마다: arm 팔 각도 · wr 손목(물건이 팔보다 뒤처졌다가 앞서는 만큼) · len 팔 길이 · bx·by 몸이 앞뒤·위아래로 */
// prettier-ignore
const HM_POSE = {
  swing: {
    arm: [[0, HM_REST], [0.26, -2.15, 2], [0.34, -2.3], [0.48, 0.35, 1], [0.62, 0.95, 2], [1, HM_REST]],
    wr: [[0, 0], [0.26, -0.7, 2], [0.4, -0.55], [0.52, 0.3, 1], [0.64, 0.45, 2], [1, 0.1]],
    len: [[0, 5], [0.3, 4.5], [0.48, 7.5, 1], [0.66, 6.5], [1, 5]],
    bx: [[0, 0], [0.28, -1.6, 2], [0.48, 2.4, 1], [0.7, 1.8], [1, 0]],
    by: [[0, 0], [0.3, -1, 2], [0.48, 1, 1], [0.64, 0.6], [1, 0]]
  },
  thrust: {
    arm: [[0, 0.5], [0.26, 0.25, 2], [0.42, 0, 1], [0.62, 0], [1, 0.5]],
    wr: [[0, 0.2], [0.26, -0.15], [0.42, 0, 1], [1, 0.2]],
    len: [[0, 5], [0.28, 0.5, 2], [0.42, 9, 1], [0.58, 8.5], [1, 5]],
    bx: [[0, 0], [0.28, -2, 2], [0.42, 3, 1], [0.6, 2.6], [1, 0]],
    by: [[0, 0], [0.28, 0.6], [0.42, 0, 1], [1, 0]]
  },
  shoot: {
    arm: [[0, 0.6], [0.2, 0, 2], [0.25, 0], [0.34, -0.4, 2], [0.62, 0.08], [0.78, 0], [1, 0.6]],
    wr: [[0, 0.15], [0.2, 0], [0.34, -0.15, 2], [0.6, 0], [1, 0.15]],
    len: [[0, 5], [0.2, 6.5], [0.25, 6.5], [0.32, 3, 2], [0.62, 6], [1, 5]],
    bx: [[0, 0], [0.2, 0.6], [0.25, 0.6], [0.34, -2, 2], [0.7, 0], [1, 0]],
    by: [[0, 0], [0.34, -0.4], [0.6, 0], [1, 0]]
  },
  throw: {
    arm: [[0, HM_REST], [0.28, -2.3, 2], [0.34, -2.4], [0.5, 0, 1], [0.66, 0.9, 2], [1, HM_REST]],
    wr: [[0, 0], [0.3, -0.5, 2], [0.48, 0.1, 1], [1, 0]],
    len: [[0, 5], [0.3, 4.5], [0.48, 8, 1], [0.66, 6], [1, 5]],
    bx: [[0, 0], [0.3, -1.6, 2], [0.5, 2.2, 1], [0.7, 1.4], [1, 0]],
    by: [[0, 0], [0.3, -0.6], [0.5, 0.6, 1], [1, 0]]
  },
  spin: {
    arm: [[0, HM_REST], [0.18, HM_REST + 0.7, 2], [0.28, HM_REST - 0.4, 1], [0.8, HM_REST - TAU], [1, HM_REST - TAU]],
    wr: [[0, 0], [0.2, 0.3], [0.34, 0.4], [0.8, 0.25], [1, 0]],
    len: [[0, 5], [0.3, 6.5], [0.75, 6.5], [1, 5]],
    bx: [[0, 0], [0.2, -1], [0.4, 1], [0.6, -1], [0.8, 0.6], [1, 0]],
    by: [[0, 0], [0.3, -1], [0.7, -0.6], [1, 0]]
  },
  up: {
    arm: [[0, HM_REST], [0.1, HM_REST + 0.25], [0.34, -1.75, 2], [0.46, -1.5], [0.74, -1.55], [1, HM_REST]],
    wr: [[0, 0], [0.3, -0.35], [0.46, 0], [0.74, 0], [1, 0.1]],
    len: [[0, 5], [0.1, 4], [0.34, 8.5, 2], [0.74, 8], [1, 5]],
    bx: [[0, 0], [1, 0]],
    by: [[0, 0], [0.12, 1, 2], [0.34, -1.6, 2], [0.74, -1], [1, 0]]
  },
  push: {
    // 팔은 몸 그림 그대로, 몸만 앞으로
    arm: [[0, HM_REST], [1, HM_REST]],
    wr: [[0, 0], [1, 0]],
    len: [[0, 5], [1, 5]],
    bx: [[0, 0], [0.3, 3, 1], [0.5, 2.6], [1, 0]],
    by: [[0, 0], [0.3, 0.6], [1, 0]]
  },
  draw: {
    // 팔을 뻗어 겨누고, 시위를 당겼다가 놓는다
    arm: [[0, 0.7], [0.2, -0.12, 2], [0.5, 0], [0.56, -0.12, 2], [0.8, 0], [1, 0.7]],
    wr: [[0, 0.1], [0.2, 0.12], [0.5, 0], [0.56, 0.12, 2], [0.8, 0], [1, 0.1]],
    len: [[0, 4], [0.2, 6], [0.5, 6.6], [0.56, 5.6, 2], [0.8, 6], [1, 4]],
    bx: [[0, 0], [0.3, -1.4, 2], [0.5, -1.8], [0.58, 0.6, 1], [1, 0]],
    by: [[0, 0], [0.4, 0.4], [0.56, -0.5], [1, 0]]
  },
  play: {
    // 악기는 품에 두고 손이 두 번 오르내린다(손은 hmPlay가 그림)
    arm: [[0, 0.8], [0.16, -0.7, 2], [0.3, 0.75, 1], [0.46, -0.5, 2], [0.6, 0.75, 1], [0.76, -0.1, 2], [1, 0.8]],
    wr: [[0, 0], [1, 0]],
    len: [[0, 5], [0.16, 6], [0.3, 6.5, 1], [0.6, 6.5], [1, 5]],
    bx: [[0, 0], [0.3, 0.8], [0.6, -0.6], [1, 0]],
    by: [[0, 0], [0.16, -0.8], [0.3, 0.9, 1], [0.46, -0.6], [0.6, 0.9, 1], [1, 0]]
  },
  kick: {
    // 발로 차 올린다(팔과 제기는 hmKick이 그림)
    arm: [[0, 0.9], [0.34, 0.1, 2], [0.7, 0.2], [1, 0.9]],
    wr: [[0, 0], [1, 0]],
    len: [[0, 5], [0.34, 6], [1, 5]],
    bx: [[0, 0], [0.3, -0.8], [1, 0]],
    by: [[0, 0], [0.16, 0.8], [0.34, -1.6, 2], [0.6, -0.8], [1, 0]]
  }
};

/* p 때의 팔(오른쪽을 볼 때): arm 팔 각도 · a 물건 각도 · len 팔 길이. 겨누는 동작은 요괴가 있는 높이만큼 기운다(던지기는 머리 위로 넘기므로 그대로) */
function hmArm(M, p) {
  const K = HM_POSE[M.m],
    arm = (M.m === 'throw' ? 0 : M.a) + hmKey(p, K.arm);
  return {
    arm,
    a: arm + hmKey(p, K.wr),
    len: hmKey(p, K.len)
  };
}

function hmPose(M) {
  const p = 1 - M.t / M.max,
    K = HM_POSE[M.m],
    q = hmArm(M, p),
    F = M.from,
    v = F ? 1 - hmEase(p, 0, 0.2) : 0;
  // 하던 자세에서 이어서
  let bx = hmKey(p, K.bx),
    by = hmKey(p, K.by);
  if (v > 0) {
    const turn = (x, y) => x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * v;
    // 가까운 쪽으로 돌아서
    q.arm = turn(q.arm, F.arm);
    q.a = turn(q.a, F.a);
    q.len += (F.len - q.len) * v;
    bx += (F.bx - bx) * v;
    by += (F.by - by) * v;
  }
  const back = M.m !== 'up' && Math.sin(q.arm) < -0.35 && Math.cos(q.arm) < 0.1;
  // 어깨 뒤로 넘긴 동안은 몸 뒤에 그림
  return {
    ...q,
    p,
    s: hmSide(M),
    bx,
    by,
    back,
    on: !(M.m === 'throw' && p > 0.5)
  };
}

/* 어깨 → 손(화면 좌표) */
function hmHand(q, x, y, k) {
  const sx = x + q.s * 2.5 * k,
    sy = y - 11.5 * k;
  return {
    sx,
    sy,
    hx: sx + q.s * Math.cos(q.arm) * q.len * k,
    hy: sy + Math.sin(q.arm) * q.len * k
  };
}

/* ===== 그리기 ===== */
/* 동작하는 동안의 몸: 앞팔과 그 손에 든 물건을 빼고(noarm), 등에 진 것을 꺼내 쓰면 그것도 뺀다. 나머지는 평소와 한 칸도 다르지 않다 */
function hmFrames(L, M) {
  if (M.m === 'push') return heroFrames(L);
  return heroFrames({
    ...L,
    noarm: 1,
    noback: L.back && L.back === M.art ? 1 : 0
  });
}

function hmSleeve(sx, sy, hx, hy, k) {
  const L = playerLook(),
    [c0, c1] = L.sleeve || [darken(L.A, 0.16), lighten(L.A, 0.14)],
    n = Math.max(2, Math.ceil(Math.hypot(hx - sx, hy - sy) / k));
  for (const w of [4, 2])
    for (let i = 0; i <= n; i++) {
      b.fillStyle = w === 4 ? HM_LINE : i > n * 0.5 ? c1 : c0;
      b.fillRect(R(sx + ((hx - sx) * i) / n - (w * k) / 2), R(sy + ((hy - sy) * i) / n - (w * k) / 2), w * k, w * k);
    }
}

function hmPalm(x, y, k) {
  b.fillStyle = playerLook().skin;
  b.fillRect(R(x - k), R(y - k), 2 * k, 2 * k);
}

/* 물건: 손이 (x, y)에 오게. a는 오른쪽을 볼 때의 각도, 왼쪽(s < 0)이면 뒤집은 그림 */
function hmItem(art, a, x, y, s, k) {
  const spr = hmSpr(art, a);
  drawSpr(spr, x, y + (spr.hgt * k) / 2, s < 0, false, k);
}

/* 휘두른 자국과 빛점: 절약 모드에서는 그리지 않고, 「내 기술 효과 진하기」를 따른다 */
function hmGlow(draw) {
  if (LOW) return;
  fxLayer(() => {
    draw();
    b.globalAlpha = 1;
  });
}

/* 몸 앞(front)이나 뒤에 팔·물건·자국을 그린다. (x, y) = 발, q = hmPose(M) */
function drawHeroMotion(M, q, x, y, k, front) {
  if (M.m === 'push') return;
  if (M.m === 'play' || M.m === 'kick') {
    if (front) (M.m === 'play' ? hmPlay : hmKick)(M, q, x, y, k);
    return;
  }
  if (q.back === front) return;
  const {p, s} = q,
    H = hmHand(q, x, y, k),
    A = s > 0 ? q.a : Math.PI - q.a;
  // 화면에서의 물건 각도
  if (M.m === 'swing' || M.m === 'spin') hmGlow(() => hmTrail(M, q, x, y, k));
  if (M.m === 'thrust' && p > 0.34 && p < 0.7)
    hmGlow(() => {
      // 앞으로 뻗는 두 줄
      b.globalAlpha = 0.6 * (1 - hmEase(p, 0.42, 0.7));
      b.fillStyle = '#fff6d8';
      for (let i = 0; i < 9; i++)
        for (const w of [-2.4, 2.4]) {
          const d = i * 2 - 4;
          b.fillRect(
            R(H.hx + (Math.cos(A) * d - Math.sin(A) * w) * k),
            R(H.hy + (Math.sin(A) * d + Math.cos(A) * w) * k),
            k,
            k
          );
        }
    });
  hmSleeve(H.sx, H.sy, H.hx, H.hy, k);
  // 활은 겨눔(bowh) → 가득 당김(bow1) → 놓음(bow0)
  const art = M.m !== 'draw' || !HM_ART[M.art + '1'] ? M.art : p < 0.2 ? M.art : p < HM_HIT.draw + 0.02 ? M.art + '1' : M.art + '0';
  if (q.on) hmItem(art, q.a, H.hx, H.hy, s, k);
  hmPalm(H.hx, H.hy, k);
  if (M.m === 'shoot' && p > 0.24 && p < 0.38)
    hmGlow(() => {
      // 통 끝의 불빛
      const mx = H.hx + Math.cos(A) * 17 * k,
        my = H.hy + Math.sin(A) * 17 * k;
      b.fillStyle = '#ff9a3a';
      b.fillRect(R(mx - 3 * k), R(my - k), 6 * k, 2 * k);
      b.fillRect(R(mx - k), R(my - 3 * k), 2 * k, 6 * k);
      b.fillStyle = '#fff6c8';
      b.fillRect(R(mx - k * 1.5), R(my - k * 1.5), 3 * k, 3 * k);
    });
  if (M.m === 'up' && p > 0.34 && p < 0.86)
    hmGlow(() => {
      // 치켜든 물건 둘레로 퍼지는 빛살
      const g = (p - 0.34) / 0.52;
      b.globalAlpha = 1 - g;
      b.fillStyle = '#ffe6a0';
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 3; j++) hmDot(H.hx, H.hy - 8 * k, (i * TAU) / 8 + 0.2, (7 + g * 7 + j * 1.4) * k, k);
    });
}

/* (x, y)에서 각도 t로 r만큼 떨어진 빛점 */
const hmDot = (x, y, t, r, w) => b.fillRect(R(x + Math.cos(t) * r), R(y + Math.sin(t) * r), w, w);

// 붓은 먹빛, 부채춤은 분홍. 나머지는 쇳빛
function hmTrail(M, {p, s, on}, x, y, k) {
  if (!on || p <= 0.3 || p >= 0.84) return;
  const N = 9,
    span = M.m === 'swing' ? 0.15 : 0.13,
    len = HM_LEN[M.art],
    out = [],
    inn = [],
    fade = 1 - hmEase(p, 0.56, 0.84),
    [c0, c1] = (WD[M.id] && WD[M.id].trail) || ['#b8c8e0', '#ffffff'];
  for (let i = 0; i <= N; i++) {
    const u = hmArm(M, Math.max(0.3, p - (span * i) / N)),
      h = hmHand(
        {
          ...u,
          s
        },
        x,
        y,
        k
      ),
      cx = s * Math.cos(u.a) * k,
      cy = Math.sin(u.a) * k,
      r = len * (0.5 + (0.5 * i) / N);
    out.push([h.hx + cx * len, h.hy + cy * len]);
    inn.push([h.hx + cx * r, h.hy + cy * r]);
  }
  b.globalAlpha = 0.42 * fade;
  b.fillStyle = c0;
  b.beginPath();
  [...out, ...inn.reverse()].forEach(([X, Y], i) => (i ? b.lineTo(X, Y) : b.moveTo(X, Y)));
  b.fill();
  b.globalAlpha = 0.75 * fade;
  b.fillStyle = c1;
  out.slice(0, 7).forEach(([X, Y], i) => b.fillRect(R(X), R(Y), Math.max(1, (i < 3 ? 2 : 1) * k), Math.max(1, k)));
}

/* 장단 치기: 가야금·거문고·장구는 품에 비스듬히, 바라는 두 짝을 얼굴 앞에서 부딪친다. 박은 두 번(p 0.3·0.6) */
function hmPlay(M, {p, s}, x, y, k) {
  const beat = Math.max(0, 1 - Math.abs(p - 0.3) / 0.12, 1 - Math.abs(p - 0.6) / 0.12),
    // 닿은 순간 1
    two = !!HM_ART[M.art].two,
    cx = x + s * (two ? 9 : 4) * k,
    cy = y - (two ? 14 - beat : 8.5) * k,
    shY = y - 11.5 * k;
  if (two)
    for (const d of [-1, 1]) {
      const hx = cx + s * d * (12.5 - beat * 5) * k;
      hmSleeve(x + s * 2 * k, shY, hx, cy, k);
      hmItem(M.art, d < 0 ? 0 : Math.PI, hx, cy, s, k);
      hmPalm(hx, cy, k);
    }
  else {
    hmItem(M.art, -0.3, cx, cy + k, s, k);
    const hx = cx + s * (3 + 3 * Math.cos(p * 12)) * k,
      // 줄 위를 오가는 손, 장구는 채를 든 손
      hy = cy - (6 - beat * 5) * k;
    hmSleeve(x + s * 1.5 * k, shY, hx, hy, k);
    hmPalm(hx, hy, k);
    hmPalm(cx - s * 7 * k, cy + (0.5 - (p > 0.45 ? 1 - beat : beat) * 2.5) * k, k);
  }
  // 울림: 박마다 위로 퍼지는 빛점
  const g = (p < 0.6 ? p - 0.3 : p - 0.6) / 0.3;
  if (g < 0 || g >= 1) return;
  hmGlow(() => {
    b.globalAlpha = (1 - g) * 0.95;
    b.fillStyle = two ? '#fff0a0' : '#ffd0e8';
    for (let i = 0; i < 8; i++)
      hmDot(cx, cy - (two ? 0 : 3) * k, -Math.PI * (0.06 + (i / 7) * 0.88), (8 + g * 9) * k, (i % 2 ? 1 : 2) * k);
  });
}

/* 제기차기: 발끝에서 솟았다가 떨어지는 제기 */
function hmKick(M, {p, s}, x, y, k) {
  const g = clamp((p - 0.3) / 0.7, 0, 1),
    // 찬 뒤로 흐른 만큼
    up = p < 0.3 ? 9 - p * 14 : 5 + Math.sin(Math.min(1, g * 1.1) * 1.57) * 24,
    hx = x + s * 8 * k,
    hy = y - (10 + Math.sin(p * Math.PI) * 3) * k;
  hmSleeve(x + s * 2.5 * k, y - 11.5 * k, hx, hy, k);
  hmPalm(hx, hy, k);
  hmItem(M.art, -Math.PI / 2 + (g > 0.7 ? Math.PI * (g - 0.7) * 3 : 0), x + s * (8 + g * 6) * k, y - up * k, s, k);
  if (p > 0.28 && p < 0.5)
    hmGlow(() => {
      b.globalAlpha = 1 - (p - 0.28) / 0.22;
      b.fillStyle = '#fff6d8';
      for (let i = 0; i < 6; i++) hmDot(hx, y - 4 * k, (i * TAU) / 6, (3 + (p - 0.28) * 24) * k, k);
    });
}
