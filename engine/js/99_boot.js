/* ======================= 시작 ======================= 테마의 표에 잘못이 있으면 게임을 열지 않고 고칠 곳을 보여 준다 */
function showThemeErrors(L) {
  const d = document.createElement('div');
  d.id = 'themeErr';
  d.style.cssText = 'position:fixed;inset:0;z-index:99;overflow:auto;background:#1a1216;color:#f4ecd8;padding:24px;font:15px/1.6 sans-serif;user-select:text;-webkit-user-select:text';
  d.innerHTML = '<h2></h2><ol></ol>';
  d.querySelector('h2').textContent = `테마에 고칠 곳이 ${L.length}군데 있습니다`;
  for (const e of L.slice(0, 200)) {
    const li = document.createElement('li');
    li.textContent = `${e.where}: ${e.what}`;
    d.querySelector('ol').appendChild(li);
  }
  document.body.appendChild(d);
}
/* 이름이 낱낱의 무기·물건을 가리키지 않는 아이콘 */
const boot = () => {
  const bad = checkTheme();
  if (bad.length) {
    REG.errors = bad;
    showThemeErrors(bad);
    return bad;
  }
  setLang(detectLang(), false);
  bindLangSw();
  renderTitle();
  show('title');
  requestAnimationFrame(frame);
  return bad;
};
boot();
