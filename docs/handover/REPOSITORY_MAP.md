# REPOSITORY_MAP — Roguelike-Template

> Claude → ChatGPT 개발환경 이전을 위한 인계 문서입니다. 작성일 2026-12-31.
> 조사 기준 커밋: `e96f05ece9643261de77c953d040c1273e9cb335` (`main`, 2026-12-29T19:27:43Z). 이 커밋의 파일과 GitHub 기록, 그리고 이날 실제로 실행한 결과만 적었습니다.
> 확인하지 못한 것은 **미확인**, 실행하지 않은 것은 **NOT RUN**으로 적었습니다.

전체 파일 91개, 649KB (git에 올라 있는 파일 기준). 파일 하나하나의 목록은 같은 폴더의 **`FILE_INVENTORY.csv`**에 있습니다(경로 · 유형 · 크기 · 역할 · 관리 메모).

## 폴더별 요약

| 폴더 | 파일 수 | 크기 |
|---|---:|---:|
| `engine/` | 33 | 501KB |
| `tests/` | 30 | 57KB |
| `themes/` | 11 | 34KB |
| `(루트)` | 6 | 9KB |
| `tools/` | 6 | 16KB |
| `docs/` | 3 | 30KB |
| `.claude/` | 1 | 0KB |
| `.github/` | 1 | 1KB |

## 파일 유형별 수

| 유형 | 파일 수 |
|---|---:|
| 자바스크립트 | 58 |
| 파이썬 | 12 |
| JSON 데이터 | 7 |
| 문서(Markdown) | 6 |
| 기타 | 2 |
| 설정(YAML) | 1 |
| gitignore | 1 |
| HTML | 1 |
| 셸 스크립트 | 1 |
| 그림(PNG) | 1 |
| 텍스트 | 1 |

## 역할별 묶음

| 역할 | 파일 수 | 크기 | 있는 곳 | 관리 메모 |
|---|---:|---:|---|---|
| 공통 게임 뼈대(엔진) 코드 | 28 | 408KB | `engine/` | 한 게임에만 맞는 말·이름표를 넣지 않음(tools/leak_words.txt) |
| 단위 테스트 | 16 | 29KB | `tests/` | - |
| 출발본 테마 「밤의 등불지기」 | 11 | 34KB | `themes/` | tools/new.py가 복사하는 원본 |
| 테스트 도구·기준값·시험용 테마 | 8 | 14KB | `tests/` | - |
| 브라우저 테스트 | 6 | 14KB | `tests/` | perf를 뺀 넷은 CI에서도 돔 |
| 설명 문서 | 3 | 30KB | `docs/` | - |
| 엔진 공통 글의 번역 | 2 | 53KB | `engine/` | - |
| 개발 보조 도구 | 2 | 3KB | `tools/` | - |
| Claude Code 안전 설정(권한·훅) | 1 | 0KB | `.claude/` | ChatGPT 환경에서는 적용되지 않음. 같은 규칙을 작업 지침으로 옮길 것 |
| GitHub Actions 자동 검사 설정 | 1 | 1KB | `.github/` | 바꾸면 PR 검사 범위가 달라짐 |
| Git 제외 목록 | 1 | 0KB | `.gitignore` | - |
| 코드 정렬 규칙 | 1 | 0KB | `.prettierrc.json` | - |
| AI 작업 지침(테스트·배포·지킬 것) | 1 | 1KB | `CLAUDE.md` | ChatGPT가 먼저 읽을 문서. 이름은 그대로 두고 내용 유지 |
| 라이선스 원문 | 1 | 0KB | `LICENSE` | 임의로 바꾸지 않음 |
| 작업 기록(판·변경마다) | 1 | 4KB | `LOG.md` | 변경마다 항목 추가 |
| 저장소 소개 | 1 | 3KB | `README.md` | - |
| 엔진 판 번호 | 1 | 0KB | `engine/` | - |
| 게임 HTML 뼈대 | 1 | 39KB | `engine/` | - |
| 서비스 워커 원본 | 1 | 2KB | `engine/` | - |
| 테마 → dist/<테마>/index.html 조립 | 1 | 6KB | `tools/` | - |
| 테마 검사(빈칸·이름표·번역) | 1 | 4KB | `tools/` | - |
| 새 테마 만들기 | 1 | 2KB | `tools/` | - |
| 자동 플레이로 난이도 숫자 내기 | 1 | 2KB | `tools/` | - |

## 큰 파일 12개

| 파일 | 크기 | 역할 |
|---|---:|---|
| `engine/shell.html` | 39KB | 게임 HTML 뼈대 |
| `engine/js/52_zones.js` | 38KB | 공통 게임 뼈대(엔진) 코드 |
| `engine/js/53_warns.js` | 37KB | 공통 게임 뼈대(엔진) 코드 |
| `engine/js/21_world.js` | 35KB | 공통 게임 뼈대(엔진) 코드 |
| `engine/js/60_ui.js` | 33KB | 공통 게임 뼈대(엔진) 코드 |
| `engine/js/50_render.js` | 32KB | 공통 게임 뼈대(엔진) 코드 |
| `engine/i18n/zh.json` | 26KB | 엔진 공통 글의 번역 |
| `engine/i18n/en.json` | 26KB | 엔진 공통 글의 번역 |
| `engine/js/51_mood.js` | 25KB | 공통 게임 뼈대(엔진) 코드 |
| `engine/js/56_feel.js` | 19KB | 공통 게임 뼈대(엔진) 코드 |
| `engine/js/55_motion.js` | 18KB | 공통 게임 뼈대(엔진) 코드 |
| `engine/js/10_save.js` | 17KB | 공통 게임 뼈대(엔진) 코드 |
