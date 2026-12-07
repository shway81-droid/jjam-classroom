import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  modeFor, blurPxForStep, tileOrder, tilesRemovedAt, coveredRatio, TOTAL_STEPS,
} from '../js/reveal.js';

test('mix 모드는 같은 id면 항상 같은 모드', () => {
  assert.equal(modeFor('snack-01', 'mix'), modeFor('snack-01', 'mix'));
  // blur/tile 설정은 그대로 그 모드.
  assert.equal(modeFor('anything', 'blur'), 'blur');
  assert.equal(modeFor('anything', 'tile'), 'tile');
});

test('blur는 단조 감소, 끝에 0', () => {
  assert.ok(blurPxForStep(0) > blurPxForStep(3));
  assert.equal(blurPxForStep(TOTAL_STEPS), 0);
});

test('tileOrder는 seed 같으면 동일 순열', () => {
  assert.deepEqual(tileOrder(4, 3, 'x'), tileOrder(4, 3, 'x'));
  assert.equal(new Set(tileOrder(4, 3, 'x')).size, 12);
});

test('tilesRemovedAt는 처음 0, 끝에 전부', () => {
  assert.equal(tilesRemovedAt(0, TOTAL_STEPS, 12), 0);
  assert.equal(tilesRemovedAt(TOTAL_STEPS, TOTAL_STEPS, 12), 12);
  assert.ok(tilesRemovedAt(3, TOTAL_STEPS, 12) > tilesRemovedAt(1, TOTAL_STEPS, 12));
});

test('coveredRatio는 처음 1, 끝 0', () => {
  assert.equal(coveredRatio(0), 1);
  assert.equal(coveredRatio(TOTAL_STEPS), 0);
});
