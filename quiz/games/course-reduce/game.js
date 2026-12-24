/* 약분과 통분 — 6수01-06, 6수01-07 */
'use strict';
courseQuiz({ types: [reduce, same, blank, common, biggest] });

// 기약인 진분수 하나 [분자, 분모]
function proper(rnd, lo, hi) {
  for (;;) {
    var d = CK.int(rnd, lo, hi), n = CK.int(rnd, 1, d - 1);
    if (CK.gcd(n, d) === 1) return [n, d];
  }
}

function reduce(rnd) {
  var p = proper(rnd, 3, 9), k = CK.pick(rnd, [2, 3, 4, 5, 6]), n = p[0] * k, d = p[1] * k, c = [];
  if (k === 4) c.push([p[0] * 2, p[1] * 2]);                                 // 덜 약분함
  if (k === 6) c.push([p[0] * 2, p[1] * 2], [p[0] * 3, p[1] * 3]);
  c.push([p[0] + 1, p[1]], [p[0], p[1] + 1], [p[0] - 1, p[1]], [p[0], p[1] - 1], [p[0] + 1, p[1] + 1]);
  c = c.filter(function (f) { return f[0] > 0 && f[1] > f[0] && (f[0] * p[1] !== p[0] * f[1] || CK.gcd(f[0], f[1]) > 1); });
  var o = CK.wrongs(rnd, CK.frac(p[0], p[1]), c.map(function (f) { return CK.frac(f[0], f[1]); }));
  return o && { q: CK.frac(n, d) + CK.josa(n, '을', '를') + ' 기약분수로 나타내면?', a: CK.frac(p[0], p[1]), o: o,
    why: '분자와 분모를 최대공약수 ' + k + CK.ro(k) + ' 나눕니다.' };
}

function same(rnd) {
  var p = proper(rnd, 3, 9), k = CK.int(rnd, 2, 5), n = p[0], d = p[1];
  var c = [[n + k, d + k], [n * k, d], [n, d * k], [n * k, d * (k + 1)], [n * (k + 1), d * k], [n * k + 1, d * k]]
    .filter(function (f) { return f[0] < f[1] && f[0] * d !== n * f[1]; });
  var o = CK.wrongs(rnd, '', c.map(function (f) { return CK.frac(f[0], f[1]); }));
  return o && { q: CK.frac(n, d) + CK.josa(n, '과', '와') + ' 크기가 같은 분수는?', a: CK.frac(n * k, d * k), o: o,
    why: '분자와 분모에 똑같이 ' + k + CK.josa(k, '을', '를') + ' 곱합니다.' };
}

function blank(rnd) {
  var p = proper(rnd, 3, 9), k = CK.int(rnd, 2, 6), n = p[0], d = p[1], a = n * k;
  var o = CK.wrongs(rnd, a, [n + d * k - d, n + k, a + n, a - n, a + 1, a - 1, d * k - a], function (x) { return x > 0 && x < d * k; });
  return o && { q: CK.frac(n, d) + ' = ' + CK.frac('<span class="cq-box" aria-label="빈칸"></span>', d * k) + '<br>빈칸에 알맞은 수는?', a: String(a), o: o.map(String),
    why: '분모에 ' + k + CK.josa(k, '을', '를') + ' 곱했으니 분자에도 ' + k + CK.josa(k, '을', '를') + ' 곱합니다.' };
}

function common(rnd) {
  var p = proper(rnd, 4, 12), r = proper(rnd, 4, 12), b = p[1], d = r[1], L = CK.lcm(b, d);
  if (b === d || L > 60 || L === Math.max(b, d)) return null;
  var o = CK.wrongs(rnd, L, [b * d, b + d, Math.max(b, d), L * 2, L + Math.min(b, d)]);
  return o && { q: CK.frac(p[0], b) + CK.josa(p[0], '과', '와') + ' ' + CK.frac(r[0], d) + CK.josa(r[0], '을', '를') + ' 통분할 때<br>가장 작은 공통분모는?', a: String(L), o: o.map(String),
    why: '두 분모 ' + b + CK.josa(b, '과', '와') + ' ' + d + '의 최소공배수는 ' + L + '입니다.' };
}

function biggest(rnd) {
  var L = CK.pick(rnd, [12, 18, 20, 24, 30]), ds = [];
  for (var i = 2; i <= L; i++) if (L % i === 0 && i <= 15) ds.push(i);
  var fs = CK.shuffle(rnd, ds).slice(0, 4).map(function (d) { var f; do { f = CK.int(rnd, 1, d - 1); } while (CK.gcd(f, d) > 1); return [f, d]; });
  var v = fs.map(function (f) { return f[0] * L / f[1]; });
  if (new Set(v).size < 4) return null;
  fs.sort(function (x, y) { return y[0] * x[1] - x[0] * y[1]; });
  return { q: '가장 큰 분수는?', a: CK.frac(fs[0][0], fs[0][1]), o: fs.slice(1).map(function (f) { return CK.frac(f[0], f[1]); }),
    why: '분모를 ' + L + CK.ro(L) + ' 통분하면 ' + fs.map(function (f) { return CK.frac(f[0] * L / f[1], L); }).join(' &gt; ') };
}
