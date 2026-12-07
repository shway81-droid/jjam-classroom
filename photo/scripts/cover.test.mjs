// 홈 칠판 폴라로이드의 대표 사진 — 짬짬이 사진과 열려라 사진이 같은 규칙(js/cover.js)을 쓴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COVER, coverItem } from '../js/cover.js';

const items = [
  { id: 'food-02', topic: '음식' }, { id: 'food-01', topic: '음식' },
  { id: 'singer-03', topic: '가수' }, { id: 'singer-01', topic: '가수' },
];

test('정해 둔 대표 사진이 있으면 그것을 고른다', () => {
  assert.equal(COVER.음식, 'food-01');
  assert.equal(coverItem(items, '음식').id, 'food-01');
});

test('정해 둔 것이 없는 주제는 그 주제의 첫 사진을 고른다', () => {
  assert.equal(coverItem(items, '가수').id, 'singer-03');
});

test('사진이 없는 주제는 null', () => {
  assert.equal(coverItem(items, '과학자'), null);
});
