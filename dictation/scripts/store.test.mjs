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
  assert.doesNotThrow(() => s.pushRecent(1, ['a']));
  assert.deepEqual(s.recentIds(1), []);
  assert.equal(s.roundSize(), 10);
  assert.doesNotThrow(() => s.setRoundSize(5));
  assert.equal(s.revealMode(), 'all');
  assert.doesNotThrow(() => s.setRevealMode('one'));
});

test('판 크기 — 이상한 값이거나 예전의 3이면 10', () => {
  const b = memory();
  const s = createStore(b);
  b.setItem('jjam-dictation:roundSize', '"7"');
  assert.equal(s.roundSize(), 10);
  b.setItem('jjam-dictation:roundSize', 'not json');
  assert.equal(s.roundSize(), 10);
  b.setItem('jjam-dictation:roundSize', '3');
  assert.equal(s.roundSize(), 10);
  s.setRoundSize(5);
  assert.equal(s.roundSize(), 5);
  s.setRoundSize(4);
  assert.equal(s.roundSize(), 5);
});

test('정답 공개 방식 — 기본 한꺼번에, 이상한 값은 무시', () => {
  const b = memory();
  const s = createStore(b);
  assert.equal(s.revealMode(), 'all');
  s.setRevealMode('one');
  assert.equal(s.revealMode(), 'one');
  s.setRevealMode('half');
  assert.equal(s.revealMode(), 'one');
  b.setItem('jjam-dictation:revealMode', '"x"');
  assert.equal(s.revealMode(), 'all');
});

test('최근 기록 — 최신이 앞, 단계마다 따로, 최대 50, 접두사 jjam-dictation:', () => {
  const b = memory();
  const s = createStore(b);
  s.pushRecent(1, ['a', 'b']);
  s.pushRecent(1, ['c', 'a']);
  assert.deepEqual(s.recentIds(1), ['c', 'a', 'b']);
  assert.deepEqual(s.recentIds(2), []);
  s.pushRecent(3, Array.from({ length: 60 }, (_, i) => `x${i}`));
  assert.equal(s.recentIds(3).length, 50);
  s.clearRecent(1);
  assert.deepEqual(s.recentIds(1), []);
  assert.ok([...b.m.keys()].every((k) => k.startsWith('jjam-dictation:')));
});
