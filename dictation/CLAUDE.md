# 짬짬이 받아쓰기 (jjam-dictation)

1·2학년 교실에서 사이트가 **미리 녹음한 목소리**로 번호마다 낱말·문장을 불러 주고, 아이들이 종이에 받아쓴 뒤
다 쓰면 **정답을 한꺼번에 공개**해 스스로 채점하는 전자칠판용 "받아쓰기 시험 놀이". 정적 SPA. 사진(`photo/`)의 구조를 본떴다.
**공부가 초점이 되면 안 된다**(사용자, 2026-12-03) — 자투리 시간을 보내는 놀이이고 공부는 덤이다.
흐름은 `docs/superpowers/specs/2026-12-03-dictation-test-mode-design.md`.
설계는 `docs/superpowers/specs/2026-12-02-jjam-dictation-design.md`, 구현 계획은 `docs/superpowers/plans/2026-12-02-jjam-dictation.md`,
교과서 조사는 `docs/교과서_맞춤법_범위.md`.

**2026-12-03 부터 발행한다 — 1단계.** 주소 https://shway81-droid.github.io/jjam-dictation/ , 발행 저장소 `shway81-droid/jjam-dictation`
(Pages = GitHub Actions, `publish.yml` 이 이 폴더를 받아 검증(`npm test && validate-data --publish`) 뒤 배포).
발행 신호·발행 확인에 올렸다 — **그래서 이 폴더를 고친 PR 은 머지하는 순간 받아쓰기가 다시 발행된다.**
깨워 두기도 같은 날 넣었다(계획서 E3). 2단계(모아보기 카드·헤더 바로가기·공유 카드)는 2026-12-07 에 모두 걸었다.
공유 카드 그림(`og-image.svg`·`og-image.png`)은 루트 `scripts/gen-og.mjs` 의 생성물이다 — 손으로 고치지 않는다.

## 규칙

- 빌드 도구 없음. Vanilla HTML/CSS/JS(ES modules). 외부 CDN·라이브러리·폰트 의존 금지. `package.json` 에 dependencies 없음. 줄바꿈 LF.
- `npm test` 필수 통과 = `node --test` + `validate-data` + `check-font-coverage`. PR·main 푸시마다 루트 `.github/workflows/dictation.yml` 이 돈다.
- `shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/*` 다섯 파일은 **생성물이다. 손으로 고치지 마라.**
  루트에서 `node scripts/sync-shared.mjs` 로만 맞춘다. `game/` 의 공통 파일·폰트 서브셋도 고치지 않는다.
- 다른 사이트 폴더·`home/`·루트 `scripts/gen-og.mjs` 는 발행 등록 PR 전까지 고치지 않는다.
- localStorage 접두사 `jjam-dictation:`.
- 주제 키·이름·순서는 스펙 4절 표 그대로(`js/topics.js`). 화면에 학년·학기를 적지 않는다.
- **화면에는 주제(맞춤법 용어)를 띄우지 않는다 — 단계 5개만**(`LEVELS`, 주제를 묶은 것). 점수를 사이트에 남기지 않는다.
- 첫 화면(단계) → 문제(번호만, 글자 없음, [← 앞 번호]는 소리만) → 다 썼나요? → 정답 공개(한꺼번에 기본 / 하나씩).
- 판 크기 5·10(기본 10). 1·2단계는 절반(내림)이 낱말, 낱말 먼저. 3~5단계는 문장만.
  저절로 읽기: 번호가 뜨고 1초 뒤 보통, 문장은 이어서 1.5초 쉬고 천천히. 낱말에는 천천히가 없다.
- 정답 공개는 1280×720 에서 10줄이 스크롤 없이 한 화면(왼쪽 1~5, 오른쪽 6~10). 고친 뒤 이 크기에서 본다.
- **브라우저 기본 음성(speechSynthesis)을 어디에서도 쓰지 않는다.** 소리를 못 받으면 "소리를 불러오지 못했어요"와 [다시 시도]만.
- **아이들 화면에 `pron`(표준 발음)·틀린 표기를 띄우지 않는다.** 정답은 바른 표기만, `mark` 부분만 색으로.
- 문항 글을 고치면 그 문항의 소리를 맥에서 다시 만들고 다시 들어야 한다. 틀린 정답 제보는 먼저 `hidden: true` 로 내린다.

## 서비스워커

- 틀 캐시 `var CACHE = 'jjam-dictation-v1';`(발행 때 커밋 번호로 치환) — network-first. 소리 캐시 `var SOUNDS = 'jjam-dictation-sounds';` — `audio/` 아래 cache-first.
  소리 파일 이름에 소리 해시가 있어 cache-first 여도 옛 소리가 남지 않는다.
- 소리 캐시 이름을 `CACHE…`·`VERSION` 으로 시작하게 짓지 마라 — 발행 확인(`verify-publish.mjs`)이 첫 `CACHE|CACHE_NAME|VERSION = '…'` 를 발행 버전으로 읽는다.
- activate 는 `PREFIX = 'jjam-dictation-'` 로 시작하는 **자기 옛 캐시만** 지운다(SOUNDS 는 남긴다). 짬짬이 사이트들이 한 주소라 캐시 저장소를 함께 쓴다.
- 모듈을 더하면 `ASSETS` 에도 — `scripts/sw.test.mjs` 가 막는다. `audio/` 는 미리 받지 않는다(판을 시작할 때 그 판의 소리를 다 받았는지 확인한다).
- localhost 에서는 서비스워커를 등록하지 않는다(`?sw=1` 일 때만).

## 데이터

- `data/items.json` — 손으로 고치는 원본(id·topic·kind·text·pron·mark, 12번은 gloss, 선택 say·hidden). 한 번 정한 id 는 바꾸지 않는다.
- `data/pairs.json` — 12번 짝(두 낱말의 `pron` 이 같아야 함)과 낱말 문항에서 피할 같은 소리 묶음.
- `data/voice.json`·`audio/` — **생성물**(맥의 `scripts/voice/build.py`). 손으로 고치지 않는다.
- `data/voice-picks.json`(사람이 고른 take)·`data/listened.json`(듣기 점검 통과한 소리 해시) — 듣기 점검 화면이 고친다.
- 검증: `node scripts/validate-data.mjs`(발행 전에는 `--publish`). 주제별 검토 표: `node scripts/review-table.mjs` → `docs/문항_검토표.md`.

## 소리 (`scripts/voice/`, 파이썬)

- **소리는 집 맥에서만 만든다**(VoiceStudio, localhost:3900). 목소리·읽는 방식은 2026-12-02 견본을 듣고 정했다 — `scripts/voice/engine.py` 의 상수.
- 엔진은 VoxCPM2(Apache-2.0). **OmniVoice 를 쓰게 되면 비상업 라이선스다 — 광고·유료 기능 금지.** 견본 비교 말고는 쓰지 않는다.
- 크레딧은 `'AI 음성 — '` 으로 시작한다(`voice.json` 의 `credit`, 홈 [정보]에 보인다). VoiceStudio AudioSeal 워터마크는 켜 둔다.
- 파이썬 환경은 저장소 밖 — 이 맥은 `~/.venvs/jjam-dictation`(Homebrew `python3.12`). 시험: `cd scripts/voice && ~/.venvs/jjam-dictation/bin/python -m unittest`.
- 만들기 `build.py`(바뀐 것만, 문항마다 후보 4개 → `cand/`, 커밋 안 함) → 듣기 점검 `listen.py`(http://localhost:8792/, `.claude/launch.json` 의 `dictation-listen`).
  후보 하나 약 13초 — 전체 373소리 × 4 ≈ 5시간. 맥이 잠들지 않게 `caffeinate -i` 로 감싸고 덮개를 연 채 둔다.
  `build.py` 가 도는 동안 듣기 화면의 [이것으로](다시 굽기)는 누르지 않는다 — 둘이 `voice.json` 을 함께 쓴다. [통과]는 괜찮다.
- 후보 seed 는 `seed + k × 101` 로 정해져 있어 `--redo` 는 **같은 소리를 다시 낸다**. 후보가 다 떨어졌거나 별로면
  `build.py --more --only <id…>` — 앞 후보는 두고 다음 번호(다른 seed)로 4개를 더 만든다(듣기 점검을 통과한 소리는 그대로).
  그래도 거르기를 못 넘는 소리(한 음절 낱말처럼 받아쓰기 모델이 못 알아듣는 것)는 듣기 화면에 '만든 소리 없음'으로 뜨고,
  사람이 후보를 듣고 [이것으로] 고르면 거르기와 상관없이 그 후보로 굽는다.
- 2026-12-03 첫 전체 만들기에서 남은 8개는 이렇게 풀었다: 한 음절 낱말(닭·숲·앞·옷)과 쌓다는 후보를 **세 번 이어 붙여**
  받아쓰기 모델에 들려 '닭 닭 닭'·'숲, 숲, 숲'처럼 맞게 들린 후보를 `voice-picks.json` 에 적었다(쌓다는 'SATA' = [싸타]).
  한 번만 들려주면 짧은 소리는 '다'·'수'로 들린다. 맏이·샅샅이는 엔진이 [마시]·[셉셉이]로 읽어 `say`(마지·삳싸치)를 적었다.
- 워터마크(2026-12-02 확인): VoiceStudio `/watermark/status` 는 `invisible_enabled: true`, 엔진이 낸 원본은 탐지 1.0.
  그러나 1초 안팎의 소리에 앞뒤 무음 여백(0.25·0.35초)을 붙이고 MP3 로 바꾸면 `/watermark/detect` 가 찾지 못한다(0.4~0.6).
  여백을 줄이거나 엔진의 조용한 소리로 채워도 나아지지 않았다. 여백을 빼면 첫소리가 잘릴 위험이 커서 그대로 둔다 —
  AI 음성이라는 표시는 화면 [정보]의 크레딧이 맡는다.
