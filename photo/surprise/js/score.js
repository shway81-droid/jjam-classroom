/* —— 점수·판정 로직 ——
   자유경쟁 + 가변 별. DOM 을 모르는 순수 모듈이다.
   · 차례(turn) 개념이 없다 — 교사가 "맞힌 모둠"과 "별 수"를 그때그때 지정한다.
   · 많이 가려졌을 때 맞힐수록 별이 많다(starsForCover).
   · award 는 (모둠, 별)을 스택에 쌓아 undo 로 정확히 되돌린다(잘못 누른 경우 복구). */

// 모둠 수 선택지 — 사진(team.js)과 같은 3~8.
export const TEAM_SIZES = [3, 4, 5, 6, 7, 8];

/* 아직 가려진 비율(reveal.coveredRatio) → 별 1~3. 많이 가려졌을수록 높다.
   0.66 이상 3, 0.33 이상 2, 그 밑 1. 경계값은 높은 쪽으로 친다. */
export function starsForCover(coveredRatio) {
  if (coveredRatio >= 0.66) return 3;
  if (coveredRatio >= 0.33) return 2;
  return 1;
}

/* 반 전체 목표 별 수의 기본값 — 라운드 장수의 1.5배(올림), 최소 1. */
export function goalDefault(roundSize) {
  return Math.max(1, Math.round(roundSize * 1.5));
}

/* 모둠 teams 개, 목표 goal 로 점수판을 만든다.
   award(모둠번호, 별, 문항키?) → 성공하면 true. 모둠 번호가 범위를 벗어나거나,
     같은 문항키로 이미 준 적이 있으면 false(기록 안 함) — 같은 사진으로 되돌아가
     또 눌러도 별이 겹쳐 쌓이지 않게 한다(사진 team.js 의 문항별 1회 보호를 옮긴 것).
   undo() → 마지막 award 취소, 되돌릴 게 있으면 true. 그 문항키도 비워져 다시 줄 수 있다.
   awardOf(문항키) → 그 문항에 준 { team, add }, 없으면 null(되돌아갔을 때 표시 복원용). */
export function createScore(teams, goal) {
  const stars = new Array(teams).fill(0);
  const stack = []; // [{ team, add, key }]

  return {
    award(teamIdx, add, key) {
      if (teamIdx < 0 || teamIdx >= teams) return false;
      if (key != null && stack.some((e) => e.key === key)) return false;
      stars[teamIdx] += add;
      stack.push({ team: teamIdx, add, key });
      return true;
    },
    undo() {
      const last = stack.pop();
      if (!last) return false;
      stars[last.team] -= last.add;
      return true;
    },
    awardOf(key) {
      if (key == null) return null;
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i].key === key) return { team: stack[i].team, add: stack[i].add };
      }
      return null;
    },
    stars() {
      return stars.slice();
    },
    total() {
      return stars.reduce((a, b) => a + b, 0);
    },
    reached() {
      return stars.reduce((a, b) => a + b, 0) >= goal;
    },
  };
}
