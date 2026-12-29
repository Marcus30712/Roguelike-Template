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
print('FAIL tools | ' + ' | '.join(bad) if bad else 'PASS tools')
sys.exit(bool(bad))
