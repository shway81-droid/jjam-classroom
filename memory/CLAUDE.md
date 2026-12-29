# 짬짬이 기억력 (jjam-memory)

문장을 한 번 들려주고 아이들이 기억해서 받아 적는 전자칠판용 기억력 게임. 정적 SPA. 받아쓰기(`dictation/`)의 구조를 본떴다.
설계는 `docs/superpowers/specs/2026-12-10-jjam-memory-design.md`, 구현 계획은 `docs/superpowers/plans/2026-12-10-jjam-memory.md`.

**2026-12-13 발행** — 발행 저장소 `shway81-droid/jjam-memory`(Pages = GitHub Actions, 크론 KST 05:45), 주소 https://shway81-droid.github.io/jjam-memory/ .
옛 이름은 '짬짬이 듣기'(`listen/`)였다 — 듣기보다 기억력 게임에 가깝고 받아쓰기와 헷갈려 발행 직전에 바꿨다(사용자 결정).
같은 날 발행 신호·발행 확인·모아보기 카드·공유 카드까지 걸었다. **이 폴더를 고쳐 머지하면 그대로 발행된다.**

## 규칙

- 빌드 도구 없음. Vanilla HTML/CSS/JS(ES modules). 외부 CDN·라이브러리·폰트 의존 금지. `package.json` 에 dependencies 없음. 줄바꿈 LF.
- `npm test` = `node --test` + `validate-data`(문장 데이터 검증) + `check-font-coverage`.
- `shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/*` 다섯 파일은 **생성물이다. 손으로 고치지 마라.**
  루트에서 `node scripts/sync-shared.mjs` 로만 맞춘다. `game/` 의 공통 파일·폰트 서브셋도 고치지 않는다.
- 다른 사이트 폴더(특히 `dictation/`)는 고치지 않는다 — 받아쓰기 코드는 **복사해서** 고친다.
- 듣기 점검: 1단계 20개는 사람이 듣고 통과, 2~15단계 280개는 기계 거르기(`judge.py`)를 믿고 통과로 적었다(2026-12-13 사용자 결정).
  이상한 소리가 나오면 `build.py --more --only <id>` 로 다시 굽고 듣기 점검에서 고른다.
- localStorage 접두사 `jjam-memory:`. 틀 캐시 `var CACHE = 'jjam-memory-v1';`, 소리 캐시 `var SOUNDS = 'jjam-memory-sounds';`,
  `var PREFIX = 'jjam-memory-';`. activate 는 `k.startsWith(PREFIX) && k !== CACHE && k !== SOUNDS` 만 지운다.
- 게임 상수(`js/stages.js`): 15단계, 목숨 2, 다시 듣기 문장마다 1번, 순위판 10, 이름 6자, 정답 보임 2000ms, 선생님 단추 3000ms,
  재생 속도 `rate(stage) = round2(1 + 0.15 × (stage − 1) / 14)`(`preservesPitch = true`).
- **연습 한 문장(2026-12-29)**: 첫 화면의 [연습 한 문장]은 1단계 문장 하나를 진짜와 같은 순서로 해 본다. 목숨·단계 막대를 감추고 순위표에 남기지 않는다(`app.js` 의 `practice`). 맞든 틀리든 [진짜 시작]·[처음으로].
- **특별 문장(2026-12-29)**: 5·10·15단계(`stages.js` 의 `SPECIALS`)는 녹음에 WebAudio 효과(로봇·동굴·무전기, `js/fx.js`)를 입혀 들려주고 통과하면 칭호를 준다. 새 녹음은 없다. 소리 장치가 돌고 있지 않으면 효과 없이 원래 소리로 들린다. 효과를 세게 하면 말이 안 들린다 — 고치면 꼭 귀로 듣는다.
- 단계별 음절 수(공백·문장부호 제외, 양끝 포함) `js/stages.js` 의 `SYLLABLES`. 문장 `text` 에는 한글 음절·공백·`. , ? !` 만. 숫자는 `alt` 에만.
- 소리 파일 `audio/<id>-<소리 해시 10자>.mp3`, 글 해시 = `sha1(text + "\n" + (say ?? ""))` 앞 10자(받아쓰기와 같은 정의).
- **브라우저 기본 음성(speechSynthesis)을 어디에서도 쓰지 않는다.** 소리를 못 받으면 "소리를 불러오지 못했어요"와 [다시 시도]만.
- 크레딧은 `'AI 음성 — '` 으로 시작. 강조색 `--accent: #B5179E`(자매 사이트와 겹치지 않는다).
- 개발 서버 포트: 사이트 8796(`.claude/launch.json` 의 `memory`), 듣기 점검 8797(`memory-voice`).
- 화면 기준 1280×720 에서 스크롤 없이 한 화면. 고친 뒤 이 크기에서 본다.

## 소리 (`scripts/voice/`, 파이썬)

맥에서 하는 순서는 **`docs/맥_소리_작업.md`**(선생님용 안내, 복사해 붙이는 명령)에 있다.

- **소리는 집 맥에서만 만든다**(VoiceStudio, localhost:3900). 받아쓰기 `dictation/scripts/voice/` 를 **복사해** 문장 하나에 소리 하나로 고쳤다 —
  공통 도구로 빼지 않는다(받아쓰기 폴더를 고치면 받아쓰기가 다시 발행된다). 목소리 `refs/teacher.wav` 도 받아쓰기와 같은 파일이다.
- 엔진 VoxCPM2(Apache-2.0). 크레딧 `'AI 음성 — '`(`engine.CREDIT` → `voice.json` 의 `credit`). VoiceStudio AudioSeal 워터마크는 켜 둔다
  (`/watermark/status` 의 `invisible_enabled: true`).
- 파이썬 환경은 받아쓰기 것을 같이 쓴다 — `~/.venvs/jjam-dictation`. 시험: `cd scripts/voice && ~/.venvs/jjam-dictation/bin/python -m unittest`
  (VoiceStudio·받아쓰기 모델 없이 돈다. 윈도우에서도 numpy·soundfile·imageio-ffmpeg 가 있으면 돈다).
- 읽는 방식(`engine.TWICE` — 두 번 읽혀 앞의 것만 쓰기, 끝소리 잘림 대책)과 후보 수(`build.TAKES`)는 견본 `samples.py`
  (1·5·10·13·15단계 × 두 번 읽기 켬/끔, `samples-out/index.html`, 커밋 안 함)을 듣고 정한다. 후보 하나 시간 × TAKES × 300 이 하룻밤 안에 들게.
  **정함(2026-12-11): `TWICE = True`, `TAKES = 3`.** 견본에서 끔은 5·15단계(1단계도) 끝소리가 세기를 유지한 채 끊겼고(마지막 20ms 세기가 최대의 0.23~0.47),
  켬은 열 줄 모두 0.1 아래로 잦아들었다. 켬 후보 하나 평균 25.8초(1단계 12.3 ~ 15단계 37.2) — 4개면 8.6시간, 3개면 약 6.5시간.
- 만들기 `build.py`(바뀐 것만, `--stage N`·`--only <id…>`·`--redo`·`--more`, 후보는 `cand/<id>/`, 커밋 안 함) → 듣기 점검 `listen.py`
  (http://localhost:8797/). `build.py` 는 `caffeinate -i` 로 감싸고 덮개를 연 채 둔다.
  `build.py` 가 도는 동안 듣기 화면의 [이것으로](다시 굽기)는 누르지 않는다 — 둘이 `voice.json` 을 함께 쓴다. [통과]는 괜찮다.
  밤새 혼자 돈다: VoiceStudio 에 연달아 3번(`CONN_LIMIT`) 닿지 않으면 "VoiceStudio 를 켜고 같은 명령을 다시 쳐 주세요" 로 멈추고(종료 코드 2),
  소리가 하나도 없는 후보 기록(`takes.json`)은 믿지 않고 다시 만든다. 한 문장의 오류(받아쓰기 모델·ffmpeg)는 실패 목록에 적고 다음 문장으로 간다.
- 후보 seed 는 `seed + k × 101` — `--redo` 는 **같은 소리를 다시 낸다**. 후보가 다 별로면 `--more --only <id…>`(앞 후보는 두고 다른 seed 로 더,
  듣기 점검을 통과한 소리는 그대로). 엔진이 잘못 읽는 말은 `sentences.json` 에 `say`(소리 나는 대로)를 적는다 — 글 해시에 들어가 다시 굽게 된다.
- `voice.json` 꼴: `clips[id] = { file: 'audio/<id>-<소리 해시>.mp3', dur, take, heard, build_hash, text_hash }`. 손으로 고치지 않는다.
  `voice-picks.json` = `{ "<id>": 후보 번호 }`(사람이 고른 후보), `listened.json` = `{ passed: [소리 해시] }`(듣기 점검 통과).
  `text_hash` 는 `validate-data.mjs` 의 `textHash` 와 같은 값이다(`test_build.py` 에 node 로 낸 고정값).
- 거르기(`judge.py`)는 '떨어뜨리기'에만 쓴다: 빈 결과 · 음절 수 차이(1~30음절 ±1, 31~45음절 ±2 — `syllable_slack`) · 전혀 다른 말(0.6 미만) ·
  긴 쉼. 맞는 답은 `text`·`say`, 들은 것에 숫자가 있을 때만 `alt`(받아쓰기 모델이 '열두'를 '12'로 적는 경우). 긴 쉼은 문장 안 0.8초, 두 문장짜리 글의 문장 사이(가장 긴 쉼부터
  마침표 수만큼)는 1.2초까지 봐준다. 바르게 읽었는지는 사람이 듣기 점검에서 판단한다.
