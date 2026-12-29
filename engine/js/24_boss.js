/* 누구나 쓰는 보스 기술. borrow = 어려움에서 다른 보스가 빌려 써도 되는 것. 테마는 defBossSkill로 더한다 */
const BSK_BASE = {
  slam: {
    borrow: 1,
    label: '내려찍기',
    start(e) {
      e.k = 3;
      e.kt = 0;
    },
    tick(e, dt) {
      e.kt -= dt;
      if (e.kt <= 0 && e.k > 0) {
        warn({
          x: G.P.x,
          y: G.P.y,
          r: 26,
          t: 0.85,
          dmg: bdmg(),
          fx: 'slam'
        });
        e.k--;
        e.kt = 0.6;
      }
      return e.k <= 0 && e.kt < -0.9;
    },
    mv: 0.4
  },
  ring: {
    borrow: 1,
    label: '사방 탄',
    start(e) {
      e.k = 3;
      e.kt = 0;
    },
    tick(e, dt) {
      e.kt -= dt;
      if (e.kt <= 0 && e.k > 0) {
        ringB(e, 14, 72, e.k * 0.22);
        e.k--;
        e.kt = 0.45;
      }
      return e.k <= 0 && e.kt < 0;
    },
    mv: 0.6
  },
  summon: {
    label: '졸개 부르기',
    start(e) {
      summonRing(e, e.def.minion, 8);
      particle(e.x, e.y, '#3f9a5a', 16, 70, 0.5);
      e.k = 0.8;
    },
    tick(e, dt) {
      return (e.k -= dt) <= 0;
    },
    mv: 0
  },
  charge: {
    borrow: 1,
    label: '돌진',
    start(e) {
      e.k = 0.75;
      e.ph = 0;
      e.da = angTo(e, G.P);
      warn({
        kind: 'line',
        x: e.x,
        y: e.y,
        a: e.da,
        len: 170,
        w: 20,
        t: 0.75,
        dmg: 0,
        by: e
      });
    },
    tick(e, dt) {
      e.k -= dt;
      if (e.ph === 0 && e.k <= 0) {
        e.ph = 1;
        e.k = 0.5;
      }
      if (e.ph === 1) {
        e.x += Math.cos(e.da) * 320 * dt;
        e.y += Math.sin(e.da) * 320 * dt;
        e.vx = Math.cos(e.da);
        if (rand() < 0.5) particle(e.x, e.y, '#b0702e', 1, 20);
        if (e.k <= 0) return true;
      }
      return false;
    },
    mv: 0
  },
  orbs: {
    borrow: 1,
    label: '쫓는 구슬',
    start(e) {
      for (let i = 0; i < 6; i++)
        ebul(e.x, e.y - 6, (i / 6) * TAU, 50, {
          hom: 1,
          life: 5,
          col: '#ffb0d8',
          r: 4
        });
      e.k = 1;
    },
    tick(e, dt) {
      return (e.k -= dt) <= 0;
    },
    mv: 0.5
  },
  dash3: {
    borrow: 1,
    label: '삼연 질주',
    start(e) {
      e.k = 3;
      e.ph = 0;
      e.mt = 0;
    },
    tick(e, dt) {
      e.mt -= dt;
      if (e.ph === 0 && e.mt <= 0) {
        if (e.k <= 0) return true;
        e.da = angTo(e, G.P);
        warn({
          kind: 'line',
          x: e.x,
          y: e.y,
          a: e.da,
          len: 120,
          w: 16,
          t: 0.45,
          dmg: 0,
          by: e
        });
        e.ph = 1;
        e.mt = 0.45;
      } else if (e.ph === 1 && e.mt <= 0) {
        e.ph = 2;
        e.mt = 0.35;
      } else if (e.ph === 2) {
        e.x += Math.cos(e.da) * 300 * dt;
        e.y += Math.sin(e.da) * 300 * dt;
        e.vx = Math.cos(e.da);
        if (e.mt <= 0) {
          e.ph = 0;
          e.mt = 0.15;
          e.k--;
        }
      }
      return false;
    },
    mv: 0
  },
  fan: {
    borrow: 1,
    label: '부채꼴 탄',
    start(e) {
      e.k = 3;
      e.kt = 0;
    },
    tick(e, dt) {
      e.kt -= dt;
      if (e.kt <= 0 && e.k > 0) {
        const a = angTo(e, G.P);
        for (let i = 0; i < 9; i++) ebul(e.x, e.y - 6, a + (i - 4) * 0.13, 88);
        e.k--;
        e.kt = 0.35;
      }
      return e.k <= 0 && e.kt < 0;
    },
    mv: 0.3
  },
  spiral: {
    borrow: 1,
    label: '물줄기 소용돌이',
    start(e) {
      e.k = 2.4;
      e.kt = 0;
      e.sa = rand() * TAU;
    },
    tick(e, dt) {
      e.k -= dt;
      e.kt -= dt;
      if (e.kt <= 0) {
        e.kt = 0.09;
        e.sa += 0.42;
        for (let j = 0; j < 2; j++)
          ebul(e.x, e.y - 5, e.sa + j * Math.PI, 75, {
            col: '#7fc0ff'
          });
      }
      return e.k <= 0;
    },
    mv: 0.2
  },
  pillars: {
    borrow: 1,
    label: '물기둥',
    start(e) {
      const P = G.P;
      warn({
        x: P.x,
        y: P.y,
        r: 18,
        t: 1.1,
        dmg: bdmg(),
        col: '#3a8aff'
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + rand();
        warn({
          x: P.x + Math.cos(a) * 42,
          y: P.y + Math.sin(a) * 32,
          r: 18,
          t: 1.1 + i * 0.08,
          dmg: bdmg(),
          col: '#3a8aff'
        });
      }
      e.k = 1.6;
    },
    tick(e, dt) {
      return (e.k -= dt) <= 0;
    },
    mv: 0.3
  },
  blink: {
    borrow: 1,
    label: '그림자 걸음',
    start(e) {
      e.k = 3;
      e.kt = 0;
    },
    tick(e, dt) {
      e.kt -= dt;
      if (e.kt <= 0 && e.k > 0) {
        const P = G.P;
        particle(e.x, e.y - 8, '#4a4552', 10, 50);
        e.x = P.x - P.dirx * 48;
        e.y = P.y - P.diry * 40;
        particle(e.x, e.y - 8, '#4a4552', 10, 50);
        ringB(e, 10, 70, rand());
        e.k--;
        e.kt = 0.75;
      }
      return e.k <= 0 && e.kt < 0;
    },
    mv: 0
  },
  ring2: {
    borrow: 1,
    label: '혼불 고리',
    start(e) {
      e.k = 3;
      e.kt = 0;
      e.sa = 0;
    },
    tick(e, dt) {
      e.kt -= dt;
      if (e.kt <= 0 && e.k > 0) {
        e.sa += 0.12;
        ringB(e, 16, 64, e.sa);
        e.k--;
        e.kt = 0.4;
      }
      return e.k <= 0 && e.kt < 0;
    },
    mv: 0.5
  },
  hail: {
    borrow: 1,
    label: '우박',
    start(e) {
      e.k = 2.4;
      e.kt = 0;
    },
    tick(e, dt) {
      e.k -= dt;
      e.kt -= dt;
      if (e.kt <= 0) {
        e.kt = 0.12;
        const P = G.P;
        warn({
          x: P.x + rnd(-70, 70),
          y: P.y + rnd(-55, 55),
          r: 11,
          t: 0.75,
          dmg: bdmg() * 0.7,
          col: '#bfe0ff'
        });
      }
      return e.k <= 0;
    },
    mv: 0.5
  }
};

/* 플레이어 힘(최근 20초 동안 준 피해의 초당 값)에 맞춘 보스 체력 */
const BOSS_MAXX = 4,
  BOSS_T = 40,
  BOSS_T_MID = 18,
  BOSS_K = 0.06,
  BOSS_CAP = 0.06,
  MID_CAP = 0.1;

function playerDps() {
  const a = G.dpsBuf;
  if (!a || !a.length) return 0;
  return a.reduce((x, y) => x + y, 0) / a.length;
}

function updDps(dt) {
  G.dpsT = (G.dpsT || 0) + dt;
  if (G.dpsT >= 1) {
    G.dpsT -= 1;
    const b = G.dpsBuf || (G.dpsBuf = []);
    b.push(G.dpsAcc || 0);
    G.dpsAcc = 0;
    if (b.length > 20) b.shift();
  }
}

function spawnBoss(id, isMid) {
  const s = curStg(),
    D = BOSS[id],
    E = EN[id];
  const a = rand() * TAU,
    R0 = Math.hypot(W / 2, H / 2) + 10;
  const baseHp = BOSS_HP[G.stage] * (isMid ? 0.32 : 1) * G.mods.eHp;
  const hp = Math.max(
    baseHp,
    Math.min(
      baseHp * BOSS_MAXX,
      playerDps() * (isMid ? BOSS_T_MID : BOSS_T) * BOSS_K * (G.mods.eHp > 1 ? Math.sqrt(G.mods.eHp) : 1)
    )
  );
  const ults = bossUlts(D, isMid);
  const e = spawnEnemy(id, G.P.x + Math.cos(a) * R0, G.P.y + Math.sin(a) * R0, {
    boss: true,
    mid: isMid,
    bossKind: id,
    def: D,
    sc: isMid ? 2.2 : 3,
    r: isMid ? 11 : 14,
    spd: (isMid ? 28 : 24) + G.stage * 2.5,
    dmg: (15 + G.stage * 6) * (isMid ? 0.8 : 1),
    cd: 2.2,
    act: null,
    last: null,
    ults,
    ultI: 0
  });
  e.hp = e.maxHp = hp;
  e.ai = null;
  e.fly = 1;
  e.skills = D.skills.slice();
  e.si = 0;
  if (G.mods.borrow) {
    const pool = Object.keys(BSK).filter(k => BSK[k].borrow && !e.skills.includes(k));
    for (let i = 0; i < G.mods.borrow && pool.length; i++) e.skills.push(pool.splice((rand() * pool.length) | 0, 1)[0]);
  }
  // 보스마다 다른 몸: 크기 scale · 맞는 반지름 r · 더 빠른 만큼 spdAdd · 뒤따르는 마디 segments
  if (E.scale) e.sc = E.scale;
  if (E.r) e.r = E.r;
  e.spd += E.spdAdd || 0;
  if (E.segments) e.segs = Array.from({length: E.segments}, () => ({x: e.x, y: e.y}));
  if (isMid) G.mid = e;
  else G.boss = e;
  if (isMid && G.mods.eliteWithMid) spawnElite();
  toast(`${isMid ? _t('중간 보스') : _t('{stage} 보스')} · ${E.n}`, 'big red');
  snd(80, 0.6, 'sawtooth', 0.06);
}

/* 필살기를 피하는 법: 글이거나, 글을 돌려주는 함수 */
const bossHint = S => (typeof S.hint === 'function' ? S.hint() : S.hint);

const bnm = e => EN[e.bossKind].n;

function bossAI(e, dt) {
  const D = e.def;
  if (phaseNext(e)) {
    morphStart(e);
    return;
  }
  bMove(e, dt);
  if (e.ults.length && e.hp / e.maxHp <= e.ults[0] && !e.ulting) {
    e.ults.shift();
    G.pull = null;
    bLand(e);
    e.inv = e.hidden = false;
    bossHold(e);
    let sk, name;
    const N = phaseDef(e);
    if (N && N.ult) {
      sk = N.ult.sk;
      name = N.ult.n;
    } else if (D.ults) {
      const u = D.ults[e.ultI % D.ults.length];
      e.ultI++;
      sk = u.sk;
      name = u.n;
    } else {
      sk = D.ult;
      name = BSK[sk].label;
    }
    e.act = sk;
    e.ulting = true;
    BSK[sk].start(e);
    toastUlt(bnm(e), name, bossHint(BSK[sk]));
    if (!G.flash) flash('120,0,0', 0.4);
    snd(60, 0.8, 'sawtooth', 0.07);
    return;
  }
  if (e.act) {
    if (BSK[e.act].tick(e, dt)) {
      e.last = e.act;
      e.act = null;
      e.ulting = false;
      e.cd = Math.max(0.8, 2.0 - G.stage * 0.12) * rnd(0.8, 1.2) * (e.mid ? 1.3 : 1) * G.mods.bossCd;
    }
    return;
  }
  e.cd -= dt;
  if (e.cd <= 0) {
    if (e.first) {
      e.act = e.first;
      e.first = null;
    } else if (G.mods.bossOrder) {
      e.act = e.skills[e.si++ % e.skills.length];
    } else {
      const other = e.skills.filter(s => s !== e.last),
        opts = other.length ? other : e.skills; // 기술이 하나뿐인 보스
      e.act = opts[(rand() * opts.length) | 0];
    }
    BSK[e.act].start(e);
  }
}

function bossDown(e) {
  G.pull = null;
  bossHold(e);
  if (G.morph && G.morph.e === e) G.morph = null;
  for (let i = 0; i < (e.mid ? 6 : 14); i++)
    G.gems.push({
      x: e.x + rnd(-20, 20),
      y: e.y + rnd(-20, 20),
      v: e.xp * 2 + 10,
      mag: !e.mid
    });
  particle(e.x, e.y, '#e0b048', 40, 120, 0.9);
  snd(200, 0.8, 'triangle', 0.06);
  const k = 'boss_' + e.bossKind;
  G.rs[k] = (G.rs[k] || 0) + 1;
  if (e.mid) {
    G.mid = null;
    G.rs.mids++;
    dropItem('chest', e.x, e.y);
    toast(
      _t('{p} 퇴치', {
        p: bnm(e)
      }),
      'big'
    );
    if (!G.boss) $('#bossbar').hidden = true;
    return;
  }
  G.boss = null;
  G.bossDone = true;
  $('#bossbar').hidden = true;
  flash('255,255,255', 0.5);
  if (feBoss(e)) G.flash = null;
  G.dark = 0;
  G.wind = null;
  for (const g of G.gems) g.mag = true;
  for (const en of G.enemies)
    if (!en.dead) {
      en.dead = true;
      particle(en.x, en.y, '#efe6d2', 2, 30, 0.3);
    }
  G.mid = null;
  G.ebul.length = 0;
  G.bits.length = 0;
  G.warns = G.warns.filter(w => w.friendly);
  G.ezones.length = 0;
  G.clearT = 1.8;
}

for (const k in BSK_BASE) if (!BSK[k]) BSK[k] = BSK_BASE[k];
