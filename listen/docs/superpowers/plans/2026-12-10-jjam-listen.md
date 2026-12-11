# 짬짬이 듣기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 5·6학년 교실 전자칠판에서 한 명씩 엉뚱한 문장을 한 번 듣고 기억해 화면 자판으로 입력하고, 사이트가 바로 판정해 15단계를 올라가며 순위표에 기록을 남기는 `listen/` 을 만들어 `jjam-listen` 으로 발행한다(1단계).

**Architecture:** 받아쓰기(`dictation/`)를 본뜬 빌드 없는 정적 SPA. 게임의 중심은 DOM 없는 순수 모듈 넷 — 두벌식 조합(`ime.js`), 너그러운 판정(`judge.js`), 한 판의 상태(`game.js`), 순위표(`board.js`) — 이고 `node --test` 로 못 박는다. 소리는 받아쓰기의 맥 장치(`scripts/voice/`)를 복사·고쳐 문장마다 MP3 하나를 미리 굽는다.

**Tech Stack:** Vanilla HTML/CSS/JS(ES modules), Node 22 `node --test`, WebAudio(효과음), Python 3.12 + numpy·soundfile·imageio-ffmpeg·faster-whisper(맥 전용, CI 밖), GitHub Actions.

**Spec:** `listen/docs/superpowers/specs/2026-12-10-jjam-listen-design.md`

**어디서 하나.** `[윈도우]` 는 이 PC(코드·문장·화면), `[맥]` 은 집 맥(VoiceStudio 로 소리 굽기 — 코드는 윈도우에서 써도 되고 실행만 맥), `[사용자]` 는 사용자님만 할 수 있는 확인이고 그 앞에서 멈춘다.

| 부분 | 무엇 | 어디 | 끝나는 조건 |
|---|---|---|---|
| 0 | 작업 자리 | 윈도우 | origin/main 에서 worktree, 설계·계획 커밋 |
| B | 순수 모듈·검증·화면 | 윈도우 | `npm test` 통과, `?dev=1` 로 소리 없이 15단계 한 판이 돈다 |
| C | 문장 300 | 윈도우 | 검증 통과, **[사용자] 검토표 확인** |
| D | 소리 굽기·듣기 점검 | 코드 윈도우, 실행 맥 | **[사용자] 견본으로 읽는 방식 확정**, **[사용자] 300소리 듣기 통과**, `validate-data --publish` 통과 |
| E | 1단계 발행 | 윈도우 | **[사용자] 저장소 만들기 허락·토큰에 저장소 더하기** → 실제 주소 확인 |

부분마다 PR 하나(크면 둘). `listen/` 은 발행 신호·발행 확인 어디에도 없으므로 E 전까지 머지해도 발행되지 않는다.

## Global Constraints

- 저장소 `jjam-classroom`, 폴더 `listen/`. 줄바꿈 LF. 브랜치 → PR → CI → squash 머지. 커밋마다 `git diff --cached --name-only` 가 `listen/` 과 그 Task 가 고치기로 한 파일뿐인지 본다.
- 외부 CDN·라이브러리·폰트 금지. `package.json` 에 dependencies 없음.
- 공통 파일 5종(`shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/{PretendardVariable.subset.woff2,coverage.txt,LICENSE.txt}`)은 루트 `scripts/sync-shared.mjs` 의 `TARGETS` 에 `'listen'` 을 더해 받는다. `game/` 의 공통 파일·폰트 서브셋은 고치지 않는다.
- 다른 사이트 폴더·`home/`·`scripts/gen-og.mjs`·발행 워크플로는 E 전까지 고치지 않는다(예외: `scripts/sites.mjs` 의 `UPCOMING`, `scripts/sync-shared.mjs` 의 `TARGETS`, `.claude/launch.json` — 발행에 닿지 않는다).
- 받아쓰기 코드는 **복사해서** 고친다. `dictation/` 은 한 글자도 고치지 않는다(고치면 받아쓰기가 다시 발행된다).
- localStorage 접두사 `jjam-listen:`. 틀 캐시 `var CACHE = 'jjam-listen-v1';`, 소리 캐시 `var SOUNDS = 'jjam-listen-sounds';`, `var PREFIX = 'jjam-listen-';`, activate 는 `k.startsWith(PREFIX) && k !== CACHE && k !== SOUNDS` 만 지운다.
- 게임 상수(`js/stages.js`): `STAGES = 15`, `MAX_LIVES = 2`, `REPLAYS = 1`(문장마다), `BOARD_SIZE = 10`, `NAME_MAX = 6`, `CORRECT_SHOW_MS = 2000`, `TEACHER_HOLD_MS = 3000`, 재생 속도 `rate(stage) = round2(1 + 0.15 × (stage − 1) / 14)`(1단계 1.00, 15단계 1.15, `preservesPitch = true`).
- 단계별 한글 음절 수(공백·문장부호 빼고, 양끝 포함): `[6,8] [8,10] [10,12] [12,15] [15,18] [18,21] [21,24] [24,27] [27,30] [30,33] [33,36] [36,39] [39,41] [41,43] [43,45]` (1~15단계).
- 문장 `text` 에 쓸 수 있는 글자: 한글 음절, 공백, `. , ? !`. 숫자는 `text` 에 쓰지 않고 `alt` 에만.
- 소리 파일 `audio/<id>-<소리 해시 10자>.mp3`, 글 해시 = `sha1(text + "\n" + (say ?? ""))` 앞 10자 — 받아쓰기와 같은 정의.
- 브라우저 기본 음성(speechSynthesis) 금지. 소리를 못 받으면 "소리를 불러오지 못했어요"와 [다시 시도]만.
- 크레딧 `'AI 음성 — '` 으로 시작. 화면 강조색 `--accent: #B5179E`(자매 사이트들과 겹치지 않는 색 — 다른 사이트는 #152447·#0B7A75·#E4572E·#2B7BB9·#6A9A1F·#6145B5·#E4576E).
- 개발 서버 포트: 사이트 `8796`(`.claude/launch.json` 의 `listen`), 듣기 점검 `8797`(`listen-voice`).
- 화면 기준 1280×720 에서 스크롤 없이 한 화면. 고친 화면은 이 크기에서 본다.

## Review Focus

1. **칠판의 한/영 상태가 한글이거나 OS 화면 키보드가 있는 칠판** — 기본 키보드가 뜨지 않고, 실제 키보드는 한/영과 상관없이 두벌식으로 들어간다. → Task B6 `index.html` 에 `<input>`·`<textarea>`·`contenteditable` 이 없다는 테스트, Task B1 `KEYMAP` 테스트.
2. **빈 칸이나 띄어쓰기만 넣고 [제출]** — 판정하지 않고 목숨도 깎지 않는다. → Task B4 `submit('   ')` 테스트.
3. **소리가 나는 동안 자판·[제출]·[다시 듣기]를 누름, [제출]을 두 번 빠르게 누름** — 소리 중에는 아무것도 받지 않고, 한 문장은 한 번만 판정된다. → Task B4 상태 테스트.
4. **판 중간에 소리를 못 받음(인터넷 끊김)** — 목숨을 깎지 않고 그 자리에서 [다시 시도]. → Task B4 `soundFailed`·`retry` 테스트, Task B5 `loadClip` 테스트.
5. **localStorage 가 막혔거나 순위표 JSON 이 깨짐·이상한 항목이 섞임** — 순위표가 빈 채로 게임은 돈다, 이상한 항목만 버린다. → Task B3 `store`·`normalizeBoard` 테스트.

---

## 파일 구조

```
listen/
  index.html            화면 4개(첫·문제·판정·결과) 섹션 + 정보·선생님 대화상자. 입력 요소 없음
  css/style.css         --accent 한 곳. 받아쓰기 style.css 의 머리띠·단추 틀을 복사해 시작
  favicon.svg           (B6) 귀·소리 물결 모양, 강조색
  sw.js                 틀 network-first(CACHE), audio/ cache-first(SOUNDS)
  package.json, CLAUDE.md, README.md
  js/stages.js          [순수] 게임 상수, SYLLABLES, rate()
  js/hangul.js          [순수] decompose·compose·CHO·JUNG·JONG (받아쓰기 것을 복사 + compose)
  js/ime.js             [순수] 두벌식 조합기 createComposer, KEYMAP, SHIFT_KEYMAP
  js/judge.js           [순수] fold·judge·diffMarks
  js/banned.js          [순수] 금칙어 — dictation/scripts/banned.mjs 를 복사(화면 이름 검사와 validate-data 가 함께 씀)
  js/board.js           [순수] compareEntries·normalizeBoard·qualifies·insertEntry·checkName
  js/pick.js            [순수] pickSentence
  js/game.js            [순수] createGame — 한 판의 상태 기계
  js/store.js           localStorage 래퍼(board, recent)
  js/audio.js           loadClip·createPlayer(속도 포함)·warmUp
  js/sfx.js             WebAudio 효과음
  js/keyboard.js        화면 자판 그리기 + 실제 키보드 받기(DOM)
  js/app.js             화면 잇기(DOM)
  data/sentences.json   손으로 고치는 원본
  data/voice.json       생성물 — 처음 {"version":1,"credit":"","clips":{}}
  data/voice-picks.json, data/listened.json   듣기 점검 화면이 고침
  audio/                생성물 MP3
  scripts/validate-data.mjs (+ --publish), scripts/review-table.mjs → docs/문장_검토표.md
  scripts/*.test.mjs
  scripts/voice/        [맥] dictation/scripts/voice 복사·수정
.github/workflows/listen.yml
```

---

## 부분 0 — 작업 자리 [윈도우]

### Task 0: worktree 와 문서

- [ ] **Step 1:** `git fetch origin` → `git worktree add ..\classroom-listen -b feat/listen origin/main`. 기본 체크아웃(main)은 origin 보다 뒤처져 있고 다른 작업의 추적 안 된 파일(`picturebook/docs/style/…`)이 있다 — 거기서 일하지 않는다.
- [ ] **Step 2:** 브랜치 `feat/listen-design` 의 설계 커밋을 `git cherry-pick` 하고, 이 계획 파일을 같은 자리에 복사해 커밋 `docs(listen): 구현 계획`. `git diff --cached --name-only` 가 `listen/docs/…` 뿐인지 본다.

---

## 부분 B — 순수 모듈·검증·화면 [윈도우]

### Task B1: 뼈대·상수·한글 조합기

**Files:** Create `listen/package.json`, `listen/CLAUDE.md`(설계 10절 규칙 + 이 계획의 Global Constraints 요약), `listen/README.md`, `listen/js/stages.js`, `listen/js/hangul.js`, `listen/js/ime.js`, `listen/scripts/stages.test.mjs`, `listen/scripts/ime.test.mjs`, `.github/workflows/listen.yml`. Modify `scripts/sites.mjs`(`UPCOMING` 에 `{ folder: 'listen', repo: 'jjam-listen', name: '듣기', cache: 'jjam-listen-', listed: true }`), `scripts/sync-shared.mjs`(`TARGETS` 끝에 `'listen'`), `.claude/launch.json`(`listen` 8796).

**Interfaces:**
- Produces `stages.js`: 위 상수들, `SYLLABLES: [number, number][]`(15개), `rate(stage: number) -> number`.
- Produces `hangul.js`: 받아쓰기 `decompose(ch)`·`syllables`·`CHO/JUNG/JONG` 그대로 + `compose(cho, jung, jong = '') -> string`.
- Produces `ime.js`: `createComposer() -> { press(jamo: string): void, backspace(): void, space(): void, text(): string, clear(): void }` — `text()` 는 조합 중인 글자까지 포함. `KEYMAP: Record<KeyboardEvent.code, jamo>`(KeyQ ㅂ … KeyM ㅡ, 두벌식 표준), `SHIFT_KEYMAP`(KeyQ ㅃ, KeyW ㅉ, KeyE ㄸ, KeyR ㄲ, KeyT ㅆ, KeyO ㅒ, KeyP ㅖ; 나머지는 KEYMAP 과 같음).

- [ ] **Step 1: 실패하는 테스트** — `stages.test.mjs`: `rate(1) === 1`, `rate(15) === 1.15`, 단계가 오를수록 줄지 않음, `SYLLABLES.length === 15`, 이웃 단계 범위가 끊기지 않음(`SYLLABLES[i][1] === SYLLABLES[i+1][0]`). `ime.test.mjs`(눌러서 → `text()`):
  - `ㄱ ㅏ` → `가` · `ㄱ ㅏ ㄴ` → `간` · `ㄱ ㅏ ㄴ ㅏ` → `가나`(받침이 다음 글자로) · `ㄷ ㅏ ㄹ ㄱ` → `닭` · `ㄷ ㅏ ㄹ ㄱ ㅣ` → `달기` · `ㅇ ㅗ ㅏ` → `와` · `ㅇ ㅜ ㅓ ㄴ` → `원` · `ㄲ ㅗ ㅊ` → `꽃`
  - `ㄱ ㄱ` → `ㄱㄱ`(두벌식은 ㄱ+ㄱ 을 ㄲ 으로 합치지 않음) · `ㅏ` → `ㅏ` · `ㄸ ㅏ ㄸ` → `따ㄸ`(ㄸ 은 받침이 못 됨)
  - 지우기: `ㄷ ㅏ ㄹ ㄱ ⌫` → `달` · `ㅇ ㅗ ㅏ ⌫` → `오` · `가 ⌫ ⌫` → `` · `가나 ⌫ ⌫ ⌫` → `가`(조합이 끝난 글자는 통째로 지움)
  - `ㄱ ㅏ space ㄴ ㅏ` → `가 나`
  - `KEYMAP.KeyR === 'ㄱ'`, `SHIFT_KEYMAP.KeyR === 'ㄲ'`, `SHIFT_KEYMAP.KeyK === 'ㅏ'`, KEYMAP 에 26개.
- [ ] **Step 2:** `cd listen; node --test` → FAIL(모듈 없음).
- [ ] **Step 3:** 구현. 조합기는 표준 두벌식 오토마타(받침 자리 겹받침 ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ, 겹모음 ㅘㅙㅚㅝㅞㅟㅢ, 모음이 오면 받침(겹받침이면 뒤 자음)이 다음 글자 첫소리로). `package.json` 의 test 는 받아쓰기와 같은 꼴: `node --test && node scripts/validate-data.mjs && node scripts/check-font-coverage.mjs`(이 Task 에서는 validate-data 가 아직 없으니 B2 에서 넣는다). `listen.yml` 은 `dictation.yml` 을 복사해 이름·`working-directory`·경로 필터(`'listen/**'`, `.github/workflows/listen.yml`)만 바꾼다.
- [ ] **Step 4:** 루트에서 `node scripts/sync-shared.mjs` → `listen/` 에 공통 파일 5종. `node scripts/sync-shared.mjs --check` 와 `node scripts/check-sites.mjs` 통과. `cd listen; node --test` PASS.
- [ ] **Step 5:** 커밋 `feat(listen): 뼈대·게임 상수·두벌식 조합기`.

### Task B2: 판정과 문장 검증

**Files:** Create `listen/js/judge.js`, `listen/js/banned.js`(복사, 첫 줄 출처 주석), `listen/scripts/judge.test.mjs`, `listen/scripts/validate-data.mjs`, `listen/scripts/validate.test.mjs`, `listen/scripts/review-table.mjs`, `listen/data/sentences.json`(문장 3개짜리 시험용 — 1·8·11단계 설계 예시), `listen/data/voice.json`(빈 꼴), `listen/data/voice-picks.json`(`{}`), `listen/data/listened.json`(`{"passed":[]}`).

**Interfaces:**
- Consumes: B1 `hangul.decompose`, `stages.SYLLABLES`.
- Produces `judge.js`:
  - `fold(text: string) -> Token[]` — 한글 음절·숫자만 남기고(공백·문장부호·그 밖은 버림), 음절마다 `{cho, jung, jong}`(숫자는 `{cho: '3', jung: '', jong: ''}`, 홀로 쓴 자모 `ㄱ` 은 `{cho:'ㄱ', jung:'', jong:''}`, 홀로 쓴 모음은 `{cho:'', jung:'ㅏ', jong:''}`). 접기 순서: ① 받침 다음 글자 첫소리가 ㅇ 이면 받침(겹받침은 뒤 자음, ㅎ·ㄶ·ㅀ 의 ㅎ 은 사라짐)을 그 자리로 옮긴다 ② 남은 받침은 대표음(ㄱㄲㅋㄳㄺ→ㄱ, ㄴㄵㄶ→ㄴ, ㄷㅅㅆㅈㅊㅌㅎ→ㄷ, ㄹㄼㄽㄾㅀ→ㄹ, ㅁㄻ→ㅁ, ㅂㅍㅄㄿ→ㅂ, ㅇ→ㅇ) ③ 모음 ㅐ→ㅔ, ㅒ→ㅖ, ㅙ·ㅞ→ㅚ, ㅢ→ㅣ. 접어도 토큰 수는 음절 수와 같다(→ 자리를 원문에 되짚을 수 있다).
  - `judge(sentence: {text, alt?, num?}, input: string) -> { ok: boolean, empty: boolean }` — `fold(input)` 이 비면 `{ok:false, empty:true}`. 정답 후보 `[text, ...alt]` 중 하나라도 통과하면 ok. 한 후보의 통과: 토큰 수가 같고, 자리마다 다른 성분 수(cho·jung·jong 중) `d` 가 모두 `d ≤ 1`, `d === 1` 인 자리 수 ≤ `floor(정답 토큰 수 / 10)`, `num` 이 차지하는 자리(정답 `text` 에서 `num[k]` 를 앞에서부터 차례로 찾은 음절 자리)는 모두 `d === 0`. `alt` 는 숫자가 든 문장이므로 `alt` 끼리는 숫자 토큰도 똑같아야 한다(숫자 토큰의 d 는 같으면 0, 다르면 3).
  - `diffMarks(answer: string, input: string) -> { answer: boolean[], input: boolean[] }` — 두 글의 **글자마다**(원문 글자 기준, 공백·부호는 false) 다른 곳이면 true. 접은 토큰으로 LCS 를 잡아 짝이 없는 음절을 칠한다. 틀림 화면의 색칠에만 쓴다.
- Produces `validate-data.mjs`: `validate(data, voice, listened, {publish}) -> string[]`(오류 목록), CLI 는 오류가 있으면 출력 후 exit 1. 규칙: `id` 형식 `s<2자리 단계>-<2자리>`, 겹침 없음, `stage` 1~15 이고 id 앞 번호와 같음 · `text` 허용 글자만 · 한글 음절 수가 `SYLLABLES[stage-1]` 안 · 같은 `text` 두 번 없음 · `banned.violations(text)` 빈 배열 · `num` 이 있으면 각 항목이 `text` 에 차례로 있고 `alt` 가 1개 이상, `alt` 마다 숫자가 들어 있음 · `alt` 가 있으면 `num` 도 있음 · `--publish` 면 숨기지 않은 문장이 단계마다 20개 이상, 그 문장마다 `voice.clips[id]` 의 `text_hash` 가 글 해시와 같고 `file` 이 있고 소리 해시가 `listened.passed` 에 있음, `voice.credit` 이 `'AI 음성 — '` 으로 시작.
- Produces `review-table.mjs`: 단계마다 표(id·음절 수·문장·alt) → `listen/docs/문장_검토표.md`.

- [ ] **Step 1: 실패하는 테스트** — `judge.test.mjs` 에 설계 5절 표의 열네 줄을 그대로 박는다(정답·입력·기대 결과). 거기에 더해: `judge(s, '')` 와 `judge(s, '  . ')` → `{ok:false, empty:true}` · 받침 넘어감 `먹어요`/`머거요` 통과 · `꽃을`/`꼿을` 은 소리가 다르므로([꼬츨]/[꼬슬]) 9음절 문장에서 탈락 · `좋아요`/`조아요` 통과 · `읽어요`/`일거요` 통과 · `fold('가 나.')` 길이 2 · `diffMarks('오리가 피자를', '오리가 피아노를')` 의 answer 에서 `자` 만 true. `validate.test.mjs`: 음절 수 범위 밖, 허용 안 된 글자(`3`·`~`), id 와 stage 불일치, `num` 만 있고 `alt` 없음, 금칙어, `--publish` 에서 소리 없음 — 각각 오류 1개 이상, 시험용 `sentences.json` 은 오류 0(`--publish` 아님).
- [ ] **Step 2:** FAIL 확인. **Step 3:** 구현. `package.json` test 에 `validate-data`·`check-font-coverage` 를 넣는다. **Step 4:** `cd listen; npm test` PASS.
- [ ] **Step 5:** 커밋 `feat(listen): 너그러운 판정·문장 검증`.

### Task B3: 순위표·저장·문장 고르기

**Files:** Create `listen/js/board.js`, `listen/js/store.js`, `listen/js/pick.js`, `listen/scripts/board.test.mjs`, `listen/scripts/store.test.mjs`, `listen/scripts/pick.test.mjs`.

**Interfaces:**
- Consumes: B1 상수, B2 `banned.violations`.
- Produces `board.js`:
  - 항목 `Entry = { name: string, stage: number /*통과한 단계 0~15*/, replays: number /*쓴 다시 듣기*/, lives: number /*남은 목숨*/, at: string /*ISO*/ }`.
  - `compareEntries(a, b) -> number` — 단계 높은 쪽 → (둘 다 15면 목숨 많은 쪽) → 다시 듣기 적은 쪽 → `at` 이른 쪽.
  - `normalizeBoard(raw: unknown) -> Entry[]` — 배열이 아니면 `[]`, 꼴이 틀린 항목은 버리고 정렬, 앞 `BOARD_SIZE` 개.
  - `qualifies(board, entry) -> number | null` — 들어가면 순위(1부터), 못 들면 null.
  - `insertEntry(board, entry) -> Entry[]`, `removeAt(board, index) -> Entry[]`.
  - `checkName(name: string) -> { ok: true, name } | { ok: false, why: string }` — 앞뒤 공백 자름, 비면 '이름을 써 주세요', `NAME_MAX` 글자 넘으면 자름, 금칙어면 '다른 이름을 써 주세요'.
- Produces `store.js`: `createStore(backend) -> { board(): Entry[], setBoard(e: Entry[]): void, recent(stage): string[], pushRecent(stage, id): void, clearRecent(stage): void }`, 기본 인스턴스 `store`. 받아쓰기 `store.js` 처럼 backend 예외를 삼킨다. 키 `jjam-listen:board`, `jjam-listen:recent:<stage>`.
- Produces `pick.js`: `pickSentence(sentences, stage, { recent: string[], usedThisGame: Set<string>, playable: (s) => boolean }) -> Sentence | null` — 그 단계·숨기지 않음·`playable`·이번 판에 안 나옴 중에서 `recent` 에 없는 것을 무작위로. 그런 것이 없으면 `recent` 를 무시하고 고른다(앱은 이때 `clearRecent(stage)` — 한 바퀴 다 돈 것). 그래도 없으면 null.

- [ ] **Step 1: 실패하는 테스트** — `board.test.mjs`: 단계 3 > 단계 2 · 같은 단계면 replays 0 이 1 보다 위 · 둘 다 15 면 lives 1 이 0 보다 위 · 모두 같으면 `at` 이른 쪽 · 열 명이 찬 표에 꼴찌와 똑같은 기록은 `qualifies` null · `normalizeBoard('x')` → `[]` · `normalizeBoard([{name:1}])` → `[]` · `checkName('  ')` 실패 · `checkName('가나다라마바사')` → `'가나다라마바'` · `checkName('바보')` 실패. `store.test.mjs`: `setItem` 이 던지는 backend 에서도 예외 없음 · 깨진 JSON → `board()` `[]`. `pick.test.mjs`: recent 에 든 것은 안 나옴 · 다 recent 면 그래도 하나 나옴 · `usedThisGame` 은 절대 안 나옴 · 다른 단계·hidden·playable 거짓은 안 나옴 · 후보 0 이면 null(`Math.random` 을 주입받거나 시드 함수를 넘겨 결정적으로 시험).
- [ ] **Step 2–4:** FAIL → 구현 → `npm test` PASS. **Step 5:** 커밋 `feat(listen): 순위표·기억·문장 고르기`.

### Task B4: 한 판의 상태 기계

**Files:** Create `listen/js/game.js`, `listen/scripts/game.test.mjs`.

**Interfaces:**
- Consumes: B1 상수, B2 `judge`, B3 `pickSentence`.
- Produces `createGame({ pick: (stage, usedThisGame) => Sentence | null, now = () => new Date().toISOString() }) -> Game`. `Game.state` 는 아래 중 하나이고, 동작은 맞지 않는 상태에서 부르면 **아무것도 하지 않고 false** 를 돌려준다(두 번 누름·소리 중 누름을 여기서 막는다):
  - `'loading'`(문장 소리를 받는 중) → `soundReady()` → `'playing'` / `soundFailed()` → `'error'` → `retry()` → `'loading'`.
  - `'playing'`(소리 중, 입력 잠김) → `soundEnded()` → `'typing'`.
  - `'typing'` → `replay()`(남은 다시 듣기 > 0 이면 `'playing'`, 남은 수 −1, 판 전체 `replaysUsed` +1) / `submit(input)` → 빈 입력이면 상태 그대로 false, 아니면 판정해 `'correct'` 또는 `'wrong'`.
  - `'correct'` → `next()` → 15단계를 통과했으면 `'over'`(완주) 아니면 다음 단계 문장으로 `'loading'`.
  - `'wrong'` → `next()` → 목숨이 남았으면 같은 단계 다른 문장으로 `'loading'`, 아니면 `'over'`.
  - 읽기 전용: `stage`(지금 단계 1~15), `cleared`(통과한 단계 수), `lives`, `replaysLeft`, `replaysUsed`, `sentence`, `lastInput`, `finished`(완주 여부), `entry(name) -> Entry`.
  - `pick` 이 null 을 돌려주면 `'error'` 가 아니라 `'over'`(문장이 모자람 — 데이터 검증이 막지만 화면이 멈추지 않게).
- [ ] **Step 1: 실패하는 테스트**(가짜 `pick` 이 단계마다 고정 문장을 준다):
  - 시작 상태 `'loading'`, `stage 1`, `lives 2`, `replaysLeft 1`.
  - `'playing'` 에서 `submit`·`replay` → false, 상태 그대로.
  - `typing` 에서 `submit('   ')` → false, `lives` 그대로.
  - 맞는 `submit` → `'correct'`, 그 상태에서 `submit` 다시 → false(두 번 판정 없음). `next()` → `stage 2`, `replaysLeft 1` 로 되돌아옴.
  - 틀린 `submit` → `'wrong'`, `lives 1` → `next()` → 같은 `stage`, 다른 문장(가짜 pick 이 `usedThisGame` 을 받았는지 확인).
  - 두 번째 틀림 → `next()` → `'over'`, `entry('철수')` 가 `{stage: cleared, replays, lives: 0}`.
  - 15단계 통과 → `'over'`, `finished true`, `cleared 15`.
  - `replay()` 두 번째 → false.
  - `soundFailed()` → `'error'`, `lives` 그대로 → `retry()` → `'loading'`, 같은 문장.
- [ ] **Step 2–4:** FAIL → 구현 → PASS. **Step 5:** 커밋 `feat(listen): 한 판의 상태`.

### Task B5: 소리와 효과음

**Files:** Create `listen/js/audio.js`, `listen/js/sfx.js`, `listen/scripts/audio.test.mjs`.

**Interfaces:**
- Produces `audio.js`(받아쓰기 `audio.js` 를 복사해 고침): `LOAD_ERROR = '소리를 불러오지 못했어요'` · `clipUrl(voice, id) -> string | null` · `loadClip(url, fetchFn?) -> Promise<void>`(끝까지 받아 보고, 실패면 `Error(LOAD_ERROR)`) · `createPlayer({ make? }) -> { play(url, rate): Promise<void> /*끝나면 풀림*/, stop(): void }` — 한 번에 한 소리, 새로 부르면 앞 소리를 멈춤, `audio.playbackRate = rate`, `preservesPitch = true` · `warmUp()`(받아쓰기의 무음). `?dev=1` 이고 소리가 없는 문장이면 `play` 대신 앱이 `devTone(seconds)` 을 쓴다(`sfx.js`, 문장 음절 수 × 0.15초 삐 소리).
- Produces `sfx.js`: `sfx.countdown()`, `sfx.correct()`, `sfx.wrong()`, `sfx.over()`, `sfx.record()`, `devTone(seconds)` — WebAudio 합성(`game/shared/engine.js` 의 효과음 프리셋을 보고 새로 씀, 파일 없음). AudioContext 는 첫 사용자 조작 뒤 만든다.
- [ ] **Step 1: 실패하는 테스트** — `loadClip` 이 404·네트워크 오류에서 `LOAD_ERROR` 로 reject, 200 이면 resolve · `clipUrl` 이 없는 id 에 null · `createPlayer`(가짜 `make`): 두 번째 `play` 가 첫 소리의 `stop` 을 부름, `playbackRate` 가 넘긴 값.
- [ ] **Step 2–4:** FAIL → 구현 → PASS. **Step 5:** 커밋 `feat(listen): 소리 재생·효과음`.

### Task B6: 화면·자판·서비스워커

**Files:** Create `listen/index.html`, `listen/css/style.css`, `listen/favicon.svg`, `listen/js/keyboard.js`, `listen/js/app.js`, `listen/sw.js`, `listen/scripts/sw.test.mjs`, `listen/scripts/html.test.mjs`.

**Interfaces:**
- Consumes: B1~B5 모두.
- Produces `keyboard.js`: `mountKeyboard(el, { onJamo(j), onBackspace(), onSpace(), onSubmit() }) -> { setLocked(b: boolean): void, destroy(): void }` — 설계 4.2 의 3줄 두벌식 + [⇧](한 글자만, 다시 누르면 풀림) + [지우기] + [띄어쓰기] + [제출]. 단추 최소 70px. 같은 함수가 `document` 의 `keydown` 을 받아 `e.code` 를 `KEYMAP`/`SHIFT_KEYMAP`(Shift 눌림)으로 바꾸고 `preventDefault()`, Backspace·Space·Enter 도 받는다. 잠겨 있으면(`setLocked(true)`) 화면 단추와 실제 키보드 모두 무시.
- Produces 화면(설계 4절): 첫 화면(제목·[시작]·순위표 10줄·[정보]) → 문제(하트 둘·"○단계 / 15"·단계 막대·[다시 듣기 (n)]·입력 칸 `<div>`·자판) → 맞음(바른 문장 크게 `CORRECT_SHOW_MS` 뒤 저절로 다음) / 틀림(바른 문장과 입력을 위아래로, `diffMarks` 로 다른 곳 색, [계속]) → 결과("○단계까지 올라갔어요!", `qualifies` 면 이름 입력(같은 자판) → `checkName` 실패 문구, 1등이면 신기록 연출·`sfx.record()`, 완주면 완주 표시. 순위표에 못 들면 이름 입력 없이 "10등 기록까지 □단계 남았어요" 뒤 첫 화면). 소리 실패 화면: `LOAD_ERROR` + [다시 시도].
  - 시작: [시작] 누름 → `warmUp()` → "3, 2, 1"(`sfx.countdown`) → 첫 문장.
  - 다음 문장 소리는 맞음·틀림 화면이 떠 있는 동안 미리 받는다.
  - 문장을 낼 때 `store.pushRecent(stage, id)`, 한 바퀴 다 돌았으면 `clearRecent`.
  - 선생님 모드: 순위표 제목을 `TEACHER_HOLD_MS` 누르고 있으면 대화상자 — [순위표 비우기](확인 창), 줄마다 [지우기].
  - `?dev=1`: 소리 없는 문장도 내고 `devTone` 을 쓰며, 문제 화면 아래에 정답 글을 작게 보여 준다(시험용).
  - 머리띠는 받아쓰기와 같은 틀(브랜드·전체화면·`<div class="jjam-switch" data-site="listen">`). 바로가기 목록에는 아직 없으므로 스위처가 듣기를 모르는 채로도 깨지지 않는지 본다.
- Produces `sw.js`: 받아쓰기 `sw.js` 를 복사해 이름만 바꾸고 `ASSETS` 를 듣기 파일로(`data/sentences.json`·`data/voice.json`, `voice-picks`·`listened`·`audio/` 는 빼고). localhost 에서는 `?sw=1` 일 때만 등록.
- [ ] **Step 1: 실패하는 테스트** — `sw.test.mjs`: 받아쓰기의 것을 복사해 이름을 `jjam-listen` 으로(모듈이 모두 ASSETS 에, 파일이 모두 있음, 캐시 이름 정규식 한 번, activate 가 남의 캐시·SOUNDS 를 남김). `html.test.mjs`: `index.html` 에 `<input`·`<textarea`·`contenteditable` 이 없다 · `speechSynthesis` 가 `js/` 어디에도 없다.
- [ ] **Step 2:** FAIL 확인. **Step 3:** 구현.
- [ ] **Step 4:** `npm test` PASS. 그다음 브라우저 확인(`.claude/launch.json` 의 `listen` 으로 띄움, 1280×720): `?dev=1` 로 시험 문장 3개로 — ① 소리 중 자판이 잠김 ② 빈 제출이 무시됨 ③ 틀림 화면의 색칠 ④ 두 번 틀려 끝 → 이름 입력 → 순위표에 오름 ⑤ 실제 키보드로 입력(한/영 한글 상태에서도) ⑥ 새로고침해도 순위표가 남음 ⑦ 선생님 모드로 한 줄 지우기·비우기 ⑧ 스크롤 없음 ⑨ 콘솔 오류 0. 화면 캡처를 남긴다.
- [ ] **Step 5:** 커밋 `feat(listen): 화면·자판·서비스워커`. PR(B 전체) — CI 초록, 머지해도 발행되지 않음.

---

## 부분 C — 문장 300 [윈도우]

### Task C1~C3: 문장 쓰기

**Files:** Modify `listen/data/sentences.json`(시험용 3개를 지우고 진짜 문장으로), Create `listen/docs/문장_검토표.md`(생성물).

- [ ] **C1:** 1~5단계 100문장, **C2:** 6~10단계 100문장, **C3:** 11~15단계 100문장. 단계마다 20개, id `s01-01`~. 설계 6.2 의 규칙: 새로 지은 엉뚱하고 웃긴 문장, 실제 사람·상표·놀림·흔한 사람 이름 없음, 역할 이름(교장 선생님·옆집 할머니)은 괜찮음, 방귀·코딱지 정도의 웃음까지. 같은 단계 안 길이 고르게. 숫자는 7단계부터 단계마다 몇 개만, 넣으면 `num`·`alt`. 한 판에서 이어질 문장들이 같은 낱말로 시작하지 않게 단계 안 첫 낱말을 고루. 엔진이 잘못 읽을 만한 말(외래어 철자, 겹받침이 많은 말)은 피한다.
- [ ] 각 묶음마다 `npm test` 오류 0(금칙어·음절 수·폰트 커버리지 포함). 폰트 서브셋에 없는 글자가 걸리면 그 문장을 고친다(서브셋은 고치지 않는다). `node scripts/review-table.mjs`. 커밋 `feat(listen): 문장 <단계>단계`.

### Task C4: 사용자 검토 [사용자]

- [ ] **Step 1:** 검토표 `listen/docs/문장_검토표.md` 를 사용자님께 드리고, 웃긴지·수위·어려움 순서를 봐 주시라고 부탁한다. 고칠 문장은 고치고(id 그대로), 뺄 문장은 바꿔 넣어 단계마다 20개를 유지.
- [ ] **Step 2:** `npm test` 오류 0, 커밋, PR(C) — 머지해도 발행되지 않음.

---

## 부분 D — 소리 굽기·듣기 점검 [코드 윈도우, 실행 맥]

### Task D1: 소리 장치 옮기기

**Files:** Create `listen/scripts/voice/` — `dictation/scripts/voice/` 의 `engine.py`·`audio.py`·`judge.py`·`build.py`·`listen.py`·`listen.html`·`test_*.py`·`refs/` 를 복사(`samples.py`·`samples/` 는 D2 에서 필요한 만큼만). `.claude/launch.json` 에 `listen-voice`(8797).

**Interfaces:**
- `build.py`: `data/sentences.json` 을 읽고, 변형은 `normal` 하나(천천히 없음). `--topic`/`--kind` 대신 `--stage N`. 파일 이름 `audio/<id>-<소리 해시>.mp3`, `voice.json` 꼴 `clips[id] = { file, dur, take, heard, build_hash, text_hash }`. `text_hash`·`build_hash` 정의는 받아쓰기와 같음(천천히 관련 키는 빠짐). `TAKES` 는 D2 결과로 정한다(기본 4).
- `judge.py`: `pron` 이 없으므로 `score(heard, text)` 는 글과만 비교, 음절 수 여유 `SYLLABLE_SLACK = max(1, 음절 수 // 15)`. 두 문장짜리(11~15단계)는 문장 사이(`.` 자리) 쉼을 긴 멈춤으로 보지 않는다 — `audio.long_pause` 를 문장마다 따로 보거나 한계를 1.2초로(D2 견본으로 정함).
- `listen.py`: 키 정규식을 `^s\d{2}-\d{2}$` 로, 화면에 단계·글·`alt` 를 보여 준다. 포트 8797.
- [ ] **Step 1: 실패하는 테스트** — `test_build.py`: `text_hash` 가 JS `validate-data` 의 값과 같음(같은 고정값) · 옛 파일 지우기가 같은 id 만 · `--stage 3` 이 3단계만 고름. `test_judge.py`: `score('오리가 피자를 굽는다', '오리가 피자를 굽는다') == 1.0` · 45음절 문장에서 3음절 차이 → 통과 아님, 2음절 차이 → 통과.
- [ ] **Step 2–4 [맥에서 실행]:** FAIL → 구현 → `~/.venvs/jjam-dictation/bin/python -m unittest` PASS(맥 가상환경은 받아쓰기 것을 같이 쓴다). **Step 5:** 커밋 `feat(listen): 소리 굽기 장치`.

### Task D2: 견본 [맥]·[사용자]

- [x] **Step 1 [맥]:** 1·5·10·13·15단계에서 한 문장씩, `TWICE`(두 번 읽혀 앞쪽 쓰기) 켬/끔 두 벌을 굽는다. 후보 하나에 걸린 시간을 적는다.
- [x] **Step 2 [사용자]:** 열 개를 들어 보시고 고르신다 — 끝이 잘리는지, 긴 문장에서 `TWICE` 가 필요한지, 1.15배 빠르기(`playbackRate`)가 15단계에서 알아들을 만한지(듣기 점검 화면에 1.15배 재생 단추를 둔다).
- [x] **Step 3:** 고른 것을 `engine.py` 상수와 `TAKES`(걸린 시간 × 300 이 하룻밤 안에 들게)로 적고 커밋 `feat(listen): 읽는 방식 정함`.

### Task D3: 굽고 듣기 [맥]·[사용자]

- [ ] **Step 1 [맥]:** VoiceStudio 켜기·워터마크 켜짐 확인, `caffeinate -i python build.py --stage 1` → 몇 개 들어 봄 → `caffeinate -i python build.py`(하룻밤). 통과 못 한 문장은 `--more --only`, 그래도 안 되면 `say` 를 적어 다시.
- [ ] **Step 2 [사용자]:** `listen.py` 로 300소리를 모두 듣는다. [아님] 은 후보를 골라 다시 굽고 다시 듣는다.
- [ ] **Step 3:** `npm test` 와 `node scripts/validate-data.mjs --publish` 오류 0. 커밋 `feat(listen): 소리 300개`(audio/·voice.json·voice-picks.json·listened.json). PR(D) — 머지해도 발행되지 않음.
- [ ] **Step 4:** 소리가 든 채로 브라우저에서 한 판(1280×720): 첫 소리가 잘리지 않음, 15단계 쪽 빨라짐, 오프라인(개발자 도구)으로 바꿔 다음 문장에서 [다시 시도]가 뜨고 목숨이 그대로.

---

## 부분 E — 1단계 발행 [윈도우, 순서를 지킨다]

루트 `CLAUDE.md` 의 "배포·발행에 닿는 변경" 여섯 규칙을 따른다. 받아쓰기 계획서 E1~E3 와 같은 순서다.

### Task E1: 발행 저장소

- [ ] **Step 1:** B~D PR 이 모두 머지됐고 origin/main 에서 `cd listen; npm test` 와 `validate-data --publish` 오류 0.
- [ ] **Step 2 [사용자]:** `shway81-droid/jjam-listen` 저장소를 만들어도 되는지 여쭙고, 허락을 받으면 `gh repo create shway81-droid/jjam-listen --public` → `gh api -X POST repos/shway81-droid/jjam-listen/pages -f build_type=workflow` → `gh api repos/shway81-droid/jjam-listen/pages --jq .build_type` 이 `workflow`.
- [ ] **Step 3 [사용자]:** `PUBLISH_TOKEN` 의 저장소 목록에 `jjam-listen` 을 더해 주시라고 부탁한다(새 토큰을 만들지 말고 접근 저장소만). 끝났다는 말씀을 듣고 간다.
- [ ] **Step 4:** `jjam-listen` 에 `.github/workflows/publish.yml` — `jjam-dictation` 의 것을 복사해 폴더·이름만 `listen` 으로(`fetch-depth: 0`, `SHA=$(git -C src log -1 --format=%h -- listen)`, 검증 `npm test && node scripts/validate-data.mjs --publish`, 복사 `index.html sw.js favicon.svg` + `css js data audio assets shared`, `voice-picks.json`·`listened.json`·`scripts/`·`docs/` 빼고, `voice.json` 이 가리키는 파일이 하나라도 없으면 실패, CACHE 치환과 `grep -q` 확인). cron 분은 다른 발행 저장소와 겹치지 않게(`gh` 로 열 곳의 cron 을 보고 빈 분). **넣는 순간 첫 발행이다.**
- [ ] **Step 5:** 실행 초록 → `curl -sL https://shway81-droid.github.io/jjam-listen/sw.js | grep -oE "(CACHE(_NAME)?|VERSION) = '[^']*'"` 가 `CACHE = 'jjam-listen-<listen 폴더 마지막 커밋>'`. 실제 주소에서 한 판(소리·판정·순위표, 콘솔 오류 0). 루트 `node scripts/verify-publish.mjs` 로 다른 열 곳이 그대로인지 본다.

### Task E2: 등록 PR(깨워 두기 제외)

**Files:** Modify `scripts/sites.mjs`(`UPCOMING` → `SITES` 로 옮기고 `keepalive: false, og: false, switcher: false`, 모아보기 카드는 2단계이므로 `listed: false`), `.github/workflows/publish-dispatch.yml`(paths·손 실행 목록·폴더 grep·`repo_of`), `.github/workflows/publish-verify.yml`(paths·`repo_of`), `scripts/verify-publish.mjs`(`SITES`), `.github/token-expiry-issue.md`, `.github/publish-verify-issue.md`, 루트 `CLAUDE.md`(폴더 목록·발행 표·검증 명령·CI 목록·토큰 저장소 목록·5절 확인 명령에 `jjam-listen`, **"열두 줄"**).

- [ ] **Step 1:** 받아쓰기 등록 PR 을 `git log -S jjam-dictation -- .github scripts CLAUDE.md` 로 찾아 같은 자리마다 듣기를 더한다. `node scripts/check-sites.mjs` 가 가리키는 자리를 모두 채운다(`listed: false` 이면 모아보기·`sync-counts` 검사가 듣기를 요구하지 않는지 확인하고, 요구하면 그 검사가 받는 칸을 따른다).
- [ ] **Step 2:** `node scripts/verify-publish.mjs` → 열두 줄, 듣기 ✓.
- [ ] **Step 3:** 커밋·PR. `git diff --name-only origin/main` 에 사이트 폴더·`home/` 이 없다(어떤 사이트도 다시 발행되지 않는다). 머지 뒤 `발행 확인` 초록.

### Task E3: 깨워 두기 — 따로, 조용한 때

- [ ] **Step 1:** `publish-keepalive.yml` 두 목록에 `jjam-listen`, `sites.mjs` 의 `keepalive: false` 지움. **이 파일이 바뀐 채 머지되면 모든 발행 저장소에 커밋과 발행 신호가 간다.** 사용자님께 시점을 여쭙고 머지한다.
- [ ] **Step 2:** 깨워 두기 실행 초록 → `node scripts/verify-publish.mjs --wait 900` → 열두 줄 모두 ✓. 아니면 루트 `CLAUDE.md` 사고 규칙 4번부터.

2단계(모아보기 카드·공유 카드·1분 사용법 영상·헤더 바로가기)는 E3 확인 뒤 따로 계획한다. 헤더 바로가기는 영상 헤더 여유(19px)부터 잰다.
