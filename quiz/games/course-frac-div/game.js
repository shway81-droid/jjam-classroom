/* 분수의 나눗셈 — 6수01-10, 6수01-11 */
'use strict';
courseQuiz({ types: [whole, byWhole, turn, two, wholeByFrac] });

function proper(rnd, hi) { for (;;) { var d = CK.int(rnd, 2, hi), n = CK.int(rnd, 1, d - 1); if (CK.gcd(n, d) === 1) return [n, d]; } }

function whole(rnd) {
  var a = CK.int(rnd, 1, 12), b = CK.int(rnd, 3, 12);
  if (a % b === 0) return null;
  return CK.askF(a + ' ÷ ' + b + '의 몫을 분수로 나타내면?', [a, b], [[b, a], [1, b], [a, b * 2], [a, a + b]], '나누어지는 수가 분자, 나누는 수가 분모입니다.');
}
function byWhole(rnd) {
  var f = proper(rnd, 9), k = CK.int(rnd, 2, 7);
  return CK.askF(CK.frac(f[0], f[1]) + ' ÷ ' + k + ' = ?', [f[0], f[1] * k], [[f[0] * k, f[1]], [f[1], f[0] * k], [f[0] * k, f[1] * k + 1]], '÷ ' + k + CK.josa(k, '을', '를') + ' × ' + CK.frac(1, k) + CK.ro(1) + ' 바꾸어 계산합니다.');
}
function turn(rnd) {
  var p = proper(rnd, 9), q = proper(rnd, 9);
  function m(a, b) { return CK.frac(a[0], a[1]) + ' × ' + CK.frac(b[0], b[1]); }
  var r = [q[1], q[0]], s = [p[1], p[0]], a = p[0] * r[0] / (p[1] * r[1]);
  if (q[0] === q[1] || p[0] * p[0] === p[1] * p[1] || Math.abs(a - 1) < 1e-9) return null;
  return CK.ask(CK.frac(p[0], p[1]) + ' ÷ ' + CK.frac(q[0], q[1]) + CK.josa(q[0], '을', '를') + '<br>곱셈으로 바르게 바꾼 것은?', m(p, r), [m(p, q), m(s, q), m(s, r)], '나누는 수의 분자와 분모를 바꾸어 곱합니다.');
}
function two(rnd) {
  var p = proper(rnd, 9), q = proper(rnd, 9);
  return CK.askF(CK.frac(p[0], p[1]) + ' ÷ ' + CK.frac(q[0], q[1]) + ' = ?', [p[0] * q[1], p[1] * q[0]], [[p[0] * q[0], p[1] * q[1]], [p[1] * q[0], p[0] * q[1]], [p[0] * q[1] + 1, p[1] * q[0]]], CK.frac(p[0], p[1]) + ' × ' + CK.frac(q[1], q[0]) + CK.ro(q[1]) + ' 바꾸어 계산합니다.');
}
function wholeByFrac(rnd) {
  var f = proper(rnd, 9), a = f[0] * CK.int(rnd, 1, 6);
  return CK.askN(a + ' ÷ ' + CK.frac(f[0], f[1]) + ' = ?', a / f[0] * f[1], 0, [a * f[1], a / f[0], a / f[0] * f[1] + f[1], a / f[0] * f[1] - f[0]], '', a + ' × ' + CK.frac(f[1], f[0]) + ' = ' + a / f[0] * f[1] + '입니다.');
}
