# 짬짬이 글쓰기 구현 계획 (Implementation Plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 인형뽑기 기계로 글쓰기 주제를 뽑고, 손을 멈추면 마지막 문장이 흐려지다 사라지는 쓰기 화면으로 이어지는 전자칠판·학생 기기 겸용 사이트 `writing/` 을 짬짬이 모노레포에 더한다.

**Architecture:** 한 쪽 앱(SPA). 판정은 모두 순수 함수 모듈(`flow.js`·`cut.js`·`count.js`·`prompts.js`·`claw.js` 의 장면 계산)로 빼서 `node --test` 로 재고, DOM 은 `app.js` 와 `claw.js` 의 그리기 쪽만 만진다. 구조와 서비스 워커는 `fold/`(종이접기)를 본뜬다.

**Tech Stack:** 정적 HTML/CSS/ES 모듈(빌드 없음), SVG(뽑기 기계), WebAudio(효과음 합성), 서비스 워커(인터넷 먼저), `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-12-jjam-writing-design.md` · **PRD:** `writing/짬짬이_글쓰기_PRD.md`

## Global Constraints

- 가족 규칙: 빌드 없음, 외부 CDN·라이브러리·웹폰트 없음, dependencies 없음, LF.
- 공통 파일 다섯은 루트 `node scripts/sync-shared.mjs` 로만 받는다. `game/` 의 것도 고치지 않는다.
- 캐시: `var PREFIX = 'jjam-writing-';`, `var CACHE = 'jjam-writing-v1';`. activate 는 `k.startsWith(PREFIX) && k !== CACHE` 만 지운다.
- localStorage 접두 `jjam-writing:`. 개발 포트 8799.
- **부분 A~D 는 발행하지 않는다.** `writing/` 안과 `scripts/sites.mjs` 의 `UPCOMING` 한 줄만. `home/`·다른 사이트 폴더·발행 워크플로·`gen-og.mjs`·`jjam-switcher.js` 는 부분 E 에서, CLAUDE.md ⛔ 배포 규칙대로 사용자 승인 뒤에.
- 화면 확인 크기: 1280×720(칠판), 768×1024, 1366×768. 스크롤 없음.

## Review Focus

1. **글이 예고 없이 통째로 사라지는 길이 없는가** — 기본 `sentence`, 흐려지는 동안 되살림, 목표 뒤 SAFE, 편하게 쓰기에서 cut 없음. → Task 2·3 시험.
2. **한글 조합 중 '멈춤' 오판** — composition 이벤트가 쓰는 중으로 잡히는가. → Task 4 시험 + Task 9 손 확인.
3. **탭을 숨긴 사이 사라짐** — `visibilitychange` 동안 시계 멈춤. → Task 2 시험.
4. **거울 층 어긋남** — 두 폭에서 글이 두 겹으로 보이지 않는가. → Task 8 손 확인.
5. **주제 번호 안정성** — 번호 재사용 금지, `retired` 검사. → Task 5.

---

## 부분 A — 틀과 순수 모듈

### Task 1: 폴더 틀과 명부

**Files:** Create `writing/index.html`, `writing/css/style.css`, `writing/js/app.js`, `writing/package.json`, `writing/manifest.json`, `writing/favicon.svg`, `writing/CLAUDE.md`, `writing/README.md`. Modify `scripts/sites.mjs`(`UPCOMING`), `.claude/launch.json`(`writing`, 8799).

- [ ] `UPCOMING` 에 `{ folder: 'writing', repo: 'jjam-writing', name: '글쓰기', cache: 'jjam-writing-', listed: true }`
- [ ] `node scripts/sync-shared.mjs` 로 공통 파일 다섯 받기 → `--check` 통과
- [ ] `index.html` 에 화면 컨테이너 여섯(`home`·`claw`·`card`·`class`·`write`·`done`)과 `show(name)`, 머리의 `zoom` 맞춤(종이접기 `index.html` 머리 복사)
- [ ] `package.json`: `"test": "node --test && node scripts/validate-data.mjs && node scripts/check-font-coverage.mjs"`, `"start": "python3 -m http.server 8799"`
- [ ] `node scripts/check-sites.mjs` 통과(캐시 접두어 규칙)
- [ ] 커밋: `feat(writing): 짬짬이 글쓰기 틀 — 화면 여섯·명부 UPCOMING`

### Task 2: 사라짐 상태 기계 `js/flow.js`

**Interfaces:** `create(settings) → state` · `touch(state, now, kind)` (`kind`: `'write'|'compose'|'ignore'`) · `step(state, now) → { phase, gauge, fade, cut: bool }` · `pause(state, now)` / `resume(state, now)` · `reachGoal(state)` · `LEVELS = { sprout:{grace:8000,fade:4000}, normal:{grace:5000,fade:3000}, challenge:{grace:3000,fade:2000} }`

- [ ] 시험 먼저(`scripts/flow.test.mjs`, 가짜 시계): 첫 글자 전 READY 에서 게이지 0 / grace 지나면 FADING / fade 끝나면 `cut: true` 한 번만 / FADING 중 `touch('write')` 면 fade 0·WRITING / `pause`~`resume` 사이 시간은 안 셈 / `reachGoal` 뒤 SAFE 에서 게이지 0·cut 없음 / `gentle` 이면 fade 1 에 붙고 cut 없음 / `'ignore'` 는 멈춤 시간을 되돌리지 않음
- [ ] 구현 → 통과 → 커밋

### Task 3: 지울 범위 `js/cut.js`

**Interfaces:** `cutRange(text, mode, { protectPrefix = 0 } = {}) → [start, end) | null`

- [ ] 시험 먼저(`scripts/cut.test.mjs`): `sentence` — `.` `?` `!` `…` 뒤, 닫는 따옴표·괄호는 앞 문장에, 줄바꿈 경계, 마침표 없는 첫 문장 = 전체, 끝 공백 건너뜀 / `word` — 마지막 낱말+붙은 부호 / `all` / 빈 글 → `null` / `protectPrefix` 안은 안 지움(다 보호면 `null`)
- [ ] 구현 → 통과 → 커밋

### Task 4: 쓰는 중 판정·글자 수 `js/count.js`

**Interfaces:** `classify(prev, next, inputType, isComposing) → 'write'|'compose'|'ignore'|'paste'` · `chars(text) → number`(공백 제외, 반복 묶음은 3자까지)

- [ ] 시험 먼저(`scripts/count.test.mjs`): 조합 중 → `compose` / 글자 늘어남 → `write` / 공백·줄바꿈만 늘어남 → `ignore` / `ㅋㅋㅋㅋ` 넷째부터 → `ignore` / `insertFromPaste` → `paste` / 지우기 → `write` / `chars('가 나\n다다다다다') === 5`
- [ ] 구현 → 통과 → 커밋

### Task 5: 주제 데이터와 고르기 `data/prompts.json`·`js/prompts.js`·`scripts/validate-data.mjs`

**Interfaces:** `load() → Promise<data>` · `pick(data, { grade, drawers, recent, month, rand }) → prompt` · `byNo(data, no) → prompt|null`

- [ ] `validate-data.mjs`(설계서 11절 규칙 전부, 칸마다 6개 이상, `retired` 와 안 겹침)와 `prompts.test.mjs`(최근 제외·후보 소진 시 비우기·`season` 무게·`rand` 주입으로 결정적)
- [ ] 주제 먼저 **서랍 7 × 학년 3 × 2개 = 42개**로 시험 통과 → 사용자 검토용으로 보여 주기 → 168개로 채우기(별도 커밋, 사람이 읽음)
- [ ] `check-font-coverage` 통과(주제에 쓴 글자가 서브셋에 없으면 `game/` 에서 서브셋을 늘리는 것은 **따로 승인**)
- [ ] 커밋

### Task 6: 저장 `js/store.js`

- [ ] `settings`·`recent`(30)·`drawer`(10) 읽고 쓰기, localStorage 가 막혀도 예외 없이 메모리로 돌기 — 시험 `store.test.mjs`(가짜 storage)
- [ ] 커밋

## 부분 B — 칠판 화면

### Task 7: 처음·뽑기·주제 카드·다 같이 쓰기

**Files:** `js/app.js`, `js/claw.js`, `js/sound.js`, `css/style.css`

- [ ] 처음 화면(설계서 6-1): 학년·난이도·서랍(마지막 하나 못 끔)·목표·사라지는 양·편하게 쓰기, 설정 저장
- [ ] `claw.js` `plan(seed, targetColor, slots) → 시간표` 순수 함수 + `claw.test.mjs`(합 ≤ 8000ms, 목표 색 캡슐로 감, 같은 seed 같은 장면) → SVG 그리기, `←` `→` `Space`, `prefers-reduced-motion` 짧은 장면
- [ ] 주제 카드(6-3): 번호·질문·첫 문장/낱말 셋, `R` 다시 뽑기
- [ ] 다 같이 쓰기(6-4): 큰 시계·막대·30초 북돋움·1분/10초 전 소리·끝 화면, `P` 멈춤
- [ ] 효과음 합성, 소리 단추, 첫 누름 전 무음
- [ ] 1280×720·1920×1080 에서 스크롤 없음 확인(브라우저) → 커밋

## 부분 C — 쓰기 화면

### Task 8: 쓰기·지켜 낸 글·내 글 서랍

- [ ] 번호로 쓰기 입력(없는 번호 안내)
- [ ] 쓰는 칸 = 투명 글자 `textarea` + 거울 층(설계서 10절), 두 층 같은 CSS 변수 묶음, `scrollTop` 동기화 — **1280·768 두 폭에서 겹침부터 확인**
- [ ] 입력 이벤트 → `count.classify` → `flow.touch`, `requestAnimationFrame` 마다 `flow.step` → 게이지·흐려짐·cut 적용(`cut.cutRange`, 이어 쓰기는 `protectPrefix`)
- [ ] 붙여넣기 막기 + 안내, `visibilitychange` → `pause/resume`, `beforeunload` 묻기
- [ ] 목표 닿음 → SAFE 띠·짠 소리·[다 썼어요]
- [ ] 지켜 낸 글(6-6): 복사·`.txt` 받기·크게 보기(`→` 문단 넘김)·새 주제·내 글 서랍(보기·지우기·모두 지우기 확인)
- [ ] `visualViewport` 로 화상 키보드 대응
- [ ] 768×1024·1366×768 확인 → 커밋

## 부분 D — 오프라인·마무리

### Task 9: 서비스 워커·손 확인

- [ ] `sw.js`(인터넷 먼저, 틀 미리 받기) + `sw.test.mjs`(종이접기 것 복사: 자기 접두어만 지움·오프라인·새 버전)
- [ ] 한글 입력 손 확인: macOS 한글·크롬북 한글·iPad 한글 키보드에서 조합 중 게이지가 차지 않는가
- [ ] `npm test` 전부 통과, `node scripts/check-sites.mjs`·`sync-shared --check` 통과
- [ ] `writing/CLAUDE.md` 에 이 사이트 규칙 정리, 루트 `CLAUDE.md` 폴더 표에 한 줄(발행 전 표시)
- [ ] PR → 사용자 시연 → squash 머지(발행 안 일어남: 발행 저장소가 아직 없음)

## 부분 E — 발행 등록 (사용자 승인 뒤, 한 단계씩)

설계서 17절 점검표 순서대로. 단계마다 PR 하나, 머지 뒤 `node scripts/verify-publish.mjs` 로 줄 수와 커밋 번호를 본다.

- [ ] E1 발행 저장소 `jjam-writing`(Pages Source = GitHub Actions 확인) + `publish.yml` + `PUBLISH_TOKEN`(사용자) + 명부 `SITES` + 발행 신호·발행 확인 + CI `writing.yml`
- [ ] E2 모아보기 12번째 칸 카드 + 공유 카드(글쓰기 PNG 만)
- [ ] E3 헤더 바로가기(`jjam-switcher.js` — 모든 사이트 다시 발행, 영상 헤더 폭 먼저 잼)
- [ ] E4 깨워 두기
- [ ] E5 1분 사용법 영상(`intro/guides/jjam-writing-guide.mp4`)과 모아보기 카드 단추
