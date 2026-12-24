/* 분수의 곱셈 — 6수01-09 */
'use strict';
courseQuiz({ types: [byWhole, ofWhole, two, mixed] });

function proper(rnd, hi) { for (;;) { var d = CK.int(rnd, 2, hi), n = CK.int(rnd, 1, d - 1); if (CK.gcd(n, d) === 1) return [n, d]; } }

function byWhole(rnd) {
  var f = proper(rnd, 9), k = CK.int(rnd, 2, 9);
  return CK.askF(CK.frac(f[0], f[1]) + ' × ' + k + ' = ?', [f[0] * k, f[1]], [[f[0], f[1] * k], [f[0] * k, f[1] * k + 1], [f[0] + k, f[1]]], '분자에만 자연수를 곱합니다. ' + CK.frac(f[0] + '×' + k, f[1]));
}
function ofWhole(rnd) {
  var f = proper(rnd, 8), k = f[1] * CK.int(rnd, 2, 8), a = k / f[1] * f[0];
  return CK.askN(k + '의 ' + CK.frac(f[0], f[1]) + CK.josa(f[0], '은', '는') + '?', a, 0, [k / f[1], k - a, k / f[1] + f[0], a + f[1]], '', k + CK.josa(k, '을', '를') + ' ' + f[1] + CK.ro(f[1]) + ' 나눈 것의 ' + f[0] + '배이므로 ' + a + '입니다.');
}
function two(rnd) {
  var p = proper(rnd, 9), q = proper(rnd, 9);
  return CK.askF(CK.frac(p[0], p[1]) + ' × ' + CK.frac(q[0], q[1]) + ' = ?', [p[0] * q[0], p[1] * q[1]], [[p[0] * q[1], p[1] * q[0]], [p[0] + q[0], p[1] + q[1]], [p[0] * q[0], p[1] + q[1]]], '분자는 분자끼리, 분모는 분모끼리 곱합니다.');
}
function mixed(rnd) {
  var p = proper(rnd, 5), w = CK.int(rnd, 1, 3), q = proper(rnd, 6), n = w * p[1] + p[0];
  return CK.askF('<span class="cq-m">' + w + ' ' + CK.frac(p[0], p[1]) + '</span> × ' + CK.frac(q[0], q[1]) + ' = ?', [n * q[0], p[1] * q[1]], [[w * p[1] * q[1] + p[0] * q[0], p[1] * q[1]], [n * q[1], p[1] * q[0]], [n * q[0] + q[1], p[1] * q[1]]], '대분수를 가분수 ' + CK.frac(n, p[1]) + CK.ro(n) + ' 바꾸어 곱합니다.');
}
