# 모아보기 받아쓰기 카드 + 추가 예정 세 칸 + 받아쓰기 1분 사용법 영상 — 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 짬짬이.com 첫 화면에 받아쓰기 카드(사용법 영상 단추 포함)와 '추가 예정' 세 칸을 더해 4×3 격자를 채운다.

**Architecture:** `home/index.html` 한 장에 카드·아이콘·추가 예정 칸·글귀를 더하고, 사이트 명부(`scripts/sites.mjs`)에
`switcher: false` 칸을 새로 둬서 바로가기(공통 파일)는 건드리지 않은 채 모아보기에만 건다. 사용법 영상은 기존 `intro/`
Remotion 틀에 받아쓰기 한 편을 더해 굽고, 사용자 OK 뒤 Aside CLI 로 유튜브에 올려 카드 단추에 건다.

**Tech Stack:** 정적 HTML/CSS, Node 스크립트(검사·개수), Remotion + Playwright(`intro/`), Aside CLI.

**Spec:** `docs/superpowers/specs/2026-12-07-home-dictation-card-design.md`

## Global Constraints

- 빌드 단계 없음, 외부 CDN 없음, 줄바꿈 LF.
- **건드리지 않는 곳**: `dictation/**`(고치면 받아쓰기가 다시 발행된다 — `dictation/CLAUDE.md` 포함), 다른 사이트 폴더,
  `game/shared/jjam-switcher.js` 와 sync-shared 생성물, 폰트 파일. `git diff --name-only main` 에 이들이 나오면 안 된다.
- `home/` 을 바꾼 커밋은 머지되는 순간 짬짬이.com 배포다 — 확인을 끝낸 뒤에만 머지한다.
- 새 화면 글자는 모두 웹폰트 서브셋에 있다(2026-12-07 확인). 글귀를 바꾸면 `node home/scripts/check-font-coverage.mjs` 로 다시 본다.
- 받아쓰기 색 `#0B7A75`(글자 `#FFFFFF`). 카드 글귀: 제목 `짬짬이 받아쓰기`, 한 줄 `듣고 쓰고, 정답 공개!`, 시간 `5~10분`, 개수 `낱말·문장 N`(데이터에서).
- 추가 예정 세 칸: `짬짬이 릴레이 그림` · `짬짬이 듣기` · `짬짬이 한국사` (이 순서), 알약 `추가 예정`. 다른 글귀는 없다.
- 영상 자막의 작은 줄은 존댓말. 유튜브 제목 `짬짬이 받아쓰기 | 듣고 쓰고, 정답 공개! · 낱말·문장 N (1분 사용법)`.

## Review Focus

1. 추가 예정 칸이 어떤 스크립트에도 '진짜 카드'로 잡히면 안 된다(check-sites·sync-counts·intro `sites.mjs`·CLAUDE.md 의 `grep -c 'class="card"'`) — `grep -c 'class="card"' home/index.html` 이 9 (Task 2).
2. 공유 그림을 다시 구울 때 다른 사이트의 `og-image.*` 가 바뀌면 그 사이트가 다시 발행된다 — 바뀐 파일은 `home/og-image.*` 뿐이어야 한다 (Task 2).
3. 받아쓰기에서 숨긴 문항(`hidden: true`)은 개수에서 빠져야 한다 — 숨긴 문항을 하나 넣은 사본으로 센다 (Task 1).
4. 1040px(2열)·375px(1열)·다크 모드에서 추가 예정 칸이 읽히고, 가로 넘침이 없어야 한다 (Task 2).
5. 추가 예정 칸은 링크·포커스가 없어야 하고, 머리띠 바로 가기 아이콘 아홉이 좁은 폭에서 줄바꿈돼도 깨지지 않아야 한다 (Task 2).

---

### Task 1: 받아쓰기 카드 + 명부·개수

**Files:**
- Modify: `home/index.html` — `<symbol id="i-dictation">`, dock 아홉 번째 링크, 그림책 카드 뒤 받아쓰기 카드
- Modify: `scripts/sites.mjs`, `scripts/check-sites.mjs`, `scripts/sync-counts.mjs`, `scripts/gen-og.mjs`(home footer 글자만),
  `.github/workflows/home.yml`, `scripts/verify-publish.mjs`

**Interfaces:**
- Produces: 카드 `div.card` > `a.card-link[href="https://shway81-droid.github.io/jjam-dictation/"]`, `span.amt[data-count="dictation"]`,
  `div.card-foot` (사용법 단추는 Task 5 에서). 명부 `switcher` 칸(받아쓰기만 `false`).

- [ ] **Step 1: 기준선** — `node scripts/check-sites.mjs` → `✅`, `node scripts/sync-counts.mjs --check` → `✅`.
- [ ] **Step 2: 카드만 먼저 넣는다.** `i-dictation` 은 `dictation/favicon.svg` 의 그림(타일·공책·연필·시계 배지)을 그대로 옮긴 `<symbol viewBox="0 0 100 100">`.
  dock 맨 끝에 `aria-label="짬짬이 받아쓰기"` 아이콘. 카드는 다른 카드와 같은 모양, `.go` 색 `#0B7A75`, 개수 칸 `<span class="amt" data-count="dictation">낱말·문장 235</span>`.
- [ ] **Step 3: RED** — `node scripts/check-sites.mjs`
  Expected: 실패, `home/index.html: 카드에 명부에 없는 jjam-dictation` 과 `카드의 개수 칸(data-count)에 명부에 없는 dictation`.
- [ ] **Step 4: 명부·검사·개수를 맞춘다.**
  - `sites.mjs`: 받아쓰기 `listed: true, switcher: false, og: false`. 머리말 필드 설명에 `switcher` — "false 면 모아보기에만 걸고 헤더 바로가기에는 아직 없다.
    바로가기는 공통 파일이라 바뀌면 모든 사이트가 다시 발행되므로 따로 넣는다. 넣으면 이 칸을 지운다." `listed` 설명은 "모아보기 카드(와 바로가기)".
  - `check-sites.mjs` 6절 바로가기 대조: `listed.filter((s) => s.switcher !== false)` 와 맞댄다.
  - `sync-counts.mjs`: `hidden: true` 를 빼고 세는 도우미(예: `shown(rel, key)`, 모양이 다르면 `rows` 처럼 멈춤)와
    `{ key: 'dictation', label: '낱말·문장', count: () => shown('dictation/data/items.json', 'items') }`.
  - `home.yml` pull_request·push 두 paths 와 `verify-publish.mjs` 모아보기 paths 에 `'dictation/data/items.json'`.
  - `gen-og.mjs` home `footer` 끝에 ` · 받아쓰기`.
- [ ] **Step 5: GREEN** — `node scripts/check-sites.mjs` → `✅`; `node scripts/sync-counts.mjs --check` → `✅ … (9곳)`
  (어긋나면 `node scripts/sync-counts.mjs` 로 맞추고 다시 본다).
- [ ] **Step 6: 숨긴 문항 확인(Review Focus 3)** — `items.json` 사본에 `hidden: true` 한 줄을 더해 `--target` 사본 HTML 로 돌려
  개수가 1 늘지 **않는지** 본다(저장소 파일은 건드리지 않는다, 사본은 스크래치에).
- [ ] **Step 7: Commit** — `feat(home): 모아보기에 받아쓰기 카드 — 명부에 switcher 칸`

### Task 2: 추가 예정 세 칸 + 글귀 + 공유 그림

**Files:**
- Modify: `home/index.html`(CSS·추가 예정 칸·meta), `home/og-image.svg`, `home/og-image.png`(생성물 — `gen-og.mjs` 로만)

- [ ] **Step 1: 추가 예정 칸** — 받아쓰기 카드 뒤에 세 개:
  `<div class="card soon"><span class="soon-tile" aria-hidden="true"></span><h3>짬짬이 릴레이 그림</h3><div class="time"><span class="min">추가 예정</span></div></div>` (듣기·한국사도 같은 꼴).
  CSS: `.card.soon` 바탕 투명·그림자 없음·`2px dashed var(--line)`·글자 `var(--ink-soft)`, hover 들뜸 없음; `.soon-tile` 72px 점선 둥근 네모;
  `.soon .min` 바탕 투명 + 점선. `@media (max-width:560px)` 에서 `.card.soon` 을 가로 한 줄(타일 40px, 패딩 줄임).
  CSS 머리 주석에 2026-12-07 줄(받아쓰기 + 추가 예정으로 4×3).
- [ ] **Step 2: 글귀** — `meta description`·JSON-LD `description`·`og:description` 의 목록에서 `그림책` 뒤에 `받아쓰기`.
  `og:title`·`og:image:alt`·`twitter:title` 의 `여덟 가지` → `아홉 가지`. `og:image`·`twitter:image` 의 `?v=4` → `?v=5`.
- [ ] **Step 3: 공유 그림** — `node scripts/gen-og.mjs` (크로미움은 `game/node_modules`). 그다음 `git status --short`:
  바뀐 것이 `home/og-image.*` 밖에도 있으면 그 파일들은 `git checkout -- <파일>` 로 되돌린다(Review Focus 2).
  `node scripts/gen-og.mjs --check` → 통과. PNG 를 열어 아래띠에 `받아쓰기` 가 한 줄로 들어갔는지 본다.
- [ ] **Step 4: 검사** — `grep -c 'class="card"' home/index.html` → `9`; `node scripts/check-sites.mjs` → `✅`;
  `cd home && node scripts/check-font-coverage.mjs` → 빠진 글자 없음.
- [ ] **Step 5: 브라우저** — `.claude/launch.json` 에 `home`(정적 서버, `--directory home`) 을 두고 띄운다.
  1280×800·1040×800·375×812·다크 모드: 셋째 줄 배치, 추가 예정 칸이 흐린 점선으로 읽히는지, 가로 넘침 없음
  (`document.documentElement.scrollWidth <= innerWidth`), 콘솔 오류 0, 받아쓰기 카드·dock 링크 주소, 추가 예정 칸에 `a`·`tabindex` 없음.
- [ ] **Step 6: Commit** — `feat(home): 추가 예정 세 칸(릴레이 그림·듣기·한국사) + 아홉 가지 글귀·공유 그림`

### Task 3: CLAUDE.md

**Files:** Modify: `CLAUDE.md`

- [ ] **Step 1:** 받아쓰기 머리 문단 — 모아보기 카드는 2026-12-07 에 걸었고 바로가기·공유 카드는 아직(`switcher: false`·`og: false`).
  6절 모아보기 확인 — `200` 과 `9`(받아쓰기 더해 아홉, 추가 예정 칸은 `card soon` 이라 세지 않음). '사이트를 더하거나 뺄 때'에 `switcher` 칸 한 줄.
- [ ] **Step 2:** `node scripts/check-sites.mjs` → `✅`. Commit — `docs: 모아보기 받아쓰기·추가 예정 칸 반영`

### Task 4: 받아쓰기 1분 사용법 영상

**Files:**
- Modify: `intro/scripts/sites.mjs`(모아보기 카드 8→9, 합계 9→10), `intro/src/sites.ts`(`LOOK.dictation = { color: "#0B7A75", on: "#FFFFFF", shot: "dictation" }`, 9→10),
  `intro/scripts/render-guides.mjs`(`ALL` 에 `dictation`), `intro/scripts/capture-guides.mjs`(`FLOWS.dictation`), `intro/src/guide/guides.ts`(`dictation`)
- Create: `intro/guides/jjam-dictation-guide.mp4`

**Interfaces:** Consumes Task 1 카드(이름·한 줄·시간·개수를 `npm run prep` 이 읽는다).

- [ ] **Step 1:** 숫자 두 곳·`LOOK`·`ALL` 을 고치고 `cd intro && npm run prep` → `sites.json` 에 `짬짬이 받아쓰기 — 듣고 쓰고, 정답 공개! (5~10분 · 낱말·문장 N)`.
- [ ] **Step 2: 찍는 순서** `FLOWS.dictation(g)`:
  `dictation/` 열기 → `home`(누를 곳 첫 단계 카드 `#level-grid .level-card`, 누름) → 소리를 다 받아 준비 화면이 뜰 때까지(최대 30초) →
  `ready`(누를 곳 `#btn-start`, 누름, 첫 소리까지 기다림) → `quiz`(누를 곳 `#btn-replay`) → `#btn-next` 를 다 썼나요 화면이 뜰 때까지 →
  `check`(누를 곳 `#btn-open`, 누름) → `reveal`(표시 `#reveal-list`). 꿀팁: 새 탭에서 첫 화면 [정답 공개]의 `하나씩` 을 눌러 둔 뒤
  `onebyone`(표시 `#opt-reveal`). 화면이 보이는지는 `g.must` 로 확인한다(섹션의 `hidden` 이 풀린 것).
- [ ] **Step 3:** `cd intro && node scripts/capture-guides.mjs dictation` → 여섯 장, `⚠` 없음. `public/guides/guides.json` 의 단추 글자를 본다.
- [ ] **Step 4: 자막** `GUIDES.dictation` — 다른 편과 같은 꼴:
  hook `["종이와 연필만 있으면", "목소리가 불러 주는 받아쓰기 놀이"]`;
  steps `home` 단계 고르기 / 쉬운 1단계부터 5단계까지 — 한 판 5·10문제,
  `ready` 종이 꺼내고 [시작하기] / 소리를 다 받은 뒤에 시작해요,
  `quiz` 번호 듣고 종이에 받아쓰기 / 글자는 안 보여요 — 못 들었으면 [다시 듣기]·키보드 R,
  `check` 다 썼으면 [정답 공개!] / 못 들은 번호는 앞 번호로 돌아가 다시 들어요,
  `reveal` 맞은 문제에 ○ / 틀린 것은 옆에 바르게 고쳐 써요 · 점수는 사이트에 남지 않아요;
  tips `onebyone` 정답 하나씩 공개 / 한 줄씩 열며 반 전체가 함께 맞춰 봐요.
  단추 글자에 키 안내(`Enter`·`R`)가 섞여 `{btn}` 이 지저분하면 단추 이름을 글자로 적는다.
- [ ] **Step 5:** `cd intro && node scripts/render-guides.mjs dictation` → `guides/jjam-dictation-guide.mp4`.
  길이 38~48초(ffprobe), 장면마다 한 장씩 뽑아 본다(자막 잘림·빈 화면·동그라미 자리). intro 에 타입 검사 스크립트가 있으면 돌린다.
- [ ] **Step 6: Commit** — `feat(intro): 짬짬이 받아쓰기 1분 사용법 영상`
- [ ] **Step 7: 멈춤** — 완성본을 사용자에게 보내고(SendUserFile) 올려도 되는지 묻는다. OK 전에는 Task 5 를 하지 않는다.

### Task 5: 유튜브에 올리고 링크 걸기 (사용자 OK 뒤)

**Files:** Modify: `home/index.html`(받아쓰기 `card-foot` 에 `a.guide`), `intro/README.md`(받아쓰기 줄)

- [ ] **Step 1:** aside-browser 스킬을 읽고 Aside CLI 로 사용자 브라우저의 YouTube Studio('딸깍쌤')에서 앞 편(사진 사용법)의
  공개 범위·설명·아동용 여부를 확인한다.
- [ ] **Step 2:** 같은 설정으로 `intro/guides/jjam-dictation-guide.mp4` 를 올린다. 제목은 Global Constraints 의 꼴(N 은 지금 개수).
  `https://www.youtube.com/oembed?url=<주소>&format=json` 의 `title` 로 올라간 것을 확인한다.
- [ ] **Step 3:** 받아쓰기 카드에 `<a class="guide" href="https://youtu.be/<id>" target="_blank" rel="noopener" style="--c:#0B7A75;--c-on:#FFFFFF" aria-label="짬짬이 받아쓰기 1분 사용법 영상 보기(유튜브, 새 창)">…1분 사용법</a>`
  (다른 카드와 같은 속). README 완성본 목록·표에 받아쓰기.
- [ ] **Step 4:** `node scripts/check-sites.mjs` → `✅`, 브라우저에서 단추가 다른 카드와 같은 자리·모양인지. Commit — `feat(home): 받아쓰기 1분 사용법 영상 링크`

### Task 6: 마무리 확인 → PR → 머지 → 발행 확인

- [ ] **Step 1:** `git diff --name-only main` 이 `home/ scripts/ intro/ docs/ CLAUDE.md .github/workflows/home.yml` 밖을 건드리지 않음.
  `node scripts/check-sites.mjs`·`sync-counts.mjs --check`·`gen-og.mjs --check`·`sync-shared.mjs --check` 모두 통과.
- [ ] **Step 2:** 새 리뷰어(가장 좋은 모델)가 브랜치 전체를 본다 — Review Focus 다섯 줄을 함께 준다.
- [ ] **Step 3:** PR(squash), CI 통과 확인 뒤 머지. `home.yml` 발행을 기다려
  `curl -s -o /dev/null -w '%{http_code}' https://xn--hu5b58ba.com/` → `200`, `curl -s https://xn--hu5b58ba.com/ | grep -c 'class="card"'` → `9`,
  받아쓰기·추가 예정·사용법 링크가 실제 화면에 뜨는지 브라우저로 본다. `node scripts/verify-publish.mjs --wait 900` → 열한 곳 최신.
