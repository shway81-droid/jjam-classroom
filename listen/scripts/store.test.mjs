// 기억 테스트 — 저장이 실패해도 멈추지 않는가
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/store.js';

function memory() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
}
const entry = { name: '가나', stage: 3, replays: 0, lives: 2, at: '2026-12-10T01:00:00.000Z' };

test('setItem·getItem 이 던지는 곳에서도 예외가 없다', () => {
  const s = createStore({ getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } });
  assert.doesNotThrow(() => s.setBoard([entry]));
  assert.deepEqual(s.board(), []);
  assert.doesNotThrow(() => s.pushRecent(1, 'a'));
  assert.deepEqual(s.recent(1), []);
  assert.doesNotThrow(() => s.clearRecent(1));
});

test('깨진 JSON 이면 빈 표', () => {
  const b = memory();
  const s = createStore(b);
  b.setItem('jjam-listen:board', '{not json');
  assert.deepEqual(s.board(), []);
  b.setItem('jjam-listen:recent:2', '{oops');
  assert.deepEqual(s.recent(2), []);
});

test('표를 저장하고 다시 읽는다 — 키 이름 확인', () => {
  const b = memory();
  const s = createStore(b);
  s.setBoard([entry]);
  assert.ok(b.m.has('jjam-listen:board'));
  assert.deepEqual(s.board(), [entry]);
});

test('최근 문장 — 단계마다 따로, 최신이 앞, 지우기', () => {
  const b = memory();
  const s = createStore(b);
  s.pushRecent(2, 's02-01');
  s.pushRecent(2, 's02-02');
  s.pushRecent(2, 's02-01');
  s.pushRecent(3, 's03-01');
  assert.deepEqual(s.recent(2), ['s02-01', 's02-02']);
  assert.deepEqual(s.recent(3), ['s03-01']);
  assert.ok(b.m.has('jjam-listen:recent:2'));
  s.clearRecent(2);
  assert.deepEqual(s.recent(2), []);
  assert.deepEqual(s.recent(3), ['s03-01']);
});
