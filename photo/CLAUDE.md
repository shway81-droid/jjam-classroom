# 짬짬이 사진 (jjam-photo)

사진을 보고 반 전체가 이름을 외치는 전자칠판용 놀이. 정적 SPA.
짬짬이 낱말(`word/`)의 자매 사이트이고, 구조를 그대로 본떴다.
설계는 `docs/superpowers/specs/2026-11-30-jjam-photo-design.md`, 구현 계획은 `docs/superpowers/plans/` 에 있다.

## 규칙

- 빌드 도구 없음. Vanilla HTML/CSS/JS(ES modules). 외부 이미지·폰트 CDN·JS 라이브러리 의존 금지(오프라인·저작권).
- `npm test` 필수 통과 = `node --test` + `validate-data` + `check-font-coverage`.
  PR·main 푸시마다 저장소 루트의 `.github/workflows/photo.yml` 이 같은 명령을 돈다.
- `shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/*` 다섯 파일은 **생성물이다. 손으로 고치지 마라.**
  루트에서 `node scripts/sync-shared.mjs` 로만 맞춘다.
- 다른 사이트 폴더(`word/`·`game/`·`home/` 등)는 고치지 않는다. 줄바꿈은 LF.
- 헤더 바로가기 자리는 `<div class="jjam-switch" data-site="photo">` 이다. 스위처가 `photo` 를 아직 모르는 것은 정상이다(2단계 작업).
- 오프라인: `sw.js` 는 network-first, 캐시 이름 `jjam-photo-v1`(발행 때 커밋 번호로 치환). `ASSETS` 에는 `js/` 모듈·페이지·스타일·`data/photos.json`·폰트만 넣는다. `assets/photos/`·`assets/people/` 는 너무 커서 미리 받지 않는다(본 것만 캐시). 모듈·스타일을 더하면 `ASSETS` 에도 더한다 — `scripts/sw.test.mjs` 가 막아 준다. activate 는 `jjam-photo-` 로 시작하는 자기 캐시만 지운다 — 짬짬이 사이트들이 모두 같은 주소(`shway81-droid.github.io`)의 폴더라 캐시 저장소를 함께 쓰기 때문이다(2026-12-02, 같은 테스트가 막아 준다).
- **열려라 사진 `surprise/`(2026-12-07, 첫 이름 깜짝사진)** — 같은 사진을 흐리게·색종이 조각으로 가렸다가 조금씩 공개하며 모둠이 먼저 맞히는 놀이.
  따로 된 사이트가 아니라 **이 사이트 안의 한 쪽**이다(주소 `…/jjam-photo/surprise/`).
  그래서 발행 저장소·명부(`scripts/sites.mjs`)·바로가기에 따로 없고, `photo/` 가 발행될 때 함께 나간다.
  - 들어가는 곳은 홈 **안내 띠 줄 오른쪽의 분홍 카드**다(`index.html` 의 `.open-entry`). 칠판에 주제 카드처럼 꽂았더니 다른 놀이로
    보이지 않아 칠판 밖으로 뺐다. 1280×720 에서 스크롤 없이 보이게 칠판 위에 두고, `photos.json` 을 못 불러와도 보이게 마크업에 적는다
    (`scripts/entry.test.mjs`). 칠판(`#home-groups`)에는 사진 놀이의 주제만 꽂는다.
  - 이름을 바꿀 때 주소·폴더(`surprise/`)·저장 이름·정답 창 채널은 그대로 두었다 — 화면에 안 보인다. 화면 글자는 `surprise/tests/name.test.mjs` 가 본다.
  - 가림 타일은 색종이(짬짬이 사이트 일곱 색, `surprise/css/app.css` 의 `.tile:nth-child(7n+k)`)다.
  - **과자·아이스크림은 열려라 사진에서만 뺀다**(상품 사진이라 이름을 흐리게 가려 두어 조금씩 공개하는 놀이에 맞지 않는다).
    `surprise/js/topics.js` 의 `LEFT_OUT` 이 주제를, `surprise/js/data.js` 의 `playableItems` 가 사진을 거른다 — 칠판과 정답 창이
    같은 목록이라 번호(No.)가 맞는다(549장·11주제). 짬짬이 사진은 그대로 13주제 629장이다.
  - 홈은 짬짬이 사진과 같은 칠판·폴라로이드다. 대표 사진 규칙은 `js/cover.js` 하나를 둘이 함께 쓴다(`scripts/cover.test.mjs`).
  - 사진의 모듈·데이터·폰트·바로가기·`manifest.json` 을 복제하지 않고 `../` 로 그대로 불러 쓴다(`../../js/…`, `../data/photos.json`, `PHOTO_BASE = '../'`).
    사진의 `js/topics.js`·`pick.js`·`roster.js`·`credit.js`·`sound.js` 를 고치면 열려라 사진도 함께 바뀐다.
  - 서비스 워커를 따로 두지 않는다 — `../sw.js` 를 등록하고, 열려라 사진의 쪽·모듈·스타일은 **이 `sw.js` 의 `ASSETS`** 에 있다.
    `surprise/` 에 모듈·스타일을 더하면 여기에도 더한다(`scripts/sw.test.mjs` 가 막아 준다).
  - 시험은 `surprise/tests/` — `node --test` 가 함께 찾아 돌린다. `paths.test.mjs` 가 `../` 주소가 실제 파일을 가리키는지 본다.
  - 정답 창 채널(`jjam-surprise:live`)과 저장 이름(`jjam-surprise:`)은 사진과 따로다.
  - 설계는 `docs/superpowers/specs/2026-12-07-jjam-surprise-design.md`, 이름·입구·타일을 바꾼 것은 `2026-12-07-jjam-open-photo-design.md`.
- 발행: 폴더 `photo/` → 저장소 `shway81-droid/jjam-photo`. 저장소는 사용자 허락 뒤에 만든다(`PUBLISH_TOKEN` 에도 더해야 한다). 그 전에는 `publish-dispatch` 신호가 실패해도 정상이다.
