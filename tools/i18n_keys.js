// 번역할 글 모으기: node tests/harness.js <게임.html> tools/i18n_keys.js → {engine: [...], theme: [...]}
// 뼈대 = engine/의 _t('…')와 화면 틀 · 뼈대가 든 표. 테마 = 테마 파일의 _t('…')와 테마가 채운 표
{
  const path = require('path'), root = process.env.ROOT || process.cwd(), KO = /[가-힣]/;
  const calls = src => {
    const out = new Set();
    for (let m, re = /\b_t\(/g; (m = re.exec(src)); ) {
      let i = re.lastIndex, d = 0;
      for (; i < src.length; i++) {
        const c = src[i];
        if (c === "'" || c === '"' || c === '`') {
          let j = i + 1, s = '';
          while (src[j] !== c) { if (src[j] === '\\') { s += src[j + 1] === 'n' ? '\n' : src[j + 1]; j += 2; } else s += src[j++]; }
          if (c !== '`') out.add(s);
          i = j;
        } else if (c === '(' || c === '[' || c === '{') d++;
        else if (c === ')' || c === ']' || c === '}') { if (!d--) break; }
        else if (c === ',' && !d) break;
      }
    }
    return out;
  };
  /* 화면에 보이는 칸(68_lang.js의 SHOWN)의 글만 */
  const walk = (o, S, show = true, seen = new Set(), d = 0) => {
    if (!o || typeof o !== 'object' || seen.has(o) || d > 8) return;
    seen.add(o);
    if (!Array.isArray(o) && Object.getPrototypeOf(o) !== Object.prototype) return;
    for (const k in o) {
      const on = Array.isArray(o) ? show : SHOWN.has(k);
      if (k === 'terms' || k === 'langs') continue;
      if (typeof o[k] !== 'string') walk(o[k], S, on, seen, d + 1);
      else if (on) S.add(o[k]);
    }
  };
  const eng = new Set(), th = new Set(), dir = path.join(root, 'engine/js');
  for (const f of fs.readdirSync(dir)) for (const k of calls(fs.readFileSync(path.join(dir, f), 'utf8'))) eng.add(k);
  walk({b: BSK_BASE, v: VARIANTS, d: DIFFS, t: TIER_NAME, u: TIER_BONUS, h: HELP}, eng);
  const shell = fs.readFileSync(path.join(root, 'engine/shell.html'), 'utf8').replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*|<!--[\s\S]*?-->/g, '');
  for (const m of shell.matchAll(/>([^<]+)</g)) eng.add(m[1].trim());
  for (const m of shell.matchAll(/ (?:title|aria-label|placeholder)="([^"]+)"/g)) eng.add(m[1]);
  if (process.env.THEME) for (const f of fs.readdirSync(process.env.THEME)) if (f.endsWith('.js')) for (const k of calls(fs.readFileSync(path.join(process.env.THEME, f), 'utf8'))) th.add(k);
  setLang(GAME.langs[0], false);
  walk(L10N_TABLES(), th);
  const clean = (S, own) => [...S].filter(k => (own === 'ko' ? KO.test(k) : /\p{L}/u.test(k.replace(/\{[^}]*\}|<[^>]*>/g, ''))));
  const E = clean(eng, 'ko').filter(k => k !== '원문'), Es = new Set(E), ET = new Set(Object.values(I18N[GAME.langs[0]] || {})), T = clean(th, GAME.langs[0]).filter(k => !ET.has(k) && !Es.has(k) && k !== '한국어');
  if (process.env.KEYS) console.log(JSON.stringify({engine: E, theme: T}, null, 0));
  global.__keys = {engine: E, theme: T};
}
