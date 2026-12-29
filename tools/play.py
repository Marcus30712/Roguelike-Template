#!/usr/bin/env python3
"""자동 조종으로 여러 판을 해 보고 숫자를 낸다: python3 tools/play.py <테마> [--runs 10] [--diff normal] [--hero 이름]
화면 둘(휴대폰 세로 · PC)로 반씩. 목표: 첫 막 넘김 60~90%, 막 보스 20~80초, 한 무기의 몫 절반 아래."""
import argparse, json, os, pathlib, statistics as st, subprocess, sys, tempfile

R = pathlib.Path(__file__).resolve().parent.parent
a = argparse.ArgumentParser(description=__doc__)
a.add_argument('theme')
a.add_argument('--runs', type=int, default=10)
a.add_argument('--diff', default='normal')
a.add_argument('--hero', default='')
o = a.parse_args()
with tempfile.TemporaryDirectory() as t:
    subprocess.run([sys.executable, R / 'tools/build.py', o.theme, '--out', t], check=True, stdout=subprocess.DEVNULL)
    L = []
    for vw, vh, n in ((390, 844, (o.runs + 1) // 2), (1280, 720, o.runs // 2)):
        if not n:
            continue
        r = subprocess.run(['node', R / 'tests/harness.js', f'{t}/index.html', R / 'tests/sim.js'], capture_output=True, text=True, cwd=R, env={**os.environ, 'VW': str(vw), 'VH': str(vh), 'RUNS': str(n), 'DIFF': o.diff, 'HERO': o.hero})
        if r.returncode:
            raise SystemExit(r.stderr[-800:])
        L += [json.loads(x) for x in r.stdout.splitlines() if x.startswith('{')]
boss = [x for l in L for x in l['bossT'] if x]
clear = [l for l in L if l['win'] or l['stage'] > 1]
share = {}
for l in clear:
    for k, v in l['share'][:1]:
        share.setdefault(k, []).append(v)
out = {
    'runs': len(L),
    'stage1': round(len(clear) / len(L), 2),
    'win': round(sum(l['win'] for l in L) / len(L), 2),
    'stage': st.median(l['stage'] for l in L),
    'bossSec': [min(boss), st.median(boss), max(boss)] if boss else [],
    'level': st.median(l['lvl'] for l in L),
    'share': {k: round(st.mean(v), 2) for k, v in sorted(share.items(), key=lambda x: -len(x[1]))},
}
print(json.dumps(out, ensure_ascii=False))
