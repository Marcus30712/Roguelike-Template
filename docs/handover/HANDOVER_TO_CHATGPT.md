# HANDOVER_TO_CHATGPT — Roguelike-Template

> Claude → ChatGPT 개발환경 이전을 위한 인계 문서입니다. 작성일 2026-12-31.
> 조사 기준 커밋: `e96f05ece9643261de77c953d040c1273e9cb335` (`main`, 2026-12-29T19:27:43Z). 이 커밋의 파일과 GitHub 기록, 그리고 이날 실제로 실행한 결과만 적었습니다.
> 확인하지 못한 것은 **미확인**, 실행하지 않은 것은 **NOT RUN**으로 적었습니다.

## 30초 요약

- **무엇**: Roguelike Template (로그라이크 템플릿) — 테마와 키워드로 새 로그라이크 게임을 만드는 엔진 + 테마 바탕(0.1)
- **어디**: https://github.com/Marcus30712/Roguelike-Template · (없음 — 이 저장소는 게임을 인터넷에 올리지 않음. 게임마다 제 저장소에서 올림)
- **지금**: 0.1 (2026-12-30). 열린 PR·이슈 없음. 기준 커밋 `e96f05e`.
- **상태**: PARTIAL — 일부 자료 또는 검증이 미완료
- **가장 급한 것**: 0.2 계획서 작성(상점·수련·도감·막 이야기·과업·무료 플레이와 코드·쓰러진 자리)

## 먼저 읽을 것 (이 순서로)

1. 이 문서
2. `README.md`
3. `CLAUDE.md`(짧음)
4. `docs/테마-표-설명.md`
5. `docs/superpowers/specs/2026-12-30-template-design.md`(설계서)
6. `LOG.md`

## 일을 시작하는 순서

1. `README.md`, `CLAUDE.md`, `docs/테마-표-설명.md`, 설계서를 읽는다
2. `python3 tools/check.py _starter && bash tests/run_unit.sh`가 통과하는지 확인한다
3. 엔진을 고칠 때는 `tools/leak_words.txt`에 걸리는 말을 넣지 않는다
4. 끝내기 전에 `check.py <테마>` 통과

## 꼭 지킬 것

- `engine/`에 한 게임에만 맞는 말과 이름표를 넣지 않는다
- `rand()`와 `vrand()`를 섞지 않는다
- 조선 진혼록과 어둠 퇴마록 저장소는 건드리지 않는다
- 조선 진혼록의 완전판 코드 원문은 어디에도 적지 않는다
- `dist/`는 저장소에 넣지 않는다

## 자주 쓰는 명령

```bash
python3 tools/check.py _starter        # 테마 검사
bash tests/run_unit.sh                 # 단위 테스트 16개
python3 tests/browser/flow.py          # 실제 브라우저: 처음부터 끝까지 (sizes · pwa · gpu_reset · perf 도 같은 방법, 하나씩)
python3 tools/new.py my-game "내 게임" # 새 테마
python3 tools/build.py my-game         # dist/my-game/index.html
python3 tools/play.py my-game --runs 20
```

## 소유자와 일하는 방법

- 소유자는 프로그래머가 아닙니다. **한국어, 일상적인 말**로 설명하고, 기술 용어는 처음 나올 때 풀어 씁니다.
- 승인 단어는 둘입니다. **「커밋」** = 작업 브랜치에 저장까지. **「푸시」** = GitHub에 올리고 PR을 열어 `main`에 합쳐 사이트에 반영하는 것까지 한 번에. PR은 기록으로 남깁니다.
- 커밋, 푸시, 합치기, 배포, 삭제, 되돌릴 수 없는 일은 **하기 전에 묻습니다.** 승인 한 번은 한 가지 일에만 해당합니다.
- 브랜치 삭제, 커밋 히스토리 다시 쓰기, 강제 푸시는 하지 않습니다.
- 확인하지 않은 것을 「됐다」고 말하지 않습니다. 실행한 테스트와 문서에 적힌 기록을 구분해서 말합니다.

## 아직 확인되지 않은 것

- 원본과의 관계: 미확인 — 저작권자가 같은 사람임을 밝힌 문서가 저장소 안에 없습니다. 단정하지 않습니다.
- 글꼴: 확인(개별 라이선스 미확인)
- 이 템플릿으로 만든 게임의 권리: 미정 — 테마별 게임을 따로 낼 때의 라이선스는 소유자가 정해야 함
- 자동 플레이 난이도 측정: NOT RUN
- 실제 휴대폰(아이폰·안드로이드) 확인: NOT RUN

## 이 저장소 밖의 자료

8개 저장소를 함께 다루는 통합 문서(`MASTER_PROJECT_PLAN.md`, `CHATGPT_PROJECT_GUIDE.md`, `DEVELOPMENT_WORKFLOW.md`, `CROSS_PROJECT_DEPENDENCIES.md`, `GLOBAL_SECURITY_POLICY.md`, `GLOBAL_LICENSE_POLICY.md`, `CHATGPT_HANDOVER_CHECKLIST.md`, `CHATGPT_HANDOVER_SUMMARY.md`)는 소유자가 따로 가지고 있는 **통합 인계 묶음**에 있습니다.
