import test from 'node:test';
import assert from 'node:assert/strict';
import { TEAM_SIZES, goalDefault, clampGoal, createGame } from '../js/team.js';

test('모둠 수 선택지와 목표 기본값', () => {
  assert.deepEqual(TEAM_SIZES, [3, 4, 5, 6, 7, 8]);
  assert.equal(goalDefault(10), 7);
  assert.equal(goalDefault(20), 14);
  assert.equal(goalDefault(5), 4);
  assert.equal(goalDefault(1), 1);
});

test('기억한 목표를 문항 수 안으로 맞춘다', () => {
  assert.equal(clampGoal(0, 10), 1);
  assert.equal(clampGoal(30, 20), 20);
  assert.equal(clampGoal(9, 10), 9);
  assert.equal(clampGoal(undefined, 10), 7);
});

test('맞히면 차례 모둠에 별 하나, 차례는 다음 모둠으로', () => {
  const g = createGame(4, 3);
  g.enter(0);
  assert.equal(g.turn(), 0);
  assert.equal(g.award(), true);
  assert.deepEqual(g.stars(), [1, 0, 0, 0]);
  assert.equal(g.awardedAt(0), 0);
  g.enter(1);
  assert.equal(g.turn(), 1);
});

test('한 사진에 별은 한 번', () => {
  const g = createGame(4, 3);
  g.enter(0);
  g.award();
  assert.equal(g.canAward(), false);
  assert.equal(g.award(), false);
  assert.equal(g.total(), 1);
});

test('다음 모둠에게 — 한 바퀴 돌면 더 넘길 수도 맞힐 수도 없다', () => {
  const g = createGame(4, 3);
  g.enter(0);
  assert.equal(g.pass(), true);
  assert.equal(g.turn(), 1);
  g.pass(); g.pass();
  assert.equal(g.turn(), 3);
  assert.equal(g.tried(0), 4);
  assert.equal(g.canPass(), false);
  assert.equal(g.pass(), false);
  assert.equal(g.canAward(), true);
  // 마지막 모둠도 못 맞혀서 정답을 보면 다음 사진은 그다음 모둠부터
  g.enter(1);
  assert.equal(g.turn(), 0);
});

test('넘긴 모둠이 맞히면 그 모둠이 별을 받는다', () => {
  const g = createGame(5, 3);
  g.enter(0);
  g.pass();
  g.award();
  assert.deepEqual(g.stars(), [0, 1, 0, 0, 0]);
  g.enter(1);
  assert.equal(g.turn(), 2);
});

test('되돌리기 — 마지막 별을 취소하고 그 사진에 다시 줄 수 있다', () => {
  const g = createGame(4, 3);
  g.enter(0); g.award();
  g.enter(1); g.award();
  assert.equal(g.undo(), 1);
  assert.deepEqual(g.stars(), [1, 0, 0, 0]);
  assert.equal(g.awardedAt(1), null);
  assert.equal(g.undo(), 0);
  assert.equal(g.undo(), null);
  assert.equal(g.total(), 0);
});

test('이전 사진으로 갔다 와도 별과 차례가 그대로', () => {
  const g = createGame(4, 3);
  g.enter(0); g.award();          // 0모둠 ★
  g.enter(1); g.pass();           // 1모둠 → 2모둠
  g.enter(0);
  assert.equal(g.canAward(), false);
  g.enter(1);
  assert.equal(g.turn(), 2);
  assert.equal(g.total(), 1);
});

test('반 목표 도달', () => {
  const g = createGame(4, 2);
  assert.equal(g.goal, 2);
  g.enter(0); g.award();
  assert.equal(g.reached(), false);
  g.enter(1); g.award();
  assert.equal(g.reached(), true);
});
