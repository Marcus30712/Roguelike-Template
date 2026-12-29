// 등록과 검사: 빠뜨리거나 틀리게 적으면 어디의 무엇인지 말한다
{
  const f = [], ok = (c, m) => c || f.push(m), has = (L, w) => L.some(p => (p.where + ' ' + p.what).includes(w));
  ok(checkTheme().length === 0, '출발본은 문제가 없어야: ' + JSON.stringify(checkTheme()).slice(0, 300));
  const n0 = REG.bad.length;
  defRelic(Object.keys(PD)[0], {name: '겹침', desc: ''});
  ok(REG.bad.length === n0 + 1 && has(REG.bad, '두 번'), '같은 이름표 두 번');
  REG.bad.length = n0;
  defWeapon('zz_w', {name: '시험', desc: ['1', '2', '3', '4', '5'], evo: 'no_such', evoName: 'x', evoDesc: 'y', upd() {}});
  ok(has(checkTheme(), 'zz_w') && has(checkTheme(), 'no_such'), '없는 진화 짝');
  delete WD.zz_w;
  const b0 = STAGES[0].boss;
  STAGES[0].boss = 'nobody';
  ok(has(checkTheme(), 'nobody'), '막에 없는 보스');
  STAGES[0].boss = b0;
  defWeapon('zz_d', {name: '설명 셋', desc: ['1', '2', '3'], upd() {}});
  ok(has(checkTheme(), 'zz_d'), '설명이 다섯 줄이 아님');
  delete WD.zz_d;
  const t0 = GAME.terms.ko;
  GAME.terms.ko = {...t0}; delete GAME.terms.ko.foe;
  ok(has(checkTheme(), 'foe'), '빠진 낱말');
  GAME.terms.ko = t0;
  ok(checkTheme().length === 0, '되돌리면 다시 깨끗');
  console.log(f.length ? 'FAIL registry | ' + f.join(' | ') : 'PASS registry');
  if (f.length) process.exitCode = 1;
}
