import test from 'node:test';
import assert from 'node:assert/strict';
import * as roster from '../js/roster.js';
import { numberItems, setsOf, nextInOrder } from '../js/roster.js';
import { SET_SIZE } from '../js/topics.js';

const items = [
  { id: 'a', topic: '과자', level: 'easy' },
  { id: 'b', topic: '과자', level: 'hard' },
  { id: 'c', topic: '악기', level: 'easy' },
];

test('numberItems: 전체 데이터 순서로 1부터', () => {
  const n = numberItems(items);
  assert.equal(n.get('a'), 1);
  assert.equal(n.get('c'), 3);
});

test('nextInOrder: 다음 자리, 끝에서 처음으로', () => {
  assert.deepEqual(nextInOrder(items, 2), { item: items[0], pos: 0, wrapped: true });
  assert.deepEqual(nextInOrder(items, 0), { item: items[1], pos: 1, wrapped: false });
  assert.equal(nextInOrder([], 0), null);
});

test('setsOf: SET_SIZE 씩 끊고 번호는 전체 기준', () => {
  const many = Array.from({ length: 25 }, (_, i) => ({ id: 'x' + i }));
  const nums = numberItems(many);
  const sets = setsOf(many, nums);
  assert.equal(SET_SIZE, 10);
  assert.deepEqual(sets.map(s => [s.start, s.size, s.from, s.to]), [[0, 10, 1, 10], [10, 10, 11, 20], [20, 5, 21, 25]]);
  const pool = [many[3], many[20]];
  assert.deepEqual(setsOf(pool, nums), [{ start: 0, size: 2, from: 4, to: 21 }]);
});

test('roster 는 SET_SIZE·LIVE_CHANNEL 을 다시 정의하지 않는다', () => {
  assert.equal(roster.SET_SIZE, undefined);
  assert.equal(roster.LIVE_CHANNEL, undefined);
});
