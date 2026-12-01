# 짬짬이 사진

> **사진 한 장으로 반 전체의 입을 연다. 교사는 딸깍 세 번이면 된다.**

전자칠판에 사진 하나를 화면 가득 띄우고, 반 전체가 **입으로** 이름을 외치는 놀이입니다.
설치·로그인 없음. 먹을거리·장소·물건·사람 13주제 629장.

문제 → 힌트(`초성 · 설명`) → 정답, 선생님 조작은 문항당 최대 3번입니다.
정답 화면에는 사진 출처가 함께 나옵니다.

## 개발

```
npm test      # node --test + 데이터 검증 + 폰트 커버리지
npm start     # http://localhost:8380
npm run icons # 아이콘 다시 만들기(playwright)
```

- 빌드 도구·외부 CDN 없음. 바닐라 HTML/CSS/JS(ES modules).
- 오프라인: `sw.js`(network-first). 사진은 미리 받지 않고 본 것만 캐시합니다.
- 공통 파일 5종(`shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/*`)은 루트에서 `node scripts/sync-shared.mjs` 로만 맞춥니다.
- 사진 출처·라이선스는 `data/photos.json` 에 사진마다 적혀 있습니다.

자매 사이트: 짬짬이 낱말(`word/`).
