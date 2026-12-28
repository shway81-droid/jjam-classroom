# 🧊 짬짬이 퀴즈(3D)

**전자칠판으로 즐기는 3D 퀴즈 18종.** 짬짬이 퀴즈(`quiz/`)에서 고른 문제를 입체로 바꾼 자매 사이트입니다.
문제와 정답은 `quiz/` 의 것을 그대로 쓰고, 원래 2D 사이트는 바꾸지 않습니다.
발행: 2026-12-25 부터 `shway81-droid/jjam-quiz3d` 저장소가 https://shway81-droid.github.io/jjam-quiz3d/ 로 올립니다(소스는 이 폴더).
아이콘은 짬짬이 퀴즈 아이콘에 3D 글자 판을 넣은 `favicon.svg` 하나가 원본입니다. 앱 아이콘은 `npm run gen:icons`, 공유 카드(`og-image.*`)는 루트 `scripts/gen-og.mjs` 가 여기서 만드니 손으로 고치지 않습니다.

## 지키는 것

- 규칙과 점수는 `games/<폴더>/game.js`, 3D 그리기는 `games/<폴더>/view3d.js` 가 맡습니다.
- 3D를 못 여는 기기에서는 2D 화면으로 끝까지 풀 수 있어야 합니다.
- 답을 알려 주는 움직임은 답이 정해진 **뒤에만** 나옵니다.
- 화면 글과 주석은 한국어, 단추는 아래쪽에 크게 둡니다.

## 구조

```
index.html               첫 화면
assets/3d/               three.bundle.js · kit.js · kit.css · props.glb (game3d/ 에서 복사, 머리말에 날짜)
shared/course-view3d.js  교과 퀴즈(course-*)의 도형 화면과 부품(각기둥·각뿔·전개도)
shared/sky-view3d.js     해·지구와 땅에서 본 하늘(계절의 변화)
shared/pick-quiz.js      '모두 고르면 답을 여는' 퀴즈의 규칙 — 게임은 문제와 그림만 넘김 (맞나 틀리나 · 구구단)
shared/friends3d.js      네 친구 캐릭터를 불러와 움직이게 함
assets/3d/runners/       네 친구 모델과 이용 허락 글
assets/thumbs/           첫 화면 카드 그림(npm run gen:thumbs 로 만듦)
sw.js                    캐시 접두어 jjam-quiz3d-
```

`shared/jjam-switcher.js`·`assets/fonts/`·`scripts/check-font-coverage.mjs` 는 `game/` 에서 받아 옵니다.
고치지 말고 저장소 루트에서 `node scripts/sync-shared.mjs` 를 돌리세요.

## `quiz/` 와 규칙이 다른 것

- **OX 퀴즈**: 먼저 맞힌 한 명이 아니라 맞힌 사람 모두 1점(틀리면 -1점, 0점 아래로는 안 감). 모두 고르거나 8초가 지나면 함께 판으로 뜁니다.
- **맞나 틀리나 · 구구단**: 먼저 맞힌 한 명이 아니라 맞힌 사람 모두 점수를 얻고, 혼자 할 때는 다른 퀴즈처럼 [🤖 혼자]로 컴퓨터와 겨룹니다(P2 자리, 로봇 세 단계). 모두 고르거나 시간(10초 · 12초)이 다 되면 한꺼번에 답이 열립니다. 고른 답은 그때까지 옆 사람에게 보이지 않습니다.
  - 맞나 틀리나: 답이 열리면 양팔저울이 식의 양쪽 수를 답니다(십 묶음 막대와 낱개, 빼기는 덜어 냄).
  - 구구단: 7 × 6을 맞히면 벽돌이 7개씩 6층 올라가고, 가장 높이 쌓은 사람이 이깁니다.
  - 2026-12-28 에 '두 문 가운데 하나로 달리기'에서 바꿨습니다. 다른 분의 달리기 게임과 너무 닮아서이니 **달리기로 되돌리지 마세요.**
- **겹쳐 보기 · 얼마일까 · 시계 읽기**: 규칙은 같고, 답이 정해진 뒤 판을 포개거나 돈을 세거나 시각을 읽어 주느라 다음 문제까지 조금 더 기다립니다.

## 검사

```bash
npm run gen      # 게임을 더하거나 뺀 뒤
npm run gen:thumbs  # 게임의 3D 모습을 바꾼 뒤 — 첫 화면 카드 그림 (playwright 필요, 화면이 있는 컴퓨터에서)
npm run gen:icons  # favicon.svg 를 바꾼 뒤 (playwright 필요)
npm test
```
