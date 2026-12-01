// 모둠 대항 — 차례제 별 주기와 반 목표. 화면(DOM)은 모른다.
//
// 차례: 사진마다 한 모둠씩 기회를 받는다. 못 맞히면 '다음 모둠에게'로 넘기고,
// 맞히면 그 모둠이 별 하나. 새 사진은 바로 앞 사진의 마지막 차례 다음 모둠부터.

export const TEAM_SIZES = [3, 4, 5, 6, 7, 8];

export function goalDefault(size) {
  return Math.max(1, Math.round(size * 0.7));
}

export function clampGoal(goal, size) {
  if (!Number.isFinite(goal)) return goalDefault(size);
  return Math.min(size, Math.max(1, Math.round(goal)));
}

export function createGame(teams, goal) {
  const stars = new Array(teams).fill(0);
  const rounds = new Map(); // at → { at, start, tried, awarded }
  const awards = []; // 별을 준 사진 at, 되돌리기 순서
  let cur = null;
  let latest = -1; // 처음 들어간 사진 중 가장 뒤

  const turnOf = (r) => (r.start + r.tried - 1) % teams;

  return {
    goal,
    enter(at) {
      if (!rounds.has(at)) {
        const start = latest < 0 ? 0 : (turnOf(rounds.get(latest)) + 1) % teams;
        rounds.set(at, { at, start, tried: 1, awarded: null });
        if (at > latest) latest = at;
      }
      cur = rounds.get(at);
    },
    turn: () => (cur ? turnOf(cur) : 0),
    tried: (at) => rounds.get(at)?.tried ?? 0,
    awardedAt: (at) => rounds.get(at)?.awarded ?? null,
    canAward: () => !!cur && cur.awarded === null,
    canPass: () => !!cur && cur.awarded === null && cur.tried < teams,
    award() {
      if (!this.canAward()) return false;
      cur.awarded = turnOf(cur);
      stars[cur.awarded] += 1;
      awards.push(cur.at);
      return true;
    },
    pass() {
      if (!this.canPass()) return false;
      cur.tried += 1;
      return true;
    },
    undo() {
      const at = awards.pop();
      if (at === undefined) return null;
      const r = rounds.get(at);
      stars[r.awarded] -= 1;
      r.awarded = null;
      return at;
    },
    stars: () => stars.slice(),
    total: () => stars.reduce((a, b) => a + b, 0),
    reached() { return this.total() >= goal; },
  };
}
