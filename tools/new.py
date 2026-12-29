#!/usr/bin/env python3
"""새 게임의 테마를 만든다: python3 tools/new.py <이름> ["제목"]
출발본(themes/_starter)을 복사하고 이름표 · 제목 · 저장 열쇠를 바꾼다. 이름은 영어 소문자 · 숫자 · - 만."""
import pathlib, re, shutil, sys

R = pathlib.Path(__file__).resolve().parent.parent


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    name, title = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else sys.argv[1])
    if not re.fullmatch(r'[a-z][a-z0-9-]*', name):
        raise SystemExit('FAIL new: 이름은 영어 소문자로 시작하고 소문자 · 숫자 · - 만 씁니다')
    if "'" in title or '<' in title:
        raise SystemExit("FAIL new: 제목에 ' 와 < 는 쓸 수 없습니다")
    to = R / 'themes' / name
    if to.exists():
        raise SystemExit(f'FAIL new: themes/{name}이 이미 있습니다')
    shutil.copytree(R / 'themes/_starter', to)
    g = to / 'game.js'
    t = g.read_text(encoding='utf8')
    old = re.search(r"title: '([^']*)'", t)[1]
    for k, v in (('id', name), ('title', title), ('saveKey', 'rt-' + name), ('ver', 'v0.1.0')):
        t = re.sub(rf"^(  {k}: )'[^']*'", lambda m: f"{m[1]}'{v}'", t, count=1, flags=re.M)
    t = re.sub(r"^(  subtitle: )'[^']*'", r"\1''", t, count=1, flags=re.M)
    g.write_text(t, encoding='utf8')
    for f in (to / 'i18n').glob('*.json'):  # 제목의 번역 자리도 새 제목으로(아직 옮기지 않은 채)
        s = f.read_text(encoding='utf8')
        s = re.sub(r'"' + re.escape(old) + r'": "[^"]*"', lambda m: f'"{title}": "{title}"', s)
        f.write_text(s, encoding='utf8')
    print(f'themes/{name} 만듦 → python3 tools/build.py {name}')


if __name__ == '__main__':
    main()
