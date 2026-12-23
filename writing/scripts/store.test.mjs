import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open, clean, defaults, KEY } from '../js/store.js';

const IDS = ['day', 'imagine', 'mix'];
const fake = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), m }; };

test('처음에는 기본 설정 — 보통·마지막 문장·사라짐 켬·서랍 모두', () => {
  const s = open(fake()).settings(IDS);
  assert.deepEqual(s, { grade: 'mid', level: 'normal', drawers: IDS, goal: { kind: 'time', value: 5 }, cut: 'sentence', gentle: false, sound: true });
});

test('저장하고 다시 읽는다. 접두는 jjam-writing:', () => {
  const st = fake();
  const a = open(st);
  a.saveSettings({ ...defaults(IDS), grade: 'low', drawers: ['mix'], goal: { kind: 'chars', value: 200 }, gentle: true });
  assert.ok([...st.m.keys()].every((k) => k.startsWith(KEY)));
  const s = open(st).settings(IDS);
  assert.equal(s.grade, 'low');
  assert.deepEqual(s.drawers, ['mix']);
  assert.deepEqual(s.goal, { kind: 'chars', value: 200 });
  assert.equal(s.gentle, true);
});

test('낡거나 망가진 값은 바로잡는다 — 서랍은 하나 이상', () => {
  const s = clean({ grade: 'x', level: 3, drawers: ['gone'], goal: { kind: 'time', value: 7 }, cut: 'page', gentle: 'yes' }, IDS);
  assert.deepEqual(s, defaults(IDS));
  const st = fake();
  st.setItem(KEY + 'settings', '{망가짐');
  assert.deepEqual(open(st).settings(IDS), defaults(IDS));
});

test('내 글 서랍은 수 제한 없이 새 글이 앞, 지우기·모두 지우기', () => {
  const s = open(fake());
  for (let i = 1; i <= 300; i += 1) assert.equal(s.keep({ no: i, body: `글 ${i}`, at: i }), true);
  assert.equal(s.drawer().length, 300);
  assert.equal(s.drawer()[0].at, 300);
  assert.equal(s.drawer()[299].at, 1);
  assert.equal(s.drop(300).length, 299);
  assert.deepEqual(s.clearDrawer(), []);
  assert.deepEqual(s.drawer(), []);
});

test('저장 공간이 가득 차면 keep 이 false, 먼저 있던 글은 그대로', () => {
  const st = fake();
  const s = open(st);
  assert.equal(s.keep({ no: 1, at: 1 }), true);
  st.setItem = () => { throw new Error('가득 참'); };
  assert.equal(s.keep({ no: 2, at: 2 }), false);
  assert.deepEqual(s.drawer().map((p) => p.at), [1]);
});

test('localStorage 가 막혀도 멈추지 않고 메모리로 돈다', () => {
  const blocked = { getItem: () => { throw new Error('막힘'); }, setItem: () => { throw new Error('막힘'); } };
  for (const st of [blocked, null]) {
    const s = open(st);
    assert.deepEqual(s.settings(IDS), defaults(IDS));
    s.saveRecent([3, 4]);
    assert.deepEqual(s.recent(), [3, 4]);
    s.keep({ no: 1, at: 1 });
    assert.equal(s.drawer().length, 1);
  }
});
