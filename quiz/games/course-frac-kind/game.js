/* 분수의 종류와 크기 — 4수01-10, 4수01-11 */
'use strict';
courseQuiz({ types: [kind, toMixed, toImproper, sameBottom, unit] });

// 3학년은 약분을 배우지 않았으므로 줄이지 않고 그대로 쓴다
function mixed(w, n, d) { return '<span class="cq-m">' + w + ' ' + CK.frac(n, d) + '</span>'; }

function kind(rnd) {
  var P = function () { var d = CK.int(rnd, 3, 9); return CK.frac(CK.int(rnd, 2, d - 1), d); };
  var I = function () { var d = CK.int(rnd, 2, 7); return CK.frac(CK.int(rnd, d, 2 * d + 1), d); };
  var M = function () { var d = CK.int(rnd, 2, 9); return mixed(CK.int(rnd, 1, 4), CK.int(rnd, 1, d - 1), d); };
  var U = function () { return CK.frac(1, CK.int(rnd, 2, 12)); };
  var t = CK.pick(rnd, [
    ['진분수', P, [I, M, I], '분자가 분모보다 작은 분수가 진분수입니다.'],
    ['가분수', I, [P, M, P], '분자가 분모와 같거나 분모보다 큰 분수가 가분수입니다.'],
    ['대분수', M, [P, I, I], '자연수와 진분수로 이루어진 분수가 대분수입니다.'],
    ['단위분수', U, [P, I, M], '분자가 1인 분수가 단위분수입니다.']
  ]);
  return CK.ask(t[0] + '는 어느 것일까요?', t[1](), t[2].map(function (f) { return f(); }), t[3]);
}
function parts(rnd) { var d = CK.int(rnd, 2, 9); return { d: d, w: CK.int(rnd, 1, 5), n: CK.int(rnd, 1, d - 1) }; }
function toMixed(rnd) {
  var p = parts(rnd), top = p.w * p.d + p.n;
  var c = [[p.w + 1, p.n], [p.n, p.w], [p.w, p.n + 1], [p.w - 1, p.n], [p.w, p.n - 1], [p.w + 2, p.n], [p.w + 3, p.n]].filter(function (x) { return x[0] > 0 && x[1] > 0 && x[1] < p.d; });
  return CK.ask('대분수로 나타내면?<br>' + CK.frac(top, p.d), mixed(p.w, p.n, p.d), c.map(function (x) { return mixed(x[0], x[1], p.d); }),
    top + ' ÷ ' + p.d + '의 몫은 ' + p.w + ', 나머지는 ' + p.n + '입니다.');
}
function toImproper(rnd) {
  var p = parts(rnd), top = p.w * p.d + p.n;
  return CK.ask('가분수로 나타내면?<br>' + mixed(p.w, p.n, p.d), CK.frac(top, p.d), [p.w + p.n, top + 1, p.w * p.d, top - 1, top + 2].map(function (x) { return CK.frac(x, p.d); }),
    p.w + CK.josa(p.w, '은', '는') + ' ' + CK.frac(p.w * p.d, p.d) + '이므로 분자는 ' + p.w * p.d + ' + ' + p.n + ' = ' + top + '입니다.');
}
function sameBottom(rnd) {
  var d = CK.int(rnd, 4, 9), pool = [], big = rnd() < .5;
  for (var i = 1; i < 3 * d; i++) if (i % d) pool.push(i);
  var v = CK.shuffle(rnd, pool).slice(0, 4).sort(function (a, b) { return big ? b - a : a - b; });
  var s = v.map(function (n) { return n > d && rnd() < .5 ? mixed(Math.floor(n / d), n % d, d) : CK.frac(n, d); });
  return CK.ask('가장 ' + (big ? '큰' : '작은') + ' 분수는?', s[0], s.slice(1), '가분수로 바꾸어 분자를 견주면 ' + CK.frac(v[0], d) + CK.josa(v[0], '이', '가') + ' 가장 ' + (big ? '큰 수입니다.' : '작은 수입니다.'));
}
function unit(rnd) {
  var big = rnd() < .5, v = CK.shuffle(rnd, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 4).sort(function (a, b) { return big ? a - b : b - a; });
  return CK.ask('가장 ' + (big ? '큰' : '작은') + ' 분수는?', CK.frac(1, v[0]), v.slice(1).map(function (d) { return CK.frac(1, d); }), '단위분수는 분모가 작을수록 큰 분수입니다.');
}
