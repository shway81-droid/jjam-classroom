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
