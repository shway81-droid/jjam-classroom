# 짬짬이 글쓰기 (jjam-writing)

주제를 **뽑기 기계**로 뽑고, **멈추면 글이 흐려지다 사라지는** 긴장감으로 끝까지 쓰게 하는 정적 사이트.
칠판에서는 다 같이 뽑아 공책에 쓰고(시계만), 학생 기기에서는 처음 화면의 [나만의 글쓰기]로 들어가 주제 목록을 보고 고르거나 칠판의 번호를 넣어 화면에 직접 쓴다.
요구사항은 [짬짬이_글쓰기_PRD.md](짬짬이_글쓰기_PRD.md), 설계는 `docs/superpowers/specs/2026-12-12-jjam-writing-design.md`,
구현 계획은 `docs/superpowers/plans/2026-12-12-jjam-writing.md`.

**2026-12-23 부터 발행한다** — 발행 저장소 `shway81-droid/jjam-writing`(Pages = GitHub Actions, `publish.yml` 이 `npm test`·`validate-data --publish` 뒤 `scripts/`·문서를 빼고 올린다).
`writing/` 이 바뀐 채 main 에 머지되면 몇 분 안에 다시 발행된다 — **이 폴더의 커밋 하나가 곧 배포다.**
모아보기 카드(개수는 `sync-counts.mjs` 가 `prompts.json` 에서 센다)와 공유 카드(`og-image.*`, `gen-og.mjs` 의 생성물)를 걸었다. 헤더 바로가기·깨워 두기도 걸었다(2026-12-23). 발행에 닿는 일은 루트 `CLAUDE.md` 의 ⛔ 배포 규칙을 따른다.

## 규칙

- 빌드 도구 없음. Vanilla HTML/CSS/JS(ES modules). 외부 CDN·라이브러리·폰트 의존 금지. `package.json` 에 dependencies 없음.
- `npm test` = `node --test`(시계·자르기·글자 수·주제 고르기·뽑기·저장·서비스 워커) + `validate-data` + `check-font-coverage`.
  발행 기준은 `node scripts/validate-data.mjs --publish`(서랍×학년 칸마다 6개 이상) — 168개(칸마다 8개)로 통과한다(2026-12-23).
- `shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/*` 다섯 파일은 **생성물이다. 손으로 고치지 마라.**
  루트에서 `node scripts/sync-shared.mjs` 로만 맞춘다.
- 다른 사이트 폴더·`home/`·발행 워크플로는 이 폴더 작업에서 함께 고치지 않는다.
- 캐시: `var CACHE = 'jjam-writing-v1';`, `var PREFIX = 'jjam-writing-';`. activate 는 `k.startsWith(PREFIX) && k !== CACHE` 만 지운다. 인터넷 먼저.
  `publish.yml` 은 정해진 파일·폴더만 올린다 — 맨 위에 새 파일을 두면 발행 저장소의 `cp` 줄에도 더한다. 파일을 더하면 `sw.js` 의 `ASSETS` 에도 더한다.
- 강조색 `--accent: #9A6A00`(호박색 — 흰 글자 대비 4.74:1. 처음 제안값 `#A8740A` 는 4.06:1 이라 바꿨다).
- 화면 기준 1280×720 에서 스크롤 없이 한 화면. 더 큰 화면은 `index.html` 머리의 스크립트가 `<html>` 에 `zoom` 을 건다(종이접기와 같은 방식).
  고친 뒤 1280×720·768×1024(학생 태블릿)·1920×1080 에서 본다.
- 화면 글자는 웹폰트 서브셋에 있는 글자만(주석 포함 — 검사가 `.html/.js/.json/.css` 를 다 본다). 이모지·상자 그리기 문자를 쓰지 않는다.
- **1분 맛보기(2026-12-29)** — 처음 화면의 넓은 단추. 학년·서랍 설정에서 주제를 하나 뽑아 카드 없이 바로 쓰기를 연다. 목표는 이번 글에만 1분(`TASTE_GOAL`)이고 저장된 설정(`GOALS` 3·5·10분)은 건드리지 않는다. 다 쓰면 [새 주제] 자리가 [1분 더 쓰기]가 된다. 이어 쓰는 반 소설은 하지 않기로 했다(사용자 결정).
- 개발 서버 `npm start`(포트 8799). localStorage 접두 `jjam-writing:`(settings·recent·drawer).

## 모듈 (`js/`) — 계산은 순수 함수, DOM 은 `app.js` 와 `claw.js` 의 그리기 쪽만

| 파일 | 하는 일 |
|---|---|
| `flow.js` | 멈춤 시계. `LEVELS`(새싹 8초+4초 · 보통 5초+3초 · 도전 3초+2초 = 멈춰도 되는 시간 + 흐려지는 시간). `step()` 이 `{phase, gauge, fade, cut}` 를 준다 — `cut` 은 한 번만. 편하게 쓰기(`gentle`)·화면이 가려진 동안에는 자르지 않는다. 목표에 닿으면 `SAFE`. |
| `cut.js` | 사라질 범위 `cutRange(text, 'word'\|'sentence'\|'all', {protectPrefix})`. 이어 쓰기의 첫 문장(`starter`)은 지우지 않는다. `pages()` 는 크게 보기용. |
| `count.js` | `chars()`(공백 빼고, 같은 글자 되풀이는 3자까지만), `classify()`(붙여넣기·무시·조합·쓰기). |
| `prompts.js` | 주제 고르기 — 학년·서랍·최근 30개 피하기·제철(`season`) 무게 3. `list()` 는 주제 고르기 화면의 한 칸(학년×서랍, 번호 차례). |
| `store.js` | 설정·최근 주제·내 글 서랍(수 제한 없음 — 2026-12-23 사용자 결정. `keep()` 이 false 면 기기에 못 남긴 것이라 화면이 알린다). localStorage 가 막히면 메모리로. |
| `claw.js` | 뽑기 기계 — 씨앗으로 캡슐 놓기·움직임 계획(순수) + SVG 그리기. 움직임 줄이기 설정이면 1초짜리로. |
| `sound.js` | WebAudio 로 만든 소리(파일 없음). |
| `app.js` | 화면 여덟(처음·뽑기·주제 고르기·주제 카드·다 같이 쓰기·쓰기·지켜 낸 글·내 글 서랍) + 크게 보기. 주제 카드의 [다 같이 쓰기]는 뽑기로 왔을 때만 나온다(주제 고르기는 혼자 쓰는 길). |

## 깨지기 쉬운 곳

- **쓰는 칸은 두 겹이다.** 글자가 투명한 `<textarea id="pad">` 와 같은 글을 그리는 `#mirror` 가 `.paper` 한 묶음의 CSS 를 함께 쓴다.
  흐려지는 부분만 `<span class="fading">` 으로 감싼다. **글꼴·줄 높이·안쪽 여백을 한쪽만 바꾸면 글자가 어긋난다** — `.paper` 에서만 고친다.
- **한글 입력기.** 시계는 `input` 사건으로만 깨운다(`compositionupdate` 는 쓰지 않는다). 글이 잘릴 때는 칸에서 손을 떼었다(`blur`) 자른 뒤 다시 잡는다 —
  조합 중이던 글자가 되살아나지 않게. **맥·크롬북·아이패드 실기기에서 직접 쳐 봐야 한다**(자동 검사로는 조합을 못 본다).
- 글자 수가 늘지 않는 입력(같은 글자 연타·공백)은 시계를 깨우지 않는다 — `ㅋㅋㅋㅋ` 로 버티지 못하게.
- 붙여넣기·끌어다 놓기는 막는다. 쓰는 중인 글은 저장하지 않는다(다 쓰고 [다 썼어요]를 눌러야 내 글 서랍에 남는다).
- 미리보기 창이 가려져 있으면 `requestAnimationFrame` 이 멈추고 시계도 쉰다(`visibilitychange` → `pause`). 브라우저로 확인할 때 창을 앞에 둔다.

## 주제 데이터 (`data/prompts.json`)

- 서랍 7개: 나의 하루 `day` · 상상 `imagine` · 만약에 `whatif` · 내 생각 `opinion` · 이어 쓰기 `next`(`starter`) · 낱말 섞기 `mix`(`words` 셋) · 오감 `senses`.
- **`no` 는 학생이 번호로 찾는 값이다. 한 번 내보낸 번호는 바꾸거나 다시 쓰지 않는다** — 빼는 주제는 `retired` 에 번호를 적는다.
- 지금 168개(서랍 7 × 학년 3 × 8, 번호 1~168). 1~42 로 말투를 사용자에게 확인받고 나머지를 같은 말투로 채웠다(2026-12-23).
- 쓰기 규칙: 초등 교과서 어휘, 슬픈 일을 캐묻지 않기, 가족·외모·성적은 묻지 않기(설계서 11절). `season` 은 그 달에 더 자주 나오게 할 뿐 다른 달에도 나온다.
