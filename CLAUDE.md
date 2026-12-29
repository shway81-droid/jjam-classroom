# 짬짬이 교실 — 작업 규칙 (Claude용)

여덟 사이트를 한 저장소에 모은 곳이다. **폴더 하나가 사이트 하나다.**

```
game/   퀴즈 아닌 미니게임 105종      quiz/   문답형만 모은 자매 버전
video/  짧은 교육 영상                story/  생각하고 말하기
word/   입으로 외치는 말놀이          1min/   수업영상 — 차시 수업에 쓰는 영상 (옛 1분사회)
draw/   한 획씩 따라 그리기 (2026-10-01 합류)
home/   짬짬이 교실 모아보기 — 사이트들을 모은 첫 화면 (2026-10-01)
picturebook/ 짬짬이 그림책 — 옛이야기를 넘기며 읽어 주는 그림책 (2026-11-14 발행)
photo/  짬짬이 사진 — 사진을 보고 이름을 외치는 놀이 (2026-12-01 발행)
        └ surprise/  열려라 사진(첫 이름 깜짝사진) — 사진을 조금씩 공개하며 맞히는 놀이. 사이트가 아니라 사진 안의 한 쪽 (2026-12-07)
dictation/ 짬짬이 받아쓰기 — 미리 녹음한 소리로 받아쓰고 스스로 고치기 (2026-12-03 발행 1단계)
fold/   짬짬이 종이접기 — 접히는 모습을 한 번씩 보고 색종이를 따라 접기 (2026-12-12 발행 · 모아보기 카드·바로가기·공유 카드·깨워 두기 · fold/CLAUDE.md)
history/ 짬짬이 한국사 — 5-2 사회 한국사 주제로 번호 뽑힌 학생 2~4명이 겨루는 게임 셋(말판·방탈출·기차 경주) (2026-12-12 발행 · 모아보기 카드·바로가기·공유 카드·깨워 두기 · history/README.md)
memory/ 짬짬이 기억력 — 엉뚱한 문장을 딱 한 번 듣고 기억해서 화면 자판으로 쓰는 15단계 게임 (옛 이름 짬짬이 듣기, 2026-12-13 발행 · 모아보기 카드·공유 카드·바로가기·깨워 두기 · memory/CLAUDE.md)
writing/ 짬짬이 글쓰기 — 뽑기 기계로 주제를 뽑고, 멈추면 글이 흐려지다 사라지는 긴장감으로 쓰기 (2026-12-23 발행 · 모아보기 카드·공유 카드·바로가기·깨워 두기 · writing/CLAUDE.md)
game3d/ 짬짬이 게임(3D) — 짬짬이 게임 가운데 20종을 입체로 옮긴 자매 사이트. 규칙·점수는 2D 와 같다 (2026-12-24 발행 · 모아보기 카드·공유 카드·바로가기·깨워 두기 · game3d/CLAUDE.md)
quiz3d/ 짬짬이 퀴즈(3D) — 짬짬이 퀴즈에서 고른 18종을 입체로 옮긴 자매 사이트. 문제·정답은 2D 와 같다 (2026-12-25 발행 · 모아보기 카드·공유 카드·바로가기·깨워 두기 · quiz3d/README.md)
```

**`dictation/` 은 2026-12-03 부터 발행한다 — 다만 1단계다.** 발행 저장소 `shway81-droid/jjam-dictation`(Pages = GitHub Actions),
발행 신호·발행 확인·깨워 두기(같은 날 E3)까지 걸었다. **모아보기 카드와 헤더 바로가기는 2026-12-07 에 걸었다**(1분 사용법 영상 포함,
바로가기는 사용자 지시로 PR 을 따로 냈다). **공유 카드도 같은 날 만들었다**(사용자 지시, 받아쓰기만 다시 발행됐다).
이로써 2단계까지 끝났다. 소리는 맥에서만 만든다 — 폴더 안의 `dictation/CLAUDE.md` 가 우선이다.

**`intro/` 만 사이트가 아니다 (2026-11-23).** 여덟 사이트를 보여 주는 **1분 소개 영상**의
원본이다(Remotion). 딸깍 보결의 `video/` 와 같은 방식이고, 완성본 `jjam-classroom-intro.mp4`
한 벌이 함께 들어 있다. **발행 워크플로의 `paths` 에 없어서 여기를 고쳐도 어떤 사이트도
다시 발행되지 않는다** — 그러라고 따로 둔 자리다. `home/` 안에 두면 커밋 하나가 곧 모아보기
배포가 되므로 옮기지 마라. 영상에 쓰는 화면은 그리지 않고 **저장소를 띄워 진짜 사이트를 찍고**,
이름·한 줄·개수는 모아보기와 `sync-counts.mjs` 에서 가져온다(손으로 적지 않는다).
자세한 것은 `intro/README.md`, 만들어지는 과정 전체는 `intro/docs/소개영상_만드는_법.md` 에 있다.
CI 는 걸지 않았다(크로미움과 캡처가 있어야 검사가 된다).
같은 폴더에 **사이트별 1분 사용법 영상 8편**(2026-11-24, `intro/guides/jjam-<사이트>-guide.mp4`)도 있다.
한 틀(`src/guide/`)에 자막만 사이트마다 다르고, 화면은 `scripts/capture-guides.mjs` 가 선생님이
누르는 순서대로 눌러 가며 찍는다 — 누를 단추의 자리·글자까지 그때 잰다. **사이트의 단추·화면 순서를
바꾸면 그 사이트 편이 낡는다** — `capture-guides.mjs <사이트>` 와 `render-guides.mjs <사이트>` 로 다시 굽는다.
설계는 `intro/docs/사이트별_사용법_영상_설계.md`.

**`picturebook/` 은 2026-11-14 부터 발행한다(사용자 결정, MVP 6권으로 먼저 공개).** 발행 저장소
`shway81-droid/jjam-picturebook`(Pages = GitHub Actions) — 첫 발행·확인 끝. 발행 신호·깨워 두기·
바로가기(`jjam-switcher.js`)·모아보기(`home/`)까지 모두 연결했다(2026-11-14).
나머지 24권은 계속 만든다 — 책을 더해 머지하면 그대로 발행된다.
폴더 안의 `picturebook/CLAUDE.md` 가 이 파일보다 우선한다.

## ⛔ 배포·발행에 닿는 변경 — 반드시 지킨다 (2026-09-30 사고)

2026-09-30, 발행 저장소를 깨우려고 main 에 기록 파일 하나를 커밋했다가 **퀴즈·이야기·낱말
세 사이트가 한참 전 옛 화면으로 돌아갔다.** 세 저장소의 Pages 설정이 "main 브랜치에서 발행"이라
커밋 하나가 옛 내용 전체를 다시 발행시켰다. 이 표(아래 "지금 배포는…")에 이미 적혀 있던 사실을
확인하지 않은 것이 원인이다. 선생님들이 수업 중에 쓰는 사이트다 — 다음 규칙은 예외 없다.

1. **발행 대상 저장소(jjam · jjam-quiz · jjam-video · jjam-story · jjam-word · jjam-1min · jjam-draw · jjam-picturebook · jjam-photo · jjam-dictation · jjam-fold · jjam-history · jjam-memory · jjam-writing · jjam-game3d · jjam-quiz3d)에
   무엇이든 쓰기 전에** 그 저장소가 어떻게 발행되는지(Pages Source, 워크플로) 먼저 확인한다.
   "이 파일은 사이트와 무관하다"고 단정하지 않는다 — **커밋이 생기는 것 자체가 발행을 일으킬 수 있다.**
   **이 저장소(jjam-classroom)도 2026-10-01 부터 발행처다** — `home/`(모아보기 첫 화면)을
   `home.yml` 이 직접 올린다. 다만 그 워크플로는 `home/**` 와 자기 자신만 보도록 `paths` 가
   걸려 있어, 문서·다른 폴더만 고친 커밋은 발행을 일으키지 않는다. **`home/` 을 건드리는 순간
   그 커밋이 곧 배포다.**
2. **여러 저장소·여러 사이트에 한꺼번에 적용하지 않는다.** 한 곳에 먼저 적용하고, 실제 사이트
   (`https://shway81-droid.github.io/<저장소>/sw.js` 의 커밋 번호, 화면)를 확인한 뒤 나머지로 넓힌다.
3. **발행에 닿는 PR 은 확인을 끝낸 뒤 머지한다.** 가짜 API·문법 검사만으로 "된다"고 하지 않는다.
   확인할 방법이 없으면 머지하지 말고 선생님께 무엇을 확인 못 했는지 말하고 멈춘다.
4. **사고가 나면 먼저 되돌린다.** 여덟 곳에 발행 신호를 다시 보내 최신으로 덮어쓰고
   (jjam-classroom `발행 신호 보내기` 수동 실행, 또는 각 저장소 발행 워크플로 Run workflow),
   여덟 사이트 sw.js 의 커밋 번호가 jjam-classroom main 과 같은지 확인한 다음 원인을 고친다.
5. 확인 명령(열여섯 사이트와 모아보기, 열일곱 곳의 발행 버전):
   `for r in jjam jjam-quiz jjam-video jjam-story jjam-word jjam-1min jjam-draw jjam-picturebook jjam-photo jjam-dictation jjam-fold jjam-history jjam-memory jjam-writing jjam-game3d jjam-quiz3d jjam-classroom; do curl -sL https://shway81-droid.github.io/$r/sw.js | grep -oE "(CACHE(_NAME)?|VERSION) = '[^']*'"; done`
   — 커밋 번호 없이 `jjamquiz-v3` 같은 이름이 나오면 옛 내용이 발행된 것이다.
   **줄 수를 세라. 열일곱 줄이 나와야 한다**(2026-12-01 사진이 더해져 아홉에서 열, 2026-12-03 받아쓰기가 더해져 열한, 2026-12-12 종이접기가 더해져 열두, 같은 날 한국사가 더해져 열셋, 2026-12-13 기억력이 더해져 열넷, 2026-12-23 글쓰기가 더해져 열다섯, 2026-12-24 게임(3D)가 더해져 열여섯, 2026-12-25 퀴즈(3D)가 더해져 열일곱). 어느 사이트가 `sw.js` 를 안 돌려주면 그 자리는
   **빈 줄이 아니라 아예 빠진 채** 결과가 짧아진다. `grep` 은 못 찾아도 0 으로 끝나기 때문에
   **"조용하다"가 "정상이다"로 보인다** — 9/30 사고와 같은 종류의 함정이다.
   줄이 모자라면 그 사이트는 "정상"도 "고장"도 아니라 **판정 불가**이니 따로 열어 봐야 한다.
   **같은 확인을 판정까지 해 주는 명령**(2026-11-14): `node scripts/verify-publish.mjs`
   — 열일곱 줄을 늘 다 찍고(`?` 판정 불가도 줄로 남김), 커밋 번호가 main 과 달라도 그 뒤로 **그 사이트
   파일이 안 바뀌었으면 ✓** 로 본다(사이트는 자기 폴더가 바뀔 때만 다시 발행되므로). `--wait 900` 이면
   다 맞을 때까지 기다린다. 이 명령을 `발행 확인`(`publish-verify.yml`)이 머지 뒤와 매일 아침 돌린다(아래 '반영은 자동이다').
6. **`home/`(모아보기)은 서비스워커의 성격이 다르다.** 여덟 발행 사이트는 캐시 우선인데
   `home/sw.js` 는 **네트워크 우선**이다 — 원래 서비스워커를 두지 않은 이유가 "고치면 새로
   고침 없이 바로 보이게"였기 때문이다(`home/sw.js` 머리말 참고). 그래서 캐시 이름이
   최신이어도 **화면이 실제로 뜨는지는 따로 본다.** 아래가 `200` 과 `15` 이면 정상이다(2026-11-14 그림책이 더해져 여덟이었다가, 2026-11-24 수업영상 카드를 빼 일곱, 2026-12-01 사진 카드가 더해져 다시 여덟. '처음 오셨나요?' 시간별 추천 칸은 같은 날 뺐다. 2026-12-07 받아쓰기 카드가 더해져 아홉 — 셋째 줄의 '추가 예정' 세 칸은 class 값이 `card soon` 이라 세지 않는다. 2026-12-12 종이접기 카드로 열, 같은 날 한국사 카드로 열하나 — 추가 예정은 듣기 한 칸만 남았다. 2026-12-13 그 칸이 기억력 카드가 되어 열둘, 추가 예정 칸은 없다. 2026-12-23 글쓰기 카드로 열셋 — 넓은 화면은 7열 2줄. 2026-12-24 게임(3D) 카드로 열넷 — 7열 2줄이 꽉 찼다. 2026-12-25 퀴즈(3D) 카드로 열다섯 — 넓은 화면은 8열 2줄)
   (프록시 뒤에서는 `-I` 의 첫 줄이 프록시 응답이라 못 믿는다. `-w '%{http_code}'` 를 쓴다):
   `curl -s -o /dev/null -w '%{http_code}\n' https://xn--hu5b58ba.com/`
   `curl -s https://xn--hu5b58ba.com/ | grep -c 'class="card"'`

## 폴더 안의 규칙이 우선이다

`game/CLAUDE.md` 와 `word/CLAUDE.md` 가 그대로 살아 있다(`picturebook/`·`dictation/` 도 자기 `CLAUDE.md` 가 있다). 그 폴더에서 일할 때는
**그 파일이 이 파일보다 우선한다.** 규칙이 서로 다르기 때문이다 — 예를 들어
게임은 `shared/style.css`·`shared/engine.js` 수정 금지이고, 낱말은 초성퀴즈
`prompt` 를 겹자음 그대로 써야 한다. 한쪽 규칙을 다른 쪽에 적용하면 사고가 난다.

규칙을 통일하지 마라. 저장소를 합친 것이지 제품을 합친 것이 아니다.

## 지금 배포는 기존 저장소가 한다 — 갈라짐 주의

| 사이트 | 발행 중인 저장소 | 발행 방식 |
|---|---|---|
| `game/` | `shway81-droid/jjam` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`), 배포 시 `sw.js` 캐시 이름을 `game/` 의 마지막 커밋 번호로 치환 |
| `quiz/` | `shway81-droid/jjam-quiz` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`) |
| `video/` | `shway81-droid/jjam-video` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`) |
| `story/` | `shway81-droid/jjam-story` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`) |
| `word/` | `shway81-droid/jjam-word` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`) |
| `1min/` | `shway81-droid/jjam-1min` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`) |
| `draw/` | `shway81-droid/jjam-draw` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-10-01 합류 — 예전 `pages.yml`(자기 main 발행)은 지웠다. 배포 목록은 `publish.yml` 에 적혀 있다(`tools/`·`drawings/`·`refs/`·`scripts/` 는 배포하지 않는다), sw.js 의 `VERSION` 을 커밋 번호로 |
| `picturebook/` | `shway81-droid/jjam-picturebook` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-11-14 첫 발행. `docs/`·`scripts/`·`books/*/book.json` 은 배포하지 않는다, sw.js 의 `VERSION` 을 커밋 번호로 |
| `photo/` | `shway81-droid/jjam-photo` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-12-01 발행. 바로가기(`jjam-switcher.js`)·모아보기 카드도 2026-12-01 에 걸었다, sw.js 의 `CACHE` 를 커밋 번호로 |
| `dictation/` | `shway81-droid/jjam-dictation` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-12-03 첫 발행(1단계). 2026-12-07 모아보기 카드·헤더 바로가기·공유 카드. 발행 직전 `npm test && validate-data --publish`, `scripts/`·`docs/`·`voice-picks.json`·`listened.json` 은 배포하지 않는다, `voice.json` 이 가리키는 소리가 하나라도 없으면 실패, sw.js 의 `CACHE` 를 커밋 번호로 |
| `fold/` | `shway81-droid/jjam-fold` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-12-12 첫 발행, 같은 날 모아보기 카드·헤더 바로가기·공유 카드·깨워 두기. 발행 직전 `npm test`, `scripts/`·`tools/`·문서는 배포하지 않는다, sw.js 의 `CACHE` 를 커밋 번호로 |
| `history/` | `shway81-droid/jjam-history` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-12-12 첫 발행, 같은 날 모아보기 카드·헤더 바로가기·공유 카드·깨워 두기. 발행 직전 `npm test`, `scripts/`·문서·`package.json` 은 배포하지 않는다, sw.js 의 `CACHE` 를 커밋 번호로 |
| `memory/` | `shway81-droid/jjam-memory` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-12-13 첫 발행(옛 이름 짬짬이 듣기), 같은 날 모아보기 카드·공유 카드·헤더 바로가기·깨워 두기. 받아쓰기 것을 복사: 발행 직전 `npm test && validate-data --publish`, `scripts/`·`docs/`·`voice-picks.json`·`listened.json` 은 배포하지 않는다, `voice.json` 이 가리키는 소리가 하나라도 없으면 실패, sw.js 의 `CACHE` 를 커밋 번호로. 크론 KST 05:45 |
| `writing/` | `shway81-droid/jjam-writing` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-12-23 첫 발행, 이어서 모아보기 카드·공유 카드·헤더 바로가기·깨워 두기. 발행 직전 `npm test && validate-data --publish`, `scripts/`·문서·`package.json` 은 배포하지 않는다, sw.js 의 `CACHE` 를 커밋 번호로. 크론 KST 05:55 |
| `game3d/` | `shway81-droid/jjam-game3d` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-12-24 첫 발행, 같은 날 모아보기 카드·공유 카드·헤더 바로가기·깨워 두기. 발행 직전 `npm test`, `scripts/`·문서·`package.json` 은 배포하지 않는다, sw.js 의 `CACHE_NAME` 을 커밋 번호로. 크론 KST 06:05 |
| `quiz3d/` | `shway81-droid/jjam-quiz3d` | Pages Source = **GitHub Actions** (`publish.yml` → `actions/deploy-pages`). 2026-12-25 첫 발행, 같은 날 모아보기 카드·공유 카드·헤더 바로가기·깨워 두기. 발행 직전 `npm test`, sw.js 의 `CACHE_NAME` 을 커밋 번호로. 크론 KST 06:15 |

**`home/` 만 예외다 — 이 저장소가 직접 발행한다.** 주소 **`https://짬짬이.com/`**(퓨니코드 `xn--hu5b58ba.com`,
2026-11-21 연결 — 도메인은 호스팅케이알, DNS 는 A 4개 185.199.108~111.153 + `www` CNAME `shway81-droid.github.io`,
Pages Custom domain 에 등록). 옛 `https://shway81-droid.github.io/jjam-classroom/` 은 **301 로 새 주소로 넘어간다** —
`curl -s` 로 옛 주소를 보면 빈 결과가 나오니 새 주소를 보거나 `-L` 을 붙인다.
Pages Source = **GitHub Actions**, 워크플로 `.github/workflows/home.yml`. 저장소 전체가 아니라 `home/` 의
`index.html`·`favicon.svg`·`og-image.png`·`assets/` 만 올린다(다른 폴더가 이 주소 아래 한 벌 더 공개되지 않게).
`publish-dispatch.yml`·`publish-keepalive.yml` 과 무관하고 `PUBLISH_TOKEN` 도 쓰지 않는다. 서비스워커가 없어
고치면 새로 고침 없이 바로 보인다. 확인: `curl -s https://xn--hu5b58ba.com/ | grep -o '<title>[^<]*'`.

**구글 검색(2026-11-21).** Google Search Console 에 **도메인 속성 `짬짬이.com`** 을 만들었다(계정 shway81@gmail.com).
인증은 호스팅케이알 DNS 의 **TXT `@` `google-site-verification=lvXp4s…`** 레코드다 — **지우면 인증이 풀린다.**
`home/robots.txt`·`home/sitemap.xml` 을 `home.yml` 이 함께 올리고, `index.html` 에 canonical(`https://xn--hu5b58ba.com/`)과
사이트 이름용 JSON-LD(WebSite, `짬짬이 교실`)를 넣었다. 사이트맵은 서치 콘솔에 제출해 두었다.
**네이버(2026-11-21)**: 서치어드바이저에 `https://짬짬이.com` 등록, 소유확인은 `index.html` 의 `naver-site-verification` 메타 태그 — **지우지 마라.** 사이트맵·robots.txt 도 제출했다.

주소가 저장소 이름에서 나오기 때문에(`github.io/<레포>/`) 여기서 발행하면
선생님들의 즐겨찾기가 전부 깨진다. 그래서 배포는 아직 저쪽에 있다.

**소스는 이 저장소 하나다.** 여덟 발행 저장소는 사람이 손대지 않는 발행 대상이다.
거기서 고쳐 봐야 발행이 이곳 내용으로 덮어쓴다.

## 반영은 자동이다

사이트 폴더가 바뀐 채로 `main` 에 머지되면 `publish-dispatch.yml` 이 **바뀐 폴더의
저장소에만** `repository_dispatch`(`classroom-published`)를 보내고, 각 저장소의
`publish.yml` 이 받아 몇 분 안에 발행한다.

**캐시 이름은 그 사이트 폴더를 마지막으로 바꾼 커밋 번호다(2026-12-02).** 발행 저장소 아홉 곳의 `publish.yml` 이
`git log -1 --format=%h -- <폴더>` 로 이름을 만들고, 발행본에 이미 그 번호가 있으면 배포를 건너뛴다.
예전에는 jjam-classroom main 의 **맨 끝 커밋**이라, 문서 한 줄만 머지해도 다음 새벽 크론에서 아홉 사이트가 모두
새 이름으로 다시 발행됐고 교실 기기마다 캐시를 통째로 다시 받았다. `verify-publish.mjs`·`발행 확인`·`깨워 두기`도
같은 기준(폴더 기준)으로 판정한다. 그래서 **사이트마다 캐시 이름의 커밋 번호가 서로 다른 것이 정상**이다.
발행 저장소의 `publish.yml` 을 고칠 때는 이 두 줄(`fetch-depth: 0`, `SHA=$(git -C src log -1 … -- <폴더>)`)을 지킨다.

신호를 보내려면 다른 저장소를 두드려야 하므로 `PUBLISH_TOKEN` 시크릿(저 여덟
저장소에 대한 Contents 쓰기 권한만 가진 fine-grained PAT)이 필요하다.

`PUBLISH_TOKEN` 에는 발행 저장소 열여섯 곳(jjam-draw·jjam-picturebook·jjam-photo·jjam-dictation·jjam-fold·jjam-history·jjam-memory·jjam-writing·jjam-game3d·jjam-quiz3d 포함)이 모두 들어 있어야 한다.
토큰 이름은 **`jjam-classroom-publish`**(fine-grained, 만료 2027-01-27)다. **발행 저장소를 새로 만들면 이 토큰의 Repository access 에
그 저장소를 더한다**(GitHub → Settings → Developer settings → Fine-grained tokens → 토큰 → Access 의 Edit → Select repositories → Update.
권한·토큰 값은 그대로라 시크릿을 다시 넣지 않는다). 아래 '사이트를 더하거나 뺄 때'의 ⚠️ 참고.

**토큰이 만료돼도 사이트는 죽지 않는다.** `publish-dispatch.yml` 만 빨간불이 되고,
각 저장소의 하루 한 번 크론(KST 새벽 4시대)이 안전망으로 남아 반영이 최대 하루
늦어질 뿐이다.

만료를 모르고 지나가지 않도록 `token-expiry.yml` 이 **매주 월요일**에 확인한다.
토큰으로 API 를 한 번 찔러 응답 헤더(`github-authentication-token-expiration`)에서
만료일을 읽고, **30일 이하로 남으면 이슈를 연다**(2026-12-12 에 14일에서 늘림). 이미 열려 있으면 본문을 고치고
**고칠 때까지 매주 댓글을 단다** — 댓글마다 메일이 오니 1년에 한 번 하는 갱신을 잊지 않는다. 토큰을
갱신해 여유가 생기면 그 이슈를 자동으로 닫는다. 이슈 본문 틀(갱신 순서 1~7번)은
`.github/token-expiry-issue.md` 에 있고, 그 안의 저장소 목록은 명부(`scripts/sites.mjs`)에서 채운다.
**저장소 목록도 같이 본다(2026-12-12)** — 명부의 발행 저장소마다 토큰으로 `repository_dispatch`(종류 `token-check`)를
보내 204 가 오는지 본다. 발행 저장소의 `publish.yml` 은 종류 `classroom-published` 만 받으므로 아무것도 발행되지 않는다.
명부·발행 신호·깨워 두기·발행 확인 워크플로를 바꾸는 **PR 에서도 돌아**, 토큰에 빠진 저장소가 있으면 PR 을 실패시킨다.
401 이 아닌 이상한 응답(403·5xx)도 예전처럼 "만료 없는 토큰"으로 넘기지 않고 알린다.

**발행이 실제로 올라갔는지 기계가 확인한다(2026-11-14).** 그날 퀴즈가 1분 사이에 두 번 발행됐고,
GitHub 기록은 나중 배포가 '성공'인데 사이트에는 **앞 배포의 옛 내용**이 나왔다(손으로 아홉 줄을 볼 때만 드러남).
그래서 `publish-verify.yml`(`발행 확인`)이 사이트 폴더·모아보기가 바뀐 머지 뒤(발행이 끝나길 최대 15분 기다림)와
**매일 07:20 KST** 에 `scripts/verify-publish.mjs` 로 아홉 곳을 본다. 최신이 아닌 곳이 있으면 **그곳에만**
발행 신호를 다시 보내고(모아보기는 `home.yml` 재실행) 다시 본다. 그래도 안 맞으면 **이슈를 연다**
(제목 '발행된 사이트가 최신이 아닙니다', 본문 틀 `.github/publish-verify-issue.md`), 다 맞으면 그 이슈를 닫는다.
이 워크플로는 직접 발행하지 않는다 — 다시 발행은 늘 main 내용이라, 잘못 판정해 신호를 보내도 해가 없다.

**발행 저장소가 잠들지 않게 한다.** 여덟 발행 저장소는 사람이 커밋하지 않으므로, 60일이
지나면 GitHub 가 크론 달린 `publish.yml` 을 통째로 끈다 — 그러면 발행 신호도 받지 못한다.
`publish-keepalive.yml` 이 **매달 2일** 발행 저장소 열여섯 곳에 `.github/keepalive.txt` 를 커밋해
활동 중으로 만든다(`[skip ci]` 라 거기서 검증이 돌지 않는다). "곧 꺼진다"는 메일이 오면
이 워크플로가 실패했는지부터 본다.

**함정(해결됨) — 발행 저장소 main 커밋이 옛 사이트를 올리던 문제.** 2026-09-30 깨워 두기 첫 실행 때
jjam-quiz · jjam-story · jjam-word 가 Pages Source "main 브랜치에서 발행"이어서, keepalive 커밋 하나에
main 에 얼어 있던 옛 내용이 발행됐다. 같은 날 세 저장소의 Source 를 **GitHub Actions** 로 바꿨고
(jjam-1min · jjam-video 는 원래 Actions, jjam 은 `gh-pages` 브랜치), 이제 발행 저장소 main 에 커밋해도
사이트는 바뀌지 않는다. 깨워 두기의 "다시 발행하고 확인" 단계는 안전망으로 남겨 두었다.
**발행 저장소를 새로 만들거나 설정을 건드릴 때는 Source 가 GitHub Actions 인지 꼭 확인한다.**

급하면 각 저장소 Actions 탭의 **Run workflow** 로 직접 발행할 수도 있고,
이 저장소의 `발행 신호 보내기` 를 손으로 돌리면 여덟 곳이 모두 발행된다.

## 합격 관문 — 검사가 빨간불이면 머지되지 않는다 (2026-12-12)

main 에 들어가는 순간 발행되는데, 예전에는 main 에 보호가 없고 발행 신호도 검사를 기다리지 않아
**빨간불인 PR 도 머지되면 그대로 교실에 나갔다.** 그래서 `gate.yml`(`합격 관문`)을 두고 main 브랜치 보호의
**필수 검사로 '합격 관문' 하나만** 걸었다.

- `첫 화면 확인`(`scripts/smoke-sites.mjs`) — 열두 사이트와 모아보기를 크로미움으로 열어 페이지 오류·빠진 파일(404)·
  빈 화면·바로가기 단추를 본다. 경로 필터 없이 모든 PR 에서 1분 남짓. 로컬:
  `cd game && npm ci` 뒤 `node scripts/smoke-sites.mjs [폴더…]`(크로미움 대신 크롬: `CHROMIUM_PATH=…`).
- `합격 관문` — 그 커밋에 붙은 다른 모든 검사가 끝나길 기다렸다가 하나라도 실패면 실패한다.
  사이트별 검사는 경로 필터 때문에 안 도는 PR 에서는 결과가 없어서 필수로 걸 수 없다 — 관문이 "돈 것은 모두 통과했는가"를 대신 본다.
- 검사가 실패했다가 다시 돌려(Re-run) 통과했으면 `합격 관문` 도 다시 돌린다.
- 보호는 관리자(저장소 주인)에게도 걸려 있다. 정말 급할 때(사고를 되돌릴 때)는 발행 신호 수동 실행·각 저장소 Run workflow 로
  되돌리면 되므로 보호를 끌 일은 거의 없다. 꺼야 하면 Settings → Branches 에서 끄고, 일이 끝나면 다시 켠다.

## 검증

사이트마다 명령이 다르다. 저장소가 갈라져 있던 시절 그대로이고, 통일하지 않았다.

```bash
cd game  && npm test
cd quiz  && npm test
cd word  && npm test
cd video && node scripts/validate-data.mjs && node scripts/gen-data.mjs --check && node scripts/check-font-coverage.mjs && node --test scripts/sw-cache.test.mjs
cd video && node scripts/check-sources.mjs   # 출처 검증 — 인터넷 필요
cd story && node scripts/validate-data.mjs && node scripts/check-font-coverage.mjs && node --test scripts/sw-cache.test.mjs
cd 1min  && node scripts/validate-data.mjs && node scripts/gen-data.mjs --check && node scripts/check-font-coverage.mjs && node --test scripts/sw-cache.test.mjs
cd 1min  && node scripts/check-sources.mjs   # 출처 검증 — 인터넷 필요
cd draw  && npm test && node scripts/check-font-coverage.mjs
cd photo && npm test
cd dictation && npm test && node scripts/validate-data.mjs --publish
cd fold && npm test
cd history && npm test
cd memory && npm test && node scripts/validate-data.mjs --publish
cd writing && npm test && node scripts/validate-data.mjs --publish
cd game3d && npm test
cd quiz3d && npm test
```

### 서비스 워커는 자기 캐시만 지운다 (2026-12-02)

아홉 사이트는 모두 `shway81-droid.github.io` 한 주소의 폴더라 **캐시 저장소(CacheStorage)를 함께 쓴다.**
예전에는 각 `sw.js` 의 activate 가 "자기 것 말고 전부" 지워서, 아무 사이트나 새 버전으로 켜지면
그림책이 미리 받아 둔 책·그리기 음성까지 날아갔다(그때는 main 에 무엇이 머지되든 다음 크론에서 아홉 곳이 모두 새 이름이 됐다 —
같은 날 캐시 이름을 '그 폴더의 마지막 커밋'으로 바꿔 이제는 그 폴더가 바뀐 사이트만 새 이름이 된다, 아래 '반영은 자동이다').
지금은 아홉 곳 모두 `k.startsWith(PREFIX) && k !== <자기 캐시>` 로 **자기 접두어 캐시만** 지운다(#118·#119·이 규칙을 넣은 PR).

- 접두어: `gyosil-noriplan-` `jjamquiz-` `jjamvideo-` `jjam-story-` `jjam-word-` `jjam1min-` `jjam-draw-` `jjam-picturebook-` `jjam-photo-` `jjam-dictation-`.
  서로의 앞부분이 아니게 정했다. **새 사이트를 만들면 남의 접두어와 겹치지 않는 이름을 쓴다.**
- 접두어 줄의 변수 이름은 `PREFIX` 다. **`CACHE…`·`VERSION` 으로 시작하는 이름을 쓰지 마라** — `verify-publish.mjs` 가
  첫 `CACHE|CACHE_NAME|VERSION = '…'` 를 발행 버전으로 읽는다. 발행 sed 가 바꾸는 캐시 이름 줄의 모양도 그대로 둔다.
- 각 사이트의 `scripts/sw-cache.test.mjs`(사진·그림책·그리기는 `sw.test.mjs`)가 `node:vm` 으로 activate 를 돌려 막아 준다.
- **설치 때 받는 파일은 `scripts/check-precache.mjs` 가 본다(2026-12-12, CI '공통 파일 일치 확인')** — 목록의 파일이 모두 있는지(하나라도 없으면 설치가 실패해 기기가 옛 화면에 머문다), 캐시 우선 사이트는 `new Request(u, { cache: 'no-cache' })` 로 **HTTP 캐시(10분)를 건너뛰고** 받는지(안 그러면 발행 직후 기기에 옛 파일이 굳는다). 인터넷 먼저 사이트는 `NETWORK_FIRST` 에 적혀 있다 — 캐시 우선으로 바꾸면 거기서 뺀다.
- 같은 주소의 이 저장소 밖 사이트(`jjamjjami-gyosil`)는 아직 남의 캐시를 지운다.
  짬짬이 쉼(`jjam-rest`)·스트레칭(`jjam-stretch`)은 **2026-12-12 저장소째 지웠다**(사용자 결정 — 더 만들지 않는다).
  교실 기기에 옛 캐시(`jjam-rest-v5`)가 남아 있을 수 있어, 두 접두어는 `sites.mjs` 의 `OUTSIDE_CACHES` 에 그대로 둔다(새 사이트가 그 이름을 쓰지 않게).
  사이트별 캐시 시험의 `jjam-rest-v5` 도 남아 있다(바로가기 파일의 쉼 주석·그림은 2026-12-24 에 지웠다).

### 머리띠 바로가기는 인터넷 먼저 (2026-12-12)

바로가기에 사이트가 늘면 `shared/jjam-switcher.js` 하나만 바뀌는데, 틀을 캐시 우선(또는 캐시로 먼저 답하는 SWR)으로 내는
게임·퀴즈·영상·수업영상·그리기·그림책은 **업데이트 뒤 첫 방문에 옛 아이콘 줄**을 보여 줬다(선생님 화면에서 받아쓰기·종이접기가 빠져 보임).
그래서 이 여섯 곳의 `sw.js` 는 이 파일만 `switcherFirst` 로 인터넷 먼저 받는다 — **1.5초**(`SWITCHER_TIMEOUT_MS`) 안에 못 받거나 끊기면
받아 둔 것으로 답하고, 받던 새 파일은 끝까지 받아 다음 방문에 쓴다. 나머지 다섯 곳(이야기·낱말·사진·받아쓰기·종이접기)은 원래 인터넷 먼저다.
사이트별 sw 검사(`sw-cache.test.mjs`·`sw.test.mjs`)가 새 파일·오프라인·느린 회선 세 경우를 본다. 새 사이트를 캐시 우선으로 만들면 이것도 넣는다.

### 짬짬이 게임은 첫 화면도 받아 둔 것 먼저 (2026-12-29)

`game/sw.js` 는 첫 화면과 `registry.json`·`meta.json` 을 인터넷 먼저(최대 3초씩, 차례로 6초) 받다가 받아 둔 것 먼저로 바꿨다 —
회선이 느린 교실에서 다시 열 때마다 막혔다. 새 게임·고친 화면은 새 버전 한 벌을 뒤에서 다 받은 **다음에 열 때** 보인다.
`game/` 에만 먼저 적용했다. 게임(3D)·퀴즈·퀴즈(3D)·영상·수업영상은 아직 예전 방식이고, 교실에서 확인한 뒤 한 곳씩 넓힌다.

CI 는 `.github/workflows/{game,quiz,video,story,word,1min,draw,picturebook,photo,dictation,fold,history,memory,writing,game3d,quiz3d}.yml` 열여섯 벌이고 각각
**경로 필터**가 걸려 있다. 필터를 지우지 마라 — 지우면 낱말 문항 하나를 고쳐도
게임 105종 검증이 따라 돌아 커밋 하나에 수십 분이 걸린다.

**위 명령은 정적 검증이다 — "게임이 실제로 돌아가는가"는 안 본다.** 그건
`game-browser.yml`·`quiz-browser.yml` 이 크로미움으로 실제 플레이해서 확인한다
(PR 은 건드린 게임만, main 푸시·월요일은 전체). 게임 로직을 고쳤다면 로컬에서도
돌려 봐라.

```bash
cd game && npm run verify:browser -- <게임폴더명>
cd game && npm run verify:browser -- --all      # 십수 분
```

`△` 는 실패가 아니다 — 조작 방식이 달라 끝까지 자동 플레이가 안 되는 게임이며,
로딩·PLAY·게임화면 진입·콘솔 에러 0 까지는 확인된 것이다.

## 폴더 안의 `.github/` 는 동작하지 않는다

`game/.github/workflows/` 같은 중첩 워크플로가 그대로 남아 있다. GitHub Actions 는
저장소 **루트**의 `.github/workflows/` 만 읽으므로 이것들은 돌지 않는다.
합치기 전 원본과 대조하려고 남겨 둔 사본이다.

단, `shared-sync.yml` 과 `scripts/sync-shared.mjs` 는 **지웠다.** 나머지 사본과 달리
이 둘은 적극적으로 틀린 곳을 가리켰다 — 얼어 있는 `shway81-droid/jjam` 저장소에서
공통 파일을 받아오는 장치였고, 실수로 돌리면 옛 내용으로 덮어썼을 것이다.
지금 맞는 장치는 루트의 `scripts/sync-shared.mjs` 하나뿐이다.

`browser.yml` 도 사본이 남아 있지만, 그 검사 자체는 루트의 `game-browser.yml`·
`quiz-browser.yml` 로 살아 있다.

## 공통 파일 — `game/` 한 곳에서만 고친다

아홉 폴더에서 글자 하나까지 같아야 하는 파일이 다섯 개 있다.

```
shared/jjam-switcher.js          헤더의 자매 사이트 바로가기
scripts/check-font-coverage.mjs  폰트 커버리지 검증
assets/fonts/PretendardVariable.subset.woff2
assets/fonts/coverage.txt
assets/fonts/LICENSE.txt
```

**상류는 `game/` 이다.** 여기서 고치고 아래를 돌리면 나머지 여덟이 따라온다.

```bash
node scripts/sync-shared.mjs           # game/ 내용으로 맞춘다
node scripts/sync-shared.mjs --check   # 어긋난 곳만 알려 준다 (CI 가 이걸 돌린다)
```

`quiz/`·`video/`·`story/`·`word/`·`1min/`·`draw/`·`home/`·`picturebook/` 안의 이 다섯 파일은 **생성물이다. 손으로 고치지
마라.** 고쳐도 CI(`공통 파일 일치 확인`)가 막고, 다음 동기화 때 덮어써진다.
`picturebook/` 은 2026-11-05 에 같은 웹폰트를 써서 동기화 대상에 넣었고, 2026-11-14 발행과 함께
자매 사이트 바로가기도 그림책 화면에서 불러온다(D6).

왜 한 벌로 줄이지 않았나 — 폰트와 스위처는 각 사이트가 **배포될 때 자기 루트에**
갖고 있어야 한다. 저장소 루트에 한 벌만 두면 `game/index.html` 의
`shared/jjam-switcher.js` 경로가 안 맞고, `../shared/` 로 바꾸면 배포된 사이트에서
사이트 루트를 벗어나 404 가 난다. 심링크나 빌드 단계를 쓰면 되지만 이 프로젝트는
**빌드 단계 없음**이 원칙이다. 그래서 파일은 아홉 벌로 두되 손대는 곳을 하나로 줄였다.

`game/shared/style.css` 와 `game/shared/engine.js` 는 **공통이 아니다** — 게임 전용이고
`SHARED` 목록에 없다.

바로가기에 걸린 곳은 열다섯이다(게임(3D)는 게임, 퀴즈(3D)는 퀴즈 — 모아보기·바로가기 모두 짝 바로 옆에 둔다. 2026-12-24·25 사용자 결정) — 게임·퀴즈·영상·이야기·낱말·그리기(2026-10-01)·그림책(2026-11-14)·사진(2026-12-01)·받아쓰기(2026-12-07)·종이접기·한국사(2026-12-12)·기억력(2026-12-13)·글쓰기(2026-12-23)·게임(3D)(2026-12-24)·퀴즈(3D)(2026-12-25).
**수업영상(`1min/`, 옛 1분사회)은 2026-11-24 바로가기와 모아보기 카드에서 뺐다(사용자 요청).** 사이트 발행(jjam-1min)·
발행 확인·깨워 두기는 그대로다 — 화면에서 링크만 뺀 것이다. 되살릴 때는 `jjam-switcher.js` 의 주석 한 벌,
`sync-counts.mjs` 의 주석 한 줄, `home.yml`·`verify-publish.mjs` 의 `1min/data/lessons.json` 을 함께 되살린다.
맨 끝에는 모아보기로 가는 **'전체 보기'**(`HOME`)가 붙는다. 1239px 이하에서는 자매 사이트 아이콘을 접고
'전체 보기' 하나만 남기고, 1879px 이하에서는 아이콘의 이름을 숨기고 아이콘을 34 → 32px 로 줄인다(1319px 이하는 좌우 여백도 3px) — 영상·1분사회 헤더가 눌리지 않게 잡은 폭이다
(기억력을 더한 2026-12-13 에 1100 → 1140, 1280 → 1599: 이름까지 두면 1281px 에서 게임 부제가, 1599px 까지 이야기·그리기 부제가 두 줄로 눌렸다. 글쓰기를 더한 2026-12-23 에 1140 → 1160: 1141px 에서 게임 부제가 눌렸다. 게임(3D)를 더한 2026-12-24 에 1160 → 1239: 1200px 에서 게임 부제가 두 줄, 영상이 가로로 넘쳤다. 퀴즈(3D)를 더한 2026-12-25 에 이름 숨기는 폭 1599 → 1879 와 아이콘 32px: 1240~1300px 에서 게임 부제가 눌리고 1600~1840px 에서 종이접기·글쓰기가 넘쳤다. **폭은 스크롤 막대(17px)가 자리를 차지하는 상태로 잰다** — 맥 기본값으로 재면 교실 윈도우 컴퓨터에서 눌리는 것을 놓친다).
**사진·기억력·낱말·받아쓰기·수업영상·열려라 사진·이야기·한국사는 머리띠 폭이 묶여 있어 어느 폭에서나 아이콘만** 둔다(각 사이트 CSS 의 `.topbar .jjam-switch-btn`, 영상과 같은 방식. 낱말부터 넷은 2026-12-23, 이야기·한국사는 2026-12-25).
열려라 사진(`photo/surprise/`)은 머리띠 간격을 1rem → 0.5rem 으로 줄였고, 아이콘 좌우 여백도 6px → 2px(2026-12-23) → 1px(2026-12-24)로 줄였다.
**영상 헤더가 가장 빠듯하다**(막대 폭 1200px 고정 + 자기 단추 셋). 받아쓰기를 더할 때(2026-12-07) '전체 보기'가 막대 밖으로
45px 삐져나와 바로가기 간격을 좁혔다 — 남은 여유는 저장함 숫자 한 자리일 때 19px 뿐이었다. 종이접기를 더할 때(2026-12-12) 이름까지 두면
59~73px 넘쳐, **영상도 어느 폭에서나 아이콘만** 두고 '전체 보기' 하나만 남기는 폭은 공통 규칙(1239px)을 따른다(그전에는 따로 두었다 — 한국사를 더한 2026-12-12 에 1140 → 1170, 기억력을 더한 2026-12-13 에 1190, 글쓰기를 더한 2026-12-23 에 1199, `video/style.css`, `.topbar` 를 붙여 공통 규칙보다 앞서게).
퀴즈(3D)를 더한 뒤(아이콘 열다섯) 영상·열려라 사진은 아이콘을 32px 로, 좌우 여백을 2px·1px 로 두었다. 영상은 '광고 제거' 단추의 '(프리미엄)'을 빼 자리를 냈다(켜면 글자가 길어지니 **켠 상태·저장함 세 자리로도 잰다**) — **더 줄일 자리가 없다.** 다음 사이트를 더할 때는 몇 개만 남기는 방법부터 정한다. 사이트를 또 더하면 영상·열려라 사진·게임부터 잰다 — 1024·1240·1281·1366·1600·1707·1880·1920px 에서 머리띠 넘침(오른쪽 안쪽 여백 침범 포함)과 제목·부제 줄바꿈을 본다.
쉼·스트레칭은 2026-12-12 에 지웠다(위 '서비스 워커는 자기 캐시만 지운다' 참고). 사이트를 더 걸 때는
`game/shared/jjam-switcher.js` 의 `SITES`·`ART` 에 한 벌 더하고 `sync-shared` 를 돌린다.

## 사이트를 더하거나 뺄 때 — 명부부터 (2026-12-02)

사이트 목록은 열 몇 군데(발행 신호·발행 확인·깨워 두기 워크플로, `verify-publish`·`sync-shared`·`gen-og`·`sync-counts`,
바로가기, 모아보기 카드·`home.yml`, 위 5절 확인 명령, 사이트별 CI)에 따로 적혀 있다. 워크플로는 스크립트를 읽을 수
없고 빌드 단계도 없어서 한 곳으로 모으지 못했다. 대신 **`scripts/sites.mjs` 가 명부**이고,

```bash
node scripts/check-sites.mjs   # 명부와 어긋난 자리를 이름으로 알려 준다 (CI '공통 파일 일치 확인'이 돌린다)
```

가 나머지를 하나씩 맞대어 본다. 사이트를 더할 때는 명부에 한 줄(폴더·발행 저장소·캐시 접두어·화면에 거는지)을 더하고,
(모아보기에만 먼저 걸고 헤더 바로가기는 뒤로 미룰 때는 `switcher: false` — 바로가기는 공통 파일이라 모든 사이트를 다시 발행시킨다),
이 검사가 가리키는 자리를 모두 채운다. 서비스 워커의 캐시 접두어가 다른 사이트의 앞부분이 되지 않는지,
activate 가 자기 접두어만 지우는지도 여기서 본다(위 '서비스 워커는 자기 캐시만 지운다' 참고). 사진은 공유 카드 목록에서만 빠져 손으로 만든
카드로 하루를 지냈다 — 이 검사가 생긴 까닭이다.

**⚠️ 토큰에 새 발행 저장소 더하기 (2026-12-12) — 이제 `발행 토큰 만료 확인` 이 PR 에서 잡는다.** `check-sites` 는 저장소 안의 파일만 맞대어 본다.
GitHub 웹 설정인 **`PUBLISH_TOKEN`(토큰 `jjam-classroom-publish`)의 저장소 목록은 못 본다.** 한국사(`jjam-history`)를
깨워 두기·발행 신호에 건 #173 머지 직후, 토큰에 그 저장소가 없어 `발행 신호 보내기`·`발행 저장소 깨워 두기`가 그곳만
HTTP 403(`Resource not accessible by personal access token`)으로 실패하고 실패 메일이 갔다. 그래서 새 사이트는

1. 발행 저장소를 만든 **바로 그때** 토큰 Repository access 에 그 저장소를 더하고(방법은 위 '반영은 자동이다'),
2. 발행 신호·깨워 두기 목록에 그 저장소를 거는 PR 을 **머지하기 전에** 토큰 화면에서 목록에 들어 있는지 눈으로 본다.
   그 PR 은 `scripts/sites.mjs` 를 건드리므로 `발행 토큰 만료 확인` 이 돌아, 토큰에 빠져 있으면 **PR 이 빨간불**이 된다(2026-12-12 부터).

빠뜨렸으면 토큰에 더한 뒤 실패한 두 실행을 `gh run rerun <id> --failed` 로 다시 돌리면 된다(사이트는 그동안 죽지 않는다 — 하루 한 번 크론이 안전망).

## 공유 카드 — `favicon.svg` 에서 나온다

주소를 카카오톡·슬랙에 붙이면 뜨는 미리보기 그림(`<사이트>/og-image.png`)이다.

```bash
node scripts/gen-og.mjs           # favicon.svg 에서 열한 벌(사이트 열 + 모아보기)을 다시 만든다
node scripts/gen-og.mjs --check   # 어긋났는지만 본다 (CI 가 이걸 돌린다)
```

**`og-image.svg`·`og-image.png` 를 손으로 고치지 마라.** 생성물이다.
로고를 바꾸면 `favicon.svg` 만 고치고 위를 돌리면 된다. 예전에는 카드를 따로
손으로 관리해서, 로고를 새로 그린 뒤에도 **공유 미리보기에만 은퇴한 옛 로고**가
한참 남아 있었다. 그래서 파생시키고 CI 에 검사를 걸었다.

PNG 를 굽는 데는 크로미움이 필요하다(`cd game && npm ci`). `--check` 는 SVG 만
대조하므로 브라우저 없이 돈다 — CI 가 가벼운 쪽만 도는 이유다.

**PNG 는 열한 벌을 늘 다시 굽는다.** 그림이 같아도 파일이 바뀐 것으로 잡히니, 고친 사이트 것만 남기고
나머지는 `git checkout -- <사이트>/og-image.png` 로 되돌린다. 그대로 커밋하면 그 사이트들이 모두 다시 발행된다.

**그림 안에 개수를 넣지 마라.** "미니게임 78" 처럼 구워 두면 게임이 늘 때마다
낡는데, 메신저는 카드를 오래 캐시해서 고쳐도 한참 옛것이 보인다. 개수는
`og:description` 글자로만 적는다. 그림을 바꿨으면 `og:image` 주소의 `?v=` 를
올려야 메신저가 다시 받아 간다.

## PR 워크플로

브랜치 → PR → CI 통과 → **squash** 머지. 기존 저장소들의 관례와 같다.

## 익명 사용 통계 (2026-12-13, 모아보기부터)

만들기만 하고 얼마나 쓰이는지 몰랐다 — 그래서 **일일 방문 수·재방문 비율·머문 시간** 셋만 센다.
받는 곳은 통계 전용 Cloudflare 접수처 **`ddalkkak-stats`**(Workers + D1, `https://ddalkkak-stats.ddalkkak-stats.workers.dev/e`)의 `events` 표다(2026-12-29 Supabase `jjam-analytics` 에서 옮김).
접수처는 **쓰기만** 받고 읽는 주소는 없다. 읽기는 Cloudflare 대시보드의 D1 에서 본다(`day` 열 = 한국 시간 날짜). 접수처에 적힌 앱 이름·주소(출처)만 받으니, **새 사이트를 더하면 접수처의 목록에도 더한다.**

- 보내는 것: 앱 이름(`home`), 사건(`visit`·`leave`), 기기 무작위 번호(localStorage `jjam-device-id`), 방문 무작위 번호, 머문 초. **이름·계정·IP 는 저장하지 않는다.**
- 코드는 `home/index.html` 맨 아래 인라인 스크립트 하나다. 실제 주소(짬짬이.com)에서만 보내고 로컬·자동 브라우저는 세지 않는다.
- **다른 사이트로 넓힐 때**는 위 '여러 사이트에 한꺼번에 적용하지 않는다'를 지킨다. `APP` 값만 폴더 이름으로 바꾼다.
  기기 번호는 주소(출처)마다 따로라, 짬짬이.com 과 `shway81-droid.github.io` 의 사이트들은 같은 기기라도 번호가 다르다(github.io 아래 사이트끼리는 같다).
- **게임(`game/`, 2026-12-13 둘째)** 은 첫 화면 `game/index.html` 맨 아래에만 넣었다(게임 105개 페이지·`shared/` 에는 없다).
  첫 화면과 게임이 서로 다른 페이지라 **탭 하나를 방문 하나**로 센다 — 방문 번호를 sessionStorage `jjam-game-visit` 에 두고
  게임에서 돌아와도 같은 방문으로 친다(30분 넘게 비면 새 방문). 머문 시간 = 처음 연 때부터 마지막으로 첫 화면을 떠난 때까지(게임 시간 포함,
  게임에서 바로 탭을 닫으면 마지막 게임 시간은 빠진다). 사용자 결정. 첫 화면이 따로 있는 사이트로 넓힐 때 이 모양을 쓴다
  — sessionStorage 이름은 사이트마다 달리 한다(github.io 아래 사이트끼리 같은 탭에서 공유된다).
- **게임(3D)(`game3d/`, 2026-12-24)** 은 게임과 같은 모양이다(`APP` = `game3d`, 처음부터 넣었다). **퀴즈(3D)(`quiz3d/`, 2026-12-25)** 도 같다(`APP` = `quiz3d`).
- **나머지 짬짬이 사이트(2026-12-13 셋째, 한 PR)** — 모아보기·게임에서 두 모양을 확인한 뒤 사용자 결정으로 한꺼번에 넣었다
  (화면·기능을 바꾸지 않고 기록 스크립트만 붙이는 일이라). 각 사이트 `index.html` 맨 아래, 그 사이트 경로(`/<발행 저장소>/`)에서만 보낸다.
  - 탭 하나 = 방문 하나(게임 모양): **퀴즈**(`quiz`, sessionStorage `jjam-quiz-visit`), **사진**(`photo`, `jjam-photo-visit`, 칠판 `index.html` 과 열려라 사진 `surprise/index.html` 두 쪽에 같은 것).
  - 페이지 한 번 = 방문 하나(모아보기 모양): 한국사 `history` · 낱말 `word` · 이야기 `story` · 영상 `video` · 그리기 `draw` · 그림책 `picturebook` · 받아쓰기 `dictation` · 종이접기 `fold` · 기억력 `memory`(2026-12-13, 처음부터) · 글쓰기 `writing`(2026-12-23, 처음부터).
  - 선생님 정답 창(사진 `answer.html`·`surprise/answer.html`, 낱말 `people.html`)에는 넣지 않는다 — 같은 선생님이 새 창으로 열어 방문이 두 번 세어진다.
  - **수업영상(`1min/`)은 넣지 않는다**(사용자 결정).
- 바깥 사이트: 합주디딤돌(`ensemble-classroom` 저장소, `ensemble-probe.onrender.com`, 선생님 쪽 `ensemble`·학생 태블릿 `ensemble-student` 나눠 셈 — 그 저장소 PR #3),
  딸깍 보결(`ttalkkak-bogyul`)은 저장소마다 따로 한다. 새 사이트를 만들면 처음부터 같은 스크립트를 넣는다(`APP` = 폴더 이름).

## 수업 주제로 찾기 (`home/standards.html`, 2026-12-24)

모아보기에 딸린 한 쪽이다. 주소 `https://짬짬이.com/standards.html`. 학년 → 과목 → 주제를 고르거나 낱말로 찾아 활동을 바로 연다.
옛 이름은 '성취기준으로 찾기'였다. **2026-12-28 첫 화면에 카드를 달고 이름을 바꿨다**(사용자 결정). 카드는 `class="card finder"` 라 사이트 카드 수(열다섯)에 세지 않는다 — 어느 폭에서나 맨 앞(왼쪽 위)이고, 1040px 이하는 맨 위 한 줄을 다 쓴다. 8열 2줄이 꽉 찼으니 사이트를 하나 더하면 셋째 줄이 생긴다 — 배치부터 정한다. 같은 날 `noindex` 를 지우고 `sitemap.xml` 에 더했다.

- `home/data/standards.json` 은 **생성물이다. 손으로 고치지 마라.** `docs/curriculum/` 의 아래 파일을 고치고 `node docs/curriculum/build.mjs` 를 돌린다(`--check` 는 `home.yml` 이 돌린다 — 없어진 게임·영상을 가리키면 멈춘다).
  - `links.txt` 성취기준과 활동의 연결 · `topics.txt` 주제 이름과 그림 · `grades.txt` 3~6학년을 학년별로 나눈 근거 · `icons.json` 카드 그림(Tabler Icons, MIT) · `standards.json` 고시 원문.
- 게임·퀴즈·영상을 지우거나 이름을 바꾸면 이 검사가 걸린다. `links.txt` 를 함께 고친다.
- 통계는 `APP = 'standards'`, 펼친 성취기준 번호는 사건 `standard` 로 센다. D1 에서 `events` 의 `event = 'standard'` 를 본다(번호는 `detail`). 찾은 낱말은 보내지 않고 그 기기에만 둔다(`jjam-standards-recent`).
- 설계와 바뀐 까닭: `docs/superpowers/specs/2026-12-23-standards-finder-design.md`.
