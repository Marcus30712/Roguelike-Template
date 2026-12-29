/* ======================= 그림 고르기 ======================= 처음 쓸 때 만들어 기억한다 */
const BOSS_PICS = {},
  BIT_PICS = {};

const bigBoss = id => !!BOSS_ART[id];

// 새 그림이 있는 보스인가
const bossPic = (id, n, f) => BOSS_PICS[id + n + f] || (BOSS_PICS[id + n + f] = BOSS_ART[id][n](f));

/* 물건의 k번째 장(장수를 넘으면 처음부터) */
function bitPic(name, k = 0) {
  const A = BIT_ART[name],
    i = Array.isArray(A) ? k % A.length : 0;
  return BIT_PICS[name + i] || (BIT_PICS[name + i] = (Array.isArray(A) ? A[i] : A)());
}

/* ======================= 큰 보스 그리기 ======================= 판의 난수(rand·rnd)를 쓰지 않는다 */
/* 이 막에 나올 큰 그림을 나오는 차례대로: 엘리트 → 중간 보스 → 그 뒤의 엘리트 → 막 보스 */
function warmIds() {
  if (G.boss) return [G.boss.kind];
  const s = curStg();
  return [s.elite, s.mid, s.elite2, s.boss].filter(Boolean);
}

/* 한 장면에 한 장씩 미리 만든다(큰 보스는 한 장에 14밀리초쯤이라 한꺼번에 만들면 멈칫한다) */
function bossWarm() {
  for (const id of warmIds()) {
    const big = bigBoss(id),
      N = big ? BOSS_ART[id].length * 2 : newElite(id) ? 3 : 0;
    for (let k = 0; k < N; k++) {
      const n = k >> 1;
      if (big ? BOSS_PICS[id + n + (k & 1)] : ELITE_PICS[id + k]) continue;
      (big ? bossPic(id, n, k & 1) : elitePic(id, k)).n;
      // n을 읽어야 다듬은 그림까지 만들어진다
      if (EN[id].segments) for (let j = 0; j < 4; j++) segPic(id, j).n;
      return;
    }
  }
}

/* 지금 그릴 그림. 아직 만들지 않은 장면이면 다른 장면으로 대신한다 */
function bossNow(e) {
  const n = e.pn || 0,
    f = Math.floor(G.time * (n ? 4 : 2.6)) % 2,
    k = e.kind + n;
  return BOSS_PICS[k + f] || BOSS_PICS[k + (1 - f)] || bossPic(e.kind, n, f);
}

/* 하얗게 보일 때인가. 맞으면 하얘지되, 여러 무기에 쉴 새 없이 맞아도 그림이 보이게 0.4초에 한 번 0.07초까지만(e.wt = 마지막으로 하얘진 때, 여기서만 읽음).
   변신할 때는 빠르게 번쩍인다. 설정 「화면 번쩍임」을 끄면 하얀 채로 있다가 바뀐다 */
function bossFlash(e) {
  if (G.morph && G.morph.e === e) return meta.set.flash ? Math.floor(G.morph.t * 14) % 2 === 0 : e.pn !== G.morph.n;
  if (e.flash > 0 && !(G.time - e.wt < 0.4)) e.wt = G.time;
  return G.time - e.wt < 0.07;
}

/* 몸: 늘 인물 쪽을 보고, 달리는 동안에는 가는 쪽을 본다 */
function bossBody(e, s) {
  const left = !isFront(e) && (e.dash ? Math.cos(e.dash.a) < 0 : G.P.x < e.x),
    x = e.x + (G.morph && G.morph.e === e ? vrnd(-1.5, 1.5) : 0);
  drawSpr(s, x, e.y + 5 + s.foot - (e.hop || 0), left, bossFlash(e), bossGrow(e));
}

/* 보스 한 마리. 돌려주는 값 = 그림 꼭대기 높이 */
function drawBigBoss(e) {
  const s = bossNow(e),
    grow = bossGrow(e);
  if (e.segs) drawSegs(e);
  else {
    const foot = (w, h, col) => {
      b.fillStyle = col;
      b.beginPath();
      b.ellipse(e.x, e.y + 2, w, h, 0, 0, TAU);
      b.fill();
    };
    foot(s.w * 0.36 * grow, 5.5, 'rgba(0,0,0,0.38)');
    // 큰 기술을 준비하는 표시. 치맛자락이나 발에 가려지지 않게 그림자보다 조금 넓다
    if (e.act && BSK[e.act].mv === 0 && Math.floor(G.time * 10) % 2)
      foot(s.w * 0.36 * grow + 7, 9, 'rgba(255,60,40,0.42)');
    feBody(e, () => bossBody(e, s));
  }
  const top = e.y + 5 + s.foot - (e.hop || 0) - s.hgt * grow,
    say = e.sayT > G.time && phaseDef(e);
  if (say)
    BUBQ.push({
      x: e.x - RCX,
      y: top - RCY + 2,
      txt: say.say,
      col: say.col,
      a: clamp((e.sayT - G.time) / 0.3, 0, 1),
      boss: 1
    });
  return top;
}

/* 가운데가 (x, y)인 그림 한 장 */
function blitPic(s, x, y, rot, a, flip) {
  const p = s.pad || 0;
  b.save();
  b.globalAlpha = a;
  b.translate(R(x), R(y));
  if (rot) b.rotate(rot);
  if (flip) b.scale(-1, 1);
  b.drawImage(s.n, R(-s.w / 2) - p, R(-s.hgt / 2) - p, s.w + p * 2, s.hgt + p * 2);
  b.restore();
}

/* 가는 쪽으로 돌린다. 왼쪽으로 갈 때는 뒤집어 배가 하늘을 보지 않게 */
const turnTo = (dx, dy) => (dx < 0 ? [Math.atan2(-dy, -dx), true] : [Math.atan2(dy, dx), false]);

const BIT_DRAW = {
  // 부채꼴이 터진 순간
  burst(f, u) {
    const k = u / f.life;
    b.globalAlpha = 0.75 * (1 - k);
    b.fillStyle = k < 0.35 ? '#fff6e0' : zHex(f.w.col, '#ff3a2a');
    arcPath(f.w, f.w.r0, f.w.r);
    b.fill();
  },
  // 땅속에서 솟는다: at초에 다 올라온다
  pop(f, u, s) {
    const q = clamp((u / f.at - 0.55) / 0.45, 0, 1),
      h = Math.round(s.n.height * q);
    if (!h) return;
    b.globalAlpha = f.stay ? clamp((f.life - u) / 0.3, 0, 1) : clamp(1 - (u - f.at) / 0.35, 0, 1);
    b.drawImage(s.n, 0, 0, s.n.width, h, R(f.x - s.n.width / 2), R(f.y + 12 - h), s.n.width, h);
  },
  drop(f, u, s) {
    const q = clamp((u / f.at - 0.55) / 0.45, 0, 1);
    if (!q) return;
    const y = f.y - (1 - q * q) * 130 - s.hgt * 0.4;
    blitPic(s, f.x, y, (f.rot || 0) + (f.spin || 0) * (1 - q), clamp(1 - (u - f.at) / 0.35, 0, 1));
  },
  fly(f, u, s) {
    const k = u / f.life,
      [rot, flip] = f.face ? turnTo(f.x1 - f.x, f.y1 - f.y) : [f.rot || 0, false];
    blitPic(s, f.x + (f.x1 - f.x) * k, f.y + (f.y1 - f.y) * k, rot, 1, flip);
  },
  stand(f, u, s) {
    const {x, y} = f.on || {
        x: 0,
        y: 0
      },
      up = f.bob ? Math.sin(G.time * 4 + f.x) * 2 : 0;
    blitPic(s, x + f.x, y + f.y + up, f.rot || 0, clamp(Math.min(u / 0.15, (f.life - u) / 0.2), 0, 1));
  },
  swing(f, u, s) {
    const q = Math.min(1, u / f.at),
      back = q < 0.6 ? (-0.9 * q) / 0.6 : -0.9 + 0.9 * Math.min(1, (q - 0.6) / 0.35);
    b.save();
    b.globalAlpha = clamp(1 - (u - f.at) / 0.35, 0, 1);
    b.translate(R(f.x), R(f.y));
    b.rotate(f.a + back * (Math.cos(f.a) < 0 ? -1 : 1) + Math.PI / 2);
    b.drawImage(s.n, R(-s.w / 2), -f.len, s.w, f.len);
    b.restore();
  }
};

function drawBits() {
  for (const f of G.bits) {
    const u = G.time - f.t0;
    if (u < 0 || u >= f.life) continue;
    // blink = 뜨고 감을 때만 둘째 장면(어둠 속의 눈), 나머지는 두 장면이 번갈아
    const k = f.blink ? (u > 0.2 && f.life - u > 0.2 ? 0 : 1) : Math.floor(G.time * 10);
    BIT_DRAW[f.m](f, u, f.spr && bitPic(f.spr, k));
    if (f.say)
      BUBQ.push({
        x: f.x + (f.on ? f.on.x : 0) - RCX,
        y: f.y + (f.on ? f.on.y : 0) - 10 - RCY,
        txt: f.say,
        col: '#8a6ac0',
        call: 1,
        a: clamp((f.life - u) / 0.2, 0, 1)
      });
  }
  b.globalAlpha = 1;
}

/* 제 그림이 있는 적 탄. 떠서 기다리는 동안(닿지 않음)은 흐리게, 달려들기 직전에 또렷해진다 */
function drawBossBul(q) {
  const [rot, flip] = q.face ? turnTo(q.vx, q.vy) : [0, false];
  blitPic(bitPic(q.spr, Math.floor(G.time * 9 + (q.sd || 0))), q.x, q.y, rot, q.ghost && q.wait > 0.3 ? 0.5 : 1, flip);
}

/* 정면을 보는 그림은 뒤집지 않는다: defFoe의 front = true, 또는 모습 번호의 목록 [1, 2] */
const isFront = e => {
  const f = EN[e.kind].front;
  return f === true || (Array.isArray(f) && f.includes(e.pn || 0));
};
/* 기술이 몸을 키우면(e.grow) 그림도 커진다 */
const bossGrow = e => e.grow || 1;
/* 큰 그림에서는 피해 숫자를 가슴 높이에 띄운다 */
function bossNumAt(e) {
  const h = bossNow(e).hgt * bossGrow(e);
  return [e.x + vrnd(-14, 14), e.y - h * 0.52 + vrnd(-0.13, 0.13) * h];
}
/* 뒤따르는 마디(defFoe의 segments): 그림은 defBit(「이름_seg」, [큰 것 … 작은 것 넷]) */
const segPic = (id, k) => bitPic(id + '_seg', k);
function drawSegs(e) {
  const fl = bossFlash(e),
    n = e.segs.length;
  for (let i = n - 1; i > 0; i--) {
    const {x, y} = e.segs[i];
    drawSpr(segPic(e.kind, Math.min(3, Math.floor((i / n) * 4))), x, y + 6 + Math.sin(G.time * 3 - i * 0.7) * 1.4, false, fl);
  }
  bossBody(e, bossNow(e));
}
