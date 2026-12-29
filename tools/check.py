#!/usr/bin/env python3
"""테마를 검사한다: python3 tools/check.py <테마>
표의 빈칸과 틀린 이름표 · 뼈대에 새어 든 말 · 출발본에서 남은 글 · 번역 빠짐 · 용량. 문제가 있으면 1로 끝난다."""
import json, os, pathlib, re, subprocess, sys, tempfile

R = pathlib.Path(__file__).resolve().parent.parent
LIMIT = 1200  # KB(출발본). 다른 테마는 3000KB
PROBE = "console.log('@@' + JSON.stringify({bad: REG.errors || checkTheme(), langs: GAME.langs, title: GAME.title}));"


def leaks():
    words = [w for w in (R / 'tools/leak_words.txt').read_text(encoding='utf8').splitlines() if w and w[0] != '#']
    rx = re.compile('|'.join(map(re.escape, words)), re.I)
    out = []
    for p in sorted([*(R / 'engine').rglob('*.js'), *(R / 'engine').rglob('*.json'), R / 'engine/shell.html']):
        for i, l in enumerate(p.read_text(encoding='utf8').splitlines(), 1):
            m = rx.search(l)
            if m:
                out.append(f'{p.relative_to(R)}:{i} 뼈대에 「{m[0]}」')
    return out


def node(html, js, **env):
    r = subprocess.run(['node', R / 'tests/harness.js', html, js], capture_output=True, text=True, cwd=R, env={**os.environ, **env})
    if r.returncode and '@@' not in r.stdout and '"engine"' not in r.stdout:
        raise SystemExit('FAIL check: 게임을 읽다가 멈춤\n' + r.stderr[-700:])
    return r.stdout


def check(name):
    bad = leaks()
    with tempfile.TemporaryDirectory() as t:
        r = subprocess.run([sys.executable, R / 'tools/build.py', name, '--out', t], capture_output=True, text=True)
        if r.returncode:
            return [r.stderr.strip()]
        html = pathlib.Path(t) / 'index.html'
        kb = len(html.read_bytes()) // 1024
        (pathlib.Path(t) / 'p.js').write_text(PROBE)
        d = json.loads(node(html, pathlib.Path(t) / 'p.js').split('@@')[1])
        bad += [f"{e['where']}: {e['what']}" for e in d['bad']]
        if not d['bad']:
            k = json.loads(node(html, R / 'tools/i18n_keys.js', KEYS='1', THEME=str(R / 'themes' / name)))
            for l in d['langs']:
                D = {} if l == 'ko' else json.loads((R / f'engine/i18n/{l}.json').read_text(encoding='utf8'))
                f = R / f'themes/{name}/i18n/{l}.json'
                D.update(json.loads(f.read_text(encoding='utf8')) if f.exists() else {})
                need = ([] if l == 'ko' else k['engine']) + (k['theme'] if l != d['langs'][0] else [])
                miss = [x for x in need if x not in D]
                bad += [f'번역 {l}: 「{x[:60]}」' for x in miss]
    lim = LIMIT if name == '_starter' else 3000
    if kb > lim:
        bad.append(f'용량 {kb}KB (한도 {lim}KB)')
    mine = ''.join(p.read_text(encoding='utf8') for p in [*(R / 'themes' / name).rglob('*.js'), *(R / 'themes' / name).rglob('*.json')])
    for g in (R / 'themes').glob('*/game.js'):  # 다른 테마의 제목이 남았는가
        if g.parent.name != name:
            for k in ('title', 'subtitle'):
                m = re.search(rf"^  {k}: '([^']+)'", g.read_text(encoding='utf8'), re.M)
                if m and m[1] in mine:
                    bad.append(f'다른 테마({g.parent.name})의 {k} 「{m[1]}」가 남아 있습니다')
    if not bad:
        print(f"PASS check {name} · {d['title']} · {kb}KB · 언어 {' '.join(d['langs'])}")
    return bad


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    L = check(sys.argv[1])
    for x in L[:300]:
        print('✗', x)
    if L:
        print(f'FAIL check {sys.argv[1]}: {len(L)}곳')
        sys.exit(1)
