/* 무기와 부적. upd(w, dt, P)는 매 순간 불린다: w.t가 다 되면 쏘고, 다음 때를 w.t에 적는다.
   피해에는 P.might, 범위에는 P.area, 간격에는 P.cd, 개수에는 P.amount를 곱하거나 더한다. L5(w, [다섯 값]) = 레벨의 값 */
const icon = {
  slash: g => g.l(3, 13, 12, 3, '#dfe6f0', 2).l(4, 13, 12, 4, '#9aa4b8').l(2, 9, 7, 14, '#c9a24a', 1).r(1, 13, 2, 2, '#6a4a2a'),
  flare: g => g.e(8, 9, 5, 5, '#e0581c').e(8, 10, 3.4, 3.6, '#ffb040').e(8, 11, 1.6, 2, '#fff6c8').p([[5, 6], [8, 0], [11, 6]], '#ff8a3a'),
  arrow: g => g.l(2, 14, 12, 4, '#a8703a', 1).p([[10, 3], [15, 1], [13, 6]], '#dfe6f0').l(2, 11, 5, 14, '#e8e0cc', 1),
  halo: g => g.o(8, 8, 6, 6, '#ffd870').o(8, 8, 5, 5, '#e0a030').e(8, 8, 2, 2, '#fff8d8'),
  oil: g => g.p([[5, 5], [11, 5], [13, 14], [3, 14]], '#c9a24a').r(6, 2, 4, 3, '#8a6a2a').r(6, 9, 4, 3, '#fff0b0'),
  feather: g => g.l(3, 14, 12, 3, '#e8e0cc', 1).p([[5, 11], [8, 4], [14, 1], [13, 7], [8, 12]], '#8fd3ff'),
  bread: g => g.e(8, 9, 6.4, 4.4, '#b8783a').e(8, 8, 5.4, 3.2, '#e0a860').l(5, 7, 7, 10, '#8a5424').l(9, 7, 11, 10, '#8a5424'),
  coal: g => g.p([[3, 6], [8, 2], [14, 6], [12, 13], [4, 13]], '#3a3440').r(6, 7, 4, 3, '#ff7a2a').d(7, 7, '#ffe08a')
};
defWeapon('slash', {
  name: '밤칼',
  icon: icon.slash,
  motion: ['swing', 'sword'],
  desc: ['가까운 적 쪽을 넓게 벤다.', '피해 +20%', '뒤쪽도 함께 벤다', '거리 +10%', '피해 +25%, 빨라짐'],
  evo: 'oil',
  evoName: '불칼',
  evoDesc: '사방을 한꺼번에 베고 불씨를 남긴다.',
  upd(w, dt, P) {
    if ((w.t -= dt) > 0) return;
    const dmg = (w.evo ? 26 : L5(w, [17, 19, 20, 22, 26])) * P.might,
      rng = (w.evo ? 50 : L5(w, [34, 35, 36, 40, 42])) * P.area,
      e = nearest(P.x, P.y, rng + 20),
      a = e ? angTo(P, e) : P.face > 0 ? 0 : Math.PI;
    (w.evo ? [0, 1.57, 3.14, -1.57] : w.lv >= 3 ? [a, a + Math.PI] : [a]).forEach((d, i) => slash(P.x, P.y, d, rng, dmg, 0.85, i * 0.08));
    if (w.evo) zone({x: P.x, y: P.y + 4, r: 26 * P.area, life: 2 * P.dur, dmg: 5 * P.might, mat: 'ember', col: '#ff9a3a'});
    w.t = L5(w, [1.35, 1.3, 1.2, 1.15, 1]) * P.cd;
  }
});
defWeapon('flare', {
  name: '불씨 던지기',
  icon: icon.flare,
  motion: ['throw', 'lantern'],
  desc: ['가까운 적에게 터지는 불씨를 던진다.', '피해 +25%', '불씨 +1', '터지는 넓이 +20%', '불씨 +1'],
  evo: 'coal',
  evoName: '혜성',
  evoDesc: '불씨가 적을 쫓아가고 떨어진 자리가 탄다.',
  upd(w, dt, P) {
    if ((w.t -= dt) > 0) return;
    const n = (w.evo ? 4 : L5(w, [1, 1, 2, 2, 3])) + P.amount,
      dmg = (w.evo ? 34 : L5(w, [14, 18, 18, 20, 22])) * P.might,
      br = (w.evo ? 26 : L5(w, [17, 17, 18, 21, 22])) * P.area;
    for (let i = 0; i < n; i++) {
      const e = randomEnemy();
      if (!e) break;
      shoot(P.x, P.y - 6, angTo(P, e) + rnd(-0.1, 0.1), 150 * P.pspd, 'orb', dmg, 1, 1.1, 3, {br, col: '#ff9a3a', ...(w.evo ? {home: 5, tg: e} : {})});
    }
    w.t = (w.evo ? 1.3 : 1.7) * P.cd;
  }
});
defWeapon('arrow', {
  name: '빛화살',
  icon: icon.arrow,
  motion: ['draw', 'bow'],
  desc: ['가장 가까운 적에게 화살을 쏜다.', '화살 +1', '하나 더 꿰뚫는다', '화살 +1', '빨라짐, 하나 더 꿰뚫는다'],
  evo: 'feather',
  evoName: '유성우',
  evoDesc: '빛화살이 쉴 새 없이 나가 여럿을 꿰뚫는다.',
  upd(w, dt, P) {
    if ((w.t -= dt) > 0) return;
    const e = nearest(P.x, P.y, 190);
    if (!e) return void (w.t = 0.1);
    const n = (w.evo ? 5 : L5(w, [1, 2, 2, 3, 3])) + P.amount,
      a = angTo(P, e);
    for (let i = 0; i < n; i++) shoot(P.x, P.y - 5, a + (i - (n - 1) / 2) * 0.12, 260 * P.pspd, 'line', (w.evo ? 20 : L5(w, [12, 12, 13, 14, 15])) * P.might, w.evo ? 6 : L5(w, [1, 1, 2, 2, 3]), 0.9, 2, {col: '#fff0b0'});
    w.t = (w.evo ? 0.5 : L5(w, [1, 1, 1, 0.95, 0.8])) * P.cd;
  }
});
defWeapon('halo', {
  name: '등불 고리',
  icon: icon.halo,
  auraCol: '#ffd870',
  desc: ['둘레의 적을 계속 태운다.', '넓이 +15%', '피해 +1, 빨라짐', '넓이 +15%', '피해 +2'],
  evo: 'bread',
  evoName: '한낮의 고리',
  evoDesc: '고리가 크게 넓어지고 안의 적이 느려진다.',
  upd(w, dt, P) {
    w.R = (w.evo ? 58 : L5(w, [27, 31, 31, 36, 36])) * P.area;
    if ((w.t -= dt) > 0) return;
    for (const e of near(P.x, P.y, w.R, TMP).slice()) {
      hurt(e, (w.evo ? 10 : L5(w, [4, 4, 5, 5, 7])) * P.might, 4, P.x, P.y);
      if (w.evo) e.slow = 0.5;
    }
    w.t = (w.evo ? 0.42 : L5(w, [0.6, 0.6, 0.5, 0.5, 0.5])) * P.cd;
    w.pulse = 0.2;
  }
});

/* 부적: stats는 레벨마다 더하는 값. maxHp spd might area cd(줄어드는 몫) armor dur regen xpGain crit critDmg magnet pspd drop */
defRelic('oil', {name: '등유', icon: icon.oil, desc: '공격력 +8%.', stats: {might: 0.08}});
defRelic('coal', {name: '숯덩이', icon: icon.coal, desc: '범위 +8%.', stats: {area: 0.08}});
defRelic('feather', {name: '깃털', icon: icon.feather, desc: '재사용 대기 −5%.', stats: {cd: 0.05}});
defRelic('bread', {name: '굳은 빵', icon: icon.bread, desc: '최대 체력 +18, 초당 회복 +0.2.', stats: {maxHp: 18, regen: 0.2}});

/* 직업 기술: 전직할 때 하나씩. g = 아이콘 글자, col = 바탕색 */
defSkill('guardspin', {
  name: '회전 베기',
  g: '回',
  col: '#7a3a34',
  motion: ['spin', 'sword'],
  desc: ['한 바퀴 돌며 둘레를 벤다.', '피해 +20%', '넓이 +12%', '피해 +20%', '빨라짐'],
  upd(w, dt, P) {
    if ((w.t -= dt) > 0) return;
    slash(P.x, P.y, 0, L5(w, [44, 44, 50, 50, 52]) * P.area, L5(w, [30, 36, 38, 45, 50]) * P.might, Math.PI);
    w.t = L5(w, [3.2, 3.2, 3.2, 3, 2.5]) * P.cd;
  }
});
defSkill('dawnspear', {
  name: '새벽 창',
  g: '槍',
  col: '#8a6a2a',
  motion: ['thrust', 'sword'],
  desc: ['가까운 적 쪽으로 긴 빛줄기를 내지른다.', '피해 +20%', '길이 +15%', '피해 +20%', '빨라짐'],
  upd(w, dt, P) {
    if ((w.t -= dt) > 0) return;
    const e = nearest(P.x, P.y, 160);
    if (!e) return void (w.t = 0.15);
    beam(P.x, P.y - 3, angTo(P, e), L5(w, [120, 120, 138, 138, 145]) * P.area, 12, L5(w, [48, 58, 60, 72, 80]) * P.might, '#ffe08a');
    w.t = L5(w, [2.6, 2.6, 2.6, 2.4, 2]) * P.cd;
  }
});
defSkill('starfall', {
  name: '별똥별',
  g: '星',
  col: '#4a3f8a',
  motion: ['up', 'lantern'],
  desc: ['적의 머리 위로 별을 떨어뜨린다.', '별 +1', '피해 +20%', '별 +1', '빨라짐'],
  upd(w, dt, P) {
    if ((w.t -= dt) > 0) return;
    for (let i = 0; i < L5(w, [2, 3, 3, 4, 4]) + P.amount; i++) {
      const e = randomEnemy();
      if (e) warn({x: e.x, y: e.y, r: 20 * P.area, t: 0.5 + i * 0.1, dmg: L5(w, [32, 32, 40, 42, 46]) * P.might, friendly: true, fall: 'star', col: '#8fd3ff'});
    }
    w.t = L5(w, [3, 3, 3, 2.9, 2.4]) * P.cd;
  }
});
defSkill('haven', {
  name: '쉼터',
  g: '居',
  col: '#2f6b5a',
  motion: ['up', 'lantern'],
  desc: ['발밑에 적을 태우고 체력을 채우는 자리를 편다.', '피해 +20%', '넓이 +15%', '회복 +1', '더 오래 남는다'],
  upd(w, dt, P) {
    if ((w.t -= dt) > 0) return;
    zone({x: P.x, y: P.y, r: L5(w, [38, 38, 44, 44, 46]) * P.area, life: L5(w, [4, 4, 4, 4, 5.5]) * P.dur, dmg: L5(w, [9, 11, 12, 13, 15]) * P.might, heal: L5(w, [2, 2, 2, 3, 3]), mat: 'tonic', col: '#ffd870'});
    w.t = 7 * P.cd;
  }
});
