# 받아쓰기 준비 화면 + 첫 소리 잘림 고치기 — 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 단계 선택과 1번 사이에 "준비(시작하기)" 화면을 끼우고, [시작하기]에서 소리 출력 장치를 미리 깨워 첫 문제 첫 단어가 잘리지 않게 한다.

**Architecture:** 화면은 지금처럼 구역을 켜고 끈다(`SCREENS`). 소리를 받은 뒤 바로 1번으로 가는 대신 준비 화면(`screen-ready`)을 띄우고, [시작하기]가 들리지 않는 무음을 한 번 재생(`warmUp`, HTMLAudio 같은 경로)해 장치를 깨운 뒤 1번으로 간다. 1번은 지금처럼 화면이 뜨고 1초 뒤 울린다.

**Tech Stack:** Vanilla HTML/CSS/JS(ES modules), `node --test`. 빌드 도구·외부 파일·라이브러리 없음.

**Spec:** `dictation/docs/superpowers/specs/2026-12-07-dictation-ready-screen-design.md`

## Global Constraints

- 빌드 도구·외부 CDN·라이브러리·폰트 의존 없음. 줄바꿈 LF.
- 깨우는 무음은 JS 안 작은 `data:audio/wav;base64,...` 하나(파일 아님).
- `data/`·`audio/`·`voice.json`·검증 스크립트·`shared/`·`assets/fonts/*` 는 **안 건드린다**(생성물·소리).
- 화면 글귀는 서브셋에 있는 글자만 쓴다(확인함: "종이와 연필을 준비하세요 / 번호를 듣고 받아써요 / 시작하기 / 처음으로" 모두 포함).
- `npm test`(`node --test` + `validate-data` + `check-font-coverage`) 그대로 통과.
- 1280×720 에서 스크롤 없이 한 화면, 375px 폭 가로 넘침 없음.
- 화면에 맞춤법 주제 이름·점수를 띄우지 않는다(지금 원칙).

## Review Focus

- **소리 받기 실패 중 준비 화면이 뜨면 안 됨** — 준비 화면은 `loadRound` 성공 뒤에만. 실패하면 지금처럼 `wait-error`. (Task 2, 흐름이 `loadAndStart` 성공 분기에서만 `showReady`.)
- **자동재생이 막힌 환경에서 `warmUp` 예외** — 조용히 넘어가야 함(소리가 아예 안 나는 것보다 낫다). Task 1 테스트로 핀.
- **준비 화면에서 Enter 를 누르고 있기(`e.repeat`)로 두 번 시작** — `e.repeat` 가드. Task 2 단계에 명시.
- **준비 중 [처음으로]·Esc** — `goHome`(이미 `loadToken++`·`reader.stop()`). Task 2 와이어링으로 핀.
- **준비 화면 레이아웃 넘침**(1280×720 스크롤 / 375px 가로) — Task 2 브라우저 확인 단계.

---

### Task 1: 깨우는 무음 `warmUp()` (audio.js)

**Files:**
- Modify: `dictation/js/audio.js`
- Test: `dictation/scripts/audio.test.mjs`

**Interfaces:**
- Produces: `warmUp(make = playAudio): void` — 모듈 상수 `SILENT`(짧은 무음 WAV data URI)를 `make` 로 한 번 재생한다. `make` 가 던져도 삼킨다. `app.js` 가 [시작하기]에서 부른다.

- [ ] **Step 1: 실패하는 테스트 추가** — `dictation/scripts/audio.test.mjs` 에 `warmUp` import 추가하고:

```js
test('warmUp — 깨우는 무음을 한 번 재생한다', () => {
  const log = [];
  warmUp((url) => { log.push(url); return { done: Promise.resolve(), stop() {} }; });
  assert.equal(log.length, 1);
  assert.match(log[0], /^data:audio\/wav/);
});

test('warmUp — 재생이 막혀 예외가 나도 조용히 넘어간다', () => {
  assert.doesNotThrow(() => warmUp(() => { throw new Error('autoplay blocked'); }));
});
```

- [ ] **Step 2: 실패 확인** — Run: `cd dictation && node --test scripts/audio.test.mjs`. Expected: FAIL (`warmUp` is not exported / not a function).

- [ ] **Step 3: 구현** — `dictation/js/audio.js` 에 모듈 상수 `SILENT`(0.05~0.1초 무음 mono WAV 의 `data:audio/wav;base64,...`; 빈 WAV 를 만들어 base64 로 박아 넣는다)와 `export function warmUp(make = playAudio)` 추가. 본문은 `try { make(SILENT); } catch {}`. 스피커 표시(`setListen`)는 건드리지 않는다(무음은 조용히).

- [ ] **Step 4: 통과 확인** — Run: `cd dictation && node --test scripts/audio.test.mjs`. Expected: PASS(새 2개 포함).

- [ ] **Step 5: 커밋**

```bash
git add dictation/js/audio.js dictation/scripts/audio.test.mjs
git commit -m "feat(dictation): 깨우는 무음 warmUp — 첫 소리 잘림 대비"
```

---

### Task 2: 준비 화면 (index.html · app.js · style.css)

**Files:**
- Modify: `dictation/index.html` (screen-wait 다음, screen-quiz 앞)
- Modify: `dictation/js/app.js`
- Modify: `dictation/css/style.css`

**Interfaces:**
- Consumes: `warmUp` (Task 1), 기존 `levelName`·`levelByN`·`showItem`·`renderDots`·`goHome`·`show`.
- Produces: 새 흐름 `loadAndStart`(성공) → `showReady()` → [시작하기] `startQuiz()` → `showItem(0)`.

- [ ] **Step 1: 준비 화면 마크업** — `index.html` 에 `screen-wait` 다음·`screen-quiz` 앞에 구역 추가. `check` 상자 결을 따른다:

```html
<!-- 2.5 준비 — 종이·연필을 꺼낼 틈. [시작하기]가 소리 장치를 깨운 뒤 1번으로. -->
<section id="screen-ready" class="screen ready" hidden>
  <div class="ready-box">
    <p class="ready-level" id="ready-level"></p>
    <p class="ready-title">종이와 연필을 준비하세요</p>
    <p class="ready-hint">번호를 듣고 종이에 받아써요.</p>
    <div class="ready-actions">
      <button class="btn btn-primary btn-big" id="btn-start" type="button">시작하기 ▶ <kbd>Enter</kbd></button>
    </div>
    <button class="btn btn-ghost btn-sm" id="btn-ready-home" type="button">← 처음으로</button>
  </div>
</section>
```

- [ ] **Step 2: 흐름 바꾸기** — `app.js`:
  - `import` 에 `warmUp` 추가(`./audio.js`).
  - `SCREENS` 를 `['home', 'wait', 'ready', 'quiz', 'check', 'reveal']` 로.
  - `loadAndStart` 의 성공 꼬리(`renderDots(); showItem(0);`)를 `showReady();` 로 바꾼다.
  - 추가: `function showReady() { $('ready-level').textContent = levelName(levelByN(state.level)); show('ready'); }`
  - 추가: `function startQuiz() { warmUp(); renderDots(); showItem(0); }`

- [ ] **Step 3: 와이어링·키보드** — `app.js` `wire()`:
  - `$('btn-start').addEventListener('click', startQuiz);`
  - `$('btn-ready-home').addEventListener('click', goHome);`
  - keydown 에서 Escape 처리 **다음**, `if (!['quiz','check','reveal']...)` **앞**에:
    ```js
    if (state.screen === 'ready') {
      if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) startQuiz(); }
      return;
    }
    ```

- [ ] **Step 4: 꾸밈** — `style.css` 에 `.ready` / `.ready-box` / `.ready-level` / `.ready-title` / `.ready-hint` / `.ready-actions` 추가. 기존 `.check-box` 결(가운데 카드, 같은 간격·색 토큰, `btn-big`)을 따른다. `ready-level` 은 단계 이름(작게·연하게), `ready-title` 크게. 1280×720 스크롤 없음, 375px 넘침 없음.

- [ ] **Step 5: `npm test`** — Run: `cd dictation && npm test`. Expected: PASS(Task 1 포함 전부).

- [ ] **Step 6: 브라우저 확인** — `.claude/launch.json` 의 `dictation`(또는 `npx http-server`)로 띄워:
  - 단계 누름 → (소리 받기 뒤) **준비 화면**에 그 단계 이름·"종이와 연필을 준비하세요"·[시작하기] 보임.
  - [시작하기]/Enter → 1번 화면으로. 콘솔 에러 0.
  - Esc·[← 처음으로] → 첫 화면.
  - 1280×720·375px 에서 스크롤·가로 넘침 없음(`resize_window`).
  - (첫 단어 **잘림** 자체는 전자칠판에서 나던 것이라, 흐름·`warmUp` 재생까지 확인하고 실제 잘림 사라짐은 사용자가 교실 기기에서 확인.)

- [ ] **Step 7: 커밋**

```bash
git add dictation/index.html dictation/js/app.js dictation/css/style.css
git commit -m "feat(dictation): 준비 화면 — 종이 준비할 틈 + 시작하기에서 소리 깨우기"
```

---

## 손대지 않는 것

데이터·소리·`voice.json`·검증 스크립트·`shared/`·`assets/fonts/*`·다른 사이트 폴더·`home/`. `dictation/` 만 바뀌므로 머지하면 받아쓰기만 다시 발행된다 — 머지 전 브라우저 확인(Task 2 Step 6)을 끝낸다.
