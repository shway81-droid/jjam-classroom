/* 소수의 나눗셈 — 6수01-14, 6수01-15 */
'use strict';
courseQuiz({ types: [whole, byWhole, two, point] });

// 값이 v(소수 k자리)인 답과, 소수점 자리만 다른 오답
function made(q, v, k, why) { return CK.askN(q, v * 10, k + 1, [v * 100, v, v * 10 + 100, v * 10 - 100, v * 10 + 10], '', why); }

function whole(rnd) {
  var b = CK.pick(rnd, [2, 4, 5, 8, 20, 25]), a = CK.int(rnd, 1, 40), v = a * 1000 / b;
  if (a % b === 0) return null;
  return CK.ask(a + ' ÷ ' + b + '의 몫을 소수로 나타내면?', CK.dec(v, 3), [v * 10, v / 10, v + 100, v - 100, v + 500, v + 1000].filter(function (x) { return x > 0 && x === Math.floor(x); }).map(function (x) { return CK.dec(x, 3); }), '나누어떨어질 때까지 0을 내려 계산합니다.');
}
function byWhole(rnd) {
  var v = CK.int(rnd, 12, 99), b = CK.int(rnd, 2, 9), k = CK.int(rnd, 1, 2);
  if (v % 10 === 0) return null;
  return made(CK.dec(v * b, k) + ' ÷ ' + b + ' = ?', v, k, v * b + ' ÷ ' + b + ' = ' + v + '이고, 소수점은 나누어지는 수의 자리에 맞춥니다.');
}
function two(rnd) {
  var b = CK.int(rnd, 2, 29), v = CK.int(rnd, 2, 25), t = rnd() < .5;
  if (b % 10 === 0 || v % 10 === 0) return null;
  if (t) return made(CK.dec(b * v, 1) + ' ÷ ' + CK.dec(b, 1) + ' = ?', v, 0, '나누는 수가 자연수가 되게 똑같이 10배 합니다. ' + b * v + ' ÷ ' + b + ' = ' + v);
  return made(CK.dec(b * v, 2) + ' ÷ ' + CK.dec(b, 1) + ' = ?', v, 1, '똑같이 10배 하면 ' + CK.dec(b * v, 1) + ' ÷ ' + b + ' = ' + CK.dec(v, 1) + '입니다.');
}
function point(rnd) {
  var v = CK.int(rnd, 21, 99), b = CK.int(rnd, 3, 9), k = CK.int(rnd, 1, 2);
  if (v % 10 === 0 || v * b % 10 === 0) return null;
  return CK.ask(v * b + ' ÷ ' + b + ' = ' + v + '입니다.<br>' + CK.dec(v * b, k) + ' ÷ ' + b + ' = ?', CK.dec(v, k), [0, 1, 2, 3].filter(function (x) { return x !== k; }).map(function (x) { return CK.dec(v, x); }), '나누어지는 수가 ' + CK.frac(1, Math.pow(10, k)) + '배가 되면 몫도 ' + CK.frac(1, Math.pow(10, k)) + '배가 됩니다.');
}
