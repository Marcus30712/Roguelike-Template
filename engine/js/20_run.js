const ELITE_BASE = {
  hp: 90,
  spd: 22,
  dmg: 14,
  r: 9,
  xp: 40,
  sc: 1.6
};

const TIER_BONUS = [
  {
    n: '공격력 +10%',
    f: B => {
      B.might += 0.1;
    }
  },
  {
    n: '최대 체력 +40',
    f: B => {
      B.maxHp += 40;
    }
  },
  {
    n: '재사용 대기 −6%',
    f: B => {
      B.cd *= 0.94;
    }
  },
  {
    n: '이동 속도 +10%',
    f: B => {
      B.spd += 0.1;
    }
  },
  {
    n: '범위 +10%',
    f: B => {
      B.area += 0.1;
    }
  },
  {
    n: '치명타 +6%',
    f: B => {
      B.crit += 0.06;
    }
  },
  {
    n: '방어 +2',
    f: B => {
      B.armor += 2;
    }
  },
  {
    n: '초당 회복 +0.6',
    f: B => {
      B.regen += 0.6;
    }
  },
  {
    n: '경험치 +15%',
    f: B => {
      B.xpGain += 0.15;
    }
  }
];

const TIER_NAME = ['', '1차', '2차', '3차', '4차', '5차', '6차'];

const DIFFS = {
  easy: {
    n: '쉬움',
    coin: 0.7,
    fx: {
      '*M.eHp': 0.7,
      '*M.dmgIn': 0.7,
      '=M.bossOrder': true,
      '=M.bossCd': 1.3,
      '*M.elite': 0.7,
    },
    d: '{foe} 체력 −30%, 받는 피해 −30%. 보스는 정해진 순서대로 기술을 쓰고 기술 사이 쉬는 틈이 길다. 중간 보스가 있는 동안 엘리트가 나오지 않는다. 엘리트 −30%. 끝난 뒤 {coin} −30%.'
  },
  normal: {
    n: '보통',
    coin: 1,
    fx: {},
    d: '보스는 자기 기술 가운데 무작위로 골라 쓴다. 중간 보스가 있는 동안 엘리트가 나오지 않는다.'
  },
  hard: {
    n: '어려움',
    coin: 1.3,
    fx: {
      '*M.eHp': 1.35,
      '*M.dmgIn': 1.25,
      '=M.bossCd': 0.75,
      '=M.borrow': 2,
      '=M.midUlt': true,
      '=M.eliteWithMid': true,
      '*M.elite': 1.2,
    },
    d: '{foe} 체력 +35%, 받는 피해 +25%. 보스마다 다른 보스의 기술 두 가지를 무작위로 빌려 와 섞어 쓰고, 기술 사이 틈이 짧다. 중간 보스도 필살기를 쓰며 엘리트를 거느리고 나온다. 엘리트 +20%. 끝난 뒤 {coin} +30%.'
  }
};

let CUR_SRC = null,
  HSRC = null;

let G = null,
  modal = 'title',
  selChar = null,
  prevScreen = 'title',
  diffSel = meta.diff || 'normal'; // 고른 난이도

const TMP = [],
  TMP2 = [];

const keys = {};

let joy = null;

/* 막의 길이에 맞춘 엘리트의 사이(120초 막 기준) */
const eliteGap = s => (s * GAME.stageT) / 120;
function newGame(cid, {diff = 'normal', seed} = {}) {
  if (!Number.isInteger(seed)) seed = URL_SEED !== null ? URL_SEED : (NATIVE_RANDOM() * 4294967296) >>> 0;
  RNG = mulberry32(seed);
  VFXS.debris.length = 0;
  diagSeen.clear();
  diagStuck = 0;
  diagNoScr = 0;
  diagLastT = null;
  // 멈춤 기록: 같은 종류는 한 판에 한 번

  const C = CHARS[cid],
    m = meta.up;
  G = {
    cid,
    seed,
    diff,
    stage: 0,
    st: 0,
    time: 0,
    dtNow: 0,
    kills: 0,
    coins: 0,
    over: false,
    base: {
      maxHp: 100,
      spd: 1,
      might: 1,
      area: 1,
      cd: 1,
      amount: 0,
      magnet: 1,
      armor: 0,
      regen: 0,
      xpGain: 1,
      dur: 1,
      luck: 0,
      crit: 0.05,
      critDmg: 1.5,
      healM: 1,
      pspd: 1
    },
    P: {
      x: 0,
      y: 0,
      r: 5,
      hp: 1,
      maxHp: 0,
      face: 1,
      dirx: 1,
      diry: 0,
      lvl: 1,
      xp: 0,
      next: xpNeed(1),
      iframe: 0,
      moving: false,
      revive: meta.upB.revive ? 0 : m.revive || 0,
      branch: null,
      tier: 0,
      healAcc: 0,
      slowT: 0,
      clingT: 0,
      shieldT: 0
    },
    weapons: [],
    hm: null,
    hmLast: {},
    // 무기마다 마지막으로 보인 때
    passives: {},
    enemies: [],
    projs: [],
    ebul: [],
    bits: [],
    gems: [],
    items: [],
    fx: [],
    zones: [],
    ezones: [],
    warns: [],
    scars: [],
    spawnT: 0,
    eliteT: eliteGap(40),
    swarmDone: false,
    boss: null,
    mid: null,
    midDone: false,
    bossDone: false,
    queue: [],
    later: [], // t초 뒤에 할 일(qpush)
    flash: null,
    shake: 0,
    pull: null,
    morph: null,
    wind: null,
    dark: 0,
    gateMsg: false,
    grazeT: 0,
    ult: null,
    call: 0,
    cb: {
      n: 0,
      t: 0
    },
    cbStage: 0,
    potT: 3,
    banned: new Set(),
    stageMight: 0,
    rr: 1 + (meta.extra.rr || 0) + (meta.upB.rr ? 0 : m.rr || 0),
    sk: 1 + (meta.extra.sk || 0) + (meta.upB.rr ? m.rr || 0 : 0),
    bn: 1 + (meta.extra.bn || 0),
    rs: {
      kills: 0,
      elites: 0,
      rageKills: 0,
      mids: 0,
      pots: 0,
      heals: 0,
      maxStage: 1,
      maxLevel: 1,
      seen: {},
      evo: new Set()
    },
    mods: {
      eHp: 1,
      coin: 1,
      dmgIn: 1,
      elite: 1,
      midUlt: false,
      bossOrder: false,
      bossCd: 1,
      borrow: 0,
      eliteWithMid: false
    }
  };
  C.base(G.base);
  const B = G.base,
    M = G.mods;
  {
    const u = meta.upB;
    if (u.hp) B.regen += (m.hp || 0) * 0.1;
    else B.maxHp += (m.hp || 0) * 10;
    if (u.might) B.crit += (m.might || 0) * 0.03;
    else B.might += (m.might || 0) * 0.05;
    if (u.spd) B.magnet += (m.spd || 0) * 0.12;
    else B.spd += (m.spd || 0) * 0.04;
    if (!u.xp) B.xpGain += (m.xp || 0) * 0.1;
    if (u.revive && m.revive) M.dmgIn *= 0.9;
  }
  if (DIFFS[diff]) applyFx(DIFFS[diff].fx);
  recompute();
  G.P.hp = G.P.maxHp;
  addWeapon(C.start);
  $('#hud').hidden = false;
  $('#hudbtns').hidden = false;
  $('#callBtn').hidden = !hasButton();
  $('#bossbar').hidden = true;
  refreshSlots();
  show(null);
  stageToast();
  ruleRun('start');
}

/* 난이도 표의 효과: {'*M.eHp': 0.7, '=M.bossOrder': true} — 연산(+ * =) · 대상(B 기본 · M 판의 규칙 · P 인물) · 칸 */
function applyFx(fx) {
  const T = {
    B: G.base,
    M: G.mods,
    P: G.P
  };
  for (const k in fx || {}) {
    const o = T[k[1]],
      f = k.slice(3),
      v = fx[k];
    if (k[0] === '+') o[f] += v;
    else if (k[0] === '*') o[f] *= v;
    else o[f] = v;
  }
}

/* 능력치 하나: 기본 + Σ({relic} 레벨 × 값). cd만 기본 × Π(1 − 레벨 × 값) */
function statSum(id, base) {
  const S = STATS[id];
  let v = base;
  for (const k in S) {
    const n = G.passives[k] || 0;
    if (id === 'cd') v *= 1 - n * S[k];
    else v += n * S[k];
  }
  return v;
}

function xpNeed(l) {
  const b = 5 + (l - 1) * 9 + Math.pow(l - 1, 2.2);
  return Math.floor(l <= 20 ? b : b * (1 + XP_MID_A * Math.pow(l - 20, XP_MID_B)));
}

const XP_MID_A = 0.055,
  XP_MID_B = 0.8;

function recompute() {
  const P = G.P,
    B = G.base;
  const old = P.maxHp;
  for (const id of ['maxHp', 'spd', 'area', 'cd', 'armor', 'dur', 'regen', 'xpGain', 'crit', 'critDmg', 'healM'])
    P[id] = statSum(id, B[id]);
  P.magnet = 28 * statSum('magnet', B.magnet);
  P.might = statSum('might', B.might) + G.stageMight;
  P.pspd = Math.max(0.5, statSum('pspd', B.pspd));
  for (const id of ['iframeB', 'frzCh', 'burnCh', 'coinPlus', 'dmgRed']) P[id] = statSum(id, 0);
  P.drop = statSum('drop', 1);
  P.amount = statSum('amount', B.amount);
  P.luck = statSum('luck', B.luck);
  P.foodM = 1;
  if (old) P.hp = Math.min(P.maxHp, P.hp + Math.max(0, P.maxHp - old));
}

function graze(q) {
  const P = G.P;
  addCall(1.2);
  G.rs.graze = (G.rs.graze || 0) + 1;
  G.grazeT = 2;
  particle((q.x + P.x) / 2, (q.y + P.y - 3) / 2, '#ffffff', 3, 30, 0.25);
  if (G.fx.length < CAP.n)
    G.fx.push({
      t: 'num',
      x: P.x + vrnd(-4, 4),
      y: P.y - 20,
      v: _t('스침'),
      life: 0.4,
      max: 0.4
    });
  snd(1700, 0.03, 'triangle', 0.012);
}

const VARIANTS = {
  split: {
    n: '분열',
    col: '#e0b048',
    d: '쓰러지면 작은 둘로 갈라진다.'
  },
  venom: {
    n: '독',
    col: '#7fe07f',
    d: '쓰러진 자리에 독 웅덩이를 남긴다.'
  },
  swift: {
    n: '질주',
    col: '#8fd3ff',
    d: '60% 더 빠르다.'
  },
  iron: {
    n: '철갑',
    col: '#a8a4b0',
    d: '체력 2.2배, 밀려나지 않는다.'
  },
  hex: {
    n: '저주',
    col: '#c080ff',
    d: '닿으면 1.5초 동안 느려진다.'
  }
};

function variantChance() {
  return Math.min(0.45, (G.diff === 'hard' ? 0.05 : 0));
}

function maybeVariant(e) {
  const ch = variantChance();
  if (ch <= 0 || rand() >= ch) return;
  const ks = Object.keys(VARIANTS),
    k = ks[(rand() * ks.length) | 0];
  e.vr = k;
  if (k === 'swift') e.spd *= 1.6;
  if (k === 'iron') {
    e.hp *= 2.2;
    e.maxHp *= 2.2;
    e.heavy = true;
  }
}

function addWeapon(id) {
  G.weapons.push({
    id,
    lv: 1,
    evo: false,
    t: 0.2,
    on: false,
    pos: []
  });
}

function stageToast() {
  const s = curStg();
  toast(`${s.sub} · ${s.name}`, 'big');
  $('#stageName').textContent = `${s.sub} ${s.name}`;
}

function curTier() {
  const P = G.P;
  return P.tier ? CHARS[G.cid].branches[P.branch].tiers[P.tier - 1] : null;
}

function className() {
  const t = curTier();
  return t ? t.name : CHARS[G.cid].name;
}

function playerLook() {
  const t = curTier(),
    L = t ? t.look : CHARS[G.cid].look;
  return L;
}

function flash(c, t) {
  if (!meta.set.flash) t *= 0.3;
  G.flash = {
    c,
    t
  };
}

const CB_TIERS = [100, 300, 700, 1500];

function cbTier() {
  const n = G.cb ? G.cb.n : 0;
  let t = 0;
  for (const v of CB_TIERS) if (n >= v) t++;
  return t;
}

function cbKill() {
  const c = G.cb;
  c.n++;
  c.t = 2.2;
  G.cbStage = Math.max(G.cbStage || 0, c.n);
  if (c.n > (G.rs.comboMax || 0)) G.rs.comboMax = c.n;
  const i = CB_TIERS.indexOf(c.n);
  if (i >= 0) {
    toast(
      _t('연격 {n} · 이동 +{p}% · 경험치 +{p2}%', {
        n: c.n,
        p: (i + 1) * 5,
        p2: (i + 1) * 10
      }),
      ''
    );
    snd(700 + i * 150, 0.12, 'triangle', 0.04);
  }
}

function updCombo(dt) {
  const c = G.cb;
  if (c.n > 0) {
    c.t -= dt;
    if (c.t <= 0) c.n = 0;
  }
}

/* 부르기 단추: 고유 규칙에 button이 있을 때만 쓴다. 쓰러뜨릴 때마다 차고, 가득 차면 누를 수 있다 */
const hasButton = () => RULES.some(r => r.button);
function addCall(v) {
  if (!hasButton() || G.over) return;
  const was = G.call;
  G.call = Math.min(100, was + v);
  if (was < 100 && G.call >= 100) snd(880, 0.2, 'triangle', 0.04);
}
function castCall() {
  if (!G || G.over || modal || G.call < 100 || G.clearT !== undefined || G.morph) return;
  G.call = 0;
  G.rs.calls = (G.rs.calls || 0) + 1;
  CUR_SRC = 'call';
  ruleRun('button');
  CUR_SRC = null;
}

/* 막을 마친 뒤: 마지막이면 끝, 아니면 다음 막 */
function stageNext() {
  if (G.stage >= STAGES.length - 1) endGame(true);
  else nextStage();
}
function nextStage() {
  G.stage++;
  Object.assign(G, {st: 0, hm: null, boss: null, mid: null, bossDone: false, midDone: false, swarmDone: false, gateMsg: false, eliteT: eliteGap(40), pull: null, morph: null, wind: null, dark: 0});
  for (const k of ['enemies', 'ebul', 'bits', 'warns', 'scars', 'ezones', 'later']) G[k].length = 0;
  VFXS.debris.length = 0;
  G.zones = G.zones.filter(z => z.follow);
  G.items = G.items.filter(i => i.k === 'chest');
  G.rs.maxStage = Math.max(G.rs.maxStage, G.stage + 1);
  G.P.clingT = 0;
  G.P.hp = Math.min(G.P.maxHp, G.P.hp + G.P.maxHp * 0.3);
  show(null);
  stageToast();
}

const wAll = () => G.weapons,
  tierMax = (cid, br) => {
    const B = CHARS[cid].branches;
    return Math.min(GAME.tierLv.length, B.length ? Math.max(...(br == null ? B : [B[br]]).map(x => x.tiers.length)) : 0);
  };
