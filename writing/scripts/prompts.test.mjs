import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pick, list, byNo, remember, RECENT_MAX } from '../js/prompts.js';
import { validate } from './validate-data.mjs';

const real = JSON.parse(readFileSync(new URL('../data/prompts.json', import.meta.url), 'utf8'));
const P = (no, drawer, grade, season = null) => ({ no, drawer, grades: [grade], text: `주제 ${no}`, ask: ['가?', '나?'], starter: null, words: null, season });
const data = {
  drawers: [{ id: 'day' }, { id: 'imagine' }],
  prompts: [P(1, 'day', 'low'), P(2, 'day', 'low'), P(3, 'day', 'mid'), P(4, 'imagine', 'low'), P(5, 'imagine', 'low', [12])],
};

test('실제 주제 데이터가 규칙에 맞는다', () => {
  assert.deepEqual(validate(real), []);
});

test('검사가 잘못을 잡는다', () => {
  const broken = JSON.parse(JSON.stringify(real));
  broken.prompts[0].no = broken.prompts[1].no;
  broken.prompts[2].ask = ['하나뿐'];
  broken.retired = [broken.prompts[3].no];
  const errs = validate(broken).join('\n');
  assert.match(errs, /번호가 겹친다/);
  assert.match(errs, /질문 두 개/);
  assert.match(errs, /지운 번호/);
});

test('켜 둔 서랍과 학년 안에서만 고른다', () => {
  for (let i = 0; i < 50; i += 1) {
    const p = pick(data, { grade: 'low', drawers: ['day'], rand: () => i / 50 });
    assert.ok([1, 2].includes(p.no));
  }
  assert.equal(pick(data, { grade: 'high', drawers: ['day'] }), null);
});

test('최근에 나온 주제는 뺀다', () => {
  assert.equal(pick(data, { grade: 'low', drawers: ['day'], recent: [1], rand: () => 0 }).no, 2);
});

test('후보가 모두 최근이면 가장 오래전에 나온 쪽에서 고른다', () => {
  for (const r of [0, 0.5, 0.99]) {
    assert.equal(pick(data, { grade: 'low', drawers: ['day'], recent: [1, 2], rand: () => r }).no, 1);
    assert.equal(pick(data, { grade: 'low', drawers: ['day'], recent: [2, 1], rand: () => r }).no, 2);
  }
});

test('이번 달 season 이 맞으면 무게 3', () => {
  const opt = { grade: 'low', drawers: ['imagine'] };
  assert.equal(pick(data, { ...opt, month: 12, rand: () => 0.26 }).no, 5);   // 무게 1 : 3
  assert.equal(pick(data, { ...opt, month: 12, rand: () => 0.24 }).no, 4);
  assert.equal(pick(data, { ...opt, month: 3, rand: () => 0.26 }).no, 4);    // 무게 1 : 1
});

test('번호로 찾기는 설정과 상관없다', () => {
  assert.equal(byNo(data, '3').no, 3);
  assert.equal(byNo(data, 99), null);
  assert.equal(byNo(data, 'abc'), null);
});

test('최근 기억은 30개까지, 같은 번호는 뒤로 옮긴다', () => {
  let r = [];
  for (let i = 1; i <= 40; i += 1) r = remember(r, i);
  assert.equal(r.length, RECENT_MAX);
  assert.equal(r[0], 11);
  assert.deepEqual(remember([1, 2, 3], 1), [2, 3, 1]);
});

test('주제 고르기 — 학년·서랍 칸을 합치면 모든 주제가 빠짐없이, 번호 차례로 나온다', () => {
  assert.deepEqual(list(data, { grade: 'low', drawer: 'day' }).map((p) => p.no), [1, 2]);
  const seen = new Set();
  for (const d of real.drawers) for (const grade of ['low', 'mid', 'high']) {
    const nos = list(real, { grade, drawer: d.id }).map((p) => p.no);
    assert.ok(nos.length > 0, `${d.id}/${grade} 칸이 비었다`);
    assert.deepEqual(nos, [...nos].sort((a, b) => a - b));
    nos.forEach((n) => seen.add(n));
  }
  assert.equal(seen.size, real.prompts.length);
});
