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

// 같은 사진으로 되돌아가 또 누르면(판정바가 다시 열려도) 별이 겹쳐 쌓이면 안 된다.
// 문항 키로 한 번만 받는다 — 사진 team.js 가 문항별로 한 번만 주던 보호를 옮긴 것이다.
test('같은 문항 키로 두 번 주면 두 번째는 겹쳐 쌓이지 않는다', () => {
  const s = createScore(3, 10);
  assert.equal(s.award(0, 2, 'A'), true);
  assert.equal(s.award(1, 3, 'A'), false);   // 같은 문항 — 거절, 기록 안 함
  assert.deepEqual(s.stars(), [2, 0, 0]);
  assert.equal(s.total(), 2);
});

test('awardOf 는 그 문항에 준 모둠과 별을 돌려주고, 없으면 null', () => {
  const s = createScore(3, 10);
  s.award(2, 3, 'A');
  assert.deepEqual(s.awardOf('A'), { team: 2, add: 3 });
  assert.equal(s.awardOf('B'), null);
  assert.equal(s.awardOf(undefined), null);
});

test('undo 뒤에는 그 문항을 다시 줄 수 있고 awardOf 도 비워진다', () => {
  const s = createScore(3, 10);
  s.award(0, 2, 'A');
  assert.equal(s.undo(), true);
  assert.equal(s.awardOf('A'), null);
  assert.equal(s.award(1, 3, 'A'), true);    // 되돌린 뒤라 다시 가능
  assert.deepEqual(s.awardOf('A'), { team: 1, add: 3 });
  assert.deepEqual(s.stars(), [0, 3, 0]);
});
