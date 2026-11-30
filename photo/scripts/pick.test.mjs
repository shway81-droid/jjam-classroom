import test from 'node:test';
import assert from 'node:assert/strict';
import { candidates, pickNext, levelsWith, RECENT_LIMIT } from '../js/pick.js';

const items = [
  { id: 'a', topic: '과자', level: 'easy' },
  { id: 'b', topic: '과자', level: 'hard' },
  { id: 'c', topic: '악기', level: 'easy' },
];

test('candidates: 주제 배열과 난이도로 거르고 데이터 순서를 지킨다', () => {
  assert.deepEqual(candidates(items, { topics: ['과자'], level: 'all' }).map(i => i.id), ['a', 'b']);
  assert.deepEqual(candidates(items, { topics: ['과자', '악기'], level: 'easy' }).map(i => i.id), ['a', 'c']);
  assert.deepEqual(candidates(items, { topics: ['악기'], level: 'hard' }), []);
  assert.deepEqual(candidates(items, { topics: [] }), []);
});

test('levelsWith: 고른 주제에 있는 난이도만, LEVELS 순서', () => {
  assert.deepEqual(levelsWith(items, ['과자']), ['easy', 'hard']);
  assert.deepEqual(levelsWith(items, ['악기']), ['easy']);
  assert.deepEqual(levelsWith(items, ['과자', '악기']), ['easy', 'hard']);
  assert.deepEqual(levelsWith(items, []), []);
});

test('pickNext: 소진·최근 회피·빈 풀', () => {
  assert.equal(RECENT_LIMIT, 50);
  assert.equal(pickNext([items[0]], { recentIds: ['a'] }).exhausted, true);
  assert.equal(pickNext(items, { recentIds: ['a', 'b'] }).item.id, 'c');
  assert.equal(pickNext([], {}), null);
});

test('pickNext: 같은 주제 3연속 회피, 그 주제뿐이면 허용', () => {
  const r = pickNext(items, { recentTopics: ['과자', '과자'], rng: () => 0 });
  assert.equal(r.item.id, 'c');
  const only = pickNext([items[0], items[1]], { recentTopics: ['과자', '과자'], rng: () => 0 });
  assert.equal(only.item.id, 'a');
});
