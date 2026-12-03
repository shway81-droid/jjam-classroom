// 출제 고르기 테스트 (계획 Task B4)
import test from 'node:test';
import assert from 'node:assert/strict';
import { candidates, pickRound, levelCandidates, levelSplit, pickLevelRound } from '../js/pick.js';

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

/* —— 단계 한 판 —— */
const mk = (topic, kind, n) => Array.from({ length: n }, (_, i) => ({ id: `${topic}-${kind[0]}-${i}`, topic, kind, text: 'x' }));
const L1 = { n: 1, topics: ['a', 'b'], words: true };
const L5 = { n: 5, topics: ['c', 'd', 'e'], words: false };

test('levelCandidates — 단계의 주제만, 낱말 안 쓰는 단계는 낱말이 비었다', () => {
  const items = [...mk('a', 'word', 3), ...mk('a', 'sentence', 2), ...mk('b', 'sentence', 2), ...mk('z', 'sentence', 4), ...mk('c', 'word', 3)];
  const p1 = levelCandidates(items, null, L1, { dev: true });
  assert.equal(p1.word.length, 3);
  assert.equal(p1.sentence.length, 4);
  const p5 = levelCandidates(items, null, L5, { dev: true });
  assert.equal(p5.word.length, 0);
  assert.equal(p5.sentence.length, 0);
});

test('levelSplit — 쉬운 단계는 절반(내림)이 낱말, 모자라면 다른 쪽으로 채운다', () => {
  const pools = { word: mk('a', 'word', 20), sentence: mk('a', 'sentence', 18) };
  assert.deepEqual(levelSplit(L1, 10, pools), { word: 5, sentence: 5 });
  assert.deepEqual(levelSplit(L1, 5, pools), { word: 2, sentence: 3 });
  assert.deepEqual(levelSplit(L5, 10, pools), { word: 0, sentence: 10 });
  assert.deepEqual(levelSplit(L1, 10, { word: mk('a', 'word', 2), sentence: pools.sentence }), { word: 2, sentence: 8 });
  assert.deepEqual(levelSplit(L1, 10, { word: pools.word, sentence: mk('a', 'sentence', 3) }), { word: 7, sentence: 3 });
});

test('pickLevelRound — 낱말 먼저, 문장 뒤, 겹치지 않는다', () => {
  const pools = { word: [...mk('a', 'word', 10), ...mk('b', 'word', 10)], sentence: [...mk('a', 'sentence', 9), ...mk('b', 'sentence', 9)] };
  for (let k = 0; k < 20; k++) {
    const r = pickLevelRound(L1, pools, 10, []);
    assert.deepEqual(r.items.map((i) => i.kind), [...Array(5).fill('word'), ...Array(5).fill('sentence')]);
    assert.equal(new Set(r.items.map((i) => i.id)).size, 10);
    assert.equal(r.exhausted, false);
  }
});

test('pickLevelRound — 주제가 고루 섞인다(10문장, 주제 셋이면 4·3·3)', () => {
  const pools = { word: [], sentence: [...mk('c', 'sentence', 9), ...mk('d', 'sentence', 10), ...mk('e', 'sentence', 18)] };
  for (let k = 0; k < 30; k++) {
    const r = pickLevelRound(L5, pools, 10, []);
    const count = (t) => r.items.filter((i) => i.topic === t).length;
    assert.deepEqual([count('c'), count('d'), count('e')].sort(), [3, 3, 4]);
  }
});

test('pickLevelRound — 최근에 낸 것을 피하고, 다 쓰면 exhausted', () => {
  const pools = { word: [], sentence: [...mk('c', 'sentence', 6), ...mk('d', 'sentence', 6)] };
  const first = pickLevelRound(L5, pools, 10, []);
  const second = pickLevelRound(L5, pools, 10, first.items.map((i) => i.id));
  assert.equal(second.exhausted, true);
  assert.equal(second.items.length, 10);
  const fresh = pools.sentence.filter((i) => !first.items.some((f) => f.id === i.id)).map((i) => i.id);
  assert.ok(fresh.every((id) => second.items.some((i) => i.id === id)), '안 낸 2개는 반드시 들어간다');
  const recent = pools.sentence.slice(0, 4).map((i) => i.id);
  const third = pickLevelRound(L5, pools, 5, recent);
  assert.equal(third.exhausted, false);
  assert.ok(third.items.every((i) => !recent.includes(i.id)));
});
