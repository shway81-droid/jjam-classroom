import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, MAX_LIVES, REPLAYS, BOARD_SIZE, NAME_MAX, CORRECT_SHOW_MS, TEACHER_HOLD_MS, SYLLABLES, rate } from '../js/stages.js';

test('상수', () => {
  assert.equal(STAGES, 15);
  assert.equal(MAX_LIVES, 2);
  assert.equal(REPLAYS, 1);
  assert.equal(BOARD_SIZE, 10);
  assert.equal(NAME_MAX, 6);
  assert.equal(CORRECT_SHOW_MS, 2000);
  assert.equal(TEACHER_HOLD_MS, 3000);
});

test('rate: 1단계 1, 15단계 1.15, 줄지 않음', () => {
  assert.equal(rate(1), 1);
  assert.equal(rate(15), 1.15);
  for (let s = 2; s <= STAGES; s++) assert.ok(rate(s) >= rate(s - 1), `${s}단계`);
  for (let s = 1; s <= STAGES; s++) assert.equal(rate(s), Math.round(rate(s) * 100) / 100);
});

test('SYLLABLES: 15개, 이웃 단계 범위가 끊기지 않음', () => {
  assert.equal(SYLLABLES.length, 15);
  assert.deepEqual(SYLLABLES[0], [6, 8]);
  assert.deepEqual(SYLLABLES[14], [43, 45]);
  for (let i = 0; i < 14; i++) assert.equal(SYLLABLES[i][1], SYLLABLES[i + 1][0]);
});

test('특별 문장 — 5단계마다 하나, 칭호는 통과한 가장 높은 것', async () => {
  const { SPECIALS, titleFor } = await import('../js/stages.js');
  assert.deepEqual(Object.keys(SPECIALS).map(Number), [5, 10, 15]);
  assert.equal(titleFor(4), '');
  assert.equal(titleFor(5), SPECIALS[5].title);
  assert.equal(titleFor(14), SPECIALS[10].title);
  assert.equal(titleFor(15), SPECIALS[15].title);
});
