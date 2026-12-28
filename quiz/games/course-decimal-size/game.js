/* 소수의 크기 — 4수01-13, 4수01-14 */
'use strict';
courseQuiz({ types: [place, readIt, make, compare, move] });

function digits(rnd, n) { return CK.shuffle(rnd, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n); }
function place(rnd) {
  var d = digits(rnd, 4), k = CK.int(rnd, 1, 3), t = d[0] + '.' + d.slice(1).join(''), N = ['', '소수 첫째', '소수 둘째', '소수 셋째'];
  return CK.ask(t + '에서 ' + d[k] + CK.josa(d[k], '이', '가') + ' 나타내는 수는?', CK.dec(d[k], k), CK.shuffle(rnd, [0, 1, 2, 3].filter(function (x) { return x !== k; })).map(function (x) { return CK.dec(d[k], x); }), d[k] + CK.josa(d[k], '은', '는') + ' ' + N[k] + ' 자리 숫자입니다.');
}
function readIt(rnd) {
  var D = '영일이삼사오육칠팔구', d = digits(rnd, 4), n = CK.int(rnd, 2, 3), a = rnd() < .3 ? 0 : d[0], t = d.slice(1, n + 1);
  if (rnd() < .4) t[0] = 0;
  function s(x, y) { return D[x] + ' 점 ' + y.map(function (i) { return D[i]; }).join(''); }
  var r = t.slice().reverse(), m = t.slice(); m[0] = t[n - 1]; m[n - 1] = t[0];
  var tens = n === 2 && t[0] ? D[a] + ' 점 ' + (t[0] > 1 ? D[t[0]] : '') + '십' + D[t[1]] : s(a, t.concat([0]));
  return CK.ask(a + '.' + t.join('') + CK.josa(t[n - 1], '을', '를') + ' 바르게 읽은 것은?', s(a, t), [tens, s(a, r), s(a, [0].concat(t).slice(0, n)), s(t[n - 1], t.slice(0, n - 1).concat([a])), s(a, t.slice(1).concat([t[1] % 9 + 1]))], '점 오른쪽은 자릿값 없이 숫자만 차례로 읽습니다.');
}
function make(rnd) {
  var d = digits(rnd, 4), zero = CK.int(rnd, 0, 3), u = ['1', '0.1', '0.01', '0.001'];
  if (zero === 1 || zero === 2) d[zero] = 0;
  var v = +d.join('');
  var q = d.map(function (n, i) { return n ? u[i] + CK.josa(u[i], '이', '가') + ' ' + n + '개' : ''; }).filter(Boolean).join(', ');
  var c = [[d[0], d[2], d[1], d[3]], [d[0], d[1], d[3], d[2]], [d[0], d[3], d[2], d[1]]].map(function (x) { return +x.join(''); });
  return CK.askN(q + '인 수는?', v, 3, c.concat([v + 100, v - 10]), '', '1, 0.1, 0.01, 0.001의 자리에 차례로 씁니다.' + (v % 1000 < 100 || d[2] === 0 ? ' 없는 자리에는 0을 씁니다.' : ''));
}
function compare(rnd) {
  var big = rnd() < .5, w = CK.int(rnd, 0, 5) * 1000, a = CK.int(rnd, 1, 8) * 100, v = [];
  [a, a + CK.int(rnd, 1, 9) * 10, a + CK.int(rnd, 1, 99), a + 100, CK.int(rnd, 1, 9) * 10, CK.int(rnd, 101, 999)].forEach(function (x) { if (v.indexOf(w + x) < 0) v.push(w + x); });
  v = CK.shuffle(rnd, v).slice(0, 4).sort(function (x, y) { return big ? y - x : x - y; });
  return CK.ask('가장 ' + (big ? '큰' : '작은') + ' 수는?', CK.dec(v[0], 3), v.slice(1).map(function (x) { return CK.dec(x, 3); }), '높은 자리부터 차례로 견줍니다. 자릿수가 많다고 큰 수가 아닙니다.');
}
function move(rnd) {
  var v = CK.int(rnd, 12, 989), up = rnd() < .5;
  if (v % 10 === 0) return null;
  if (up) return CK.askN(CK.dec(v, 2) + '의 10배는?', v * 10, 2, [v, v * 100, v * 1000], '', '10배 하면 숫자가 왼쪽으로 한 자리씩 올라갑니다.');
  return CK.askN(CK.dec(v, 2) + '의 ' + CK.frac(1, 10) + '은?', v, 3, [v * 10, v * 100, v * 1000], '', CK.frac(1, 10) + ' 하면 숫자가 오른쪽으로 한 자리씩 내려갑니다.');
}
