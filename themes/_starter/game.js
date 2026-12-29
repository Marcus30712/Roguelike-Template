/* 출발본: 새 게임은 이 폴더를 복사해 시작한다(python3 tools/new.py 이름).
   이 파일은 게임의 이름과 낱말. 칸의 뜻은 docs/테마-표-설명.md */
defGame({
  id: 'starter',
  title: '밤의 등불지기',
  subtitle: 'LANTERN KEEPER',
  lede: '해가 지면 그림자가 몰려온다.<br>등불이 꺼지지 않게 두 밤을 버텨라.',
  saveKey: 'rt-starter',
  ver: 'v0.1.0',
  langs: ['ko', 'en', 'zh'],
  themeColor: '#0a080c',
  stamp: '★',
  winText: '아침 해가 떠올랐다',
  callMark: '빛',
  start: ['keeper'], // 처음부터 고를 수 있는 인물
  tierLv: [8, 16], // 전직하는 레벨
  stageT: 60, // 막 보스가 나오는 때(초)
  midT: 30, // 중간 보스가 나오는 때
  /* 화면 글의 낱말. {foe:이} 처럼 쓰면 조사가 맞춰 붙는다. 영어의 foes는 여럿일 때 */
  terms: {
    ko: {foe: '그림자', hero: '등불지기', coin: '은화', coinU: '닢', relic: '부적', run: '밤', stage: '밤', heal: '따뜻한 빵', call: '큰 불빛', start: '밤길 나서기', pouch: '빛 주머니'},
    en: {foe: 'shadow', foes: 'shadows', hero: 'keeper', coin: 'silver', coinU: '', relic: 'charm', relics: 'charms', run: 'night', stage: 'night', heal: 'Warm bread', call: 'Great light', start: 'Into the night', pouch: 'Pouch of light'},
    zh: {foe: '暗影', hero: '守灯人', coin: '银币', coinU: '枚', relic: '护符', run: '夜晚', stage: '夜晚', heal: '热面包', call: '巨光', start: '踏入黑夜', pouch: '光之袋'}
  }
});
