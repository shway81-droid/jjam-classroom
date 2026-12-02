// 출제 고르기 테스트 (계획 Task B4)
import test from 'node:test';
import assert from 'node:assert/strict';
import { candidates, pickRound } from '../js/pick.js';

const W = (id, extra = {}) => ({ id, topic: 'liaison', kind: 'word', text: id, ...extra });
const S = (id, extra = {}) => ({ id, topic: 'liaison', kind: 'sentence', text: id, ...extra });
const voice = {
  clips: {
    w1: { normal: { file: 'audio/w1-normal-a.mp3' } },
    w2: { normal: { file: 'audio/w2-normal-a.mp3' } },
    s1: { normal: { file: 'a.mp3' }, slow: { file: 'b.mp3' } },
    s2: { normal: { file: 'a.mp3' } }, // 천천히가 없다
  },
};

test('candidates — 주제·종류, 숨김 빠짐, 소리 없는 것 빠짐', () => {
  const items = [W('w1'), W('w2', { hidden: true }), W('w3'), S('s1'), { ...W('x1'), topic: 'batchim' }];
  assert.deepEqual(candidates(items, voice, { topic: 'liaison', kind: 'word' }).map((i) => i.id), ['w1']);
});

test('candidates — dev 면 소리 없는 것도 들어온다(숨김은 여전히 빠짐)', () => {
  const items = [W('w1'), W('w2', { hidden: true }), W('w3')];
  assert.deepEqual(candidates(items, voice, { topic: 'liaison', kind: 'word', dev: true }).map((i) => i.id), ['w1', 'w3']);
});

test('candidates — 문장인데 천천히 소리가 없으면 빠진다', () => {
  assert.deepEqual(candidates([S('s1'), S('s2')], voice, { topic: 'liaison', kind: 'sentence' }).map((i) => i.id), ['s1']);
});

const pool = (n) => Array.from({ length: n }, (_, i) => W(`p${i}`));

test('pickRound — 풀이 판 크기보다 작으면 있는 만큼', () => {
  const r = pickRound(pool(3), 10, []);
  assert.equal(r.items.length, 3);
  assert.equal(new Set(r.items.map((i) => i.id)).size, 3);
});

test('pickRound — 풀이 비면 빈 판', () => {
  assert.deepEqual(pickRound([], 5, []).items, []);
});

test('pickRound — 최근에 낸 것은 빼고 고른다', () => {
  const recent = ['p0', 'p1', 'p2', 'p3'];
  for (let k = 0; k < 20; k++) {
    const r = pickRound(pool(10), 5, recent);
    assert.equal(r.items.length, 5);
    assert.equal(r.exhausted, false);
    assert.ok(r.items.every((i) => !recent.includes(i.id)));
  }
});

test('pickRound — 최근이 풀 전체면 기록을 접고 판 크기만큼', () => {
  const p = pool(6);
  const r = pickRound(p, 5, p.map((i) => i.id));
  assert.equal(r.exhausted, true);
  assert.equal(r.items.length, 5);
  assert.equal(new Set(r.items.map((i) => i.id)).size, 5);
});

test('pickRound — 안 낸 것이 모자라면 그것부터 넣고 나머지를 채운다', () => {
  const p = pool(6);
  const r = pickRound(p, 5, ['p0', 'p1', 'p2', 'p3']);
  assert.equal(r.exhausted, true);
  assert.equal(r.items.length, 5);
  assert.ok(r.items.some((i) => i.id === 'p4') && r.items.some((i) => i.id === 'p5'));
});
