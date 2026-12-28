// 맞나 틀리나 · 구구단: 정답이 하나로 맞는가, 저울에 올리는 수와 쌓는 층수가 문제와 맞는가
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load(game) {
  let o; const el = { innerHTML: '' };
  vm.runInNewContext(fs.readFileSync(new URL(`../games/${game}/game.js`, import.meta.url), 'utf8'), { document: { getElementById: () => el }, pickQuiz: (x) => { o = x; }, Math });
  return o;
}
const calc = (t) => { const [a, op, b] = t.split(' '); return op === '+' ? +a + +b : op === '-' ? a - b : +a; };

test('맞나 틀리나: ⭕❌ 가 식의 참거짓과 같고, 저울이 기우는 쪽도 맞다', () => {
  const o = load('compare-tf'), signs = new Set();
  for (let i = 0; i < 200; i++) for (const q of o.make()) {
    const [, l, op, r] = q.q.match(/^(.+) ([<>=]) (\d+)$/), L = calc(l), R = +r, truth = op === '>' ? L > R : op === '<' ? L < R : L === R;
    assert.equal(q.options[q.a], truth ? '⭕' : '❌', q.q);
    assert.deepEqual([q.sides.L, q.sides.R, q.sides.sign], [L, R, L > R ? '>' : L < R ? '<' : '='], q.q); signs.add(q.sides.sign);
    assert.ok(q.sides.left[0] + (q.sides.left[1] || 0) >= 0);
    if (!truth) { const [, a, p, b] = q.why.match(/^바른 식은 (.+) ([<>=]) (\d+)$/); assert.ok(p === '>' ? calc(a) > +b : p === '<' ? calc(a) < +b : calc(a) === +b, q.why); }
  }
  assert.equal(signs.size, 3);
});

test('구구단: 보기 넷이 서로 다르고 정답은 하나, 쌓는 층수는 곱하는 수', () => {
  const o = load('times-quiz');
  for (let i = 0; i < 200; i++) {
    const list = o.make(); assert.equal(new Set(list.map((q) => q.q)).size, 10);
    for (const q of list) {
      const [x, , y] = q.q.split(' ').map(Number);
      assert.equal(new Set(q.options).size, 4); assert.equal(+q.options[q.a], x * y, q.q);
      assert.deepEqual([q.x, q.y, o.gain(q)], [x, y, y]);
    }
  }
});
