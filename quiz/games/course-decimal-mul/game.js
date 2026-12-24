/* 소수의 곱셈 — 6수01-13 */
'use strict';
courseQuiz({ types: [byWhole, two, point, tens] });

function digit(rnd, lo, hi) { for (;;) { var n = CK.int(rnd, lo, hi); if (n % 10) return n; } }

// 답과 숫자는 같고 소수점 자리만 다른 보기를 함께 둔다
function made(q, v, k, extra, why) { return CK.askN(q, v * 10, k + 1, [v * 100, v].concat(extra.map(function (x) { return x * 10; }), [v * 10 + 100, v * 10 - 100, v * 10 + 10]), '', why); }

function byWhole(rnd) {
  var a = digit(rnd, 3, 39), b = CK.int(rnd, 2, 9), f = rnd() < .5;
  return made(f ? CK.dec(a, 1) + ' × ' + b + ' = ?' : b + ' × ' + CK.dec(a, 1) + ' = ?', a * b, 1, [Math.floor(a / 10) * 10 * b + (a % 10)], a + ' × ' + b + ' = ' + a * b + '이고, 소수 한 자리 수이므로 점을 한 칸 옮깁니다.');
}
function two(rnd) {
  var a = digit(rnd, 2, 25), b = digit(rnd, 2, 9);
  return made(CK.dec(a, 1) + ' × ' + CK.dec(b, 1) + ' = ?', a * b, 2, [a * 10 + b * 10], a + ' × ' + b + ' = ' + a * b + '이고, 소수점을 두 칸 옮깁니다.');
}
function point(rnd) {
  var a = digit(rnd, 12, 49), b = digit(rnd, 12, 29), p = CK.int(rnd, 0, 2), r = CK.int(rnd, p ? 0 : 1, 2), k = p + r, v = a * b;
  if (k > 3) return null;
  return CK.ask(a + ' × ' + b + ' = ' + v + '입니다.<br>' + CK.dec(a, p) + ' × ' + CK.dec(b, r) + ' = ?', CK.dec(v, k), [k + 1, k - 1, k + 2, k - 2].filter(function (x) { return x >= 0; }).map(function (x) { return CK.dec(v, x); }), '곱하는 두 수의 소수점 아래 자리 수를 더하면 ' + k + '자리입니다.');
}
function tens(rnd) {
  var a = digit(rnd, 101, 999), up = rnd() < .5, e = CK.int(rnd, 1, 2), t = up ? String(Math.pow(10, e)) : CK.dec(1, e), k = up ? 2 - e : 2 + e;
  return CK.ask(CK.dec(a, 2) + ' × ' + t + ' = ?', CK.dec(a, k), [2 + e, 2 - e, 2, 1, 3].filter(function (x) { return x !== k; }).map(function (x) { return CK.dec(a, x); }), '소수점이 ' + (up ? '오른쪽' : '왼쪽') + '으로 ' + e + '칸 옮겨집니다.');
}
