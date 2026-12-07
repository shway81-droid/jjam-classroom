# 열려라 사진 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 깜짝사진을 '열려라 사진'으로 이름을 바꾸고, 입구를 칠판 밖 안내 띠 줄 오른쪽 카드로 옮기고, 타일을 색종이로 칠한다.

**Architecture:** 정적 파일만 고친다(빌드 없음). 입구는 `photo/index.html` 에 정적 마크업, 스타일은 `photo/css/style.css`. 타일 색은 `photo/surprise/css/app.css` 의 `nth-child` 로만(`overlay.js` 는 칸 순서를 바꾸지 않으므로 색이 칸에 고정된다).

**Tech Stack:** Vanilla HTML/CSS/JS, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-07-jjam-open-photo-design.md`

## Global Constraints
- 주소·폴더 `surprise/`, 저장 이름 `jjam-surprise:`, 채널 `jjam-surprise:live` 는 바꾸지 않는다.
- 새 파일을 만들지 않으면 `sw.js` `ASSETS` 는 그대로다(만들면 더한다 — `sw.test.mjs`).
- `photo/shared/*`·`assets/fonts/*` 는 생성물 — 손대지 않는다. 줄바꿈 LF.
- 1280×720 에서 홈의 칠판 아래 끝이 화면 안(≤720)이어야 한다.

## Review Focus
- 좁은 화면(≤1000px)에서 입구 카드가 안내 띠 아래로 내려가고 가로 스크롤이 생기지 않는다.
- `photos.json` 을 못 불러온 홈에서도 입구가 보인다(정적 마크업).
- 화면에 보이는 글자에 '깜짝사진'이 남지 않는다(머리글·탭 제목·정답 창·준비 화면·og).
- 타일 24칸이 이웃끼리 같은 색이 아니다(7색 순환 × 6열 → 위·아래·좌·우 다름).

---

### Task 1: 입구를 칠판 밖으로

**Files:** Modify `photo/index.html`, `photo/js/app.js:127-153`, `photo/css/style.css:158-177,239-242`; Test `photo/scripts/entry.test.mjs`(새)

- [ ] 시험 먼저: `entry.test.mjs` — ① `index.html` 의 `#screen-home` 안, `#home-groups` 밖에 `href="surprise/"` 링크가 있고 글자에 '열려라 사진'이 있다 ② `js/app.js` 에 `surpriseCard`·`'surprise/'` 가 없다. 돌려서 실패 확인.
- [ ] `index.html`: `.cta-strip` 을 `.home-top` 줄로 감싸고 오른쪽에 `<a class="open-entry" href="surprise/">` (그림 `surprise/favicon.svg`, '또 다른 놀이' · '열려라 사진' · '시작 ▶').
- [ ] `app.js`: `surpriseCard()` 와 부르는 줄을 지운다. `style.css`: `grid-auto-flow: row dense`·`[data-group="more"]` 규칙을 지우고 `.home-top`·`.open-entry` 를 더한다(1000px 이하 세로).
- [ ] `cd photo && npm test` 통과.

### Task 2: 이름과 타일

**Files:** Modify `photo/surprise/index.html`, `answer.html`, `favicon.svg`(aria-label), `css/app.css`(타일·머리 주석); Test `photo/surprise/tests/paths.test.mjs` 옆 `name.test.mjs`(새)

- [ ] 시험 먼저: `name.test.mjs` — `index.html`·`answer.html`·`favicon.svg` 에 '깜짝사진'이 없고, `index.html` 의 `<title>`·`.brand-name`·`.setup-title` 과 `answer.html` 의 `<title>` 에 '열려라 사진'이 있다. 실패 확인.
- [ ] 글자를 바꾼다. 부제는 '조금씩 열고 외치기'(블러 방식에는 칸이 없어 '한 칸씩'에서 바꿈).
- [ ] `.tile` 배경을 7색 `nth-child(7n+k)` 로, `::after` 흰 '?', 얇은 흰 테두리.
- [ ] `npm test` 통과.

### Task 3: 문서
- [ ] `photo/CLAUDE.md`(입구·이름), 루트 `CLAUDE.md` 폴더 줄, 앞 설계 문서에 이름이 바뀌었다는 한 줄. 사진 폴더 주석의 '깜짝사진'도 '열려라 사진'으로.
- [ ] 루트 `node scripts/sync-shared.mjs --check && node scripts/check-sites.mjs && node scripts/gen-og.mjs --check`.
- [ ] 로컬 브라우저 1280×720·820×1000: 홈(입구·칠판 끝), 열려라 사진(타일·머리글), 정답 창.
