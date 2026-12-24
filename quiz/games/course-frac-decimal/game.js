/* 분수와 소수 — 6수01-12 */
'use strict';
courseQuiz({ types: [toDec, toFrac, biggest, smallest] });

function proper(rnd, ds) { for (;;) { var d = CK.pick(rnd, ds), n = CK.int(rnd, 1, d - 1); if (CK.gcd(n, d) === 1) return [n, d]; } }
var DS = [2, 4, 5, 5, 8, 10, 20, 25, 50];

function toDec(rnd) {
  var f = proper(rnd, DS), n = f[0], d = f[1], v = n * 1000 / d;
  return CK.ask(CK.frac(n, d) + CK.josa(n, '을', '를') + ' 소수로 나타내면?', CK.dec(v, 3), [n * 100 + (d < 10 ? d * 10 : d), v / 10, v + 100, v - 100, v + 50, v - 50].filter(function (x) { return x > 0 && x < 1000 && x === Math.floor(x); }).map(function (x) { return CK.dec(x, 3); }),
    d < 10 && d !== 8 || d === 10 ? CK.frac(n, d) + ' = ' + CK.frac(n * (d === 4 ? 25 : 10 / d), d === 4 ? 100 : 10) + '입니다.' : CK.frac(n, d) + ' = ' + CK.frac(n * (d === 8 ? 125 : 100 / d), d === 8 ? 1000 : 100) + '입니다.');
}
function toFrac(rnd) {
  var f = proper(rnd, DS), n = f[0], d = f[1], v = n * 1000 / d, k = v % 100 === 0 ? 1 : v % 10 === 0 ? 2 : 3, D = Math.pow(10, k), N = v / Math.pow(10, 3 - k);
  return CK.askF(CK.dec(v, 3) + CK.josa(CK.dec(v, 3), '을', '를') + ' 분수로 나타내면?', [n, d], [[N, D * 10], [d - n, d], [1, N], [n, d * 2]], CK.frac(N, D) + (D === d ? '입니다.' : CK.josa(N, '을', '를') + ' 약분하면 ' + CK.frac(n, d) + '입니다.'));
}
function four(rnd, s) {
  var seen = {}, l = [];
  while (l.length < 4) {
    var f = proper(rnd, [2, 4, 5, 10, 20, 25]), v = f[0] * 100 / f[1];
    if (!seen[v]) { seen[v] = 1; l.push({ v: v, t: l.length % 2 ? CK.dec(v, 2) : CK.frac(f[0], f[1]) }); }
  }
  l.sort(function (a, b) { return s * (a.v - b.v); });
  return CK.ask(s < 0 ? '가장 큰 수는?' : '가장 작은 수는?', l[0].t, l.slice(1).map(function (x) { return x.t; }), '모두 소수로 바꾸면 ' + l.map(function (x) { return CK.dec(x.v, 2); }).join(s < 0 ? ' &gt; ' : ' &lt; ') + '입니다.');
}
function biggest(rnd) { return four(rnd, -1); }
function smallest(rnd) { return four(rnd, 1); }
