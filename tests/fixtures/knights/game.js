defGame({
  id: 'knights',
  title: 'Iron Vow',
  saveKey: 'rt-knights',
  ver: 'v0.1.0',
  langs: ['en', 'zh', 'ko'],
  start: ['squire', 'plain', 'locked'],
  tierLv: [3, 5],
  stageT: 40,
  midT: 15,
  help: [{tab: 'Extra', cards: [['Hello {foe}', '<p>Text</p>']]}],
  terms: {
    en: {foe: 'Orc', hero: 'knight', coin: 'gold', coinU: '', relic: 'relic', run: 'quest', stage: 'stage', heal: 'Ale', call: 'War cry', start: 'Ride out', pouch: 'Sack'},
    zh: {foe: '兽人', hero: '骑士', coin: '金币', coinU: '枚', relic: '遗物', run: '远征', stage: '关', heal: '麦酒', call: '战吼', start: '出发', pouch: '袋子'},
    ko: {foe: '적', hero: '기사', coin: '금화', coinU: '닢', relic: '유물', run: '판', stage: '막', heal: '술', call: '함성', start: '출발', pouch: '자루'}
  }
});
