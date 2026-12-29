# Roguelike Template

테마와 키워드로 새 로그라이크 게임을 만드는 바탕입니다. 싸움 · 성장 · 보스 · 저장 · 설정 같은 뼈대는 `engine/`에, 게임마다 다른 이름 · 그림 · 숫자 · 규칙은 `themes/`에 있습니다. 결과는 휴대폰과 컴퓨터에서 여는 웹 페이지 한 장입니다.

지금 판: **0.1** — 핵심 뼈대와 출발본 게임 「밤의 등불지기」

## 새 게임 만들기

```bash
python3 tools/new.py my-game "내 게임"   # 출발본을 복사해 themes/my-game 을 만든다
python3 tools/build.py my-game           # dist/my-game/index.html 을 만든다
python3 tools/check.py my-game           # 빈칸 · 틀린 이름표 · 번역 빠짐을 찾는다
python3 tools/play.py my-game --runs 20  # 자동으로 여러 판을 해 보고 난이도 숫자를 낸다
```

테마 폴더에서 고치는 파일: `game.js`(제목과 낱말) · `hero.js` · `weapons.js` · `foes.js` · `bosses.js` · `stages.js` · `rule.js`(고유 규칙) · `title.js`(시작 화면 그림) · `i18n/`(번역). 칸마다의 뜻은 [docs/테마-표-설명.md](docs/테마-표-설명.md)에 있습니다.

표를 잘못 적으면 흰 화면 대신 어디의 무엇이 틀렸는지 목록이 뜹니다.

## 0.1에 든 것

| 묶음 | 내용 |
|---|---|
| 싸움 | 움직이기, 저절로 나가는 공격, 탄 · 장판 · 경고, 적의 움직임 7가지, 변종, 연격, 스침 |
| 성장 | 레벨업 카드, 무기 4칸 · 보조 물건 4칸, 진화와 그 뒤의 성장, 전직 0~6단계(갈래 둘), 필살기 |
| 적 | 졸개 · 엘리트(성난 행동) · 중간 보스 · 막 보스, 보스의 변신, 누구나 쓰는 보스 기술 12가지 |
| 놀이 | 막 1~16개, 난이도 셋, 고유 규칙과 부르기 단추 |
| 화면 | 시작 · 레벨업 · 전직 · 상자 · 상태 · 정지 · 설정 · 도움말 · 끝, 한국어 · 영어 · 간체 |
| 그 밖 | 저장과 저장 코드, 오류 기록, 홈 화면 앱(인터넷 없이도), 새 판 알림, 그래픽 오류 뒤 되살리기 |

다음: 0.2 상점 · 수련 · 도감 · 막 이야기 · 과업 · 무료 플레이와 코드 · 쓰러진 자리 → 0.3 삼국지 게임과 배경음 → 1.0

## 시험

```bash
bash tests/run_unit.sh                 # 단위 시험 모두
python3 tests/browser/flow.py          # 실제 브라우저: 처음부터 끝까지 (sizes · gpu_reset · pwa · perf 도 같은 방법)
```

## 문서

- 설계서: [docs/superpowers/specs/2026-12-30-template-design.md](docs/superpowers/specs/2026-12-30-template-design.md)
- 0.1 계획서: [docs/superpowers/plans/2026-12-30-template-0.1.md](docs/superpowers/plans/2026-12-30-template-0.1.md)
- 작업 기록: [LOG.md](LOG.md)

모든 권리 보유. [LICENSE](LICENSE)
