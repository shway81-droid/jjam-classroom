// 기억 테스트 — 저장이 실패해도 멈추지 않는가 (계획 Task B4)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/store.js';

function memory() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
}

test('setItem·getItem 이 던지는 곳에서도 예외가 없다', () => {
  const s = createStore({ getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } });
  assert.doesNotThrow(() => s.pushRecent('liaison', 'word', ['a']));
  assert.deepEqual(s.recentIds('liaison', 'word'), []);
  assert.equal(s.roundSize(), 5);
  assert.doesNotThrow(() => s.setRoundSize(3));
});

test('판 크기 — 이상한 값이면 5', () => {
  const b = memory();
  const s = createStore(b);
  b.setItem('jjam-dictation:roundSize', '"7"');
  assert.equal(s.roundSize(), 5);
  b.setItem('jjam-dictation:roundSize', 'not json');
  assert.equal(s.roundSize(), 5);
  s.setRoundSize(10);
  assert.equal(s.roundSize(), 10);
  s.setRoundSize(4);
  assert.equal(s.roundSize(), 10);
});

test('최근 기록 — 최신이 앞, 주제·종류마다 따로, 최대 50, 접두사 jjam-dictation:', () => {
  const b = memory();
  const s = createStore(b);
  s.pushRecent('liaison', 'word', ['a', 'b']);
  s.pushRecent('liaison', 'word', ['c', 'a']);
  assert.deepEqual(s.recentIds('liaison', 'word'), ['c', 'a', 'b']);
  assert.deepEqual(s.recentIds('liaison', 'sentence'), []);
  s.pushRecent('batchim', 'word', Array.from({ length: 60 }, (_, i) => `x${i}`));
  assert.equal(s.recentIds('batchim', 'word').length, 50);
  s.clearRecent('liaison', 'word');
  assert.deepEqual(s.recentIds('liaison', 'word'), []);
  assert.ok([...b.m.keys()].every((k) => k.startsWith('jjam-dictation:')));
});
