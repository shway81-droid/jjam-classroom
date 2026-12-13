// 문장 고르기 테스트 — 무작위는 주입해서 결정적으로
import test from 'node:test';
import assert from 'node:assert/strict';
import { pickSentence } from '../js/pick.js';

const S = (id, stage, extra = {}) => ({ id, stage, text: '가나다라마바', ...extra });
const all = [S('s02-01', 2), S('s02-02', 2), S('s02-03', 2), S('s03-01', 3), S('s02-h', 2, { hidden: true })];
const base = { recent: [], usedThisGame: new Set(), playable: () => true };
const ids = (opts) => {
  const out = new Set();
  for (const r of [0, 0.2, 0.5, 0.7, 0.99]) out.add(pickSentence(all, 2, { ...base, ...opts, random: () => r })?.id);
  return out;
};

test('그 단계 문장만, 숨긴 것은 빼고', () => {
  assert.deepEqual([...ids({})].sort(), ['s02-01', 's02-02', 's02-03']);
});
test('recent 에 든 것은 안 나온다', () => {
  assert.deepEqual([...ids({ recent: ['s02-01', 's02-02'] })], ['s02-03']);
});
test('다 recent 면 그래도 하나 나온다', () => {
  const r = pickSentence(all, 2, { ...base, recent: ['s02-01', 's02-02', 's02-03'], random: () => 0 });
  assert.ok(r && r.stage === 2);
});
test('usedThisGame 은 recent 를 무시해도 절대 안 나온다', () => {
  const opts = { recent: ['s02-02', 's02-03'], usedThisGame: new Set(['s02-01']) };
  for (const r of [0, 0.4, 0.99]) {
    const p = pickSentence(all, 2, { ...base, ...opts, random: () => r });
    assert.notEqual(p.id, 's02-01');
  }
});
test('playable 거짓은 안 나온다', () => {
  assert.deepEqual([...ids({ playable: (s) => s.id === 's02-03' })], ['s02-03']);
});
test('후보가 0 이면 null', () => {
  assert.equal(pickSentence(all, 9, { ...base }), null);
  assert.equal(pickSentence(all, 2, { ...base, playable: () => false }), null);
  assert.equal(pickSentence(all, 2, { ...base, usedThisGame: new Set(['s02-01', 's02-02', 's02-03']) }), null);
});
test('random 이 1 에 가까워도 범위를 넘지 않는다', () => {
  assert.ok(pickSentence(all, 2, { ...base, random: () => 0.9999999 }));
});
