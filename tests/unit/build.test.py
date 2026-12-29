"""조립: 없는 테마 · 차례 · </script · 앱 저장본 이름"""
import pathlib, shutil, subprocess, sys, tempfile
R = pathlib.Path(__file__).resolve().parents[2]
bad = []
ok = lambda c, m: c or bad.append(m)
run = lambda root, *a: subprocess.run([sys.executable, root / 'tools/build.py', *a], capture_output=True, text=True)
r = run(R, 'no_such')
ok(r.returncode and 'no_such' in r.stderr + r.stdout, '없는 테마의 이름을 말해야')
with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t) / 'r'
    for d in ('engine', 'tools', 'themes'):
        shutil.copytree(R / d, t / d)
    ok(run(t, '_starter').returncode == 0, '출발본')
    h = (t / 'dist/_starter/index.html').read_text()
    order = [h.index(x) for x in ('const mulberry' if 'const mulberry' in h else 'function mulberry32', 'function checkTheme', 'defGame({', "defHero('", 'const SAVE_KEY', 'function render()', '\nboot();')]
    ok(order == sorted(order), f'차례 {order}')
    ok(run(t, '_starter', '--check').returncode == 0, '--check')
    shutil.copytree(t / 'themes/_starter', t / 'themes/two')
    g = t / 'themes/two/game.js'
    g.write_text(g.read_text().replace("id: 'starter'", "id: 'starter-two'"))
    run(t, 'two')
    c = [(t / f'dist/{n}/sw.js').read_text().split("CACHE = '")[1].split("'")[0] for n in ('_starter', 'two')]
    ok(c[0] != c[1] and not c[1].startswith(c[0].split('@')[0] + '@'), f'캐시 이름 {c}')
    g.write_text(g.read_text() + "// </script>\n")
    r = run(t, 'two')
    ok(r.returncode and 'game.js' in r.stderr, '</script를 거절하고 파일을 말해야')
print('FAIL build | ' + ' | '.join(bad) if bad else 'PASS build')
sys.exit(bool(bad))
