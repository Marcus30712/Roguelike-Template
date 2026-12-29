"""도구: 새 테마 만들기 · 검사가 새어 든 말을 잡음 · 출발본의 용량"""
import pathlib, shutil, subprocess, sys, tempfile
R = pathlib.Path(__file__).resolve().parents[2]
bad = []
ok = lambda c, m: c or bad.append(m)
with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t) / 'r'
    for d in ('engine', 'tools', 'themes', 'tests'):
        shutil.copytree(R / d, t / d)
    run = lambda f, *a: subprocess.run([sys.executable, t / 'tools' / f, *a], capture_output=True, text=True)
    r = run('new.py', 'demo', '시험 게임')
    ok(r.returncode == 0, 'new ' + r.stderr[-200:])
    r = run('check.py', 'demo')
    ok(r.returncode == 0 and '시험 게임' in r.stdout, 'demo 검사: ' + (r.stdout + r.stderr)[-400:])
    ok(run('new.py', 'demo').returncode, '있는 이름')
    ok(run('new.py', '../x').returncode, '이상한 이름')
    ok(run('check.py', '_starter').returncode == 0, '출발본 검사')
    p = t / 'engine/js/60_ui.js'
    p.write_text(p.read_text() + '// 요괴\n')
    r = run('check.py', '_starter')
    ok(r.returncode == 1 and '60_ui.js:' in r.stdout and '요괴' in r.stdout, '새어 든 말: ' + r.stdout[-200:])
    w = t / 'themes/demo/weapons.js'
    w.write_text(w.read_text().replace("evo: 'coal'", "evo: 'coall'"))
    r = run('check.py', 'demo')
    ok(r.returncode == 1 and 'coall' in r.stdout, '틀린 짝: ' + r.stdout[-200:])
    # 영어로 쓴 테마(칸을 많이 비움): 빠진 번역을 모두 말하고, 번역을 넣으면 통과하고, 세 언어로 끝까지 돌아간다
    import json, os
    shutil.copytree(R / 'tests/fixtures/knights', t / 'themes/knights')
    p.write_text(p.read_text().replace('// 요괴\n', ''))
    r = run('check.py', 'knights')
    ok(r.returncode == 1 and '번역 zh' in r.stdout and '번역 ko' in r.stdout, '영어 테마의 빠진 번역: ' + r.stdout[-200:])
    subprocess.run([sys.executable, t / 'tools/build.py', 'knights'], check=True, capture_output=True)
    k = json.loads(subprocess.run(['node', 'tests/harness.js', 'dist/knights/index.html', 'tools/i18n_keys.js'], cwd=t, capture_output=True, text=True, env={**os.environ, 'KEYS': '1', 'THEME': str(t / 'themes/knights')}).stdout)
    ok('Squire' in k['theme'] and 'walker' not in k['theme'], f"번역할 글 {k['theme'][:9]}")
    (t / 'themes/knights/i18n').mkdir()
    for l, a in (('zh', '译'), ('ko', '옮김')):
        (t / f'themes/knights/i18n/{l}.json').write_text(json.dumps({**{x: a + x for x in k['theme']}, 'walker': '行者'}, ensure_ascii=False))
    r = run('check.py', 'knights')
    ok(r.returncode == 0, '번역을 넣은 뒤: ' + r.stdout[-400:])
    subprocess.run([sys.executable, t / 'tools/build.py', 'knights'], check=True, capture_output=True)
    (t / 'run.js').write_text("""// @include tests/lib/bot.js
      { const E = []; diagNote = (k, m) => E.push(k + ' ' + m); let L = [];
        for (const [i, l] of ['en', 'zh', 'ko'].entries()) { setLang(l, false); renderTitle(); L.push(CHARS.squire.name); const r = botRun(Object.keys(CHARS)[i], {seed: i + 1, diff: ['easy', 'normal', 'hard'][i], draw: 40}); L.push(r.stage); openStatus(); closeStatus(); }
        console.log('@@' + JSON.stringify({E, L})); }""")
    r = subprocess.run(['node', 'tests/harness.js', 'dist/knights/index.html', 'run.js'], cwd=t, capture_output=True, text=True)
    d = json.loads(r.stdout.split('@@')[1]) if '@@' in r.stdout else {'E': [r.stderr[-500:]], 'L': []}
    ok(not d['E'] and d['L'][::2] == ['Squire', '译Squire', '옮김Squire'], f'영어 테마 판: {d}')
    g = t / 'themes/knights/game.js'
    g.write_text(g.read_text().replace("['en', 'zh', 'ko']", '["en", "zh", "ko"]').replace("title: 'Iron Vow'", "title: 'Dragon\\'s <Vow>'"))
    r = run('build.py', 'knights')
    ok(r.returncode == 0 and "<title>Dragon&#x27;s &lt;Vow&gt;</title>" in (t / 'dist/knights/index.html').read_text(), '따옴표 든 제목 ' + r.stderr[-200:])
print('FAIL tools | ' + ' | '.join(bad) if bad else 'PASS tools')
sys.exit(bool(bad))
