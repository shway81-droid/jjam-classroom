/* 약수와 배수 — 6수01-04, 6수01-05 */
'use strict';
courseQuiz({ types: [divisor, multiple, howMany, gcd, lcm, both] });

function divs(n) { var r = []; for (var i = 1; i <= n; i++) if (n % i === 0) r.push(i); return r; }
function pair(rnd) {
  for (;;) {
    var g = CK.int(rnd, 2, 8), a = g * CK.int(rnd, 1, 6), b = g * CK.int(rnd, 1, 6);
    if (a < b && b <= 48 && CK.gcd(a, b) > 1 && b % a) return [a, b];
  }
}
function names(p) { return p[0] + CK.josa(p[0], '과', '와') + ' ' + p[1]; }

function divisor(rnd) {
  var n = CK.pick(rnd, [12, 15, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48]), d = divs(n).slice(1, -1), a = CK.pick(rnd, d), o = [];
  for (var i = 2; i < n; i++) if (n % i) o.push(i);
  return CK.ask(n + '의 약수는?', String(a), CK.shuffle(rnd, o.filter(function (x) { return x <= Math.max(12, a + 6); })).map(String), n + ' ÷ ' + a + ' = ' + n / a + CK.ro(n / a) + ' 나누어떨어집니다.');
}
function multiple(rnd) {
  var n = CK.int(rnd, 3, 12), k = CK.int(rnd, 3, 12), a = n * k;
  return CK.ask(n + '의 배수는?', String(a), CK.shuffle(rnd, [1, -1, 2, -2, 3]).map(function (d) { return a + d; }).filter(function (x) { return x % n; }).map(String), n + ' × ' + k + ' = ' + a + '입니다.');
}
function howMany(rnd) {
  var n = CK.pick(rnd, [6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 25, 27, 28, 30]), d = divs(n), a = d.length;
  return CK.askN(n + '의 약수는 모두 몇 개일까요?', a, 0, [a - 2, a - 1, a + 1, a + 2], '개', '약수는 ' + d.join(', ') + '입니다.');
}
function gcd(rnd) {
  var p = pair(rnd), a = CK.gcd(p[0], p[1]);
  return CK.askN(names(p) + '의 최대공약수는?', a, 0, [CK.lcm(p[0], p[1]), a / 2, a / 3, a * 2, p[1] - p[0], 1, a + 1], '', '두 수의 공약수 가운데 가장 큰 수는 ' + a + '입니다.');
}
function lcm(rnd) {
  var p = pair(rnd), a = CK.lcm(p[0], p[1]);
  return CK.askN(names(p) + '의 최소공배수는?', a, 0, [p[0] * p[1], CK.gcd(p[0], p[1]), a * 2, p[0] + p[1]], '', '두 수의 공배수 가운데 가장 작은 수는 ' + a + '입니다.');
}
function both(rnd) {
  var p = pair(rnd), L = CK.lcm(p[0], p[1]), k = CK.int(rnd, 1, 2);
  if (L > 120) return null;
  return CK.ask(names(p) + '의 공배수는?', String(L * k), CK.shuffle(rnd, [p[0] * 3, p[1] * 2, p[1] * 3, L + p[0], L + p[1], p[0] * 5]).filter(function (x) { return x % L; }).map(String), '공배수는 최소공배수 ' + L + '의 배수입니다.');
}
