// 모든 언어에 번역이 있고, 창의 글에 {자리}가 남지 않는다
{
  const f = [], ok = (c, m) => c || f.push(m), CID = Object.keys(CHARS)[0];
  setLang('ko', false);
  process.env.THEME = process.env.THEME || 'themes/_starter';
  eval(fs.readFileSync('tools/i18n_keys.js', 'utf8'));
  for (const l of GAME.langs.filter(l => l !== 'ko')) { const m = [...__keys.engine, ...(GAME.langs[0] === l ? [] : __keys.theme)].filter(k => k !== '원문' && I18N[l][k] == null); ok(!m.length, `${l} 없음 ${m.length}: ${m.slice(0, 5).join(' / ')}`); }
  for (const l of GAME.langs) {
    setLang(l, false); newGame(CID, {seed: 4}); ruleRun('tick', 1); const H = [];
    openLevel(); H.push($('#luEye').textContent, $('#luTitle').textContent, ...curOpts.map(o => o.name + o.desc + o.badge)); G.P.lvl = 30; for (const k of ['w', 'p', 's']) { stTab = k; renderStatus(); H.push($('#stHead').innerHTML, $('#stBody').innerHTML); }
    openPause(); H.push(statHTML(), overExtra(3)); for (const p of helpPages()) for (const [h, x] of p.cards) H.push(_t(h), _t(x)); hud(); H.push($('#stats').innerHTML);
    for (const k in DIFFS) H.push(_t(DIFFS[k].d)); updDraw(); const bad = H.filter(x => /\{\w+[:}]|undefined|NaN/.test(x)); ok(!bad.length, `${l} 남은 자리: ${bad.slice(0, 3).map(x => (x.match(/.{0,30}(\{\w+[:}]|undefined|NaN).{0,20}/) || [x])[0]).join(' / ')}`);
    if (l !== 'ko') { const ko = H.filter(x => /[가-힣]/.test(x)); ok(!ko.length, `${l} 한국어가 남음: ${ko.slice(0, 4).map(x => x.match(/.{0,12}[가-힣].{0,20}/)[0]).join(' / ')}`); }
  }
  setLang('ko', false); ok(EN[STAGES[0].early[0]].n && /[가-힣]/.test(EN[STAGES[0].early[0]].n), '한국어로 돌아옴');
  console.log(f.length ? 'FAIL i18n_cover | ' + f.join(' | ') : 'PASS i18n_cover');
  if (f.length) process.exitCode = 1;
}
