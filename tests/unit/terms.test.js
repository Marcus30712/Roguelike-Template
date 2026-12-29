// 낱말과 조사: 테마가 어떤 말을 넣어도 자연스럽게 붙는다
{
  const f = [], eq = (a, b, m) => a === b || f.push(`${m}: 「${a}」≠「${b}」`);
  const T0 = GAME.terms, L0 = LANG, G0 = GAME.langs;
  GAME.terms = {ko: {foe: '적', hero: '무사', coin: '은전', coinU: '닢'}, en: {foe: 'Orc', hero: 'Knight'}};
  LANG = 'ko';
  eq(_t('{foe:이} 온다'), '적이 온다', '받침');
  eq(_t('{hero:이} 간다'), '무사가 간다', '받침 없음');
  eq(_t('{coin:을} {n}{coinU} 얻음', {n: 3}), '은전을 3닢 얻음', '값과 낱말');
  eq(_t('{hero:로} 산다'), '무사로 산다', '로');
  GAME.terms.ko.foe = 'Orc';
  eq(_t('{foe:이} 온다'), 'Orc가 온다', '한글이 아닌 말');
  I18N.en['{foe:이} 온다'] = '{foes} are coming';
  LANG = 'en';
  eq(_t('{foe:이} 온다'), 'Orcs are coming', '영어 여럿');
  eq(_t('사전에 없는 {hero:을}'), '사전에 없는 Knight', '번역이 없으면 조사를 붙이지 않음');
  eq(term('nothing'), '{nothing}', '없는 낱말은 자리를 남겨 눈에 띄게');
  LANG = L0; GAME.terms = T0;
  console.log(f.length ? 'FAIL terms | ' + f.join(' | ') : 'PASS terms');
  if (f.length) process.exitCode = 1;
}
