/* ======================= 도움말 ======================= 낱말({foe} …)은 테마의 것으로 바뀐다. 테마가 더할 쪽은 defGame의 help = [{tab, title, html}] */
const HELP = [
  {
    tab: '처음이라면',
    cards: [
      ['움직이기', '<ul><li>휴대폰: 화면을 누른 채 끕니다. 컴퓨터: 방향키나 WASD.</li><li>공격은 저절로 나갑니다. 피하면서 구슬을 주우세요.</li><li>구슬이 차면 레벨이 오르고, 셋 가운데 하나를 고릅니다.</li></ul>'],
      ['경고', '<ul><li>붉은 테 안은 곧 맞는 자리입니다. 속이 테까지 차면 터집니다.</li><li>테가 깜빡이면 얼마 남지 않았습니다.</li></ul>'],
      ['{stage}의 흐름', '<ul><li>가운데 위의 시계가 다 가면 보스가 나옵니다. 보스를 쓰러뜨리면 다음으로 갑니다.</li><li>도중에 큰 {foe:이} 나옵니다. 쓰러뜨리면 상자가 떨어집니다.</li></ul>']
    ]
  },
  {
    tab: '자라는 법',
    cards: [
      ['무기와 {relic}', '<ul><li>무기 네 칸, {relic} 네 칸. 같은 것을 다시 고르면 레벨이 오릅니다.</li><li>LV 5 무기와 그 짝 {relic:을} 가진 채 상자를 열면 무기가 진화합니다. 카드의 「진화 짝」 줄이 알려 줍니다.</li><li>진화한 무기와 직업 기술은 더 자랍니다.</li></ul>'],
      ['전직', '<ul><li>정해진 레벨마다 새 직업과 기술을 얻습니다. 처음에 고른 길은 바꿀 수 없습니다.</li></ul>'],
      ['고르기 도구', '<ul><li>다시 뽑기: 선택지를 새로 뽑습니다. 넘기기: 고르지 않고 {coin:을} 받습니다. 봉인: 그 항목이 이번 {run}에서 나오지 않습니다.</li></ul>']
    ]
  },
  {
    tab: '난이도',
    cards: [
      ['세 가지', '<ul><li>쉬움: 천천히 익히기 좋습니다.</li><li>보통: 기준입니다.</li><li>어려움: 보스가 다른 보스의 기술도 빌려 씁니다.</li></ul>'],
      ['글쇠', '<ul><li>1~4 고르기 · C 상태창 · Esc 일시정지 · M 소리</li></ul>']
    ]
  }
];
let helpFrom = 'title',
  helpAt = 0;
const helpPages = () => [...HELP, ...(GAME.help || [])];
function renderHelp() {
  const P = helpPages();
  helpAt = Math.min(helpAt, P.length - 1);
  $('#helpTabs').innerHTML = P.map((p, i) => `<button role="tab" data-i="${i}" aria-selected="${i === helpAt}">${_t(p.tab)}</button>`).join('');
  for (const bt of document.querySelectorAll('#helpTabs button'))
    bt.onclick = () => {
      helpAt = +bt.dataset.i;
      renderHelp();
    };
  $('#helpBody').innerHTML = P[helpAt].cards.map(([h, x]) => hcard(_t(h), _t(x))).join('');
}
function openHelp(from) {
  helpFrom = from;
  renderHelp();
  show('help');
}
$('#helpBtn').onclick = () => openHelp('title');
$('#pauseHelp').onclick = () => openHelp('pause');
$('#helpBack').onclick = () => {
  if (helpFrom === 'pause') return show('pause');
  renderTitle();
  show('title');
};
