# 짬짬이 사진 모둠 대항 별 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (Native — 사용자가 "진행해"로 바로 구현을 맡김). Steps use checkbox (`- [ ]`) syntax.

**Goal:** 설정에서 모둠 대항(3~8모둠)을 켜면 차례제로 별을 주고, 반 전체 별 합계를 목표와 함께 보여 준다.

**Architecture:** 별·차례 계산은 DOM 을 모르는 순수 모듈 `js/team.js`. `app.js` 는 그 상태를 그려 주고 버튼·키를 연결한다. 끄면 지금 흐름과 똑같다.

**Tech Stack:** Vanilla ES modules, `node --test`.

**Spec:** `photo/docs/superpowers/specs/2026-12-01-jjam-photo-team-stars-design.md`

## Global Constraints
- 모둠 수 선택지: 끄기(0), 3, 4, 5, 6, 7, 8. 기본 0.
- 목표 기본값 `Math.round(size * 0.7)` (10→7, 20→14), 최소 1, 최대 size.
- 키: Enter 맞혔어요, N(ㅜ) 다음 모둠에게, Z(ㅋ) 되돌리기, Space 정답 보기 → 다음. 끄면 Enter 는 지금처럼 Space 와 같다.
- 순위·1등 표시 금지. 새 문구는 Pretendard 부분 글꼴에 있는 글자만(`npm test` 의 글꼴 검사).
- 1280×720 에서 출제 화면이 스크롤 없이 들어가야 한다.

## Review Focus
- 한 사진에 별 두 번 — `award` 를 두 번 불러도 한 번만 오른다 (Task 1 테스트).
- 모든 모둠이 넘긴 뒤 — `canPass` 거짓, `canAward` 거짓 (Task 1 테스트).
- 되돌리기 후 그 사진에 다시 별을 줄 수 있다 (Task 1 테스트).
- ← 이전 사진으로 갔다 와도 별이 그대로이고 차례가 꼬이지 않는다 (Task 1 테스트: `enter(at)` 재호출).
- 목표가 문항 수보다 큰 값으로 기억돼 있다가 문항 수가 줄어든 경우 — `clampGoal` (Task 1 테스트).

---

### Task 1: 별·차례 모듈

**Files:** Create `photo/js/team.js`, Test `photo/scripts/team.test.mjs`

**Produces:**
- `TEAM_SIZES = [3,4,5,6,7,8]`
- `goalDefault(size) -> number`, `clampGoal(goal, size) -> number`
- `createGame(teams, goal)` → 객체:
  - `enter(at)` 사진 at 에 들어감(처음이면 시작 모둠 = 다음 차례, 다시 오면 기억한 상태)
  - `turn() -> number` 지금 차례 모둠(0-based), `tried(at) -> number` 이 사진에서 기회를 받은 모둠 수
  - `canAward() / canPass() -> boolean`, `award() -> boolean`, `pass() -> boolean`, `undo() -> number|null`(취소한 사진 at)
  - `stars() -> number[]`, `total() -> number`, `goal`, `reached() -> boolean`, `awardedAt(at) -> number|null`
- 차례 규칙: 다음 사진의 시작 모둠 = (이번 사진의 마지막 차례 + 1) % teams. 처음 들어간 사진만 정해짐.

- [ ] 테스트: 기본값(10→7, 20→14, 5→4, clamp 0→1, 30@20→20), 차례 순환, 한 번만 award, pass 소진, undo 후 재award, enter 재방문, reached.
- [ ] 구현, `node --test scripts/team.test.mjs` 통과, 커밋.

### Task 2: 설정 화면
**Files:** `photo/index.html` (#opt-team, #group-goal), `photo/js/app.js` (openSetup/start), `photo/css/style.css`
- 「모둠 대항」 행: 끄기(다 같이 외치기) / 4·5·6·7·8모둠. 켜면 「반 목표 별」 − n +.
- `store.saveSetup` 에 `teams`, `goal` 추가. 크기를 바꾸면 목표를 `goalDefault` 로 다시 잡는다.

### Task 3: 출제 화면
**Files:** 같음
- `#team-bar`: "우리 반 ★ n / goal" + 막대, 모둠 칸(차례 강조 `.is-turn`).
- 버튼 `#btn-award`(✓ 맞혔어요), `#btn-pass`(다음 모둠에게), `#btn-undo`(되돌리기) — 팀 모드에서만 보임.
- 맞혔어요 → award + 정답 공개. 목표 처음 도달 시 `celebrate()`.

### Task 4: 끝 화면 + 확인
- 팀 모드면 `#done-text` "오늘 우리 반 별 N개!" + 달성/목표까지 남은 개수.
- Edge 스크린샷 1280×720, 1920×1080. `npm test`. PR.
