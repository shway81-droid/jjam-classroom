# 짬짬이 깜짝사진 구현 계획 (Implementation Plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 전자칠판에 사진을 블러/타일로 조금씩 공개하고 반이 먼저 맞히는 교사 진행형 깜짝 퀴즈 앱을, 짬짬이 모노레포에 독립 앱으로 추가한다.

**Architecture:** `classroom/photo`(짬짬이 사진)의 구조·흐름·손맛을 미러링한 새 폴더 `classroom/surprise`. 콘텐츠(사진)·주제 설정·문항 선택·출처·사운드는 `photo`/공용 모듈을 재사용하고, **공개 연출(reveal.js)**과 **자유경쟁·가변별 점수(score.js)**만 새로 만든다. 교사 정답 확인은 `photo`의 `answer.html` + BroadcastChannel 패턴을 새 채널로 포팅.

**Tech Stack:** 순수 정적 HTML/CSS/ES모듈(번들러 없음), Web Audio(공용 engine.js), 서비스워커 PWA, `node --test`(ESM) + Playwright(기존 devDep).

**Spec:** `docs/superpowers/specs/2026-12-07-jjam-surprise-design.md` (승인본)

## Global Constraints
- 모노레포 `classroom/` 안 형제 앱. 공용 `shared/engine.js`·`shared/jjam-switcher.js`를 다른 앱과 동일하게 포함.
- 콘텐츠는 `photo/data/photos.json`을 **단일 출처로 재사용**(복제 금지). 새 앱은 상대경로 `../photo/data/photos.json`로 fetch.
- 사진 데이터 스키마(`photos.json`) **무변경**. 공개 방식은 설정(라운드) 단위 상태로만 둔다.
- 저작권/출처 표기는 `credit.js`(기존)로, `photo`와 동일 규칙.
- 상태 키·화면 이름·용어를 `photo`와 맞춘다(선생님이 두 앱을 오가도 손이 같게).
- 라이브 채널 상수는 `'jjam-surprise:live'`(사진의 `'jjam-photo:live'`와 분리).
- ESM(`"type":"module"`), 교실 전자칠판 터치+마우스 혼용(`onTap`), 저사양·오프라인 가정.
- SW 캐시 접두어는 `jjam-surprise-`(기존 접두어와 안 겹침), activate 는 **자기 접두어만** 지운다(공용 CacheStorage 규칙).
- **이 빌드는 발행하지 않는다.** `surprise/` 코드와 로컬 검증까지만. 모아보기(`home/`)·명부(`scripts/sites.mjs`)·발행 저장소·CI·공유 카드·바로가기 연결은 **CLAUDE.md ⛔ 배포 규칙에 따른 별도 승인 단계**. feature 브랜치에만 커밋, main 머지·push·배포 없음.

## Review Focus
1. **이미지 로딩 실패** → 그 사진을 건너뛰고 다음 문항으로(앱이 멈추지 않음). 깜짝사진은 이미지가 곧 문제라 퇴화 경로가 "스킵"이어야 한다. → Task 4 테스트.
2. **'섞어서 랜덤' 공개 모드의 결정성** → 한 문항의 공개 방식(블러/타일)은 되돌아가도 같아야 한다(문항 id 기반 시드). → Task 3 테스트.
3. **아무도 못 맞히고 공개가 끝남** → 정답을 전체 공개하고 별 0으로 다음 문항. → Task 6 테스트(score는 award 없이 다음 라운드 진행).
4. **교사 오심 되돌리기(undo)** → 별 합계·반 목표 도달 상태가 정확히 복구된다. → Task 5 테스트.
5. **BroadcastChannel 미지원 브라우저**(사파리 등) → 교사 정답창이 멈추지 않고 "명단 인쇄" 안내로 퇴화. → Task 7 수동 검증 스텝.

---

### Task 1: 앱 스캐폴드와 화면 전환

**Files:**
- Create: `classroom/surprise/index.html`, `classroom/surprise/css/app.css`, `classroom/surprise/package.json`, `classroom/surprise/manifest.json`, `classroom/surprise/shared/jjam-switcher.js`(사진 것 복사)
- Reference: `classroom/photo/index.html`, `classroom/photo/shared/jjam-switcher.js`

**Interfaces:**
- Produces: `index.html`에 4개 화면 컨테이너 `#screen-home`·`#screen-setup`·`#screen-quiz`·`#screen-end`와 공용 `shared/engine.js`·`shared/jjam-switcher.js` 포함. `app.js`가 쓸 `show(screen)` 규약은 사진과 동일(`SCREENS` 맵, `hidden` 토글, `body.on-quiz`).

- [ ] **Step 1: `photo` 구조를 본떠 스캐폴드 작성** — `index.html`(4화면 빈 뼈대 + 공용 스크립트 포함), `package.json`(아래 verify 스크립트), `manifest.json`(이름 "짬짬이 깜짝사진"), `shared/jjam-switcher.js`는 `photo/shared/jjam-switcher.js` 복사. `app.js`는 `show()`만 둔 최소 골격.
- [ ] **Step 2: 로컬 서버로 띄워 화면 전환 확인** — Run: `cd classroom/surprise && npx http-server . -p 8381 -c-1`, 브라우저에서 home→setup→quiz→end 버튼으로 전환되는지. Expected: 네 화면이 번갈아 보임, 콘솔 에러 없음.
- [ ] **Step 3: Commit** — `feat(surprise): 깜짝사진 앱 스캐폴드와 화면 전환`

`package.json` verify 스크립트: `"verify": "node --test"` (+ 데이터 검증은 photo가 담당하므로 생략).

---

### Task 2: 콘텐츠·설정 재사용 (주제/문항 선택)

**Files:**
- Create: `classroom/surprise/js/topics.js`, `classroom/surprise/js/data.js`, `classroom/surprise/js/store.js`
- Reference/Reuse: `classroom/photo/js/pick.js`, `roster.js`, `credit.js`, `sound.js`(상대경로 import `../../photo/js/...`), `classroom/photo/js/topics.js`

**Interfaces:**
- Consumes: `photo`의 `pick.js`(`candidates`, `levelsWith`, `pickNext`, `RECENT_LIMIT`), `roster.js`(`numberItems`, `setsOf`, `nextInOrder`).
- Produces:
  - `topics.js`: `photo/js/topics.js`에서 `TOPICS, GROUPS, PROMPTS, LEVELS, LEVEL_LABEL, ROUND_SIZES, promptOf`를 재수출 + `export const LIVE_CHANNEL = 'jjam-surprise:live'` + `export const REVEAL_MODES = ['blur','tile','mix']`.
  - `data.js`: `export async function loadItems(): Promise<Item[]>` — `fetch('../photo/data/photos.json')` 후 `data.items` 반환(실패 시 throw).
  - `store.js`: `photo/js/store.js` 복사 후 `NS='jjam-surprise:'`로 변경, 동일 API(`loadSetup/saveSetup/isMuted/...`).

- [ ] **Step 1: 실패 테스트** — `tests/data.test.mjs`: `loadItems`가 주입된 가짜 fetch로 `{items:[...]}`를 파싱해 배열을 돌려주고, HTTP 실패 시 throw. (fetch를 인자/전역 주입으로 테스트 가능하게 설계)
- [ ] **Step 2: 실패 확인** — Run: `cd classroom/surprise && node --test tests/data.test.mjs` Expected: FAIL(미구현).
- [ ] **Step 3: `topics.js`·`data.js`·`store.js` 구현** — 위 인터페이스대로. `data.js`의 `loadItems`는 `fetch`를 선택적 인자로 받아(기본 전역) 테스트 주입 허용.
- [ ] **Step 4: 통과 확인** — Run: `node --test tests/data.test.mjs` Expected: PASS.
- [ ] **Step 5: Commit** — `feat(surprise): 사진 데이터·주제·설정 재사용 모듈`

---

### Task 3: 공개 연출 로직 `reveal.js` (블러/타일)

**Files:**
- Create: `classroom/surprise/js/reveal.js`, `classroom/surprise/tests/reveal.test.mjs`

**Interfaces:**
- Produces (순수 함수, DOM 무관):
  - `TOTAL_STEPS` 상수(기본 6).
  - `modeFor(itemId: string, setting: 'blur'|'tile'|'mix'): 'blur'|'tile'` — `mix`면 `itemId` 해시로 결정론적 선택(같은 id→같은 모드).
  - `blurPxForStep(step: number, total=TOTAL_STEPS, maxPx=24): number` — step 0→maxPx, step=total→0 사이 단조 감소.
  - `tileOrder(rows: number, cols: number, seed: string): number[]` — 0..rows*cols-1의 결정론적 셔플(seed 같으면 동일).
  - `tilesRemovedAt(step: number, total=TOTAL_STEPS, tileCount: number): number` — 해당 step까지 제거된 타일 수.
  - `coveredRatio(step: number, total=TOTAL_STEPS): number` — 아직 가려진 비율 1→0(별 점수 산정에 사용).

- [ ] **Step 1: 실패 테스트** — `reveal.test.mjs`:
```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { modeFor, blurPxForStep, tileOrder, coveredRatio, TOTAL_STEPS } from '../js/reveal.js';

test('mix 모드는 같은 id면 항상 같은 모드', () => {
  assert.equal(modeFor('snack-01','mix'), modeFor('snack-01','mix'));
});
test('blur는 단조 감소, 끝에 0', () => {
  assert.ok(blurPxForStep(0) > blurPxForStep(3));
  assert.equal(blurPxForStep(TOTAL_STEPS), 0);
});
test('tileOrder는 seed 같으면 동일 순열', () => {
  assert.deepEqual(tileOrder(4,3,'x'), tileOrder(4,3,'x'));
  assert.equal(new Set(tileOrder(4,3,'x')).size, 12);
});
test('coveredRatio는 처음 1, 끝 0', () => {
  assert.equal(coveredRatio(0), 1);
  assert.equal(coveredRatio(TOTAL_STEPS), 0);
});
```
- [ ] **Step 2: 실패 확인** — Run: `node --test tests/reveal.test.mjs` Expected: FAIL.
- [ ] **Step 3: `reveal.js` 구현** — 위 시그니처. 해시/셔플은 작은 결정론적 함수(예: 문자열→정수 해시 + mulberry32)로. 실제 CSS 적용(filter blur, 타일 그리드 DOM)은 Task 4에서.
- [ ] **Step 4: 통과 확인** — Run: `node --test tests/reveal.test.mjs` Expected: PASS.
- [ ] **Step 5: Commit** — `feat(surprise): 공개 연출(블러/타일) 로직 + 테스트`

---

### Task 4: 공개 UI와 퀴즈 진행 (quiz 화면)

**Files:**
- Modify: `classroom/surprise/index.html`(quiz 화면 마크업: 사진 영역 + 공개 오버레이 + 컨트롤), `classroom/surprise/css/app.css`
- Create/Modify: `classroom/surprise/js/app.js`, `classroom/surprise/js/overlay.js`(reveal.js 결과를 DOM에 적용)
- Reference: `classroom/photo/js/app.js`

**Interfaces:**
- Consumes: Task2 `loadItems`/`pickNext`, Task3 `reveal.js`.
- Produces: `overlay.js`의 `applyBlur(imgEl, px)` / `renderTiles(container, order, removedCount)`; `app.js`의 라운드 상태(`history`, `at`, `item`, `step`)와 `show()` 흐름(사진과 동일 키).

- [ ] **Step 1: quiz 화면 구성** — 사진 1장 + 공개 오버레이(블러용 CSS filter / 타일용 그리드 레이어), "한 단계 공개" 버튼, 자동 토글, "초성 힌트" 버튼, "정답 공개" 버튼, 이전/다음. `photo`의 quiz 레이아웃·버튼 손맛을 따른다.
- [ ] **Step 2: 진행 로직** — 교사 탭 1회 = `step++` → `overlay`로 반영. 자동 토글이면 타이머로 step 증가(engine `createTimer` 사용). 마지막 step에서 완전 공개. 초성 힌트는 `item.hint` 사용. 이미지 `onerror` → 현재 문항 스킵하고 다음(`pickNext`).
- [ ] **Step 3: 수동 검증** — http-server로 열어: 블러/타일 모드 각각 한 단계씩 공개가 되는지, 끝에서 완전 공개·초성 힌트 표시, 이미지 URL을 일부러 깨뜨리면(개발자도구) 다음 문항으로 넘어가는지(Review Focus 1). Expected: 모두 정상.
- [ ] **Step 4: Commit** — `feat(surprise): 사진 점진 공개 UI와 퀴즈 진행`

---

### Task 5: 점수·판정 로직 `score.js` (자유경쟁 + 가변 별)

**Files:**
- Create: `classroom/surprise/js/score.js`, `classroom/surprise/tests/score.test.mjs`
- Reference: `classroom/photo/js/team.js`(반 목표·별 UI 개념 참고, 로직은 대체)

**Interfaces:**
- Produces (순수):
  - `TEAM_SIZES`(=[3..8], 사진과 동일).
  - `starsForCover(coveredRatio: number): 1|2|3` — ratio≥0.66→3, ≥0.33→2, else 1(많이 가려졌을수록↑).
  - `goalDefault(roundSize: number): number` — 예 `max(1, round(roundSize*1.5))`.
  - `createScore(teams: number, goal: number)` → `{ award(teamIdx, stars): boolean, undo(): boolean, stars(): number[], total(): number, reached(): boolean }`. **자유경쟁**이라 차례(turn) 개념 없음 — 교사가 맞힌 모둠과 별 수를 지정.

- [ ] **Step 1: 실패 테스트** — `score.test.mjs`:
```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { starsForCover, goalDefault, createScore } from '../js/score.js';

test('가려질수록 별이 많다', () => {
  assert.equal(starsForCover(0.9), 3);
  assert.equal(starsForCover(0.5), 2);
  assert.equal(starsForCover(0.1), 1);
});
test('award/undo가 별과 목표 도달을 정확히 복구', () => {
  const s = createScore(3, 4);
  s.award(0, 3); s.award(1, 2);
  assert.deepEqual(s.stars(), [3,2,0]);
  assert.equal(s.total(), 5);
  assert.equal(s.reached(), true);
  s.undo();                 // 마지막(팀1 +2) 취소
  assert.deepEqual(s.stars(), [3,0,0]);
  assert.equal(s.reached(), false);
});
```
- [ ] **Step 2: 실패 확인** — Run: `node --test tests/score.test.mjs` Expected: FAIL.
- [ ] **Step 3: `score.js` 구현** — 위 시그니처. `award`는 (팀, 별)을 스택에 기록해 `undo` 지원.
- [ ] **Step 4: 통과 확인** — Run: `node --test tests/score.test.mjs` Expected: PASS.
- [ ] **Step 5: Commit** — `feat(surprise): 자유경쟁 가변별 점수 모듈 + 테스트`

---

### Task 6: 설정 화면 + 모둠 판정 UI + 반 목표

**Files:**
- Modify: `classroom/surprise/index.html`(setup 화면: 모둠 수·라운드 장수·공개 방식·수동/자동; quiz 하단 판정바), `js/app.js`, `css/app.css`
- Reference: `classroom/photo/js/app.js`(team 분기), `photo` setup 화면

**Interfaces:**
- Consumes: Task3 `coveredRatio`, Task5 `score.js`.
- Produces: setup 선택값을 `store.saveSetup`로 저장; quiz에서 현재 `coveredRatio(step)`로 `starsForCover` 계산해 "이 모둠 +N★" 버튼 구성.

- [ ] **Step 1: setup 화면** — 모둠 수(TEAM_SIZES) / 라운드 장수(ROUND_SIZES) / 공개 방식(blur·tile·mix) / 수동·자동 선택. '다 같이 외치기'(모둠 0)도 선택지. 마지막 설정 저장·복원.
- [ ] **Step 2: 판정바** — 모둠 대항이면 quiz 하단에 모둠 버튼 + 현재 단계 기준 별 미리보기(`starsForCover(coveredRatio(step))`). 교사가 "먼저 외친 모둠"을 누르면 그 모둠에 가변 별 부여(`score.award`), 전체 공개+정답, 다음 문항. "되돌리기"(`undo`), 반 목표(`goalDefault`) 달성 시 축하(engine 군중 사운드). '다 같이' 모드면 점수 없이 정답 공개만.
- [ ] **Step 3: 수동 검증(+Review Focus 3·4)** — 한 판을 끝까지: 적게 공개됐을 때 맞히면 별 많이, 아무도 못 맞히면(공개 끝) 정답 공개·별 0·다음, 되돌리기로 별·목표 복구, '다 같이' 모드 무점수 진행. Expected: 모두 정상.
- [ ] **Step 4: Commit** — `feat(surprise): 설정·모둠 판정·반 목표`

---

### Task 7: 교사 정답창 `answer.html` + 라이브 채널

**Files:**
- Create: `classroom/surprise/answer.html`, `classroom/surprise/js/answer.js`
- Modify: `classroom/surprise/js/app.js`(칠판 → 라이브 송신 `liveSend`)
- Reference: `classroom/photo/answer.html`, `classroom/photo/js/answer.js`

**Interfaces:**
- Consumes: `LIVE_CHANNEL='jjam-surprise:live'`, `loadItems`, `roster.numberItems`, `credit.creditLine`.
- Produces: 칠판(app.js)이 문항 진입/단계 변화 시 `channel.postMessage({kind:'item', id, no, stage, step})` 송신; `answer.js`는 이를 받아 상단에 현재 정답(+이것도 정답)·주제·No.·공개 단계를 표시, 아래엔 전체 명단(필터·CSV·인쇄). `hello` 왕복 포함.

- [ ] **Step 1: 포팅** — `photo/answer.html`·`answer.js`를 복사해 채널 상수·제목만 바꾸고, 라이브 칸에 "공개 단계(step/total)"를 한 줄 추가. 칠판 쪽 `app.js`에 `liveSend()`를 화면 전환·단계 변화에 연결.
- [ ] **Step 2: 수동 검증(+Review Focus 5)** — 크롬에서 칠판과 `answer.html`을 두 창으로 열어 동기화 확인. 그다음 BroadcastChannel 미지원을 흉내(개발자도구에서 비활성) → 정답창이 멈추지 않고 "명단 인쇄" 안내로 퇴화하는지. Expected: 동기화 정상, 미지원 시 안내.
- [ ] **Step 3: Commit** — `feat(surprise): 교사 정답창 2화면 + 라이브 채널`

---

### Task 8: 앱 PWA(오프라인 캐시) — 로컬 범위

**Files:**
- Create: `classroom/surprise/sw.js`, `classroom/surprise/tests/sw.test.mjs`; index.html 에 서비스워커 등록 코드
- Reference: `classroom/photo/sw.js`, `classroom/photo/scripts/sw.test.mjs`

**Interfaces:**
- Produces: 서비스워커가 앱 쉘 precache + `../photo/assets/...` 사진을 조회 시 캐시. 캐시 접두어 `jjam-surprise-`(기존과 비충돌), activate 는 **자기 접두어만** 지운다.

- [ ] **Step 1: 실패 테스트** — `sw.test.mjs`: `node:vm`으로 activate 를 돌려 "자기 접두어가 아닌 캐시는 지우지 않는다" 확인(사진 `sw.test.mjs` 본뜸).
- [ ] **Step 2: 실패 확인** — Run: `node --test tests/sw.test.mjs` Expected: FAIL.
- [ ] **Step 3: `sw.js` 구현** — 앱 쉘 precache + 런타임 이미지 캐시, activate 는 `k.startsWith('jjam-surprise-') && k !== <현재>` 만 삭제. index.html 에서 등록.
- [ ] **Step 4: 통과 + 오프라인 수동 검증** — `node --test tests/sw.test.mjs` PASS; http-server 로 한 판 돌린 뒤 오프라인에서 방금 사진이 캐시로 뜨는지.
- [ ] **Step 5: Commit** — `feat(surprise): 오프라인 캐시(자기 접두어만 정리)`

---

## (별도 단계) 발행·모아보기·명부 연결 — 이 빌드 범위 밖
CLAUDE.md ⛔ 배포 규칙을 따르는 **별도 승인 단계**다. 이 빌드에서는 하지 않는다.
- `home/` 모아보기 카드(= 짬짬이.com 라이브 배포), `scripts/sites.mjs` 명부 한 줄 + `check-sites.mjs` 자리 채우기
- 발행 저장소 `jjam-surprise` 생성(Pages=GitHub Actions + `publish.yml`), `PUBLISH_TOKEN` 권한 추가
- 루트 CI `surprise.yml`(경로 필터), `publish-keepalive`·`verify-publish`·발행 신호 목록에 추가
- 공용 파일(`jjam-switcher.js`·폰트)을 `sync-shared` 대상에 등록, 바로가기·공유 카드(`gen-og`)
- dictation/photo 선례처럼 **단계적 발행**. main 머지·push 는 사용자 승인 후.

---

## Self-Review 결과
- **Spec coverage:** 공개연출(블러·타일, Task3·4)·콘텐츠 재사용(Task2)·자유경쟁 가변별(Task5·6)·다같이 모드(Task6)·2화면 정답창(Task7)·오프라인 PWA(Task8) 모두 과제에 매핑됨. 발행·모아보기·명부 연결은 이 빌드 밖(별도 단계).
- **Review Focus:** 5개 모두 소유 과제에 테스트/검증 스텝으로 연결됨(1→T4, 2→T3, 3→T6, 4→T5, 5→T7).
- **Type/이름 일관성:** `coveredRatio`(T3) → `starsForCover`(T5) → 판정바(T6)로 연결, `LIVE_CHANNEL`(T2) → answer(T7) 일치.
- **Proportion:** 신규 로직(reveal·score)만 코드/테스트 명시, 나머지는 `photo` 미러링 참조로 둠 — 계획이 코드 전사로 비대해지지 않음.
- **미확정(빌더 재량):** 블러 단계수·타일 격자 크기·타이밍·CSS, sw 런타임 캐시 범위(앱 쉘 + 조회한 사진).
