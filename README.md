# 짬짬이 교실

수업 자투리 시간(1~5분)에 전자칠판으로 바로 쓰는 초등 수업 도구 모음입니다.
설치도 로그인도 없이 브라우저에서 열고, 인터넷이 끊겨도 동작합니다.

**완성된 여섯 개를 이 저장소 하나에 모았습니다.** 그 전에는 저장소가 다섯으로
갈라져 있어서, 공통 파일 한 줄을 고치려면 PR 을 다섯 번 머지해야 했습니다.

| 폴더 | 이름 | 하는 일 | 바로 하기 |
|---|---|---|---|
| `game/` | 짬짬이 게임 | 미니게임 105종 | https://shway81-droid.github.io/jjam/ |
| `quiz/` | 짬짬이 퀴즈 | 문답형 게임만 모은 자매 버전 | https://shway81-droid.github.io/jjam-quiz/ |
| `video/` | 짬짬이 영상 | 짧은 교육 영상 고르기 | https://shway81-droid.github.io/jjam-video/ |
| `story/` | 짬짬이 이야기 | 생각하고 말하기 (3~7분) | https://shway81-droid.github.io/jjam-story/ |
| `word/` | 짬짬이 낱말 | 반 전체가 입으로 외치는 말놀이 | https://shway81-droid.github.io/jjam-word/ |
| `1min/` | 짬짬이 1분사회 | 교과서 차시를 1분 영상으로 | https://shway81-droid.github.io/jjam-1min/ |

작업 중이라 여기 없는 것 — 짬짬이 쉼(`jjam-rest`) · 스트레칭(`jjam-stretch`) ·
그리기(`jjam-draw`). 완성되면 이 저장소로 들어옵니다.

## 실행

빌드 단계가 없습니다. 폴더에서 정적 서버를 띄우면 그게 전부입니다.

```bash
cd game        # 또는 quiz / video / story / word / 1min
python -m http.server 8000
```

## 검증

사이트마다 검증 명령이 다릅니다. 저장소가 갈라져 있던 시절의 관례를 그대로
가져왔고, 통일하지 않았습니다 — 통일한다며 손대면 지금 도는 검증이 깨집니다.

```bash
cd game  && npm test    # 파생 메타 동기화 + 폰트 커버리지 + 게임 105종 정적 검증
cd quiz  && npm test
cd word  && npm test    # node --test + 데이터 검증 + 폰트 커버리지
cd video && node scripts/validate-data.mjs && node scripts/gen-data.mjs --check && node scripts/check-font-coverage.mjs
cd story && node scripts/validate-data.mjs && node scripts/check-font-coverage.mjs
```

CI 도 같은 명령을 돌립니다. `.github/workflows/` 에 사이트별로 한 벌씩 있고
**경로 필터**가 걸려 있어, 바뀐 폴더의 검증만 돕니다. 필터가 없으면 낱말 문항
하나를 고쳐도 게임 105종 검증이 따라 돕니다.

### 게임·퀴즈는 실제로 켜서도 확인합니다

위 명령은 "파일이 제대로 생겼나"만 봅니다. 게임이 **실제로 돌아가는지**는 따로
확인합니다 — 크로미움으로 띄워 인트로 → PLAY → 라운드 → 결과화면까지 자동
플레이하고 콘솔 에러가 0인지 봅니다.

```bash
cd game                                   # 또는 quiz
npm run verify:browser -- again-tap       # 게임 하나
npm run verify:browser -- --all           # 105종 전부 (십수 분)
```

CI(`게임 브라우저 실동작 검증`·`퀴즈 브라우저 실동작 검증`)가 같은 것을 돕니다.
PR 에서는 **그 PR 이 건드린 게임만**, main 푸시와 매주 월요일에는 전체를 돕니다.
`shared/style.css`·`shared/engine.js` 를 건드리면 전 게임이 로드하는 파일이므로
전체를 돕니다.

## 공통 파일은 `game/` 에서만 고칩니다

헤더의 자매 사이트 바로가기(`shared/jjam-switcher.js`)와 웹폰트는 여섯 폴더에서
같아야 합니다. **`game/` 이 상류**이고, 나머지 다섯은 아래 명령으로 따라옵니다.

```bash
node scripts/sync-shared.mjs           # game/ 내용으로 맞추기
node scripts/sync-shared.mjs --check   # 어긋난 곳 확인 (CI 게이트와 같은 명령)
```

`quiz/`·`video/`·`story/`·`word/`·`1min/` 안의 그 파일들은 생성물입니다. 손으로 고치면
CI 가 막습니다.

## 배포는 아직 기존 저장소에서 합니다

위 표의 주소는 **지금도 기존 저장소 여섯 곳이 서비스하고 있습니다.**
GitHub Pages 의 주소가 저장소 이름에서 나오기 때문입니다 —
`github.io/jjam-quiz/` 의 `jjam-quiz` 가 곧 저장소 이름입니다. 여기서 발행하면
주소가 `github.io/jjam-classroom/quiz/` 로 바뀌고, 선생님들이 즐겨찾기에 넣어 둔
주소가 전부 깨집니다.

그래서 이 저장소는 **소스**만 맡고, 발행은 기존 여섯 곳이 그대로 맡습니다.
기존 저장소에서는 고치지 마세요 — 발행이 이곳 내용으로 덮어씁니다.

**반영은 자동입니다.** 사이트 폴더를 고쳐 `main` 에 머지하면 `발행 신호 보내기`
워크플로가 바뀐 폴더의 저장소에만 신호를 보내고, 몇 분 안에 사이트에 나옵니다.
신호가 막히더라도 각 저장소의 **하루 한 번 크론(KST 새벽 4시대)** 이 안전망으로
남아 있어 사이트가 오래 묵지 않습니다.

## 각 사이트 문서

폴더마다 원래의 `README.md` 가 그대로 있습니다. 게임과 낱말은 `CLAUDE.md` 도
따로 있고, 그 안의 규칙이 우선입니다.

- `game/README.md` · `game/CLAUDE.md`
- `quiz/README.md`
- `video/README.md`
- `story/README.md` · `story/짬짬이_이야기_PRD.md`
- `word/README.md` · `word/CLAUDE.md` · `word/짬짬이_낱말_PRD.md`

## 1분 소개 영상

여덟 사이트를 한 번에 보여 주는 소개 영상의 원본이 `intro/` 에 있습니다(Remotion).
**이 폴더만 사이트가 아닙니다** — 발행 워크플로의 경로 필터에 없어서, 고쳐도 어떤
사이트도 다시 발행되지 않습니다.

```bash
cd intro && npm install && npm run prep && npm run render
```

화면은 그리지 않고 저장소를 띄워 **진짜 사이트를 찍고**, 이름·한 줄 소개·개수는
모아보기와 `scripts/sync-counts.mjs` 에서 가져옵니다.
짧은 사용법은 `intro/README.md`, 만들어지는 과정 전체는
`intro/docs/소개영상_만드는_법.md` 에 있습니다.

같은 폴더에 **사이트별 1분 사용법 영상 8편**(`intro/guides/`)도 있습니다. 처음 온 선생님이
영상만 보고 그 사이트를 바로 쓰도록, 실제 화면에서 누를 곳을 짚어 가며 보여 줍니다.
만드는 법은 `intro/README.md` 의 "사이트별 1분 사용법 영상" 절에 있습니다.
