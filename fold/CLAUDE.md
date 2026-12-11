# 짬짬이 종이접기 (jjam-fold)

색종이 한 장으로 6번 안에 끝나는 쉬운 종이접기를, 화면이 **한 번씩 접히는 모습**으로 되풀이해 보여 주는 전자칠판용 정적 사이트.
요구사항·화면 원칙은 [짬짬이_종이접기_PRD.md](짬짬이_종이접기_PRD.md). **이 시리즈의 핵심은 화면 설계다** — PRD 2장의 원칙 7가지를 깨는 변경은 먼저 사용자에게 묻는다.

**아직 발행하지 않는다.** `scripts/sites.mjs` 의 `UPCOMING` 에 있다. 발행 신호·발행 확인·깨워 두기·바로가기·모아보기·공유 카드는
발행할 때 건다(명부 줄을 `SITES` 로 옮기고 `node scripts/check-sites.mjs` 가 가리키는 자리를 채운다).

## 규칙

- 빌드 도구 없음. Vanilla HTML/CSS/JS(ES modules). 외부 CDN·라이브러리·폰트 의존 금지. `package.json` 에 dependencies 없음.
- `npm test` = `node --test`(종이 계산·작품 데이터·서비스 워커) + `check-font-coverage`.
- `shared/jjam-switcher.js`, `scripts/check-font-coverage.mjs`, `assets/fonts/*` 다섯 파일은 **생성물이다. 손으로 고치지 마라.**
  루트에서 `node scripts/sync-shared.mjs` 로만 맞춘다.
- 다른 사이트 폴더·`home/`·`scripts/gen-og.mjs`·발행 워크플로는 발행 등록 전까지 고치지 않는다.
- 캐시: `var CACHE = 'jjam-fold-v1';`, `var PREFIX = 'jjam-fold-';`. activate 는 `k.startsWith(PREFIX) && k !== CACHE` 만 지운다.
- 강조색 `--accent: #3F8F3A`(잎 초록). 화면 기준 1280×720 에서 스크롤 없이 한 화면. 고친 뒤 이 크기에서 본다.
- 화면 글자는 웹폰트 서브셋에 있는 글자만 쓴다(`●`·`◎` 같은 기호는 없다 — CSS 도형으로 그린다). `check-font-coverage` 가 알려 준다.

## 종이 계산 (`js/engine.js`)

- 종이는 볼록 다각형 여러 장(층). 각 장 `{ pts, up: 'color'|'white', z }`. 한 변 100, 가운데 (0,0), y 는 아래로 커진다.
- **접기는 모두 "잡을 점(from)을 갖다 댈 점(to)에 맞춘다"로 적는다.** 접는 선은 두 점의 수직이등분선이다.
  선으로 자르고 from 쪽을 선에 대해 뒤집어 맨 위로 올린다. `top: true` 면 접히는 쪽의 가장 위층만 움직인다.
- 접는 움직임은 접히는 부분의 법선 방향 거리를 `cos(πt)` 배로 줄여 그린다(위에서 내려다본 회전). 반을 넘으면 면이 바뀐다.
- 뒤집기 `{ type: 'flip' }` 는 세로축 기준. 돌리기 `{ type: 'rotate', deg }` 는 엔진에 있지만 아직 작품에서 쓰지 않는다.
- **산 접기(뒤로 접기)·안으로 접어 넣기·펼치기는 없다.** 필요한 작품은 6단계 이하 원칙상 피한다. 넣어야 하면 PRD 6장에 먼저 적는다.

## 작품 더하기 (`js/models.js`)

1. 단계를 `{ from, to, top?, title, say }` 로 적는다. 꼭짓점 좌표는 파일 머리의 마름모·네모 좌표를 쓰고, 정확한 자리가 필요하면
   계산해서 상수로 둔다(컵 `CUP_T = 2 − √2`, 튤립 `TULIP_Y` 처럼 — 어림값을 손으로 적지 않는다).
2. `npm test` — 6단계 이하, 단계 이름 12자, 설명 40자, 잡을 점이 종이 위인지, 접을 때마다 종이가 실제로 움직이는지, 넓이 합 10000.
3. 브라우저에서 단계마다 본다 — 기계로 판정할 수 없는 마지막 관문은 **완성 모습이 그 작품처럼 보이는가**다.
4. `face` 로 완성 화면의 꾸미기(눈·코·문·토핑)를 덧그린다. 종이 계산과는 상관없다.

## 미리보기

`python3 -m http.server 8798 --directory fold` → http://localhost:8798/ (서비스 워커는 https 에서만 등록한다).
조작: `→` `Space` `PageDown` `Enter` 다음 · `←` `PageUp` 이전 · `R` 움직임 처음부터 · `Esc` 처음 화면 · `F` 전체화면.
