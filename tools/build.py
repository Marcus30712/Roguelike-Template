#!/usr/bin/env python3
"""게임 하나를 조립한다: 뼈대(engine) + 테마(themes/이름) → dist/이름/index.html 한 장.
  python3 tools/build.py <테마>             만든다
  python3 tools/build.py <테마> --check     지금 dist가 소스와 같은지만 본다
  python3 tools/build.py <테마> --out 폴더  다른 곳에 만든다
차례: engine/js/0* → 번역(engine/i18n · 테마 i18n) → themes/이름/*.js → engine/js/1*~8* → 99_boot.js
"""
import html as esc, json, pathlib, re, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANGS = r'^\s*langs: \[\s*[\'"](\w+)'
MARK = '<!--JS-->\n'


def fail(msg):
    raise SystemExit('FAIL build: ' + msg)


def read(p):
    t = p.read_text(encoding='utf8')
    if not t.endswith('\n'):
        fail(f'{p.name}이 줄바꿈으로 끝나지 않습니다')
    return t


def field(game, k, need=True):
    m = re.search(r"^\s*" + k + r''': ('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")''', game, re.M)
    if not m and need:
        fail(f"game.js의 defGame에 {k}: '…' 줄이 있어야 합니다")
    return re.sub(r'\\(.)', r'\1', m[1][1:-1]) if m else ''


def dicts(theme):
    out = ''
    for l in ('ko', 'en', 'zh'):
        for f in (ROOT / 'engine/i18n' / f'{l}.json', theme / 'i18n' / f'{l}.json'):
            if not f.exists():
                continue
            try:
                d = json.loads(f.read_text(encoding='utf8'))
            except json.JSONDecodeError as e:
                fail(f'{f.relative_to(ROOT)}: {e}')
            out += f'Object.assign(I18N.{l}, {json.dumps(d, ensure_ascii=False, separators=(",", ":"))});\n'
    return out


def files(theme):
    js = sorted((ROOT / 'engine/js').glob('*.js'))
    mine = sorted(theme.glob('*.js'), key=lambda p: (p.name != 'game.js', p.name))
    return [p for p in js if p.name[0] == '0'], mine, [p for p in js if p.name[0] != '0']


def script(name):
    theme = ROOT / 'themes' / name
    if not (theme / 'game.js').exists():
        fail(f'테마 「{name}」가 없습니다 (themes/{name}/game.js)')
    a, mine, z = files(theme)
    js = ''.join(map(read, a)) + dicts(theme) + ''.join(map(read, mine + z))
    if '</script' in js.lower():
        bad = [p.name for p in a + mine + z if '</script' in p.read_text(encoding='utf8').lower()]
        fail(f'{", ".join(bad) or "번역"} 안에 </script 글자가 있으면 페이지가 깨집니다')
    return js


def syntax(js):
    if not shutil.which('node'):
        return
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf8') as f:
        f.write(js)
    r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
    pathlib.Path(f.name).unlink()
    if r.returncode:
        fail('합친 스크립트의 문법 오류\n' + r.stderr[:900])


def build(name):
    """{파일 이름: 내용(글 또는 바이트)}"""
    js = script(name)
    syntax(js)
    theme = ROOT / 'themes' / name
    game = read(theme / 'game.js')
    gid, title, ver = field(game, 'id'), field(game, 'title'), field(game, 'ver')
    color = field(game, 'themeColor', False) or '#0a080c'
    icon = 'icon.png' if (theme / 'icon.png').exists() else ''
    shell = read(ROOT / 'engine/shell.html')
    if shell.count(MARK) != 1:
        fail('engine/shell.html에 <!--JS--> 줄이 정확히 한 번 있어야 합니다')
    lang = re.search(LANGS, game, re.M)
    if not lang:
        fail("game.js의 defGame에 langs: ['ko', …] 줄이 있어야 합니다")
    fonts = field(game, 'fontLink', False)
    css = (theme / 'theme.css').read_text(encoding='utf8') if (theme / 'theme.css').exists() else ''
    html = (
        shell.replace('%TITLE%', esc.escape(title)).replace('%COLOR%', color).replace('%LANG%', lang[1])
        .replace('<!--FONTS-->', f'<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="{fonts}">' if fonts else '')
        .replace('<!--ICON-->', '<link rel="apple-touch-icon" href="icon.png">\n<link rel="icon" type="image/png" href="icon.png">' if icon else '')
        .replace('/*THEME*/', css)
        .replace(MARK, js)
    )
    icons = [{'src': 'icon.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'}] if icon else []
    out = {
        'index.html': html,
        'version.json': json.dumps({'ver': ver}) + '\n',
        'manifest.webmanifest': json.dumps({'id': './', 'name': title, 'short_name': title, 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': color, 'theme_color': color, 'icons': icons}, ensure_ascii=False, indent=2) + '\n',
        'sw.js': read(ROOT / 'engine/sw.js').replace('%CACHE%', f'{gid}@{ver}').replace('%BGM%', f'{gid}@bgm').replace('%CORE%', json.dumps(['./', './index.html', './manifest.webmanifest'] + (['./icon.png'] if icon else []))),
    }
    if icon:
        out['icon.png'] = (theme / 'icon.png').read_bytes()
    for f in sorted((theme / 'audio').rglob('*')) if (theme / 'audio').exists() else []:
        if f.is_file():
            out[str(f.relative_to(theme))] = f.read_bytes()
    return out


def main():
    a = sys.argv[1:]
    out = None
    if '--out' in a:
        i = a.index('--out')
        out = pathlib.Path(a[i + 1])
        del a[i : i + 2]
    check = '--check' in a
    names = [x for x in a if not x.startswith('--')]
    if len(names) != 1:
        raise SystemExit(__doc__)
    out = out or ROOT / 'dist' / names[0]
    made = build(names[0])
    raw = lambda v: v if isinstance(v, bytes) else v.encode()
    if check:
        for f, v in made.items():
            if not (out / f).exists() or (out / f).read_bytes() != raw(v):
                fail(f'{f}이 소스와 다릅니다. python3 tools/build.py {names[0]}')
        print('PASS build --check', names[0])
        return
    for f, v in made.items():
        (out / f).parent.mkdir(parents=True, exist_ok=True)
        (out / f).write_bytes(raw(v))
    print('built', names[0], len(made['index.html'].encode()) // 1024, 'KB →', out)


if __name__ == '__main__':
    main()
