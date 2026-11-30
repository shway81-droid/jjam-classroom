# 짬짬이 사진 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 사진을 보고 반 전체가 이름을 외치는 전자칠판 사이트 `photo/`(13주제 511장)를 만들어 `jjam-photo` 로 따로 발행한다(1단계).

**Architecture:** 짬짬이 낱말(`word/`)의 구조를 그대로 본뜬 빌드 없는 정적 SPA. 순수 모듈(`topics`·`pick`·`roster`·`choseong`)과 DOM 모듈(`app`·`answer`)을 나누고, 데이터는 `data/photos.json` 한 파일. 사진·데이터는 저장소 밖 작업 폴더(`name/spike/`)와 `word/`에서 가져오는 가져오기 스크립트로 한 번 만든다.

**Tech Stack:** Vanilla HTML/CSS/JS(ES modules), Node 22 `node --test`, Python 3 + Pillow(가져오기 스크립트 전용, CI 밖), GitHub Actions.

**Spec:** `photo/docs/superpowers/specs/2026-11-30-jjam-photo-design.md`

## Global Constraints

- 저장소 `jjam-classroom`, 폴더 `photo/`. 줄바꿈 LF. 브랜치 → PR → CI → squash 머지. `main` 에 바로 커밋하지 않는다.
- 외부 CDN·라이브러리·폰트·이미지 의존 금지. devDependencies 는 `word/` 와 같은 `playwright` 하나(아이콘 생성용)만.
- 공통 파일 5종(`shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/{PretendardVariable.subset.woff2,coverage.txt,LICENSE.txt}`)은 직접 만들거나 고치지 않는다 — 루트 `node scripts/sync-shared.mjs` 로 받는다.
- `game/` 의 공통 파일·폰트 서브셋은 이번 계획에서 고치지 않는다(고치면 여덟 사이트가 다시 발행된다). `꽈`·`쵸` 등 서브셋에 없는 글자는 폰트 검사 **경고**로 남긴다.
- 다른 사이트 폴더(`word/` 등)와 `home/` 은 읽기만 한다. 고치지 않는다.
- 문항당 선생님 조작 최대 3회(문제 → 힌트 → 정답). 자동 진행 없음.
- 문제 문구: 먹을거리·물건 `무엇일까요?`, 장소 `어디일까요?`, 사람 `누구일까요?`.
- 힌트 형식 `초성 · 설명` — 초성은 정답에서 기계적으로(겹자음 그대로), 설명 한 줄·외모 이야기 금지.
- 자유 라이선스 정규식(낱말 것에서 `.5` 판까지 넓힘 — 모은 사진에 CC BY 2.5·CC BY-SA 2.5 가 있다): `/^(CC0|Public domain|CC BY(-SA)? [1-4]\.[05]( [a-z]{2})?|KOGL Type 1)$/`. 과자·아이스크림 40장만 `license: "제조사 상품 이미지"` 예외.
- 정답 화면 출처 줄: 자유 사진 `사진: <author> · <license>`, 포장지 `사진: <제조사> 상품 이미지(이름을 가림)`.
- BroadcastChannel 이름 `jjam-photo:live`. localStorage 키 접두사 `jjam-photo:`.
- 서비스워커 network-first, 캐시 이름 `jjam-photo-v1`(발행 때 커밋 번호로 치환). 사진은 미리 받지 않는다.

## Review Focus

1. 사진을 못 불러올 때(오프라인·주소 오류) — 문제 화면이 빈 칸으로 멈추지 않고 힌트를 바로 연다(낱말과 같게). → Task 5 에 테스트.
2. 고른 주제·난이도에 문항이 0개 — 시작 버튼이 꺼지고 "문항이 없어요"가 보인다. → Task 4 `candidates` 테스트.
3. 과자·아이스크림의 원본(`reveal`)을 못 불러올 때 — 정답 단계에서 가린 사진을 그대로 두고 이름만 보여 준다. → Task 5.
4. 같은 문제 반복 — 최근 50개 안에서 다시 나오지 않고, 다 쓰면 처음부터 돈다. → Task 4 `pickNext` 테스트.
5. 1280×720 칠판에서 문제·힌트 단계가 스크롤 없이 한 화면에 든다(세로 사진 포함). → Task 5 수동 확인 항목.

---

## 파일 구조

```
photo/
  index.html            화면 4개(홈·설정·출제·끝) 섹션
  answer.html           선생님 실시간 정답 창
  css/style.css         --accent 한 곳, 낱말 style.css 에서 필요한 부분만
  css/answer.css
  js/topics.js          [순수] TOPICS·GROUPS·LEVELS·PROMPTS·LIVE_CHANNEL·SET_SIZE
  js/choseong.js        [순수] choseongOf(word)
  js/pick.js            [순수] candidates·pickNext (낱말 pick.js 를 주제 배열로)
  js/roster.js          [순수] numberItems·setsOf·nextInOrder
  js/credit.js          [순수] creditLine(photo)
  js/store.js, js/sound.js   낱말 것 복사(키 접두사만 바꿈)
  js/app.js             DOM — 출제
  js/answer.js          DOM — 정답 창
  data/photos.json
  data-src/objects.tsv  새 120문항의 id·topic·level·answer·also·hint(사람이 검토하는 원본)
  assets/photos/*.webp  새 120장(+ 포장지 원본 40장 `-reveal`)
  assets/people/*.webp  낱말에서 복사한 391장
  scripts/import_photos.py   작업 폴더 → assets/photos + objects 부분 생성(1회용, CI 밖)
  scripts/sync-people.mjs    word/data/words.json → photos.json 인물 391 (+ --check)
  scripts/validate-data.mjs
  scripts/*.test.mjs
  sw.js, manifest.json, favicon.svg, og-image.png, package.json, CLAUDE.md, README.md
.github/workflows/photo.yml
```

---

### Task 1: 뼈대와 CI

**Files:**
- Create: `photo/package.json`, `photo/index.html`(빈 화면 4개 섹션 + 헤더 `<script src="shared/jjam-switcher.js" data-site="photo">`), `photo/css/style.css`, `photo/favicon.svg`, `photo/manifest.json`, `photo/CLAUDE.md`, `.github/workflows/photo.yml`
- Modify: `scripts/sync-shared.mjs:34` — `TARGETS` 끝에 `'photo'`
- Modify: 루트 `CLAUDE.md` — 사이트 목록·검증 명령·CI 목록에 `photo/` 한 줄씩(발행 표는 Task 7)

**Interfaces:**
- Produces: `photo/` 에서 `npm test` = `node --test && node scripts/validate-data.mjs && node scripts/check-font-coverage.mjs`

- [ ] **Step 1:** `package.json` 은 `word/package.json` 을 본뜨되 `name: "jjam-photo"`, description `짬짬이 사진 — 사진을 보고 반 전체가 이름을 외치는 전자칠판 놀이`, `start` 포트 `8380`.
- [ ] **Step 2:** `scripts/sync-shared.mjs` 의 `TARGETS` 에 `'photo'` 를 더하고 루트에서 `node scripts/sync-shared.mjs` → 공통 파일 5종이 `photo/` 에 생긴다. 다른 폴더의 파일은 바뀌지 않아야 한다: `git status --short` 에 `photo/` 와 `scripts/sync-shared.mjs` 만.
- [ ] **Step 3:** `photo.yml` 은 `word.yml` 을 복사해 `word` → `photo`, 이름 `사진 검증`.
- [ ] **Step 4:** 임시 `scripts/validate-data.mjs`(파일 존재만 확인하고 통과)와 빈 `data/photos.json` `{"version":1,"items":[]}` 로 `cd photo && npm ci && npm test` 통과. 루트 `node scripts/sync-shared.mjs --check` 통과.
- [ ] **Step 5: Commit** — `feat(photo): 짬짬이 사진 뼈대와 검증 CI` (헤더 바로가기는 `data-site="photo"` 를 모르는 채로 둔다 — 2단계 일. Task 5 브라우저 확인에서 깨지지 않는지만 본다)

### Task 2: 순수 모듈 — 주제·초성·출처 줄

**Files:**
- Create: `photo/js/topics.js`, `photo/js/choseong.js`, `photo/js/credit.js`
- Test: `photo/scripts/topics.test.mjs`, `photo/scripts/choseong.test.mjs`, `photo/scripts/credit.test.mjs`

**Interfaces:**
- Produces:
  - `TOPICS: Array<{ key: string, label: string, group: 'food'|'place'|'thing'|'people', prefix: string }>` — 순서 고정:
    과자(`snack`)·아이스크림(`icecream`)·음식(`food`) / 국내 랜드마크(`korea`)·세계 랜드마크(`world`) / 악기(`instrument`) /
    가수·배우·예능인·운동선수·역사 인물·예술가·과학자(모두 group `people`, prefix `person`). `key` 는 `label` 과 같은 한글(데이터 `topic` 값).
  - `GROUPS = [{key:'food',label:'먹을거리'},{key:'place',label:'장소'},{key:'thing',label:'물건'},{key:'people',label:'사람'}]`
  - `PROMPTS = { food:'무엇일까요?', thing:'무엇일까요?', place:'어디일까요?', people:'누구일까요?' }`
  - `LEVELS = ['easy','normal','hard']`, `LEVEL_LABEL = {easy:'쉬움',normal:'보통',hard:'어려움'}`
  - `REVEAL_TOPICS = ['과자','아이스크림']`, `LIVE_CHANNEL = 'jjam-photo:live'`, `SET_SIZE = 10`, `ROUND_SIZES = [10, 20]`
  - `topicOf(label: string) → TOPICS 항목 | undefined`, `promptOf(label) → string`
  - `choseongOf(word: string) → string` — 한글 음절은 초성(겹자음 그대로), 그 밖의 글자(공백·숫자·영문)는 그대로. 낱말 `validate-data.mjs:130` 과 같은 규칙.
  - `creditLine(photo: {author, license}) → string` — 위 Global Constraints 의 두 꼴.

- [ ] **Step 1: 실패하는 테스트**

```js
// topics.test.mjs
assert.equal(TOPICS.length, 13);
assert.deepEqual(TOPICS.slice(0, 6).map(t => t.label), ['과자','아이스크림','음식','국내 랜드마크','세계 랜드마크','악기']);
assert.equal(promptOf('국내 랜드마크'), '어디일까요?');
assert.equal(promptOf('가수'), '누구일까요?');
assert.equal(promptOf('악기'), '무엇일까요?');
// choseong.test.mjs
assert.equal(choseongOf('토끼'), 'ㅌㄲ');
assert.equal(choseongOf('꿀꽈배기'), 'ㄲㄲㅂㄱ');
assert.equal(choseongOf('63빌딩'), '63ㅂㄷ');
assert.equal(choseongOf('세종대왕 동상'), 'ㅅㅈㄷㅇ ㄷㅅ');
// credit.test.mjs
assert.equal(creditLine({ author: 'Jane', license: 'CC BY-SA 4.0' }), '사진: Jane · CC BY-SA 4.0');
assert.equal(creditLine({ author: '빙그레', license: '제조사 상품 이미지' }), '사진: 빙그레 상품 이미지(이름을 가림)');
```

- [ ] **Step 2:** `cd photo && node --test` → FAIL(모듈 없음).
- [ ] **Step 3:** 세 모듈 구현.
- [ ] **Step 4:** `node --test` → PASS.
- [ ] **Step 5: Commit** — `feat(photo): 주제·초성·출처 줄 순수 모듈`

### Task 3: 사진과 데이터 가져오기 (사용자 검토 포함)

**Files:**
- Create: `photo/scripts/import_photos.py`, `photo/data-src/objects.tsv`, `photo/scripts/sync-people.mjs`, `photo/scripts/validate-data.mjs`(본 검증), `photo/scripts/validate.test.mjs`
- Create(생성물): `photo/assets/photos/*.webp`, `photo/assets/people/*.webp`, `photo/data/photos.json`

**Interfaces:**
- Consumes: `topics.js`(TOPICS·LEVELS·REVEAL_TOPICS), `choseong.js`
- Produces: `data/photos.json` = `{ version: 1, items: Item[] }`,
  `Item = { id, topic, level, answer, also: string[], hint, photo: { file, author, license, source, modified? }, reveal?: { file } }`.
  id 규칙: 새 문항 `<prefix>-NN`(예 `snack-01`, `korea-07`, 주제 안 순서), 인물은 낱말 id 그대로(`person-001`).
  배열 순서 = TOPICS 순서, 주제 안에서는 objects.tsv / words.json 순서 — 이것이 No. 순서다.

입력(저장소 밖, 절대 경로를 스크립트 인자로 받는다 — 경로를 코드에 박지 않는다):
- `name/spike/wiki/final.json`·`final/{cat}_{이름}.webp`(80장, cat ∈ korea·world·instrument·food)
- `name/spike/maker/out/{cat}_{이름}_가림.png`·`norm/{cat}_{이름}.png`·`출처.csv`(40장, cat ∈ snack·icecream)
- 제조사는 `출처.csv` 의 주소 도메인으로 정한다: `bing.co.kr`→빙그레, `ldcc.co.kr`→롯데웰푸드, `orionworld.com`→오리온,
  `nongshim.com`→농심, `ht.co.kr`→해태제과, `crown.co.kr`→크라운제과. 쿠팡 썸네일 3장은 이름으로: 초코파이·썬칩→오리온, 홈런볼→해태제과.

- [ ] **Step 1: objects.tsv 작성** — 열 `id	topic	level	answer	also	hint`, 120줄. `also` 는 `|` 로 구분(예 `숭례문` 의 also `남대문`, `남산서울타워` 의 also `남산타워|N서울타워`, `독도` also 없음).
  난이도: 아이들이 매일 보는 것 easy, 이름은 아는데 사진은 덜 익숙한 것 normal, 어려운 것 hard(예 앙코르와트·캐스터네츠·다보탑).
  힌트 설명은 이름을 쓰지 않고 한 줄(예 `ㄷㅂㅌ · 불국사에 있는 화려한 돌탑`, `ㅅㅇㄲ · 새우 맛이 나는 길쭉한 과자`).
- [ ] **Step 2: 사용자 검토 — 멈춤.** objects.tsv 를 주제별 표(이름·난이도·힌트)로 사용자님께 보여 드리고 고칠 곳을 받는다. 승인 전에는 다음 단계로 가지 않는다.
- [ ] **Step 3: 검증 테스트 먼저**(`validate.test.mjs`, validate-data 의 검사 함수를 export 해 픽스처로 시험):
  - 좋은 문항 1개 → 오류 0
  - `hint` 초성이 `choseongOf(answer)` 와 다름 → 오류
  - 자유 사진에 `license: '제조사 상품 이미지'` → 오류; 과자 문항에 같은 값 → 통과
  - 과자 문항에 `reveal` 없음 → 오류; 음식 문항에 `reveal` 있음 → 오류
  - 자유 사진 `source` 가 `https://commons.wikimedia.org/wiki/File:` 로 시작 안 함 → 오류; 포장지 `source` 는 `https://` 면 통과
  - `photo.file` 이 없는 파일 → 오류; `assets/` 아래 아무도 안 쓰는 파일 → 오류
  - id 중복·주제 값 오류·난이도 값 오류 → 오류
  - 주제별 문항 수가 목표와 다름 → 오류(목표: 새 6주제 각 20, 인물 7주제는 words.json 의 수와 같음)
- [ ] **Step 4:** `node --test` → 새 테스트 FAIL.
- [ ] **Step 5: validate-data.mjs 구현** — 위 검사 + 낱말의 금칙어 검사는 하지 않는다(사진 이름이라 대상 아님). 실행 시 `data/photos.json` 과 `assets/` 를 보고 오류가 있으면 exit 1.
- [ ] **Step 6: import_photos.py 구현·실행** — `python -I scripts/import_photos.py --wiki <wiki 폴더> --maker <maker 폴더>`:
  wiki webp 는 그대로 `assets/photos/<id>.webp` 로 복사, 가림 png → `<id>.webp`, 원본 png → `<id>-reveal.webp`(WebP quality 82);
  objects.tsv 와 합쳐 새 120문항을 `data/photos.json` 에 쓴다(인물 자리는 비워 둠). `author` 는 HTML 태그를 지우고 공백을 한 칸으로.
  부르즈 할리파·앙코르와트는 `modified: '잘라 냄'`, 포장지 40장은 `modified: '이름을 가림'`.
- [ ] **Step 7: sync-people.mjs 구현·실행** — `word/data/words.json` 의 `type: 'person'` 391개를 Item 꼴로 옮기고(`type`·`prompt`·`note` 는 버림) `word/assets/people/` 의 해당 파일을 `assets/people/` 로 복사, photos.json 의 인물 자리를 채운다. `--check` 는 쓰지 않고 다르면 exit 1.
- [ ] **Step 8:** `npm test` → PASS(폰트 검사는 경고만). `node scripts/sync-people.mjs --check` → 일치.
- [ ] **Step 9: Commit** — `feat(photo): 13주제 511장 사진과 데이터`(사진이 많으니 커밋 하나로)

### Task 4: 출제 규칙 — pick·roster

**Files:**
- Create: `photo/js/pick.js`, `photo/js/roster.js`
- Test: `photo/scripts/pick.test.mjs`, `photo/scripts/roster.test.mjs`

**Interfaces:**
- Produces:
  - `candidates(items, { topics: string[], level: 'all'|'easy'|'normal'|'hard' }) → Item[]` — 데이터 순서 유지.
  - `pickNext(pool, { recentIds, recentTopics, rng }) → { item, exhausted } | null` — 낱말 `word/js/pick.js` 와 같은 규칙(RECENT_LIMIT 50, 같은 주제 3연속 회피, 소진 시 처음부터).
  - `levelsWith(items, topics) → string[]` — 고른 주제에 문항이 있는 난이도만(설정 화면 버튼용).
  - `numberItems(items) → Map<id, number>` — 전체 데이터 순서로 1부터.
  - `setsOf(pool, numbers)`, `nextInOrder(pool, pos)` — 낱말 `roster.js` 와 같은 시그니처·규칙.

- [ ] **Step 1: 실패하는 테스트**

```js
const items = [ {id:'a',topic:'과자',level:'easy'}, {id:'b',topic:'과자',level:'hard'}, {id:'c',topic:'악기',level:'easy'} ];
assert.deepEqual(candidates(items, { topics: ['과자'], level: 'all' }).map(i => i.id), ['a','b']);
assert.deepEqual(candidates(items, { topics: ['과자','악기'], level: 'easy' }).map(i => i.id), ['a','c']);
assert.deepEqual(candidates(items, { topics: ['악기'], level: 'hard' }), []);           // Review Focus 2
assert.deepEqual(levelsWith(items, ['과자']), ['easy','hard']);
assert.equal(pickNext([items[0]], { recentIds: ['a'] }).exhausted, true);               // Review Focus 4
assert.equal(pickNext(items, { recentIds: ['a','b'] }).item.id, 'c');
assert.equal(numberItems(items).get('c'), 3);
assert.deepEqual(nextInOrder(items, 2), { item: items[0], pos: 0, wrapped: true });
```

- [ ] **Step 2:** `node --test` → FAIL.
- [ ] **Step 3:** 구현(낱말 두 파일을 출발점으로, `type` 대신 `topics` 배열).
- [ ] **Step 4:** `node --test` → PASS.
- [ ] **Step 5: Commit** — `feat(photo): 출제 규칙(후보·다음 문제·정답지 순서)`

### Task 5: 칠판 화면 — 홈·설정·출제·끝

**Files:**
- Create: `photo/js/app.js`, `photo/js/store.js`, `photo/js/sound.js`, `photo/assets/icons/*`(npm run icons), `photo/og-image.png`
- Modify: `photo/index.html`, `photo/css/style.css`

**Interfaces:**
- Consumes: Task 2·4 모듈, `data/photos.json`
- Produces: BroadcastChannel(`LIVE_CHANNEL`) 메시지 `{ kind:'item', id, no, stage:'question'|'hint'|'answer' }` / `{ kind:'idle' }`, `{kind:'hello'}` 를 받으면 지금 상태를 다시 보냄(낱말 `app.js:1179-1200` 과 같은 방식).
- `store.js`·`sound.js` 는 낱말 것을 복사하고 키 접두사만 `jjam-photo:` 로. store 키: `jjam-photo:recent`(최근 id·주제), `jjam-photo:muted`, `jjam-photo:setup`(마지막 설정).

- [ ] **Step 1: 홈** — GROUPS 순서로 묶음 제목, 그 아래 주제 카드(이름·장수). 카드를 누르면 그 주제 하나가 골라진 채 설정으로.
- [ ] **Step 2: 설정** — 주제 여러 개 토글(묶음 단위 '모두' 버튼 포함), 난이도(`전체` + `levelsWith` 결과만), 문항 수 10·20, 출제 순서(무작위·정답지 순서대로 — 정답지 순서면 `setsOf` 로 세트 고르기), [선생님 정답 창 열기](`answer.html` 새 창), [시작]. 후보 0개면 시작 버튼 끄고 `문항이 없어요` 표시.
- [ ] **Step 3: 출제** — 주제 띠(주제 · No.), 사진, 문제 문구(`promptOf`). H → 힌트, Space/Enter → 정답(이름 크게 + `also` 작게 + `creditLine`), → 다음, ← 이전, M 소리, Esc 홈. 사진 높이 단계별 38vh → 30vh → 22vh. 과자·아이스크림은 정답 단계에서 `reveal.file` 로 바꾼다.
- [ ] **Step 4: 실패 처리** — 문제 사진 `error` 이벤트 → 힌트 단계로 바로 넘어가고 사진 자리를 숨긴다(Review Focus 1). reveal 사진 `error` → 가린 사진을 그대로 둔다(Review Focus 3).
- [ ] **Step 5: 끝** — 문항 수를 다 풀면 `다 했어요` + [다시 하기] [주제 바꾸기].
- [ ] **Step 6: 브라우저 확인** — `npm start` 후 1280×720 과 1920×1080 에서: 각 묶음에서 한 문제씩 세 단계, 포장지 원본 전환, 세로 사진(에펠탑)이 문제·힌트 단계에서 스크롤 없이 한 화면(Review Focus 5), 개발자 도구에서 사진 요청을 막았을 때 힌트가 바로 열림, 콘솔 에러 0, 헤더 바로가기가 깨지지 않음.
- [ ] **Step 7:** `npm test` → PASS.
- [ ] **Step 8: Commit** — `feat(photo): 칠판 화면(홈·설정·출제·끝)`

### Task 6: 선생님 정답 창

**Files:**
- Create: `photo/answer.html`, `photo/js/answer.js`, `photo/css/answer.css`

**Interfaces:**
- Consumes: `LIVE_CHANNEL` 메시지(Task 5), `numberItems`, `creditLine`, `data/photos.json`

- [ ] **Step 1:** 맨 위 '지금 칠판 문제의 정답' — 사진(포장지는 원본)·정답·이것도 정답·주제·No.·단계. 열 때 `{kind:'hello'}` 를 보낸다. `idle` 이면 `문제를 기다리는 중`.
- [ ] **Step 2:** 아래 명단 — 주제 필터(전체 + 13주제, 개수), 표: No.·사진 작게·이름·이것도 정답·힌트 설명·난이도. [CSV](BOM, 파일 이름 `jjam-photo-list.csv`) [인쇄]. `<meta name="robots" content="noindex">`.
- [ ] **Step 3: 브라우저 확인** — 칠판 창에서 문제를 넘기면 정답 창이 1초 안에 바뀜, 정답 창을 문제 도중에 열어도 지금 문제가 뜸, CSV 를 엑셀에서 열어 한글이 안 깨짐.
- [ ] **Step 4: Commit** — `feat(photo): 선생님 실시간 정답 창`

### Task 7: 오프라인·문서·발행 연결

**Files:**
- Create: `photo/sw.js`, `photo/scripts/sw.test.mjs`, `photo/README.md`
- Modify: `photo/CLAUDE.md`, 루트 `CLAUDE.md`(발행 표에 `photo/` → `shway81-droid/jjam-photo` 한 줄, '여덟' → '아홉' 등 수 세는 문장은 이번에 바꾸지 않고 photo 줄에 '2026-12 합류, 바로가기·모아보기는 2단계'라고 적는다)
- Modify: `.github/workflows/publish-dispatch.yml`(paths·folders 목록·`repo_of` 에 `photo) echo "jjam-photo"`), `.github/workflows/publish-verify.yml`(같은 두 곳), `.github/workflows/publish-keepalive.yml`(REPOS 두 줄), `scripts/verify-publish.mjs`(SITES 에 `{ folder: 'photo', name: '사진', repo: 'jjam-photo' }`, 데이터 파일 목록에 `photo/data/photos.json`)

- [ ] **Step 1: sw.test 먼저** — `sw.js` 의 `ASSETS` 가 `js/` 의 모든 모듈·`index.html`·`answer.html`·`data/photos.json`·폰트를 포함하고 `assets/photos/`·`assets/people/` 는 포함하지 않음을 확인(낱말 `word/scripts/sw.test.mjs` 본뜨기). FAIL 확인.
- [ ] **Step 2:** `sw.js` — 낱말 sw.js 를 복사, `var CACHE = 'jjam-photo-v1';`, ASSETS 갱신. PASS 확인.
- [ ] **Step 3:** 발행 워크플로·스크립트 수정. `node scripts/verify-publish.mjs` 가 열 줄을 찍고 `photo` 줄이 `?`(아직 발행 전, 판정 불가)인지 확인.
- [ ] **Step 4: Commit** — `feat(photo): 오프라인 캐시와 발행 신호 연결`
- [ ] **Step 5: PR** — 브랜치 `feat/photo` 로 PR, CI(`사진 검증`·`공통 파일 일치 확인`) 통과 확인. **머지는 Step 6~8 뒤.**
- [ ] **Step 6: 발행 저장소 — 사용자 허락 후.** 사용자님께 "`shway81-droid/jjam-photo` 공개 저장소를 만들어도 될까요?"를 묻고, 허락하면 `gh repo create shway81-droid/jjam-photo --public`, `.github/workflows/publish.yml` 을 `jjam-word` 의 것에서 `word`→`photo`, `jjam-word`→`jjam-photo`, cron `'50 19 * * *'` 로 바꿔 커밋, Pages Source 를 GitHub Actions 로(`gh api -X POST repos/shway81-droid/jjam-photo/pages -f build_type=workflow`).
- [ ] **Step 7: 사용자 작업 — 멈춤.** `PUBLISH_TOKEN`(fine-grained PAT)의 저장소 목록에 `jjam-photo` 를 더해 달라고 부탁드리고 기다린다.
- [ ] **Step 8:** PR 머지 → `publish-dispatch` 가 `jjam-photo` 에만 신호를 보냈는지 Actions 기록으로 확인 → `node scripts/verify-publish.mjs --wait 900` 열 줄 모두 ✓, `photo` 줄의 커밋 번호가 main 과 같음 → `https://shway81-droid.github.io/jjam-photo/` 를 열어 Task 5 Step 6 의 확인을 실제 사이트에서 한 번 더.
- [ ] **Step 9:** 다른 여덟 사이트의 `sw.js` 커밋 번호가 머지 전과 같은지(다시 발행되지 않았는지) 확인하고 결과를 사용자님께 보고.

---

## 2단계(이 계획 밖)

`game/shared/jjam-switcher.js` 바로가기 추가 + 폰트 서브셋 재생성(꽈·쵸·힌트 글자) + `sync-shared` + `home/` 카드·`sync-counts.mjs`.
여덟 사이트가 다시 발행되므로 1단계 확인 뒤 별도 계획으로.
