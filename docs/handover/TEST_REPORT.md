# TEST_REPORT — Roguelike-Template

> Claude → ChatGPT 개발환경 이전을 위한 인계 문서입니다. 작성일 2026-12-31.
> 조사 기준 커밋: `e96f05ece9643261de77c953d040c1273e9cb335` (`main`, 2026-12-29T19:27:43Z). 이 커밋의 파일과 GitHub 기록, 그리고 이날 실제로 실행한 결과만 적었습니다.
> 확인하지 못한 것은 **미확인**, 실행하지 않은 것은 **NOT RUN**으로 적었습니다.

- **PASS**: 실제 실행 후 통과 · **FAIL**: 실제 실행 후 실패 · **BLOCKED**: 환경이나 의존성 문제로 실행 불가 · **NOT RUN**: 아직 실행하지 않음
- 아래 「이번 실행」 표는 모두 **2026-12-31에 실제로 실행한 결과**입니다. 저장소 문서(LOG.md 등)에 적힌 과거의 테스트 기록은 「문서상 기록」 절에 따로 두었습니다.

## 실행 환경

Ubuntu 24.04.5 (리눅스 클라우드 작업 공간, CPU 2코어 · 메모리 7GB) · Node v22.24.0 · Python 3.13.18 · npm 10.9.9 · Playwright 1.63.0 + Chromium(Chrome for Testing 159) · WebKit 없음 · 실제 휴대폰 없음

대상: 커밋 `e96f05ece9643261de77c953d040c1273e9cb335` (조사용 사본, 수정 없음)

## 이번 실행

| 종류 | 테스트 | 실행 명령 | 결과 | 내용 |
|---|---|---|---|---|
| 검사 | 테마 검사 | `python3 tools/check.py _starter` | **PASS** | 「PASS check _starter · 530KB · 언어 ko en zh」 |
| 단위 | 단위 테스트 16개 | `bash tests/run_unit.sh` | **PASS** | 통과 16 · 실패 0 (20초) |
| 브라우저 | 처음부터 끝까지 | `python3 tests/browser/flow.py` | **PASS** |  |
| 브라우저 | 화면 크기 | `python3 tests/browser/sizes.py` | **PASS** |  |
| 브라우저 | 홈 화면 앱·오프라인 | `python3 tests/browser/pwa.py` | **PASS** |  |
| 브라우저 | 그래픽 오류 뒤 되살리기 | `python3 tests/browser/gpu_reset.py` | **PASS** |  |
| 성능 | 한 장면의 시간 | `python3 tests/browser/perf.py` | **PASS** | 그리기 약 14ms, p95 29~33ms. 2코어 환경의 값이라 참고용 |
| 밸런스 | 자동 플레이 난이도 측정 | `python3 tools/play.py _starter --runs 20` | **NOT RUN** | LOG의 수치(보통 16판)는 문서상 기록 |
| 기기 | 실제 휴대폰(아이폰·안드로이드) 확인 | - | **NOT RUN** | 이 환경에 실제 기기가 없음. 소유자가 직접 확인 |

합계: PASS 7 · NOT RUN 2

## 실패와 오류

이번 실행에서 실패한 테스트는 없습니다.

## 실행하지 못한 것과 후속 실행 방법

- 자동 플레이 난이도 측정 (NOT RUN): LOG의 수치(보통 16판)는 문서상 기록 → `python3 tools/play.py _starter --runs 20`
- 실제 휴대폰(아이폰·안드로이드) 확인 (NOT RUN): 이 환경에 실제 기기가 없음. 소유자가 직접 확인

## CI(GitHub Actions) 최종 결과

| 작업 | 브랜치 | 계기 | 결과 | 커밋 | 시각(UTC) |
|---|---|---|---|---|---|
| test | main | push | success | e96f05e | 2026-12-29T19:27:46Z |
| test | v0.1-engine | pull_request | success | 718649c | 2026-12-29T19:25:23Z |

CI는 `check.py _starter` → 단위 테스트 → 브라우저 테스트 넷(flow · sizes · pwa · gpu_reset)을 돌립니다. `perf`는 CI에 없습니다.

## 문서상 기록 (이번에 다시 확인하지 않은 과거 기록)

- LOG.md 「결과」: 단위 16 · 화면 5 · `check.py` 통과, 자동 플레이 보통 16판(첫 막 넘김 75% 등). 자동 플레이 수치는 이번에 다시 재지 않았습니다.
