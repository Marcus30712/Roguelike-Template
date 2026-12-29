
//i18n-skip
function l10nFont() {
  if (
    LANG !== 'zh' ||
    document.getElementById('fontSC') ||
    typeof document.createElement !== 'function' ||
    !document.head
  )
    return;
  const l = document.createElement('link');
  l.id = 'fontSC';
  l.rel = 'stylesheet';
  l.href =
    'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;700&family=Noto+Sans+SC:wght@400;700&display=swap';
  document.head.appendChild(l);
}

//i18n-skip 언어 이름은 늘 제 말로
function langSwSync() {
  for (const b of document.querySelectorAll('#langSw button'))
    b.setAttribute('aria-pressed', String(b.dataset.l === LANG));
  const L = $('#setLang');
  if (L) L.value = LANG;
}

/* 판 도중에 바꾸면(일시정지 → 설정) 한 번만 쓰고 마는 글을 지금 언어로 다시 쓴다: 상단 막 이름, 상단 숫자판(다음 프레임 전에), 일시정지 화면 */
function langRunRefresh() {
  if (typeof G === 'undefined' || !G || G.over) return;
  try {
    const el = $('#stageName');
    {
      const s = curStg();
      el.textContent = `${s.sub} ${s.name}${''}`;
    }
  } catch (e) {}
  try {
    refreshSlots();
    $('#muteBtn').textContent = muted ? _t('소리 끔') : _t('소리');
    hud();
  } catch (e) {}
  try {
    $('#pauseStats').innerHTML = statHTML();
    $('#pauseBuild').innerHTML = buildHTML();
  } catch (e) {}
}

function switchLang(l) {
  if (l === LANG) return;
  setLang(l);
  langSwSync();
  langRunRefresh();
  if (modal === 'title') renderTitle();
  else if (modal === 'settings') openSettings(prevScreen);
  snd(700, 0.08, 'triangle');
}

let langSwBound = false;

/* ======================= 언어 =======================
   저장된 언어 → 기기 언어 → 테마의 첫 언어. 고를 수 있는 것은 GAME.langs.
   뼈대의 글은 한국어 원문이 열쇠이고(engine/i18n), 테마의 글은 테마가 쓴 첫 언어의 원문이 열쇠다(themes/이름/i18n). 표의 글은 사전으로 덧씌우고 원문은 따로 기억한다 */
const LANG_NAMES = {ko: '한국어', en: 'English', zh: '中文'},
  LANG_TAG = {ko: 'ko', en: 'en', zh: 'zh-CN'};
const L10N_ORIG = new WeakMap();
function detectLang() {
  const L = GAME.langs,
    s = meta.set.lang,
    n = String((typeof navigator !== 'undefined' && navigator.language) || '').slice(0, 2).toLowerCase();
  return L.includes(s) ? s : L.includes(n) ? n : L[0];
}
const L10N_TABLES = () => ({GAME: [GAME], WD, PD, CHARS, EN, BOSS, BSK, ULT, STAGES, VARIANTS, DIFFS, TIER_NAME, TIER_BONUS});
/* 화면에 보이는 칸만 옮긴다. 이름표(「walker」)와 같은 글이 사전에 있어도 표가 어긋나지 않게 */
const SHOWN = new Set('n name d desc title subtitle lede winText callMark trait lock bonus sub label say hint evoName evoDesc lvName tab cards'.split(' '));
function l10nWalk(o, D, d, seen, show) {
  if (!o || typeof o !== 'object' || d > 8 || seen.has(o)) return;
  seen.add(o);
  if (!Array.isArray(o) && Object.getPrototypeOf(o) !== Object.prototype) return; // 그림판·이미지 같은 것은 건너뜀
  let orig = L10N_ORIG.get(o);
  for (const k of Object.keys(o)) {
    if (k === 'terms' || k === 'langs') continue;
    const v = o[k],
      on = Array.isArray(o) ? show : SHOWN.has(k);
    if (typeof v !== 'string') {
      l10nWalk(v, D, d + 1, seen, on);
      continue;
    }
    if (!on) continue;
    const src = orig && k in orig ? orig[k] : v,
      out = D[src] || src;
    if (out !== src && !(orig && k in orig)) {
      if (!orig) L10N_ORIG.set(o, (orig = {}));
      orig[k] = src;
    }
    if (v !== out) o[k] = out;
  }
}
/* 화면 틀(shell.html)에 처음부터 있던 글: 한국어 원문을 열쇠로 옮기고 {낱말}을 채운다. 뒤에 코드가 넣은 글은 건드리지 않는다 */
let SHELL_TXT = null;
function shellTexts() {
  const out = [],
    ko = /[가-힣{]/,
    tw = document.createTreeWalker(document.body, 4);
  let n;
  while ((n = tw.nextNode())) if (ko.test(n.nodeValue) && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) && !n.parentNode.closest('[data-raw]')) out.push({n, src: n.nodeValue});
  for (const n of document.querySelectorAll('[title],[aria-label],[placeholder]'))
    for (const a of ['title', 'aria-label', 'placeholder']) if (ko.test(n.getAttribute(a) || '')) out.push({n, a, src: n.getAttribute(a)});
  return out;
}
function l10nDom() {
  if (!document.createTreeWalker) return;
  for (const {n, a, src} of SHELL_TXT || (SHELL_TXT = shellTexts())) {
    const key = src.trim();
    if (a) n.setAttribute(a, _t(key));
    else n.nodeValue = src.replace(key, () => _t(key));
  }
}
function applyLang() {
  const T = L10N_TABLES(),
    D = I18N[LANG] || {},
    seen = new Set();
  for (const k in T) l10nWalk(T[k], D, 0, seen, true);
  document.documentElement.lang = LANG_TAG[LANG];
  document.title = GAME.title;
  $('#gameTitle').innerHTML = GAME.titleHTML || GAME.title;
  $('#gameSub').textContent = GAME.subtitle || '';
  $('#gameLede').innerHTML = GAME.lede || '';
  l10nDom();
  l10nFont();
}
function setLang(l, save = true) {
  LANG = GAME.langs.includes(l) ? l : GAME.langs[0];
  if (save) {
    meta.set.lang = LANG;
    saveMeta();
  }
  applyLang();
}
function bindLangSw() {
  if (GAME.langs.length < 2 || langSwBound) return;
  langSwBound = true;
  const box = $('#langSw'),
    sel = $('#setLang');
  for (const l of GAME.langs) {
    const bt = document.createElement('button'),
      o = document.createElement('option');
    bt.className = 'btn ghost small';
    bt.dataset.l = o.value = l;
    bt.textContent = o.textContent = LANG_NAMES[l];
    bt.lang = o.lang = LANG_TAG[l];
    bt.onclick = () => switchLang(l);
    box.appendChild(bt);
    sel.appendChild(o);
  }
  sel.onchange = e => switchLang(e.target.value);
  box.hidden = false;
  $('#setLangRow').hidden = false;
  langSwSync();
}
