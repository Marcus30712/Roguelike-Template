# Roguelike Template

- 시험: `bash tests/run_unit.sh` · 화면 시험은 `python3 tests/browser/<이름>.py`를 하나씩(`flow sizes gpu_reset pwa perf`)
- 조립: `python3 tools/build.py <테마>` → `dist/<테마>/`. `dist/`는 저장소에 넣지 않는다
- 끝내기 전에 `python3 tools/check.py <테마>`가 통과해야 한다
- 내놓기: 작업 가지 → PR → `main`. 게임을 인터넷에 올리는 일은 게임마다 제 저장소에서 한다

## 지킬 것
- `engine/`에는 한 게임에만 맞는 말과 이름표를 넣지 않는다(`tools/leak_words.txt`). 필요한 차이는 표의 칸이나 `defRule`로
- 판에 영향이 있는 우연은 `rand()·rnd()`, 그림과 소리는 `vrand()·vrnd()`. 섞으면 `same_run`이 깨진다
- 그림판을 만들어 기억할 때는 `keepCanvas()`(그래픽 오류 뒤에 되살아난다). `gpu_reset`이 본다
- 화면 글은 `_t('한국어 원문')`, 낱말은 `{foe:이}`처럼. 새 글을 넣으면 `engine/i18n/{en,zh}.json`에도
- 테마 파일은 `engine/js/1*`보다 먼저 읽힌다: 최상위에서 뼈대의 함수를 부르지 말고 함수 안에서만 부른다(def… · 그림 도구는 됨)
- 조선 진혼록과 어둠 퇴마록 저장소는 이 저장소의 일로 건드리지 않는다. 조선 진혼록의 완전판 코드 원문은 어디에도 적지 않는다
