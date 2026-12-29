/* 보스 기술 하나를 새로 만드는 보기. start에서 준비하고, tick이 true를 돌려주면 끝난다. 예고(warn)는 0.8초 이상, 피할 자리를 남긴다 */
defBossSkill('lampRow', {
  label: '꺼지는 가로등',
  hint: () => '먼저 터진 줄로 옮겨 서세요',
  mv: 0.2,
  start(e) {
    e.k = 4;
    e.kt = 0;
    e.hx = G.P.x;
    e.hy = G.P.y;
  },
  tick(e, dt) {
    if ((e.kt -= dt) <= 0 && e.k > 0) {
      for (let i = -3; i <= 3; i++) if ((i & 1) === (e.k & 1)) for (let j = -2; j <= 2; j++) warn({x: e.hx + i * 40, y: e.hy + j * 40, r: 20, t: 1.2, dmg: bdmg(), col: '#9a7cff', mat: 'smoke'});
      e.k--;
      e.kt = 0.95;
    }
    return e.k <= 0 && e.kt < -0.6;
  }
});
/* 큰 그림: bigArt(폭, 높이, 배율, 밀기x, 밀기y, 붓, 옆·위·발밑 여백) */
const stKnight = (cloth, metal, glow) =>
  bigArt(60, 78, 0.9, 4, 6, (c, f) => {
    const y = f * 1.2;
    c.p([[16, 26 + y], [44, 26 + y], [52, 72], [8, 72]], pxMix(cloth, '#06050c', 0.35)).p([[20, 26 + y], [40, 26 + y], [44, 70], [16, 70]], cloth);
    c.p([[18, 24 + y], [42, 24 + y], [40, 46 + y], [20, 46 + y]], metal).p([[18, 24 + y], [26, 24 + y], [25, 46 + y], [20, 46 + y]], pxMix(metal, '#06050c', 0.35)).e(10, 22 + y, 22, 33 + y, metal).e(38, 22 + y, 50, 33 + y, metal).e(12, 23 + y, 18, 28 + y, lighten(metal, 0.4)).e(40, 23 + y, 46, 28 + y, lighten(metal, 0.4));
    c.e(21, 4 + y, 39, 25 + y, metal).e(23, 6 + y, 31, 15 + y, lighten(metal, 0.3)).r(23, 14 + y, 15, 3, '#08060c').r(26, 14 + y, 3, 2, glow).r(33, 14 + y, 3, 2, glow).p([[22, 8 + y], [14, -4 + y], [25, 3 + y]], '#e8e0cc').p([[38, 8 + y], [46, -4 + y], [35, 3 + y]], '#e8e0cc');
    c.l(49, 72, 51, 6 + y, '#5a4030', 2.4).p([[48, 8 + y], [51, -6 + y], [55, 8 + y], [51, 14 + y]], '#dfe6f0').l(20, 40 + y, 40, 40 + y, '#c9a24a', 2).r(27, 38 + y, 6, 5, glow);
    return '#0a0810';
  }, 4, 6);
defFoe('spider', {
  name: '골목 거미',
  desc: '사방으로 실을 뿜고 새끼 그림자를 부른다.',
  rank: 'mid',
  skills: ['ring', 'summon', 'charge'],
  minion: 'blot',
  ult: 'spiral',
  front: true,
  art: bigArt(60, 40, 0.9, 2, 2, (c, f) => {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const k = (i + f) % 2 ? 3 : 0,
        x = 30 + s * (18 + i * 3.4),
        y0 = 14 + i * 3;
      c.l(30 + s * 8, 20 + i * 2, x, y0 - 8 - k, '#3a2c40', 2).l(x, y0 - 8 - k, x + s * 5, 38 - i, '#4e3c56', 2);
    }
    c.e(16, 6, 44, 30, '#4a3450').e(19, 7, 36, 21, '#6c4c74').p([[30, 9], [35, 15], [30, 21], [25, 15]], '#d8482f').e(21, 20, 39, 36, '#5a4060');
    for (const [x, y] of [[25, 25], [34, 25], [28, 29], [31, 29]]) c.r(x, y, 2, 2, '#ffe070');
    c.l(27, 34, 26, 38, '#e8e0cc').l(33, 34, 34, 38, '#e8e0cc');
    return '#0e0812';
  }, 4, 4)
});
defFoe('knight', {
  name: '꺼진 등의 기사',
  desc: '등불을 잃고 그림자 편에 선 기사.',
  rank: 'boss',
  skills: ['slam', 'dash3', 'ring'],
  ult: 'pillars',
  art: stKnight('#2a3050', '#5a6484', '#8fd3ff')
});
/* 변신하는 막 보스: forms 하나마다 새 이름·기술·필살기. drop은 버릴 기술(없으면 앞 모습의 기술을 모두 버린다) */
defFoe('nightking', {
  name: '밤의 왕',
  desc: '모든 그림자의 주인. 두 번 모습을 바꾼다.',
  rank: 'boss',
  skills: ['slam', 'orbs', 'summon'],
  minion: 'bat',
  ult: 'pillars',
  forms: [
    {name: '별을 삼킨 왕', col: '#9a7cff', add: ['spiral', 'blink'], ult: 'lampRow', say: '빛은 내 것이다', hint: '사이가 벌어진 곳으로 빠져나오세요'},
    {name: '해를 가린 왕', col: '#ff6a3a', add: ['dash3', 'ring2', 'hail'], ult: 'lampRow', say: '아침은 오지 않는다', hint: '돌진이 끝나는 자리 옆으로 비키세요'}
  ],
  art: [stKnight('#2a1a3a', '#4a3a6a', '#c89aff'), stKnight('#3a2a7a', '#6a5ab0', '#e8d0ff'), stKnight('#6a1a14', '#a8442a', '#ffd870')]
});
