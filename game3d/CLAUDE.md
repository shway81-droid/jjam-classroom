# 짬짬이 게임(3D) — 작업 규칙

2026-12-24 에 만들었다. `game/` 의 게임 몇 종을 골라 3D로 옮긴 자매 사이트다. **2026-12-24 부터 발행한다** — 발행 저장소 `shway81-droid/jjam-game3d`(Pages = GitHub Actions). 이 폴더가 바뀐 채 main 에 머지되면 몇 분 안에 다시 발행된다 — **이 폴더의 커밋 하나가 곧 배포다.** `publish.yml` 은 정해진 파일·폴더(`index.html`·`sw.js`·`favicon.svg`·`manifest.json`·`og-image.png`·`assets`·`games`·`shared`)만 올린다.

- **규칙과 점수는 `games/<게임>/game.js`, 그림은 `view3d.js`.** `game.js` 는 `if (window.game3D) window.game3D.xxx(…)` 로 알려 주기만 한다.
  2D 화면도 그대로 그리고 `body.k3d` 일 때 CSS 로 숨긴다 — 3D가 안 열리면 2D로 논다. 규칙을 `view3d.js` 에 넣지 않는다.
- 공통 3D 부품은 `assets/3d/kit.js`·`kit.css`(칸 나누기, 카메라 맞추기, 입력, 색종이). `three.bundle.js` 는 three.js 에서 쓰는 것만 묶은 파일이다.
  처음에 만든 빙판길(`ice-slide`)은 kit 없이 따로 짰다.
- 문제를 함께 보고 답하는 게임(맞춤법 달리기·주사위 합·똑같이 나누기·십 묶음 세기)은 짬짬이 퀴즈(3D) `quiz3d/` 로 옮겼다(사용자 결정). 여기에는 넣지 않는다. **답이 드러나는 움직임은 답이 정해진 뒤에만** 보여 준다.
- `game/` 의 같은 게임을 고쳤으면 여기 `game.js` 도 같이 고친다 — 두 벌이다. 단 3D 연결 줄은 지키고, 파일째 덮어쓰지 않는다.
- 함께 굴려라·색 구슬 정렬은 3D로 만들었다가 2D가 나아서 뺐고, 사다리 타기도 뺐다(사용자 결정).
- 게임을 더하면 `sw.js` 의 `EXTRA_FILES`(카드 그림 `assets/thumbs/<게임>.jpg` 와 그 게임만 쓰는 파일)에도 더하고, 첫 화면의 개수를 고친다.
- `shared/style.css`·`shared/engine.js` 는 `game/` 에서 가져온 것이다. 메타데이터는 `game.json` 이 원본 → `npm run gen`.
- 공유 카드(`og-image.*`)는 루트 `scripts/gen-og.mjs` 가 `favicon.svg` 에서 만든다. 손으로 고치지 않는다.
- 검사: `npm test`. 화면은 직접 열어 끝까지 해 본다.
