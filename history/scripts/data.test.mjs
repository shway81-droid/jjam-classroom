// 문제 자료(data/topic1~7.js)와 방탈출 낱말(js/app.js 의 WORDS)을 본다.
// 내용이 교과서 안인지는 사람이 본다 — 여기서는 게임이 멈추거나 정답이 어긋나는 모양만 막는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const TOPICS = [];
for (let n = 1; n <= 7; n++) {
  vm.runInNewContext(readFileSync(new URL(`../data/topic${n}.js`, import.meta.url), 'utf8'), { TOPICS });
}
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const WORDS = vm.runInNewContext('(' + app.match(/const WORDS=(\{[\s\S]*?\n\});/)[1] + ')');

test('주제 7개가 1~7 번호로 하나씩 있다', () => {
  assert.deepEqual(TOPICS.map((t) => t.id).sort(), [1, 2, 3, 4, 5, 6, 7]);
  for (const t of TOPICS) {
    assert.ok(t.title && t.pages && t.unit, `주제 ${t.id} 의 이름·쪽이 비었다`);
    assert.ok(t.subs.length >= 2, `주제 ${t.id} 의 소주제가 너무 적다`);
  }
});

test('문제마다 보기 4개, 정답 번호와 소주제가 맞다', () => {
  for (const t of TOPICS) {
    assert.ok(t.quiz.length >= 30, `주제 ${t.id} 문제가 ${t.quiz.length}개뿐이다(기차 경주·말판에 모자란다)`);
    const seen = new Set();
    for (const q of t.quiz) {
      const at = `주제 ${t.id} 「${q.q}」`;
      assert.ok(q.q && q.e, `${at}: 문제나 해설이 비었다`);
      assert.ok(!seen.has(q.q), `${at}: 같은 문제가 두 번 있다`);
      seen.add(q.q);
      assert.equal(q.a.length, 4, `${at}: 보기가 4개가 아니다`);
      assert.equal(new Set(q.a).size, 4, `${at}: 같은 보기가 있다`);
      assert.ok(Number.isInteger(q.c) && q.c >= 0 && q.c < 4, `${at}: 정답 번호가 0~3 이 아니다`);
      assert.ok(Number.isInteger(q.s) && q.s >= 0 && q.s < t.subs.length, `${at}: 소주제 번호가 없다`);
    }
  }
});

test('방탈출 자물쇠 4개마다 문제가 3개 이상 있다', () => {
  for (const t of TOPICS) {
    assert.equal(t.locks.length, 4, `주제 ${t.id} 자물쇠가 4개가 아니다`);
    for (const l of t.locks) {
      const n = t.quiz.filter((q) => l.subs.includes(q.s)).length;
      assert.ok(n >= 3, `주제 ${t.id} 「${l.name}」 문제가 ${n}개뿐이다`);
    }
  }
});

test('방탈출 낱말은 주제마다 네 글자 낱말 4개', () => {
  for (const t of TOPICS) {
    const ws = WORDS[t.id];
    assert.equal(ws?.length, 4, `주제 ${t.id} 낱말이 4개가 아니다`);
    for (const w of ws) {
      assert.equal([...w.w].length, 4, `주제 ${t.id} 「${w.w}」 가 네 글자가 아니다`);
      assert.ok(w.d && w.e, `주제 ${t.id} 「${w.w}」 의 뜻풀이·해설이 비었다`);
    }
  }
});
