/* ======================= 졸병·엘리트의 그림 고르기와 엘리트의 행동 ======================= */
const MOB_PICS = {},
  ELITE_PICS = {};

const newMob = id => !!MOB_ART[id],
  mobFrames = id => (EN[id].ai === 'charge' ? 4 : 3);

const mobLook = e => newMob(e.kind) && !e.elite && !e.boss;

const mobPic = (id, f) => MOB_PICS[id + f] || (MOB_PICS[id + f] = MOB_ART[id](f));

/* 이 막에 나올 졸개를 한 장면에 한 장씩 미리 만든다(한 장에 1밀리초쯤). 떼가 처음 나오는 순간 열 장을 한꺼번에 만들면 멈칫한다 */
function mobWarm() {
  const s = curStg();
  for (const L of [s.early, s.late])
    for (const id of L) for (let f = 0; f < mobFrames(id); f++) if (!MOB_PICS[id + f]) return void mobPic(id, f).n;
}

const MOB_NEAR = 26,
  // 퇴마사와 이만큼 가까우면 덤벼드는 자세
  MOB_SHOT = 170 + 14;

// 던질 수 있는 거리 170에 0.3초쯤 다가올 걸음을 더함: 벼르며 온 것은 사거리에 들자마자 던지므로 그 앞에 자세를 보인다
/* 지금 하는 행동의 장면: 2 웅크림·던지기·뛰기·부풂·덤비기, 3 돌진. 걷는 중이면 0 */
function mobPose(e) {
  if (e.frz > 0) return 0;
  const near = r => (e.x - G.P.x) ** 2 + (e.y - G.P.y) ** 2 < r * r;
  switch (e.ai) {
    case 'charge':
      return e.cs === 'wind' ? 2 : e.cs === 'dash' ? 3 : 0;
    case 'shoot':
      // ct = 다음에 던질 때까지. 던지면 2.8초부터 다시 세고, 사거리 밖에서는 0 아래로 내려간 채 다가온다
      return e.ct > 2.55 || (e.ct < 0.3 && near(MOB_SHOT)) ? 2 : 0;
    case 'leap':
      return e.ct <= 0.35 ? 2 : 0;
    case 'split':
      return e.hp < e.maxHp * 0.5 ? 2 : 0;
  }
  return near(MOB_NEAR) ? 2 : 0;
}

/* 그릴 장면. 걸음은 저마다의 박자(e.bob)로 0·1을 번갈아 딛고, 떼로 오는 것은 더 잰걸음이다 */
function mobFrame(e) {
  const p = mobPose(e);
  return p || e.frz > 0 ? p : Math.sin(e.bob * (e.ai === 'swarm' ? 3 : 2)) > 0 ? 1 : 0;
}

/* 보는 쪽(참이면 왼쪽). 늘 퇴마사를 보고, 웅크리고 달려드는 동안에는 달려들 쪽을 본다. 쓰러진 몸(12c)도 이대로 눕는다 */
const mobFlip = e => (e.cs ? e.cdx < 0 : G.P.x < e.x);

/* 피해 숫자가 솟는 높이: 얼굴을 가리지 않게 머리께에서 */
const mobNumY = e => (mobLook(e) ? e.y - mobPic(e.kind, 0).hgt * e.sc * entK(e) * 0.85 : e.y - e.r - 2);

/* ======================= 그림 고르기 ======================= 처음 쓸 때 만들어 기억한다. 옛 표의 자리에 끼워, 그림을 읽는 곳(도감·쓰러진 몸·그리기)이 저절로 따라온다 */
const newElite = id => !!ELITE_ART[id];

const elitePic = (id, f) => ELITE_PICS[id + f] || (ELITE_PICS[id + f] = ELITE_ART[id](f));

function pickEliteId() {
  const s = curStg();
  return s.elite2 && EN[s.elite2] && G.midDone && !G.mid ? s.elite2 : s.elite;
}

// 설화 출정은 막의 짜임을 바꾸지 않게 기존 엘리트(검토 지적)
function eliteFrame(e) {
  if (mobLook(e)) return mobFrame(e);
  if (e.eact || e.cs || (!EN[e.kind].act && (e.et < 0.35 || e.et > 3.2))) return 2;
  return Math.floor(((G && G.time) || 0) / 0.25) % 2;
}

/* 행동 전 경고(0.6~1초) — 퇴마사 쪽 피해는 없다(표시만) */
function eWarn(x, y, r, t, by) {
  warn({
    x,
    y,
    r,
    t,
    dmg: 0,
    col: '#ff8a3a',
    by,
    el: 1
  });
  return G.warns[G.warns.length - 1];
}

/* 성난 행동: 체력이 절반 아래로 내려가면 한 번 성나고, 그 뒤 제 행동과 함께 cd초마다 rage.run을 부른다. 모두 예고 뒤 피해.
   defFoe의 rage = {desc, cd, run(e, P)} */
const rageDmg = () => bdmg() * 0.8;

function rageWarn(e, x, y, r, t, extra) {
  warn(
    Object.assign(
      {
        x,
        y,
        r,
        t,
        dmg: rageDmg(),
        col: '#ff4a3a',
        own: e.kind
      },
      extra || {}
    )
  );
}

function rageFan(e, n, spread, sp) {
  const P = G.P,
    a0 = Math.atan2(P.y - e.y, P.x - e.x);
  EBUL_OWN = e.kind;
  try {
    for (let i = 0; i < n; i++) ebul(e.x, e.y - 6, a0 + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), sp);
  } finally {
    EBUL_OWN = null;
  }
}

function eliteRage(e, dt, P) {
  const R = EN[e.kind].rage;
  if (!R || !e.elite || e.dead || e.frz > 0) return;
  if (!e.rage) {
    if (e.hp > e.maxHp * 0.5) return;
    e.rage = true;
    e.rT = 1.2;
    // 성난 뒤 첫 행동까지 틈
    particle(e.x, e.y - 8, '#ff4a3a', 14, 70, 0.5);
    toast(
      _t('{n:이} 성났다', {
        n: EN[e.kind].n
      }),
      'red'
    );
    return;
  }
  e.rT -= dt;
  if (e.rT > 0) return;
  e.rT = R.cd;
  R.run(e, P);
}
