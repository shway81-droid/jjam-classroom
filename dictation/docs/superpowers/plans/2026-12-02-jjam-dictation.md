# 짬짬이 받아쓰기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 1·2학년 교실에서 사이트가 미리 녹음한 목소리로 낱말·문장을 불러 주고 정답을 보여 주는 `dictation/` 을 만들어, `jjam-dictation` 으로 따로 발행한다(1단계).

**Architecture:** 사진(`photo/`)을 본뜬 빌드 없는 정적 SPA. 맞춤법 판정의 중심은 순수 모듈 `js/hangul.js`·`js/phon.js` — 문항의 글(`text`)과 표준 발음(`pron`)을 음절마다 맞대어 소리 바뀜을 찾고, `scripts/validate-data.mjs` 가 그것으로 주제를 지킨다. 소리는 집 맥의 VoiceStudio(localhost:3900)로 문항마다 미리 만든 MP3 이고, Python 장치(`scripts/voice/`)가 만들기·거르기·듣기 점검을 맡는다.

**Tech Stack:** Vanilla HTML/CSS/JS(ES modules), Node 22 `node --test`, Python 3.12 + numpy·soundfile·imageio-ffmpeg·faster-whisper(맥 전용, CI 밖), GitHub Actions.

**Spec:** `dictation/docs/superpowers/specs/2026-12-02-jjam-dictation-design.md` (근거 조사: `dictation/docs/교과서_맞춤법_범위.md`)

**어디서 하나 — 컴퓨터가 둘이다.** 표의 `[윈도우]` 는 학교 윈도우(코드·문항·화면), `[맥]` 은 집 맥(VoiceStudio 로 소리 만들기). 맥 작업의 **코드는 윈도우에서 써도 되고**, 실행만 맥에서 한다. `[사용자]` 는 사용자님만 할 수 있는 확인이고, 그 앞에서 멈춘다.

| 부분 | 무엇 | 어디 | 끝나는 조건 |
|---|---|---|---|
| 0 | 작업 자리 | 윈도우 | origin/main 에서 새 worktree, 문서 커밋 |
| A | 견본(목소리 → 읽는 방식) | 코드 윈도우, 실행 맥 | **[사용자] 목소리·잘림 대책·천천히 방식을 고름** — 여기서 막히면 B 이후를 시작하지 않는다 |
| B | 한글 분석·검증·화면 | 윈도우 | `npm test` 통과, `?dev=1` 로 소리 없이 한 판이 돈다 |
| C | 문항 약 240 | 윈도우 | 검증 통과, **[사용자] 주제별 검토 표 확인** |
| D | 소리 만들기·듣기 점검 | 코드 윈도우, 실행 맥 | **[사용자] 소리 약 370개 듣기 통과**, `validate-data --publish` 통과 |
| E | 1단계 발행 | 윈도우 | **[사용자] 저장소 만들기 허락·토큰에 저장소 더하기** → 실제 주소 확인 |

부분마다 PR 하나(크면 둘). `dictation/` 은 어디에도 등록되지 않았으므로 E 전까지 머지해도 발행되지 않는다.

## Global Constraints

- 저장소 `jjam-classroom`, 폴더 `dictation/`. 줄바꿈 LF. 브랜치 → PR → CI → squash 머지. `main` 에 바로 커밋하지 않는다. 커밋마다 `git diff --cached --name-only` 가 `dictation/` 과 그 PR 에서 고치기로 한 파일뿐인지 확인한다.
- 외부 CDN·라이브러리·폰트 의존 금지. `package.json` 에 dependencies 없음.
- 공통 파일 5종(`shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/{PretendardVariable.subset.woff2,coverage.txt,LICENSE.txt}`)은 손으로 만들지 않는다 — 루트 `scripts/sync-shared.mjs` 의 `TARGETS` 에 `'dictation'` 을 더하고 `node scripts/sync-shared.mjs` 로 받는다. `game/` 의 공통 파일·폰트 서브셋은 고치지 않는다.
- 다른 사이트 폴더·`home/`·루트 `scripts/gen-og.mjs` 는 E 의 등록 PR 전까지 고치지 않는다(루트 `sync-shared.mjs` 의 `TARGETS` 한 줄과 `.claude/launch.json` 항목만 예외 — 발행에 닿지 않는다).
- localStorage 접두사 `jjam-dictation:`. 틀 캐시 이름 `var CACHE = 'jjam-dictation-v1';`(발행 때 커밋 번호로 치환), 소리 캐시 `var SOUNDS = 'jjam-dictation-sounds';`. activate 는 `jjam-dictation` 으로 시작하는 **자기 옛 캐시만** 지운다.
- 주제 키·이름·순서는 스펙 4절 표 그대로(아래 Task B1 `TOPICS`). 화면에 학년·학기를 적지 않는다.
- 판 크기 `[3, 5, 10]`, 기본 `5`. 저절로 읽기: 문항이 뜨고 `1000`ms 뒤 보통, 문장은 이어서 `1500`ms 쉬고 천천히. 낱말에는 천천히가 없다.
- 소리 파일 `audio/<id>-<normal|slow>-<소리 해시 10자>.mp3`. 소리 해시 = MP3 바이트의 sha1 앞 10자. 글 해시 = `sha1(text + "\n" + (say ?? ""))` 앞 10자(UTF-8).
- 브라우저 기본 음성(speechSynthesis)을 어디에서도 쓰지 않는다. 아이들 화면에 `pron`·틀린 표기를 띄우지 않는다.
- 크레딧은 `'AI 음성 — '` 으로 시작한다. VoiceStudio AudioSeal 워터마크는 켜 둔다.
- 맥 Python: Homebrew `python3.12` 가상환경(저장소 밖), `pip install numpy soundfile imageio-ffmpeg faster-whisper "av<16"`. 검사용 받아쓰기 모델 `deepdml/faster-whisper-large-v3-turbo-ct2`.

## Review Focus

1. **판의 소리 중 하나라도 못 받음**(오프라인·404) — 첫 소리를 내지 않고 "소리를 불러오지 못했어요"와 [다시 시도]만 보인다. 기기 음성으로 대신 읽지 않는다. → Task B5 `loadRound` 테스트.
2. **저절로 읽기 도중에 [다시 듣기]·[다음]·[정답 보기]를 누름** — 나던 소리가 멈추고 예약된 '천천히'가 취소된다(두 소리가 겹치지 않는다). → Task B5 `createReader` 테스트.
3. **주제에 쓸 수 있는 문항이 판 크기보다 적음**(소리 있는 문항 3개에 10문항 판) — 있는 만큼만 내고, 0개면 그 단추가 꺼진다. → Task B4 `pickRound`·`candidates` 테스트.
4. **`hidden` 문항·소리가 없는 문항이 출제에 섞임** — 나오지 않는다(`?dev=1` 일 때만 소리 없는 문항이 나온다). → Task B4 `candidates` 테스트.
5. **`pron` 을 빠뜨리거나 잘못 적음**(음절 수·띄어쓰기 다름, 규칙으로 설명 안 되는 차이) — 조용히 통과하지 않고 검증 오류. → Task B2 `analyze` 테스트.

---

## 파일 구조

```
dictation/
  index.html              화면 3개(홈·받아쓰기·끝) 섹션 + 정보 대화상자
  css/style.css           --accent 한 곳
  favicon.svg
  sw.js                   틀 network-first(CACHE), 소리 cache-first(SOUNDS)
  package.json, CLAUDE.md, README.md
  js/topics.js            [순수] TOPICS·ROUND_SIZES·DEFAULT_ROUND·AUTO_START_MS·SLOW_GAP_MS
  js/hangul.js            [순수] decompose·syllables
  js/phon.js              [순수] analyze·FEATURE_TOPIC·minTopic·inMark
  js/pick.js              [순수] candidates·pickRound
  js/store.js             localStorage 래퍼(사진 store.js 를 본뜸)
  js/audio.js             loadRound·createReader
  js/app.js               DOM
  data/items.json         손으로 고치는 원본
  data/pairs.json         12번 짝 + 낱말 문항에 못 쓰는 같은 소리 묶음
  data/voice.json         생성물(D 의 build.py) — 처음엔 {"version":1,"credit":"","clips":{}}
  data/voice-picks.json   손으로(듣기 점검 화면이) 고치는 take 선택
  data/listened.json      듣기 점검 통과한 소리 해시
  audio/                  생성물 MP3
  scripts/validate-data.mjs   (+ --publish)
  scripts/banned.mjs      word/scripts/banned.mjs 를 복사(금칙어)
  scripts/review-table.mjs    주제별 검토 표 → docs/문항_검토표.md
  scripts/*.test.mjs
  scripts/voice/          [맥] engine.py·audio.py·samples.py·build.py·judge.py·listen.py·test_*.py·refs/
.github/workflows/dictation.yml
```

---

## 부분 0 — 작업 자리 [윈도우]

### Task 0: worktree 와 문서

- [ ] **Step 1:** `git fetch origin` → `git worktree add ..\classroom-dictation -b feat/dictation origin/main`. 이 저장소 기본 체크아웃(main)은 origin 보다 뒤처져 있고 다른 작업의 커밋되지 않은 변경(`video/data/*`)이 있다 — 거기서 일하지 않는다.
- [ ] **Step 2:** 기본 체크아웃의 추적 안 된 `dictation/docs/` 세 파일(스펙·조사 요약·이 계획)을 worktree 같은 자리로 복사한다. `picturebook/docs/style/higgsfield-golden-axe/` 등 다른 추적 안 된 것은 가져오지 않는다.
- [ ] **Step 3:** 커밋 `docs(dictation): 설계·교과서 조사·구현 계획`. 확인: `git diff --cached --name-only` 가 위 세 파일뿐.
- [ ] **Step 4:** 커밋이 된 것을 확인한 뒤 기본 체크아웃의 원래 세 파일을 지운다(같은 내용이 두 곳에 남지 않게).

---

## 부분 A — 견본 [코드 윈도우, 실행 맥]

### Task A1: VoiceStudio 연결과 소리 손질 도구

**Files:**
- Create: `dictation/scripts/voice/engine.py`, `dictation/scripts/voice/audio.py`, `dictation/scripts/voice/test_audio.py`, `dictation/scripts/voice/.gitignore`(`cand/`, `__pycache__/`)

**Interfaces:**
- Produces:
  - `engine.Studio()` — 생성 시 `GET /health`, 실패하면 `SystemExit("VoiceStudio 를 켜 주세요 …")`.
  - `Studio.say(text: str, *, engine: str, seed: int, speed: float = 1.0, instruct: str | None = None, ref: Path | None = None, ref_text: str | None = None) -> tuple[np.ndarray, int]` — `POST /generate` multipart(그림책 `engine.py` 의 `_multipart`·필드 `language='ko'`, `effect_preset='raw'`, `pronounce='false'`). 모노 float32 와 표본 주파수.
  - `Studio.unload(engine: str) -> None` — `POST /model/unload/sidecar:<engine>`.
  - `Studio.versions() -> dict` — `/health` 응답 그대로(앱·엔진 버전을 voice.json 에 적으려고).
  - `audio.speech_bounds(wav, sr, rel_db=-35.0) -> tuple[int, int]` — 최대 크기 대비 `rel_db` 를 넘는 첫·끝 표본(20ms 창).
  - `audio.trim_pad(wav, sr, front=0.25, back=0.35) -> np.ndarray` — `speech_bounds` 로 자르고 앞뒤 무음을 붙인다.
  - `audio.pauses(wav, sr, rel_db=-35.0, min_len=0.12) -> list[tuple[float, float]]` — 말소리 안쪽의 쉼(시작초, 끝초).
  - `audio.long_pause(wav, sr, limit=0.8) -> bool` — `pauses` 중 `limit` 초를 넘는 것이 있나.
  - `audio.split_twice(wav, sr) -> np.ndarray | None` — 두 번 읽힌 소리에서 첫 번째만. 말소리 길이의 30~70% 구간에서 가장 긴 쉼으로 자르고, 두 쪽 길이 비가 0.6~1.6 이 아니면 `None`.
  - `audio.set_pauses(wav, sr, length=0.7) -> np.ndarray` — 말소리 안쪽 쉼을 모두 `length` 초 무음으로 바꾼다(소리는 자르지 않는다).
  - `audio.loudness(wav, target_dbfs=-20.0) -> np.ndarray` — 말소리 구간 RMS 를 맞추고 최대값 0.98 로 묶는다.
  - `audio.to_mp3(wav, sr, path: Path, bitrate='64k') -> None` — imageio-ffmpeg 의 ffmpeg.

- [ ] **Step 1: 실패하는 테스트** `test_audio.py`(unittest, numpy 로 합성 신호: 0.3초 무음 + 440Hz 0.5초 + 0.9초 무음 + 440Hz 0.5초 + 0.3초 무음, sr 24000)
  - `test_trim_pad_lengths`: `trim_pad` 결과 길이 ≈ 0.5+0.9+0.5+0.25+0.35 초(±0.03).
  - `test_long_pause`: 위 신호는 `long_pause(limit=0.8)` 참, 가운데 쉼을 0.5초로 바꾼 신호는 거짓.
  - `test_split_twice`: 같은 0.5초 소리 두 개 사이 0.4초 쉼 → 첫 번째 길이 ≈ 0.5초. 소리 0.2초 + 쉼 + 소리 1.0초 → `None`.
  - `test_set_pauses`: 쉼 0.9초 → 0.7초, 소리 표본 수는 그대로.
- [ ] **Step 2:** `cd dictation/scripts/voice; python -m unittest test_audio -v` → FAIL(모듈 없음).
- [ ] **Step 3:** `audio.py`·`engine.py` 구현. 맥이 아니면 `engine.py` 는 쓰지 않으므로 테스트는 `audio.py` 만 본다.
- [ ] **Step 4:** 같은 명령 → PASS(윈도우에 numpy·soundfile 이 없으면 맥에서 돌린다).
- [ ] **Step 5:** 커밋 `feat(dictation): VoiceStudio 연결·소리 손질 도구`.

### Task A2: 견본 만들기 — 1단계 목소리, 2단계 읽는 방식

**Files:**
- Create: `dictation/scripts/voice/samples.py`, `dictation/scripts/voice/samples/voices.json`, `dictation/scripts/voice/samples/methods.json`

**Interfaces:**
- Consumes: A1 전부.
- Produces: 결과는 **저장소 밖** `$TMPDIR/jjam-dictation-samples/<단계>/` 에 `*.mp3` + `index.html`(이름·설정·`<audio controls>` 표, 들으며 고를 수 있게). 견본은 커밋하지 않는다.
  - `python samples.py voices` — `voices.json`: `[{"name","engine":"voxcpm2","instruct","seed"}]` 5개. instruct 는 모두 "차분하고 또렷하게 불러 주는 선생님"을 영어로 풀어 쓴 것(성별·나이·말 빠르기만 바꿈. 그림책 `studio/samples.json` VS5 꼴). 읽을 글은 문항이 아닌 10~15초 문단 하나(`samples.py` 의 `VOICE_TEXT`, 보통 빠르기 해요체, 웹폰트에 있는 글자).
  - `python samples.py methods --ref <wav> --ref-text <txt 파일>` — 고른 목소리를 본떠 `methods.json` 의 시험 글 × 방식을 만든다. **한 요청에 글 하나.**
    시험 글(스펙 6.3): `밖`, `값`, `학교`, `있다`, `같이`, `좋아요`, `닭을 잡아요.`, `읽고 써요.`, `꽃 위에 나비가 앉아요.`, `어디 가요?`, `나무가 커요.`(2어절 짧은 문장).
    방식: `plain`(그대로), `twice`(글을 두 번 이어 읽혀 `split_twice`; `None` 이면 "실패"로 표에 적음), 천천히 후보 `slow_speed`(speed 0.8), `slow_comma`(어절 사이에 `, `), `slow_comma_norm`(`slow_comma` + `set_pauses(0.7)`).
    엔진은 `voxcpm2`(고른 목소리) 하나. OmniVoice 는 비상업 라이선스라 기본으로 돌리지 않고 `--engine omnivoice` 로만.
- [x] **Step 1:** `samples.py` 를 쓴다. 테스트 없음(바깥 앱 호출뿐 — A1 의 손질 함수는 이미 시험됨). `python samples.py --help` 가 두 명령을 보여 준다.
- [x] **Step 2:** 커밋 `feat(dictation): 견본 만들기`. PR 을 열어 CI(아직 없음 — 파이썬만)와 상관없이 머지해도 발행되지 않음을 PR 본문에 적는다.
- [x] **Step 3 [맥]:** VoiceStudio 켜기, 설정 → 개인정보 보호에서 워터마크가 켜져 있는지 확인. `python samples.py voices` → `index.html` 을 연다.
- [x] **Step 4 [사용자]:** 목소리 하나(많으면 둘)를 고른다. 고른 mp3 를 wav 로 바꿔 `dictation/scripts/voice/refs/teacher.wav`, 읽은 글을 `refs/teacher.txt` 로 둔다.
- [x] **Step 5 [맥]:** `python samples.py methods --ref refs/teacher.wav --ref-text refs/teacher.txt` → `index.html`.
- [x] **Step 6 [사용자]:** 잘림 대책(`plain`/`twice`)과 천천히 방식(셋 중 하나)을 고른다. 고른 것을 `engine.py` 의 상수로 적는다:
  `VOICE = {'engine': 'voxcpm2', 'ref': 'refs/teacher.wav', 'seed': <고른 seed>}`, `TWICE = <True|False>`, `SLOW = {'method': '<slow_speed|slow_comma|slow_comma_norm>', 'speed': .., 'pause': ..}`, `CREDIT = 'AI 음성 — VoxCPM2(OpenBMB, Apache-2.0) · VoiceStudio'`.
  **어느 방식도 들을 만하지 않으면 여기서 멈추고 사용자님과 다시 정한다**(B 이후를 시작하지 않는다).
> **A2 결정 (2026-12-02, 사용자가 "추천대로" 정함)** — 목소리 V4 남자·젊은·보통(voxcpm2 seed 7), `TWICE = True`, 천천히 `slow_comma_norm`(0.7초).
> 견본을 재 보니: ① voxcpm2 는 `speed` 를 **무시**한다(`slow_speed` 가 `plain` 과 바이트까지 같음 — 같은 seed 는 늘 같은 소리).
> ② 그대로 읽힌 낱말 6개 중 4개(밖·학교·있다·같이)가 끝소리에서 뚝 끊기고, 두 번 읽힌 쪽은 잦아든다. 11개 모두 `split_twice` 성공.
> ③ 쉼표만 넣으면 쉼이 0.25~0.39초로 짧고 `닭을 잡아요.` 는 쉼이 아예 없었다 — `set_pauses` 는 있는 쉼만 늘리므로 **D2 에서 천천히 take 는 쉼 개수가 `어절 수 - 1` 보다 적으면 실패로 친다.**
> ④ 한 낱말에 `set_pauses` 를 쓰면 낱말 속 막힘소리 틈이 0.7초로 벌어진다(학…교) — 낱말에는 천천히가 없으니 문제없지만 다른 데 쓰지 않는다.
> 견본(저장소 밖): `$TMPDIR/jjam-dictation-samples/{voices,methods}/index.html`. 비교용으로 `plain` 을 atempo 0.8 로 늘린 `slow_stretch` 도 들어 보았으나 어절 사이 쉼이 생기지 않아(스펙 6.1) 고르지 않았다.

- [x] **Step 7:** 커밋 `feat(dictation): 받아쓰기 목소리와 읽는 방식 확정` (`refs/teacher.wav`·`teacher.txt`·`engine.py`).

---

## 부분 B — 한글 분석·검증·화면 [윈도우]

### Task B1: 뼈대·주제·CI

**Files:**
- Create: `dictation/package.json`, `dictation/js/topics.js`, `dictation/scripts/topics.test.mjs`, `dictation/data/{items.json,pairs.json,voice.json,voice-picks.json,listened.json}`, `dictation/CLAUDE.md`, `dictation/README.md`, `.github/workflows/dictation.yml`
- Modify: `scripts/sync-shared.mjs`(`TARGETS` 에 `'dictation'`), `.claude/launch.json`(`dictation`: `python -m http.server 8791 --directory dictation`)

**Interfaces:**
- Produces: `TOPICS` — 길이 12, 스펙 4절 순서. 원소 `{ key, n, name, example, kinds }`:
  `no-batchim 받침 없는 글자 나무` · `vowels 여러 가지 모음 개미` · `batchim 받침 있는 글자 사랑` · `double-initial 쌍자음 딸기` · `liaison 넘어가서 소리 나는 말 음악` · `tensing 쌍자음처럼 소리 나는 말 학교` · `double-batchim-1 받침이 두 개인 글자 ① 닭` · `same-sound-batchim 소리가 같은 받침 꽃` · `h-sound ㅎ이 숨거나 합쳐지는 말 좋아요` · `double-batchim-2 받침이 두 개인 글자 ② 많다` · `palatal 같이·굳이처럼 소리 나는 말 해돋이` · `homophone 소리가 같아 헷갈리는 말 반드시`. `kinds` 는 12번만 `['sentence']`, 나머지 `['word','sentence']`.
  `ROUND_SIZES = [3, 5, 10]`, `DEFAULT_ROUND = 5`, `AUTO_START_MS = 1000`, `SLOW_GAP_MS = 1500`, `topicByKey(key)`.
- `package.json` scripts: `"test": "node --test && node scripts/validate-data.mjs && node scripts/check-font-coverage.mjs"`, `"start": "npx http-server . -p 8791 -c-1"`. dependencies 없음.
- `dictation.yml`: 사진 `photo.yml` 과 같은 꼴, paths `['dictation/**', '.github/workflows/dictation.yml']`, playwright 줄·`cache: npm` 줄 없음, `npm ci` 없이 `npm test` 만(의존성도 잠금 파일도 없다).

- [ ] **Step 1: 실패하는 테스트** `topics.test.mjs`: 12개, `n` 이 1..12 차례, 키가 위 목록과 같고 겹치지 않음, `homophone` 만 문장 전용, 모든 `name`·`example` 이 비어 있지 않음.
- [ ] **Step 2:** `cd dictation; node --test` → FAIL.
- [ ] **Step 3:** `topics.js` 와 빈 데이터 파일들(`items.json` = `{"version":1,"items":[]}`, `pairs.json` = `{"pairs":[],"sameSound":[]}`, `voice.json` = `{"version":1,"credit":"","clips":{}}`, `voice-picks.json` = `{}`, `listened.json` = `{"passed":[]}`). 루트에서 `node scripts/sync-shared.mjs` 로 공통 파일 5종을 받는다.
- [ ] **Step 4:** `node --test` → PASS. 루트 `node scripts/sync-shared.mjs --check` → 어긋남 없음.
- [ ] **Step 5:** `dictation/CLAUDE.md` — 이 파일의 Global Constraints 를 규칙으로 옮기고, "OmniVoice 를 쓰게 되면 비상업 — 광고·유료 기능 금지", "소리는 맥에서만 만든다", "`audio/`·`voice.json` 은 생성물" 을 적는다.
- [ ] **Step 6:** 커밋 `feat(dictation): 뼈대·주제·CI`.

### Task B2: 한글 분석 — 글과 표준 발음 맞대기

**Files:**
- Create: `dictation/js/hangul.js`, `dictation/js/phon.js`, `dictation/scripts/phon.test.mjs`

**Interfaces:**
- Produces:
  - `decompose(ch: string) -> {cho, jung, jong} | null` — 한글 음절이면 호환 자모 문자(`'ㄱ'`…), 받침 없으면 `jong: ''`.
  - `syllables(s: string) -> { sylls: string[], gaps: number[] }` — 한글 음절만 남기고(문장 부호 버림), `gaps` 는 띄어쓰기가 있던 자리(그 앞 음절 수).
  - `analyze(text: string, pron: string) -> { features: Feature[], errors: string[] }`
    `Feature = { type, span: [i, j], tensing23?: boolean }` — `span` 은 `text` 의 한글 음절 번호(0부터, 양끝 포함).
    `type`: 표기 `vowel2`·`batchim`·`double-initial`·`cluster1`(ㄲㅆㄺㄼㅄ)·`cluster2`(ㄳㄵㄶㄻㅀ) / 소리 `liaison`·`tensing`·`coda`·`h`·`palatal` / 뺀 것 `nasal`·`lateral`·`n-insert`.
    `errors`: 음절 수 다름, 띄어쓰기 자리 다름, ㄽ·ㄾ·ㄿ 받침, 어절 첫 음절 '의' 가 아닌 ㅢ, 규칙으로 설명되지 않는 차이(`설명되지 않는 발음 차이: <글 음절>→<발음 음절>`).
  - `FEATURE_TOPIC = { vowel2:2, batchim:3, 'double-initial':4, liaison:5, tensing:6, cluster1:7, coda:8, h:9, cluster2:10, palatal:11 }`, `EXCLUDED = ['nasal','lateral','n-insert']`.
  - `minTopic(features) -> number` — `FEATURE_TOPIC` 의 최댓값, 없으면 1.
  - `inMark(feature, text, mark: string[]) -> boolean` — `span` 이 `mark` 의 어느 문자열(그 `text` 안 첫 위치)과 겹치는가.

판정 뜻(스펙 4절 — 띄어쓰기를 건너서도 본다, 음절 i 와 다음 한글 음절 i+1 사이):
`liaison` 글 i 받침이 발음에서 비고 글 i+1 첫소리 ㅇ 이 발음에서 자음이 됨 · `coda` 글 받침(ㅅㅈㅊㅌㅋㅍ 홑받침)이 [ㄷ·ㄱ·ㅂ]으로 소리 남(제자리든 넘어가서든) · `tensing` 글 i+1 첫소리 ㄱㄷㅂㅅㅈ 이 발음에서 된소리, `tensing23` = 발음 i 받침이 ㄱ·ㄷ·ㅂ · `h` ㅎ 탈락(글 받침 ㅎ·ㄶ·ㅀ 뒤 ㅇ) 또는 거센소리(글 ㅎ 이 끼어 발음 ㅋㅌㅍㅊ) · `palatal` 글 받침 ㄷ·ㅌ + 이·히·여·혀 가 [지·치…] · `cluster1/2` 표기, 그리고 그 받침이 줄어 소리 나는 것은 따로 세지 않음(자기 것) · `nasal` 다음 발음 첫소리가 ㄴ·ㅁ 이고 그 앞 받침이 [ㅇ·ㄴ·ㅁ]으로 바뀜(뒤가 ㄴ·ㅁ 이 아니면 설명 안 되는 차이) · `lateral` ㄴ→ㄹ · `n-insert` 글 i+1 첫소리 ㅇ 이 발음 ㄴ 인데 글 i 받침이 제자리에 남음.

- [ ] **Step 1: 실패하는 테스트** `phon.test.mjs` — 표 하나로(`types` 는 순서 없는 집합 비교):

| text | pron | types | errors |
|---|---|---|---|
| 나무 | 나무 | — | — |
| 개미 | 개미 | vowel2 | — |
| 의자 | 의자 | vowel2 | — |
| 수박 | 수박 | batchim | — |
| 아빠 | 아빠 | double-initial | — |
| 음악 | 으막 | batchim, liaison | — |
| 학교 | 학꾜 | batchim, tensing(tensing23 true) | — |
| 물고기 | 물꼬기 | batchim, tensing(tensing23 false) | — |
| 닭 | 닥 | cluster1 | — |
| 있다 | 읻따 | cluster1, tensing | — |
| 꽃 | 꼳 | batchim, coda | — |
| 꽃 위에 | 꼬 뒤에 | batchim, liaison, coda, vowel2 | — |
| 좋아요 | 조아요 | batchim, h | — |
| 축하 | 추카 | batchim, h | — |
| 많다 | 만타 | cluster2, h | — |
| 같이 | 가치 | batchim, palatal | — |
| 밥 먹어요 | 밤 머거요 | batchim, nasal, liaison | — |
| 설날 | 설랄 | batchim, lateral | — |
| 색연필 | 생년필 | batchim, nasal, n-insert | — |
| 희망 | 히망 | (아무거나) | ㅢ 오류 1개 |
| 수박 | 수방 | (아무거나) | 설명 안 되는 차이 1개 |
| 나무 아래 | 나무아래 | (아무거나) | 띄어쓰기 오류 1개 |
| 음악 시간이 즐거워요. | 으막 시가니 즐거워요 | vowel2, batchim, liaison | — |

  그리고 `minTopic` 세 개: `음악 시간이 즐거워요.` → 5, `꽃` → 8, `나무` → 1. `inMark`: `음악 시간이 즐거워요.` 의 liaison 은 `['음악']` 안, `['즐거워요']` 밖.
- [ ] **Step 2:** `node --test scripts/phon.test.mjs` → FAIL.
- [ ] **Step 3:** 구현. 받침이 넘어가는 자리(첫소리 ㅇ 이 자음이 됨)는 `palatal`·`h` 가 먼저 설명하면 `liaison` 으로 세지 않는다(같이 → palatal 만, 좋아요 → h 만). 겹받침은 앞·뒤 자음 어느 쪽이 남아도 자기 것으로 설명된다(닭을[달글]·읽고[일꼬]).
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** 커밋 `feat(dictation): 글과 표준 발음을 맞대는 분석기`.

### Task B3: 데이터 검증·금칙어·검토 표

**Files:**
- Create: `dictation/scripts/validate-data.mjs`, `dictation/scripts/validate.test.mjs`, `dictation/scripts/banned.mjs`(+ `banned.test.mjs`, 둘 다 `word/scripts/` 에서 그대로 복사하고 머리 주석에 출처), `dictation/scripts/review-table.mjs`

**Interfaces:**
- Consumes: B1 `TOPICS`, B2 `analyze`·`minTopic`·`inMark`·`EXCLUDED`·`FEATURE_TOPIC`.
- Produces:
  - `checkItem(item, ctx) -> { errors: string[], warnings: string[] }` — `ctx = { pairs, coverage: Set<string>, voice, listened: Set<string>, publish: boolean, exists(rel) }`.
  - `checkAll(data, ctx) -> { errors, warnings }` — id 중복, `voice.json` 의 `credit` 이 `'AI 음성 — '` 로 시작(소리가 하나라도 있을 때), `voice.json` 에만 있는 id 경고.
  - `textHash(item) -> string` — Global Constraints 의 글 해시.
  - 실행: `node scripts/validate-data.mjs [--publish]` — 오류가 있으면 종료 코드 1. 경고는 찍기만.
  - `node scripts/review-table.mjs` → `docs/문항_검토표.md`(주제마다 표: id · 종류 · 글 · 발음 · 색칠할 곳 · 뜻). 생성물이지만 사용자 검토용으로 커밋한다.

`checkItem` 오류(스펙 8절): `id` 꼴 `^<topic>-(w|s)-\d{2}$` 이고 `kind` 와 맞음 · `topic`·`kind` 가 `TOPICS` 에 맞음 · `text`·`pron` 비지 않음 · 낱말은 문장 부호·띄어쓰기 없음, 문장은 2~5어절·한글 20자 안팎(공백 빼고 24자 이하) · `analyze` 오류 · `EXCLUDED` 특징 · `minTopic > 주제 번호` · 주제 자기 특징이 `mark` 안에 없음(1번은 특징 0개, 6번은 `tensing23` 인 tensing, 12번은 `pairs` 의 짝 낱말 하나가 `mark` 에 있고 `gloss` 에 두 낱말 모두) · `mark` 가 `text` 에 없음 · 문장 부호: 쓸 수 있는 것 `. ? ! ,`, 1~5번 문장은 끝 `.` 하나뿐, `?` 는 `어디|뭐|무엇|왜|누구|언제|어떻게|몇` 이 있거나 `까요?`·`니?` 로 끝날 때만, `!` 는 첫 어절이 `와,|우와,|야,|아,` 거나 `구나!` 로 끝날 때만, `,` 는 첫 어절 바로 뒤에만(감탄사·부름말 — 나열 쉼표는 쓰지 않는다) · 금지 패턴 `/습니다|에요|예요|[대데]요[.?!]?$|돼요|됐|되요|[0-9A-Za-z]/`(`돼지` 는 걸리지 않아야 한다 — 테스트에 넣는다. 외래어는 기계로 가릴 수 없어 C4 검토에서 본다) · 수 + `학년|층|시|번째` · `banned.violations(text)` · 웹폰트에 없는 글자(`coverage` — 정답 화면이 주인공이므로 오류) · `voice` 에 그 id 가 있는데 `text_hash` 가 `textHash(item)` 와 다름 · `pairs.pairs` 의 각 짝은 `pron` 이 같아야 함(`pairs.json` 에 짝마다 `pron` 을 적는다).
경고: 소리 없음(`--publish` 면 오류, `hidden` 은 제외) · 듣기 점검 안 함(`--publish` 면 오류) · 낱말 문항 `text` 가 `pairs`·`sameSound` 어느 묶음에 있음 · 띄어쓰기 함정 `/ (수|것|데|줄) |우리 집|한번|한 번|잘 |못 /`.
`--publish` 오류 하나 더: `voice.clips` 가 가리키는 파일이 `ctx.exists` 로 모두 있음.

- [ ] **Step 1: 실패하는 테스트** `validate.test.mjs` — 픽스처 문항으로: 맞는 5번 문장(`음악 시간이 즐거워요.` / `으막 시가니 즐거워요` / mark `['음악','시간이']`) 오류 0 · 같은 글을 3번 주제로 → `minTopic` 오류 · 1번 낱말 `해요` → 오류(vowel2) · 5번 문장 끝 `!` → 오류 · `학교 가요?` → 물음표 오류 · `고양이예요.` → 금지 패턴 · 2번 낱말 `돼지` → 오류 0 · `2마리` → 숫자 오류 · `삼 학년이에요.` → 오류 두 개 이상 · `밥 먹어요.` → nasal 오류 · 낱말 `앉다` 가 `sameSound` 에 있으면 경고 1 · `hidden` + 소리 없음 + `publish` → 오류 0 · 소리 없음 + `publish` → 오류 · `text_hash` 다름 → 오류 · `textHash({text:'음악 시간이 즐거워요.'})` 가 고정값(처음 돌린 값을 테스트에 박고, D2 의 파이썬 테스트가 같은 값을 쓴다) · `banned.test.mjs` 는 낱말 것 그대로 통과.
- [ ] **Step 2:** → FAIL. **Step 3:** 구현(사진 `validate-data.mjs` 처럼 직접 실행하면 실제 `data/` 를 본다). **Step 4:** `npm test` → PASS(빈 데이터).
- [ ] **Step 5:** 커밋 `feat(dictation): 데이터 검증·금칙어·검토 표`.

### Task B4: 출제 고르기와 기억

**Files:**
- Create: `dictation/js/pick.js`, `dictation/js/store.js`, `dictation/scripts/pick.test.mjs`, `dictation/scripts/store.test.mjs`

**Interfaces:**
- Produces:
  - `candidates(items, voice, { topic, kind, dev = false }) -> Item[]` — 그 주제·종류, `hidden` 아님, `voice.clips[id]` 에 보통 소리(문장은 천천히도)가 있음(`dev` 면 소리 조건 없음).
  - `pickRound(pool, size, recentIds: string[], rng = Math.random) -> { items: Item[], exhausted: boolean }` — 최근에 안 낸 것에서 `min(size, pool.length)` 개를 겹치지 않게. 안 낸 것이 모자라면 기록을 접고(`exhausted: true`) 전체에서 채운다.
  - `createStore(backend)` — 사진 `store.js` 꼴(예외를 삼킴), 접두사 `jjam-dictation:`. `recentIds(topic, kind) -> string[]`, `pushRecent(topic, kind, ids)`(최신이 앞, 주제·종류마다 최대 50), `clearRecent(topic, kind)`, `roundSize() -> 3|5|10`(이상한 값이면 5), `setRoundSize(n)`. `store` 는 브라우저 기본 인스턴스.
- [ ] **Step 1: 실패하는 테스트** — `candidates`: hidden 빠짐, 소리 없는 것 빠짐, `dev` 면 소리 없는 것 들어옴, 문장인데 천천히 없으면 빠짐. `pickRound`: 풀 3개·size 10 → 3개, 풀 0개 → `[]`, 최근 4개 빼고 6개 중 5개 → 최근 것 없음, 최근이 풀 전체 → `exhausted: true` 이고 size 만큼. `store`: setItem 이 던지는 backend 에서도 예외 없음, `roundSize` 에 `"7"` 이 저장돼 있으면 5.
- [ ] **Step 2:** FAIL → **Step 3:** 구현 → **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat(dictation): 출제 고르기와 기억`.

### Task B5: 소리 받기와 읽어 주기

**Files:**
- Create: `dictation/js/audio.js`, `dictation/scripts/audio.test.mjs`

**Interfaces:**
- Consumes: B1 `AUTO_START_MS`·`SLOW_GAP_MS`.
- Produces:
  - `clipUrls(voice, item) -> { normal: string, slow?: string }` — `voice.clips[id].normal.file` 등.
  - `loadRound(urls: string[], fetchFn = fetch) -> Promise<void>` — 모두 받아 `res.ok` 인지 본다. 하나라도 실패하면 reject(`Error('소리를 불러오지 못했어요')`). 받은 것은 서비스워커가 `SOUNDS` 에 넣는다.
  - `createReader({ play, setTimer = setTimeout, clearTimer = clearTimeout }) -> { auto(urls), once(url), stop() }` — `play(url) -> { done: Promise<void>, stop() }`. `auto({normal, slow})`: `AUTO_START_MS` 뒤 보통, 끝나면 `SLOW_GAP_MS` 뒤 천천히(없으면 끝). `once` 와 `stop` 은 나던 소리를 멈추고 예약된 것을 모두 취소한다.
- [ ] **Step 1: 실패하는 테스트**(가짜 `play`·가짜 타이머): 404 하나 섞인 `loadRound` → reject, 모두 ok → resolve · `auto` 에서 보통이 끝나기 전 `once(normal)` → 천천히가 끝내 불리지 않고 첫 소리의 `stop` 이 불림 · `auto` 다음 `stop()` → 아무것도 더 안 불림 · 낱말(`slow` 없음) `auto` → 보통 한 번만.
- [ ] **Step 2:** FAIL → **Step 3:** 구현(`play` 의 브라우저 기본값은 `new Audio(url)`) → **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat(dictation): 소리 받기와 읽어 주기`.

### Task B6: 화면과 서비스워커

**Files:**
- Create: `dictation/index.html`, `dictation/css/style.css`, `dictation/js/app.js`, `dictation/favicon.svg`, `dictation/sw.js`, `dictation/scripts/sw.test.mjs`

**Interfaces:**
- Consumes: B1·B4·B5 전부, `data/items.json`·`data/voice.json`·`data/pairs.json` fetch.
- 화면(스펙 5절): 홈 — 주제 카드 12개(이름·예 낱말·[낱말][문장], 쓸 문항 0개면 그 단추 꺼짐), 판 크기 고르기(3·5·10, `store`), [정보](크레딧 `voice.credit`, 만든 이). 받아쓰기 — `③ / 5`, 주제 이름·종류, [다시 듣기](보통) [천천히](문장만) [정답 보기] [다음 →], 정답은 `text` 를 크게 쓰고 `mark` 부분만 `--accent` 색, 12번은 아래에 `gloss` 두 줄(`반드시 — 꼭`). 끝 — 이번 판 정답 모두, [다시 하기](같은 주제·종류 새 판) [주제 바꾸기].
  판 시작 = `pickRound` → `loadRound`(실패 화면: 문구 + [다시 시도] + [홈]) → 첫 문항 `reader.auto`. [정답 보기] 없이 [다음] 가능. 문항을 떠날 때 `reader.stop()`.
  키: `R` 다시 듣기, `S` 천천히, `A` 정답, `Enter`·`→` 다음, `Esc` 홈. 헤더 바로가기 자리 `<div class="jjam-switch" data-site="dictation">`(스위처가 아직 모르는 것은 정상 — 2단계).
  `?dev=1`: 소리 없는 문항도 내고 `play` 대신 "(소리 없음)" 표시만. 글은 문항 화면에 보이지 않는다(정답 보기 전까지).
- `sw.js`: 사진 `sw.js` 꼴에 다음만 다르다 — `var CACHE = 'jjam-dictation-v1';` `var SOUNDS = 'jjam-dictation-sounds';` · activate 는 `k.indexOf('jjam-dictation') === 0 && k !== CACHE && k !== SOUNDS` 인 것만 지움 · `/audio/` 아래는 cache-first(SOUNDS 에 넣음), 나머지는 network-first(CACHE) · `ASSETS` 는 페이지·css·`js/` 모듈 전부·`data/*.json`(`voice-picks.json`·`listened.json` 제외)·`shared/jjam-switcher.js`·`favicon.svg`·폰트. localhost 에서는 등록하지 않고 `?sw=1` 일 때만(그림책과 같다).
- [ ] **Step 1: 실패하는 테스트** `sw.test.mjs` — 사진 것 네 가지(모듈 전부·파일 존재·html 참조·폰트) + `CACHE` 줄이 `var CACHE = 'jjam-dictation-v1';` · 정규식 `/(CACHE(_NAME)?|VERSION) = '[^']*'/g` 이 `sw.js` 에서 **정확히 한 번** 맞음(발행 확인이 한 줄을 기대한다) · activate 코드에 `'jjam-dictation'` 이 있고 `k !== CACHE` 만으로 지우는 꼴(`filter(function (k) { return k !== CACHE; })`)이 없음 · `ASSETS` 에 `./audio/` 가 없음.
- [ ] **Step 2:** FAIL → **Step 3:** 구현 → **Step 4:** `npm test` PASS.
- [ ] **Step 5: 손으로 확인** — `preview_start` `dictation`, `?dev=1` 에 임시 문항 2개(커밋하지 않음)로: 홈 → [문장] → 문항 → [정답 보기] → [다음] → 끝 → [다시 하기]. 1280×720 에서 스크롤 없이 한 화면. 콘솔 오류 0. 데이터가 빈 채로 열면 모든 단추가 꺼지고 오류가 없음.
- [ ] **Step 6:** 커밋 `feat(dictation): 화면과 서비스워커`. 부분 B PR — CI `받아쓰기 검증` 초록, 머지해도 발행되지 않음을 본문에 적는다.

---

## 부분 C — 문항 [윈도우]

### Task C1: 짝 목록과 주제 1~4

**Files:** Modify `dictation/data/pairs.json`, `dictation/data/items.json`

- [x] **Step 1:** `pairs.json` — `pairs`: 12번 짝(`{ "words": ["반드시","반듯이"], "pron": "반드시" }` 꼴; 반드시/반듯이, 마치다/맞히다, 걸음/거름, 부치다/붙이다, 다치다/닫히다, 갖다/같다, 시키다/식히다 중 표준국어대사전으로 발음이 같음을 확인한 것). `sameSound`: 낱말 문항에서 피할 묶음(낮·낫·낯, 몫·목, 앉다·안다, 읽다·익다, 개·게, 같이·가치, 밖·박 …).
- [x] **Step 2:** 주제 1~4 낱말 10 + 문장 10 씩(스펙 7절: 새로 짓기, 소재 축 고르게, 해요체 기본, 사람 이름·상표·숫자·외래어 없음). 1번 문장은 받침·쌍자음·2번 모음이 하나도 없다(`해요` 도 못 씀). `pron` 은 표준국어대사전 발음을 따른다.
- [x] **Step 3:** `npm test` → 오류 0. 경고는 하나씩 보고 고치거나 이유를 적는다.
- [x] **Step 4:** 커밋 `feat(dictation): 짝 목록·주제 1~4 문항`.

### Task C2: 주제 5~8, Task C3: 주제 9~12

C1 과 같은 단계. 낱말로 쓸 말이 모자란 주제(10·11)는 문장을 늘려 20 을 맞춘다. 12번은 문장 20, 문항마다 `gloss`. 소리가 같은 말이 든 낱말은 문장으로만. 띄어쓰기 함정 경고가 난 자리는 표준국어대사전으로 확인한다.

### Task C4: 맞춤법 검사와 사용자 검토

- [ ] **Step 1:** 모든 `text` 를 `korean-spell-check` 스킬로 돌려 고칠 것을 고친다(검사기 제안은 사전으로 확인한 뒤에만 받아들인다).
- [x] **Step 2:** 전체를 훑어 소재 편중(가족·학교 쏠림, 같은 낱말 반복)을 고친다.
- [x] **Step 3:** `node scripts/review-table.mjs` → `docs/문항_검토표.md`. `npm test` 통과. 커밋 `feat(dictation): 문항 240 초안과 검토 표`, PR.
- [x] **Step 4 [사용자]:** 검토 표를 보고 고칠 문항을 말씀하신다. 고친 뒤 표를 다시 만들고, **확인을 받은 뒤에야** 부분 D 로 간다.

**C 결과(2026-12-02).** 240문항(낱말 107·문장 133), 짝 7쌍(반드시/반듯이·마치다/맞히다·걸음/거름·부치다/붙이다·다치다/닫히다·시키다/식히다·넘어/너머 —
갖다/같다는 문장 속 꼴이 갈려 뺐다), 같은 소리 묶음 12. 11번은 낱말로 쓸 말이 모자라 낱말 7·문장 13.
분석기에 '져·쳐·쪄 → [저·처·쩌]'(표준 발음법 제5항 다만 1)를 더했다 — 붙여요[부처요]·마쳤어요[마처써요].
띄어 쓴 자리를 건너는 소리 바뀜은 스펙이 정한 '꽃 위에[꼬 뒤에]' 하나만 쓰고, 나머지는 어절 끝 받침 뒤에 소리가 바뀌는 자리가 오지 않게 지었다
(음악 시간[으막 씨간]처럼 말소리에서 생길 수 있는 된소리를 피함). Step 1 의 `korean-spell-check` 스킬은 이 환경에 없어 돌리지 못했다 —
사용자 검토(Step 4)에서 함께 본다. **2026-12-02 사용자 검토 — 고칠 것 없음(240문항 그대로 확정).** 웹폰트 검사가 경고하는 18자는 모두 `pron` 의 소리 표기(꼳·숩…)라 화면에 나오지 않는다.

---

## 부분 D — 소리 만들기·듣기 점검 [코드 윈도우, 실행 맥]

### Task D1: 받아쓰기 모델 거르기

**Files:** Create `dictation/scripts/voice/judge.py`, `dictation/scripts/voice/test_judge.py`

**Interfaces:**
- Produces: `hangul_only(s) -> str`(한글 음절만) · `score(heard: str, text: str, pron: str) -> float` — `difflib.SequenceMatcher` 음절 비율의 `max(text 와, pron 과)` · `class Judge(model='deepdml/faster-whisper-large-v3-turbo-ct2')` 의 `hear(wav, sr) -> str` · `passes(heard, item, wav, sr) -> tuple[bool, str]` — 빈 결과, 음절 수가 `pron` 과 ±1 넘게 다름, `score < 0.6`, `audio.long_pause` 면 거짓과 까닭.
- [x] **Step 1: 실패하는 테스트**(모델 없이 `score`·음절 수만): `score('가치', '같이', '가치') == 1.0` · `score('같이', '같이', '가치') == 1.0` · `score('나비', '같이', '가치') < 0.6`.
- [x] **Step 2–4:** FAIL → 구현 → PASS. **Step 5:** 커밋 `feat(dictation): 소리 거르기`.

### Task D2: 문항별 소리 만들기

**Files:** Create `dictation/scripts/voice/build.py`, `dictation/scripts/voice/test_build.py`

**Interfaces:**
- Consumes: A1 `Studio`·`audio.*`, A2 에서 정한 `VOICE`·`TWICE`·`SLOW`·`CREDIT`, D1 `Judge`, B3 글 해시 정의.
- Produces:
  - `text_hash(text, say) -> str` — B3 과 같은 값(`test_build.py` 가 B3 테스트의 고정값을 그대로 비교).
  - `build_hash(item, variant, settings, ref_sha) -> str` — sha1(`text`, `say`, `variant`, 엔진·`ref` 파일 sha1·seed·speed·천천히 방법과 값·`trim_pad` 값·목표 크기·비트레이트)을 JSON(키 정렬)으로 묶어 앞 10자. 만드는 횟수·받아쓰기 모델은 넣지 않는다.
  - `say_text(item, variant) -> str` — `say ?? text`, 천천히-쉼표 방식이면 어절 사이 `, `(이미 쉼표가 있는 자리는 그대로).
  - `python build.py [--only id ...] [--topic key] [--kind word|sentence] [--redo]` — 문항·변형마다: `build_hash` 가 `voice.json` 과 같고 파일이 있으면 건너뜀 → 아니면 `TAKES = 4` 번(seed + take×101) 만들어 `cand/<id>-<variant>/take<k>.wav` 로 **모두** 남김(`TWICE` 면 `split_twice`, `None` 이면 그 take 실패; 천천히는 `set_pauses` 전에 `audio.pauses` 개수가 어절 수 - 1 보다 적으면 그 take 실패 — A2 결정 ③) → `Judge.passes` 로 거르고, 통과한 것 중 첫 번째(또는 `voice-picks.json` 의 `"<id>:<variant>": k`)를 `trim_pad` → `loudness` → `to_mp3` → `audio/<id>-<variant>-<mp3 sha1 10자>.mp3`. 같은 `<id>-<variant>-` 로 시작하는 옛 파일만 지운다. 문항 하나 끝날 때마다 `voice.json` 을 다시 쓴다(중간에 멈춰도 이어서 됨). 통과한 take 가 없으면 그 문항을 건너뛰고 끝에 목록으로 보여 준다.
  - `voice.json` 꼴: `{ "version":1, "credit": CREDIT, "app": Studio.versions(), "settings": {...}, "clips": { "<id>": { "normal": { "file", "dur", "text_hash", "build_hash", "take", "heard" }, "slow": {...} } } }`.
- [x] **Step 1: 실패하는 테스트** — `text_hash` 고정값 · `build_hash` 가 `speed` 를 바꾸면 달라지고 `TAKES` 를 바꿔도 같음 · `say_text` 천천히-쉼표: `'꽃 위에 나비가 앉아요.'` → `'꽃, 위에, 나비가, 앉아요.'` · 옛 파일 지우기: `liaison-s-03-normal-*.mp3` 를 지워도 `liaison-s-03-slow-*` 는 남음(임시 폴더).
- [x] **Step 2–4:** FAIL → 구현 → PASS. **Step 5:** 커밋 `feat(dictation): 문항별 소리 만들기`.

### Task D3: 듣기 점검 화면

**Files:** Create `dictation/scripts/voice/listen.py`, `dictation/scripts/voice/listen.html`

**Interfaces:**
- Produces: `python listen.py` → `http://localhost:8792/`(저장소의 `dictation/` 을 내주는 작은 서버, 발행하지 않음). 화면: 아직 `listened.json` 에 없는 소리부터, 문항마다 글·**표준 발음(`pron`)**·보통/천천히 플레이어·[통과]·[아님]. [아님]이면 `cand/` 의 take 들을 들려주고 [이것으로] → `POST /pick {id, variant, take}` 가 `voice-picks.json` 에 적는다(그 뒤 `build.py --only <id>` 로 반영). [통과] → `POST /pass {hash}` 가 `listened.json` 의 `passed` 에 소리 해시를 더한다.
- [x] **Step 1:** 서버의 두 POST 처리를 함수(`add_pass(path, hash)`, `set_pick(path, key, take)`)로 빼고 `test_listen.py` 로 시험(중복 없이 더함, JSON 모양 유지).
- [x] **Step 2–4:** FAIL → 구현 → PASS. **Step 5:** 커밋 `feat(dictation): 듣기 점검 화면`.

> **D1~D3 메모(2026-12-02).** 파이썬 환경은 `~/.venvs/jjam-dictation`(Homebrew python3.12, `numpy soundfile imageio-ffmpeg faster-whisper "av<16" pyflakes`).
> `TWICE` 는 천천히에도 쓴다(두 번 읽혀 앞쪽 → 어절 사이 쉼 개수 확인 → `set_pauses`). 천천히의 쉼표는 이미 있는 쉼표를 빼고 넣는다
> ('와, 생일 축하해요!' 가 '와,, 생일'이 되던 것을 시험이 잡음). 듣기 점검의 [이것으로]는 고른 뒤 곧바로 `build.main(['--only', id])` 로
> 다시 굽는다 — 후보가 그대로면 VoiceStudio 없이 끝난다. '모두 별로'는 화면 아래에 `--redo --only …` 명령으로 모인다.

### Task D4: 만들고 듣기 [맥]·[사용자]

- [x] **Step 1 [맥]:** VoiceStudio 켜기, 워터마크 켜짐 확인, 덮개 연 채 전원 연결. `python build.py --topic no-batchim` 으로 한 주제 먼저 → `python listen.py` 로 몇 개 들어 이상 없는지 본다.
- [x] **Step 2 [맥]:** `python build.py`(하룻밤, 2~5시간). 끝에 나온 '통과 못 한 문항' 은 `--only` 로 다시, 그래도 안 되면 `say` 를 적어 다시.
- [x] **Step 3 [사용자]:** `listen.py` 로 소리 약 370개를 모두 듣는다(30~60분). [아님] 은 후보를 골라 `build.py --only` 로 반영하고 다시 듣는다.
- [x] **Step 4:** `npm test` 와 `node scripts/validate-data.mjs --publish` → 오류 0. 커밋 `feat(dictation): 소리 <개수>개`(audio/·voice.json·voice-picks.json·listened.json). PR — CI 초록, 머지해도 발행되지 않음.

> **D4 결과(2026-12-03):** 전체 만들기 5시간 반(12-02 19:48~12-03 01:19) → 365/373. `--redo` 는 seed 가 같아 같은 소리를 내서
> `--more`(다른 seed 로 4개 더)를 더함 → 6개 해결. 남은 8개는 사용자가 맡김: 짧은 낱말 5개는 후보를 세 번 이어 붙여 들려
> 맞게 들린 것을 골랐고(`voice-picks.json`), 맏이·샅샅이·맏이가 동생을 돌봐요는 `say` 로 다시 만듦. 사용자 듣기 점검 끝 —
> `listened.json` 373개, `--publish` 오류 0. 부분 D PR #130.

---

## 부분 E — 1단계 발행 [윈도우, 순서를 지킨다]

### Task E1: 발행 전 확인과 발행 저장소

- [x] **Step 1:** A~D PR 이 모두 머지됐고 origin/main 에서 `cd dictation; npm test` 와 `node scripts/validate-data.mjs --publish` 가 오류 0.
- [x] **Step 2 [사용자]:** 빈 저장소 `shway81-droid/jjam-dictation` 을 만들어도 되는지 여쭙고, 허락을 받으면 `gh repo create shway81-droid/jjam-dictation --public` → Pages Source 를 **GitHub Actions** 로(`gh api -X POST repos/shway81-droid/jjam-dictation/pages -f build_type=workflow`) → `gh api repos/shway81-droid/jjam-dictation/pages --jq .build_type` 이 `workflow`.
- [x] **Step 3 [사용자]:** `PUBLISH_TOKEN` 의 저장소 목록에 `jjam-dictation` 을 더해 주시라고 부탁한다(토큰을 새로 만들지 말고 접근 저장소만 고친다 — 새로 만들면 옛 값이 바로 무효). 끝났다는 말씀을 듣고 간다.
- [x] **Step 4:** 발행 저장소에 `.github/workflows/publish.yml` — `jjam-picturebook` 의 것을 본뜬다(`gh api repos/shway81-droid/jjam-picturebook/contents/.github/workflows/publish.yml`). 다른 점: 경로 `src/dictation`, 상류에 폴더가 없으면 건너뛰는 문(`jjam-photo` 의 것), 검증은 `npm test && node scripts/validate-data.mjs --publish`, 복사 `index.html sw.js favicon.svg` + `css js data audio assets shared`(`scripts/`·`docs/`·`data/voice-picks.json`·`data/listened.json` 은 빼고), 치환 `sed -i "s|var CACHE = '[^']*';|var CACHE = 'jjam-dictation-${SHA}';|" site/sw.js` 와 `grep -q` 확인, `voice.json` 이 가리키는 파일을 세어 하나라도 없으면 실패, cron 분은 다른 발행 저장소와 겹치지 않게(`gh` 로 여덟 곳의 cron 을 보고 빈 분). README 한 줄. **넣는 순간 첫 발행이 된다.**
- [x] **Step 5:** Actions 실행이 초록 → `curl -sL https://shway81-droid.github.io/jjam-dictation/sw.js | grep -oE "(CACHE(_NAME)?|VERSION) = '[^']*'"` 가 `CACHE = 'jjam-dictation-<origin/main 커밋>'` 한 줄. 실제 주소를 브라우저로 열어 한 판(소리 나는지, 정답 색)을 해 본다. 다른 사이트 sw.js 의 커밋 번호는 그대로인지 루트 `node scripts/verify-publish.mjs` 로 본다.

### Task E2: 등록 PR(깨워 두기 제외)

**Files:** Modify `.github/workflows/publish-dispatch.yml`(paths · 손 실행 목록 · 폴더 grep 정규식 · `repo_of` 네 곳), `.github/workflows/publish-verify.yml`(paths · `repo_of`), `scripts/verify-publish.mjs`(`SITES`), `.github/token-expiry-issue.md`, `.github/publish-verify-issue.md`, `CLAUDE.md`(사이트 목록·발행 표·검증 명령·CI 목록·토큰 저장소 목록·5절 손 확인 명령에 `jjam-photo`·`jjam-dictation` 을 더하고 **"열한 줄"** 로)

- [x] **Step 1:** 기존 사진 등록을 `git log -S jjam-photo -- .github scripts CLAUDE.md` 로 찾아 같은 자리마다 받아쓰기를 더한다. 정규식을 빠뜨리면 신호 없이 초록으로 끝나니 `grep -n "photo" .github/workflows/publish-dispatch.yml` 결과 줄마다 `dictation` 짝이 있는지 본다.
- [x] **Step 2:** `node scripts/verify-publish.mjs` → 열한 줄, 받아쓰기 ✓.
- [x] **Step 3:** 커밋·PR. `git diff --name-only origin/main` 이 위 파일뿐(사이트 폴더·`home/` 없음 — 이 PR 은 어떤 사이트도 다시 발행하지 않는다). 머지 뒤 `발행 확인` 워크플로가 초록인지 본다.

> **E1·E2 결과(2026-12-03):** 저장소 만들기·발행은 사용자 허락("4번 다 진행해"). `jjam-dictation` 생성, Pages = workflow,
> `publish.yml`(cron `15 20 * * *` = KST 05:15) 첫 발행 `CACHE = 'jjam-dictation-e9dd5f9'`, 실제 주소에서 한 판(소리 200·정답 색·콘솔 오류 0).
> 등록 PR #131 — `sites.mjs` 에 `keepalive`·`og` 칸을 더해 1단계를 표시(`check-sites` 가 그 칸을 본다). 머지 뒤 발행 확인 초록, 열한 곳 ✓.
> `PUBLISH_TOKEN`(fine-grained `jjam-classroom-publish`)에 `jjam-dictation` 추가 — 패스키 확인은 사용자. 이 문서 PR 이 첫 신호 시험이다.

### Task E3: 깨워 두기 등록 — 따로, 조용한 때

- [x] **Step 1:** `publish-keepalive.yml` 의 두 목록에 `jjam-dictation`. **이 파일이 바뀐 채 머지되면 모든 발행 저장소에 커밋과 발행 신호가 간다(모든 사이트 재배포).** 앞뒤로 다른 머지·발행이 없는 때에, 사용자님께 시점을 여쭙고 머지한다.
- [ ] **Step 2:** 깨워 두기 실행 초록 → `node scripts/verify-publish.mjs --wait 900` → 열한 줄 모두 ✓. 하나라도 아니면 루트 `CLAUDE.md` 사고 규칙 4번(되돌리기)부터.
- [x] **Step 3:** `jjam-dictation` 의 마지막 커밋부터 60일 안에 끝낸다.

> **E3(2026-12-03):** 사용자가 "지금 하자" — 두 목록에 `jjam-dictation`, `sites.mjs` 의 `keepalive: false` 지움. Step 2(실행 초록·열한 곳 ✓)는 머지 뒤 확인.

2단계(바로가기·모아보기·`sync-counts`·`gen-og`·웹폰트 서브셋)는 모든 사이트를 다시 발행하므로 E3 확인 뒤 따로 계획한다. 공유 카드(`og-image.png`)도 그때 `gen-og.mjs` 로 만든다 — 1단계는 og 그림 없이 발행한다.
