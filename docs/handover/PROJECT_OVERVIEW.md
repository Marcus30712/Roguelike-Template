# PROJECT_OVERVIEW — Roguelike-Template

> Claude → ChatGPT 개발환경 이전을 위한 인계 문서입니다. 작성일 2026-12-31.
> 조사 기준 커밋: `e96f05ece9643261de77c953d040c1273e9cb335` (`main`, 2026-12-29T19:27:43Z). 이 커밋의 파일과 GitHub 기록, 그리고 이날 실제로 실행한 결과만 적었습니다.
> 확인하지 못한 것은 **미확인**, 실행하지 않은 것은 **NOT RUN**으로 적었습니다.

## Roguelike Template (로그라이크 템플릿)

테마와 키워드로 **새 로그라이크 게임을 만드는 바탕**입니다. 싸움·성장·보스·저장·설정 같은 뼈대는 `engine/`에, 게임마다 다른 이름·그림·숫자·규칙은 `themes/`에 둡니다. 결과는 웹 페이지 한 장입니다.

- 조선 진혼록의 뼈대를 옮겨 만들었습니다(LOG.md). 엔진에는 한 게임에만 맞는 말을 넣지 않도록 `tools/leak_words.txt`로 검사합니다.
- 0.1에는 핵심 뼈대와 출발본 게임 「밤의 등불지기」(`themes/_starter`)가 들어 있습니다.
- 소유자가 처음 만들어 보려는 테마는 **삼국지**입니다(0.3 계획).

## 기본 정보

| 항목 | 내용 |
|---|---|
| 분류 | A. 게임 |
| 저장소 | https://github.com/Marcus30712/Roguelike-Template (공개) |
| 서비스 주소 | (없음 — 이 저장소는 게임을 인터넷에 올리지 않음. 게임마다 제 저장소에서 올림) |
| 현재 판 | 0.1 (2026-12-30) |
| 기본 브랜치 | `main` |
| 조사 기준 커밋 | `e96f05ece9643261de77c953d040c1273e9cb335` |
| 배포 방식 | 배포 없음. `python3 tools/build.py <테마>`가 `dist/<테마>/index.html`을 만들며 `dist/`는 저장소에 넣지 않습니다. |
| 라이선스(요약) | All rights reserved (저작권 표기 Marcus30712) |
| 파일 수 / 크기 | 91개 / 649KB |
| 브랜치 / PR | 브랜치 2개 · PR 1개(합쳐짐 1, 열림 0) |
| 이전 준비 상태 | **PARTIAL — 일부 자료 또는 검증이 미완료** — 0.1의 모든 검사와 테스트가 이번 실행에서 통과했습니다. 다만 계획된 0.2·0.3이 시작 전이고, 실제 휴대폰 확인과 원본(조선 진혼록)과의 권리관계 문서화가 남아 있습니다. |

## 기술 스택

- HTML/CSS/자바스크립트(외부 라이브러리 없음), Canvas 2D
- Python 3(`tools/build.py`·`check.py`·`new.py`·`play.py`)
- Node 22(단위 테스트)
- Playwright + Chromium(브라우저 테스트 — CI에서도 4개 실행)
- GitHub Actions

## 이 폴더의 문서

| 문서 | 내용 |
|---|---|
| `PROJECT_OVERVIEW.md` | 무엇인지, 어디에 있는지, 지금 어떤 상태인지 |
| `ARCHITECTURE.md` | 코드가 어떻게 짜여 있는지와 프로젝트 고유의 구조 |
| `REPOSITORY_MAP.md` | 폴더와 파일의 지도, 손대면 안 되는 생성물 |
| `FILE_INVENTORY.csv` | 전체 파일 목록(경로·유형·크기·역할·관리 메모) |
| `DEVELOPMENT_STATUS.md` | 끝난 일, 남은 일(이관 목록), GitHub 상태 |
| `TEST_REPORT.md` | 이번에 실제로 실행한 테스트와 결과 |
| `LICENSE_AND_ASSET_REPORT.md` | 라이선스와 에셋 출처 |
| `KNOWN_ISSUES.md` | 알려진 문제와 한계 |
| `NEXT_DEVELOPMENT_PLAN.md` | 다음에 할 일의 순서 |
| `HANDOVER_TO_CHATGPT.md` | ChatGPT가 가장 먼저 읽을 한 장 |

보안 점검 결과는 공개 저장소에 올리지 않고 소유자가 가진 통합 인계 묶음에만 두었습니다.
