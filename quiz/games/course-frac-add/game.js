/* 분모가 다른 분수의 덧셈과 뺄셈 — 6수01-08 */
'use strict';
courseQuiz({ types: [add, sub, addMixed, subMixed] });

function two(rnd) {
  for (;;) {
    var b = CK.int(rnd, 2, 12), d = CK.int(rnd, 2, 12), a = CK.int(rnd, 1, b - 1), c = CK.int(rnd, 1, d - 1), L = CK.lcm(b, d);
    if (b !== d && L <= 36 && CK.gcd(a, b) === 1 && CK.gcd(c, d) === 1) return { a: a, b: b, c: c, d: d, L: L, x: a * L / b, y: c * L / d };
  }
}
function why(t, op) { return '분모를 ' + t.L + CK.ro(t.L) + ' 통분하면 ' + CK.frac(t.x, t.L) + ' ' + op + ' ' + CK.frac(t.y, t.L) + '입니다.'; }

function add(rnd) {
  var t = two(rnd);
  return CK.askF(CK.frac(t.a, t.b) + ' + ' + CK.frac(t.c, t.d) + ' = ?', [t.x + t.y, t.L], [[t.a + t.c, t.b + t.d], [t.a + t.c, t.L], [t.x + t.y, t.L * 2]], why(t, '+'));
}
function sub(rnd) {
  var t = two(rnd);
  if (t.x <= t.y) return null;
  return CK.askF(CK.frac(t.a, t.b) + ' − ' + CK.frac(t.c, t.d) + ' = ?', [t.x - t.y, t.L], [[t.a - t.c, t.b - t.d], [t.a - t.c, t.L], [t.x + t.y, t.L], [t.x - t.y + 1, t.L]], why(t, '−'));
}
function mixed(w, n, d) { return '<span class="cq-m">' + w + ' ' + CK.frac(n, d) + '</span>'; }
function addMixed(rnd) {
  var t = two(rnd), p = CK.int(rnd, 1, 3), q = CK.int(rnd, 1, 3), a = (p + q) * t.L + t.x + t.y;
  return CK.askF(mixed(p, t.a, t.b) + ' + ' + mixed(q, t.c, t.d) + ' = ?', [a, t.L], [[(p + q) * (t.b + t.d) + t.a + t.c, t.b + t.d], [a - t.L, t.L], [a + t.L, t.L]], '자연수끼리, 분수끼리 더합니다. ' + why(t, '+'));
}
function subMixed(rnd) {
  var t = two(rnd), q = CK.int(rnd, 1, 3), p = q + CK.int(rnd, 1, 3), a = (p - q) * t.L + t.x - t.y;
  return CK.askF(mixed(p, t.a, t.b) + ' − ' + mixed(q, t.c, t.d) + ' = ?', [a, t.L], [[a + t.L, t.L], [(p - q) * t.L + Math.abs(t.x - t.y) + (t.x > t.y ? 1 : 0), t.L], [a + 1, t.L]],
    why(t, '−').replace('입니다.', '이고, ') + (t.x < t.y ? '자연수에서 1을 받아내립니다.' : '자연수는 자연수끼리 계산합니다.'));
}
