# 짬짬이 듣기 (jjam-listen)

문장을 한 번 들려주고 아이들이 기억해서 받아 적는 전자칠판용 듣기 기억 게임. 정적 SPA. 받아쓰기(`dictation/`)의 구조를 본떴다.
설계는 `docs/superpowers/specs/2026-12-10-jjam-listen-design.md`, 구현 계획은 `docs/superpowers/plans/2026-12-10-jjam-listen.md`.

**아직 발행하지 않는다.** `scripts/sites.mjs` 의 `UPCOMING` 에 있다. 발행 신호·발행 확인·깨워 두기·바로가기·모아보기·공유 카드는 계획서 E 부분에서 건다.

## 규칙

- 빌드 도구 없음. Vanilla HTML/CSS/JS(ES modules). 외부 CDN·라이브러리·폰트 의존 금지. `package.json` 에 dependencies 없음. 줄바꿈 LF.
- `npm test` = `node --test` + `check-font-coverage`(데이터 검증 `validate-data` 는 B2 에서 더한다).
- `shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/*` 다섯 파일은 **생성물이다. 손으로 고치지 마라.**
  루트에서 `node scripts/sync-shared.mjs` 로만 맞춘다. `game/` 의 공통 파일·폰트 서브셋도 고치지 않는다.
- 다른 사이트 폴더(특히 `dictation/`)·`home/`·`scripts/gen-og.mjs`·발행 워크플로는 발행 등록(E) 전까지 고치지 않는다.
  받아쓰기 코드는 **복사해서** 고친다.
- localStorage 접두사 `jjam-listen:`. 틀 캐시 `var CACHE = 'jjam-listen-v1';`, 소리 캐시 `var SOUNDS = 'jjam-listen-sounds';`,
  `var PREFIX = 'jjam-listen-';`. activate 는 `k.startsWith(PREFIX) && k !== CACHE && k !== SOUNDS` 만 지운다.
- 게임 상수(`js/stages.js`): 15단계, 목숨 2, 다시 듣기 문장마다 1번, 순위판 10, 이름 6자, 정답 보임 2000ms, 선생님 단추 3000ms,
  재생 속도 `rate(stage) = round2(1 + 0.15 × (stage − 1) / 14)`(`preservesPitch = true`).
- 단계별 음절 수(공백·문장부호 제외, 양끝 포함) `js/stages.js` 의 `SYLLABLES`. 문장 `text` 에는 한글 음절·공백·`. , ? !` 만. 숫자는 `alt` 에만.
- 소리 파일 `audio/<id>-<소리 해시 10자>.mp3`, 글 해시 = `sha1(text + "\n" + (say ?? ""))` 앞 10자(받아쓰기와 같은 정의).
- **브라우저 기본 음성(speechSynthesis)을 어디에서도 쓰지 않는다.** 소리를 못 받으면 "소리를 불러오지 못했어요"와 [다시 시도]만.
- 크레딧은 `'AI 음성 — '` 으로 시작. 강조색 `--accent: #B5179E`(자매 사이트와 겹치지 않는다).
- 개발 서버 포트: 사이트 8796(`.claude/launch.json` 의 `listen`), 듣기 점검 8797(`listen-voice`).
- 화면 기준 1280×720 에서 스크롤 없이 한 화면. 고친 뒤 이 크기에서 본다.
