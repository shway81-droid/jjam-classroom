import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TEAM_SIZES, starsForCover, goalDefault, createScore } from '../js/score.js';

test('가려질수록 별이 많다', () => {
  assert.equal(starsForCover(0.9), 3);
  assert.equal(starsForCover(0.5), 2);
  assert.equal(starsForCover(0.1), 1);
});

test('별 경계값(0.66·0.33)은 높은 쪽으로', () => {
  assert.equal(starsForCover(0.66), 3);
  assert.equal(starsForCover(0.33), 2);
  assert.equal(starsForCover(0), 1);
});

test('모둠 수는 사진과 같은 3~8', () => {
  assert.deepEqual(TEAM_SIZES, [3, 4, 5, 6, 7, 8]);
});

test('목표 기본값은 라운드의 1.5배(올림), 최소 1', () => {
  assert.equal(goalDefault(10), 15);
  assert.equal(goalDefault(4), 6);
  assert.equal(goalDefault(1), 2);
  assert.equal(goalDefault(0), 1);
});

test('award/undo가 별과 목표 도달을 정확히 복구', () => {
  const s = createScore(3, 4);
  s.award(0, 3); s.award(1, 2);
  assert.deepEqual(s.stars(), [3, 2, 0]);
  assert.equal(s.total(), 5);
  assert.equal(s.reached(), true);
  s.undo();                 // 마지막(팀1 +2) 취소
  assert.deepEqual(s.stars(), [3, 0, 0]);
  assert.equal(s.reached(), false);
});

test('빈 상태에서 undo는 아무것도 바꾸지 않는다', () => {
  const s = createScore(3, 4);
  assert.equal(s.undo(), false);
  assert.deepEqual(s.stars(), [0, 0, 0]);
  assert.equal(s.total(), 0);
});
