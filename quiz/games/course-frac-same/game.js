/* 분모가 같은 분수의 덧셈과 뺄셈 — 4수01-15 */
'use strict';
courseQuiz({ types: [add, sub, addMixed, subMixed, fromWhole] });

// 4학년은 약분을 배우지 않았으므로 줄이지 않는다. 분자가 크면 대분수로만 바꾼다
function num(n, d) { var w = Math.floor(n / d), r = n % d; return !r ? String(w) : w ? '<span class="cq-m">' + w + ' ' + CK.frac(r, d) + '</span>' : CK.frac(n, d); }
function ask(q, a, c, d, why) {   // c 는 [분자, 분모]. 값이 같은 보기는 뺀다
  var seen = [[a, d]];
  c.concat([[a + 1, d], [a + d, d], [a - 1, d], [a + 2, d], [a + 3, d]]).forEach(function (x) { if (x[0] > 0 && !seen.some(function (y) { return x[0] * y[1] === y[0] * x[1]; })) seen.push(x); });
  return CK.ask(q + ' = ?', num(a, d), seen.slice(1).map(function (x) { return num(x[0], x[1]); }), why);
}
function add(rnd) {
  var d = CK.int(rnd, 4, 12), a = CK.int(rnd, 1, d - 1), b = CK.int(rnd, 1, d - 1), s = a + b;
  return ask(CK.frac(a, d) + ' + ' + CK.frac(b, d), s, [[s, 2 * d]], d, '분모는 그대로 두고 분자끼리 더합니다. ' + a + ' + ' + b + ' = ' + s);
}
function sub(rnd) {
  var d = CK.int(rnd, 4, 12), a = CK.int(rnd, 2, d - 1), b = CK.int(rnd, 1, a - 1);
  return ask(CK.frac(a, d) + ' − ' + CK.frac(b, d), a - b, [[a + b, d]], d, '분모는 그대로 두고 분자끼리 계산합니다. ' + a + ' − ' + b + ' = ' + (a - b));
}
function two(rnd) { var d = CK.int(rnd, 3, 11); return { d: d, a: CK.int(rnd, 1, d - 1), b: CK.int(rnd, 1, d - 1), p: CK.int(rnd, 1, 4), q: CK.int(rnd, 1, 4) }; }
function addMixed(rnd) {
  var t = two(rnd), d = t.d, s = (t.p + t.q) * d + t.a + t.b;
  return ask(num(t.p * d + t.a, d) + ' + ' + num(t.q * d + t.b, d), s, [[(t.p + t.q) * 2 * d + t.a + t.b, 2 * d], [s - d, d], [s + d, d]], d, '자연수끼리, 분수끼리 더합니다.' + (t.a + t.b >= d ? ' 분수 부분의 합이 1과 같거나 크면 자연수로 받아올립니다.' : ''));
}
function subMixed(rnd) {
  var t = two(rnd), d = t.d, x = Math.max(t.p, t.q) + 1, y = Math.min(t.p, t.q), s = (x - y) * d + t.a - t.b;
  if (t.a === t.b) return null;
  return ask(num(x * d + t.a, d) + ' − ' + num(y * d + t.b, d), s, [t.a < t.b ? [(x - y) * d + t.b - t.a, d] : [s - d, d], [s + d, d]], d, t.a < t.b ? '분수끼리 뺄 수 없으면 자연수에서 1을 ' + CK.frac(d, d) + CK.ro(d) + ' 바꾸어 계산합니다.' : '자연수끼리, 분수끼리 계산합니다.');
}
function fromWhole(rnd) {
  var d = CK.int(rnd, 3, 12), a = CK.int(rnd, 1, d - 1), n = CK.int(rnd, 1, 6), s = n * d - a;
  return ask(n + ' − ' + CK.frac(a, d), s, [[s + d, d], [(n - 1) * d + a, d], [n * d + a, d]], d, n + CK.josa(n, '을', '를') + ' ' + (n > 1 ? num(n * d - 1, d).replace(CK.frac(d - 1, d), CK.frac(d, d)) : CK.frac(d, d)) + CK.ro(d) + ' 바꾸어 계산합니다.');
}
