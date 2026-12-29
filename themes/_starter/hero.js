/* 인물 하나: 갈래 둘 × 단계 둘 */
defPart('item', 'lantern', (g, x, y) => g.l(x - 1, y - 4, x + 2, y - 5, '#6a4a2a').r(x + 1, y - 4, 1, 2, '#8a8494').r(x, y - 2, 4, 1, '#8a6a2a').r(x, y - 1, 4, 4, '#ffd870').r(x + 1, y, 2, 2, '#fff8d8').r(x, y + 3, 4, 1, '#8a6a2a'));
defPart('item', 'sword', (g, x, y) => g.l(x, y, x + 1, y - 12, '#dfe6f0', 2).l(x, y, x, y - 12, '#9aa4b8').r(x - 2, y - 1, 6, 1, '#c9a24a').r(x, y, 2, 3, '#5a3a24'));
defPart('item', 'staff', (g, x, y) => g.l(x + 1, y + 9, x + 1, y - 9, '#7a5430').e(x + 1.5, y - 11, 2.4, 2.4, '#8fd3ff').d(x + 1, y - 12, '#ffffff'));
defHeld('sword', 17, q => q.l(-3, 0, 2, 0, '#5a3a24', 3).l(2, -4, 2, 4, '#c9a24a', 2).p([[3, -2], [18, -2], [21, 0], [18, 2], [3, 2]], '#dfe6f0').l(4, 1, 18, 1, '#9aa4b8', 1));
defHeld('lantern', 9, q => q.l(0, 0, 6, 0, '#6a4a2a', 1.6).p([[6, -4], [13, -4], [13, 4], [6, 4]], '#ffd870').p([[8, -2], [11, -2], [11, 2], [8, 2]], '#fff8d8').l(6, -4, 6, 4, '#8a6a2a', 1.6).l(13, -4, 13, 4, '#8a6a2a', 1.6));
defHeld('bow', 8, q => q.p([[2, -13], [5, -9], [7, 0], [5, 9], [2, 13], [4, 6], [5, 0], [4, -6]], '#a8703a').l(2, -13, 2, 13, '#e8e0cc', 1));

const HK_A = '#3f5f8e',
  HK_H = '#2f3a52';
defHero('keeper', {
  name: '등불지기',
  seal: '燈',
  start: 'slash',
  trait: '이동 속도 +10%',
  desc: '마을의 등불을 지키는 사람. 다가오는 그림자를 칼로 벤다.',
  base: B => (B.spd = 1.1),
  spark: ['#fffbe0', '#ffd870', '#e08a2a'],
  look: {hat: 'hood', H: HK_H, A: HK_A, T: '#c9a24a', item: 'lantern', body: 'coat', skin: '#e6b993'},
  ult: {name: '새벽빛', mark: '晨', desc: '둘레로 세 번 빛의 물결이 퍼진다.', lv: 10, cd: 22, held: 'lantern', run: (P, dmg) => {
    for (let i = 0; i < 3; i++) qpush({t: i * 0.35, f: () => G.fx.push({t: 'wave', x: P.x, y: P.y, r: -i * 6, maxR: 150, dmg, hit: new Set(), col: '#ffd870', life: 2, max: 2})});
  }},
  branches: [
    {
      name: '칼의 길',
      tiers: [
        {name: '파수꾼', skill: 'guardspin', bonus: '공격력 +10%', apply: B => (B.might += 0.1), look: {hat: 'cap', H: '#5a3030', A: '#7a3a34', item: 'sword'}},
        {name: '새벽 기사', skill: 'dawnspear', bonus: '방어 +3, 체력 +30', apply: B => ((B.armor += 3), (B.maxHp += 30)), look: {hat: 'helm', H: '#c8ced8', h: '#ffd870', A: '#8a94a8', T: '#ffd870', body: 'armor', cape: '#b03a2a', item: 'sword'}}
      ]
    },
    {
      name: '빛의 길',
      tiers: [
        {name: '별지기', skill: 'starfall', bonus: '범위 +10%', apply: B => (B.area += 0.1), look: {hat: 'cap', H: '#3a2f6a', A: '#4a3f8a', item: 'staff', body: 'robe'}},
        {name: '큰 등대지기', skill: 'haven', bonus: '초당 회복 +1', apply: B => (B.regen += 1), look: {hat: 'hood', H: '#e8e0cc', A: '#efe6d2', T: '#ffd870', body: 'robe', item: 'staff', aura: '#ffd870'}}
      ]
    }
  ]
});
