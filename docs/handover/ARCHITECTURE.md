# ARCHITECTURE — Roguelike-Template

> Claude → ChatGPT 개발환경 이전을 위한 인계 문서입니다. 작성일 2026-12-31.
> 조사 기준 커밋: `e96f05ece9643261de77c953d040c1273e9cb335` (`main`, 2026-12-29T19:27:43Z). 이 커밋의 파일과 GitHub 기록, 그리고 이날 실제로 실행한 결과만 적었습니다.
> 확인하지 못한 것은 **미확인**, 실행하지 않은 것은 **NOT RUN**으로 적었습니다.

## 구조

### 엔진과 테마
- `engine/js/`(00~99, 이름 순서대로 읽힘): 시작·도트 도구·등록부(`02_registry.js`) → 저장·소리 → 판·세계·적·무기·보스 → 그리기 → 화면(UI) → 반복(`90_loop.js`).
- `themes/<이름>/`: `game.js`(제목과 낱말) · `hero.js` · `weapons.js` · `foes.js` · `bosses.js` · `stages.js` · `rule.js`(고유 규칙) · `title.js`(시작 화면 그림) · `i18n/`(번역) · `icon.png`.
- 테마 파일은 엔진의 `1*` 파일보다 **먼저** 읽힙니다. 그래서 테마 파일의 최상위에서는 `def…` 등록 함수와 그림 도구만 부르고, 엔진 함수는 함수 안에서만 부릅니다.
- `tools/build.py <테마>`가 `engine/shell.html` + 엔진 + 테마를 한 장으로 조립합니다.

### 등록 방식 (데이터 스키마)
테마는 표를 등록합니다. 칸마다의 뜻은 `docs/테마-표-설명.md`에 있습니다.
| 함수 | 등록하는 것 |
|---|---|
| `defGame` | 게임 하나(제목, 낱말) |
| `defHero` | 인물 |
| `defWeapon` · `defSkill` | 무기와 직업 기술 |
| `defRelic` | 보조 물건 |
| `defFoe` | 적 |
| `defBossSkill` | 보스 기술 |
| `defStage` | 막(적은 차례대로) |
| `defRule` | 고유 규칙 |
| `defTitle` | 시작 화면의 그림 |

표를 잘못 적으면 흰 화면 대신 어디의 무엇이 틀렸는지 목록이 뜹니다.

### 지켜야 하는 불변 조건 (CLAUDE.md)
- 판에 영향이 있는 우연은 `rand()·rnd()`, 그림과 소리는 `vrand()·vrnd()`. 섞으면 `same_run` 테스트가 깨집니다.
- 그림판을 만들어 기억할 때는 `keepCanvas()`(그래픽 오류 뒤에 되살아남, `gpu_reset`이 확인).
- 화면 글은 `_t('한국어 원문')`, 낱말은 `{foe:이}`처럼. 새 글을 넣으면 `engine/i18n/{en,zh}.json`에도.

---

# 프로젝트 특화 사항

## 공통 게임 엔진 구조
위 ARCHITECTURE의 「엔진과 테마」 참고. 엔진 판 번호는 `engine/VERSION`.

## 테마 시스템과 새 테마 만드는 방법
```bash
python3 tools/new.py my-game "내 게임"   # 출발본을 복사해 themes/my-game 을 만든다
python3 tools/build.py my-game           # dist/my-game/index.html 을 만든다
python3 tools/check.py my-game           # 빈칸 · 틀린 이름표 · 번역 빠짐을 찾는다
python3 tools/play.py my-game --runs 20  # 자동으로 여러 판을 해 보고 난이도 숫자를 낸다
```
(위 네 명령 가운데 이번 조사에서 실제로 실행한 것은 `check.py _starter`입니다. `new.py`·`play.py`는 단위 테스트 `tools.test.py`가 다룹니다.)

## 빌드와 검증 도구
- `tools/check.py`: 테마 검사. CI의 첫 단계.
- `tests/run_unit.sh`: 단위 테스트 16개.
- `tests/browser/`: flow(처음부터 끝까지) · sizes · pwa · gpu_reset · perf.
- `tests/baseline/joseon.json`: 조선 진혼록과 견준 기준값(한 장면의 시간 0.96~1.03배, 한도 1.1배).

## 재사용할 수 있는 모듈
- 저장과 저장 코드, 오류 기록, 홈 화면 앱(오프라인), 새 판 알림, 그래픽 오류 뒤 되살리기, 언어 전환(한·영·간체), 도트 그림 도구.
- 두 원본 게임(조선 진혼록·어둠 퇴마록)으로 **거꾸로 옮기는 일은 하지 않습니다**(CLAUDE.md: 두 저장소는 이 저장소의 일로 건드리지 않는다).
