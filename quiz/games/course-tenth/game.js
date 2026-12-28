/* 소수 한 자리 수 — 4수01-12, 4수01-14 */
'use strict';
courseQuiz({ types: [picture, fraction, count, ruler, compare, readIt] });

function near(v) { return [v * 10, v + 1, v - 1, v + 10, v + 2]; }
function picture(rnd) {
  var w = CK.int(rnd, 0, 2), n = CK.int(rnd, 1, 9), v = w * 10 + n, f = '';
  for (var r = 0; r <= w; r++) for (var i = 0; i < 10; i++) f += '<rect x="' + (20 + i * 34) + '" y="' + (12 + r * 62) + '" width="34" height="46" fill="' + (r < w || i < n ? '#7cc8e6' : '#fff') + '" stroke="#1c2333" stroke-width="2"/>';
  return CK.askN('한 줄이 1입니다. 색칠한 부분을 소수로 나타내면?', v, 1, [v * 10, 10 * w + 10 - n, v + 1, v - 1, v + 10].filter(function (x) { return x !== v; }), '', '한 칸은 0.1이고, 색칠한 칸은 ' + v + '칸입니다.', CK.svg(380, 8 + (w + 1) * 62, f, '열 칸으로 나눈 띠'));
}
function fraction(rnd) {
  var n = CK.int(rnd, 1, 9);
  if (rnd() < .5) return CK.askN(CK.frac(n, 10) + ' 을 소수로 나타내면?', n, 1, [n * 10, n + 10, n + 1, n - 1], '', '10으로 나눈 것 중의 ' + n + '이므로 0.' + n + '입니다.');
  return CK.ask('0.' + n + CK.josa(n, '을', '를') + ' 분수로 나타내면?', CK.frac(n, 10), [CK.frac(1, n === 1 ? 2 : n), CK.frac(n, 100), CK.frac(10, n === 1 ? 3 : n), CK.frac(n + 1, 10), CK.frac(n + 2, 10)], '0.1은 ' + CK.frac(1, 10) + '과 같습니다.');
}
function count(rnd) {
  var v = CK.int(rnd, 11, 98);
  if (v % 10 === 0) return null;
  if (rnd() < .5) return CK.askN('0.1이 ' + v + '개인 수는?', v, 1, near(v), '', '0.1이 10개이면 1입니다.');
  return CK.ask(CK.dec(v, 1) + CK.josa(v, '은', '는') + ' 0.1이 몇 개인 수일까요?', v + '개', [v % 10 + '개', Math.floor(v / 10) + '개', v * 10 + '개', v + 1 + '개', v + 10 + '개'], Math.floor(v / 10) + CK.josa(Math.floor(v / 10), '은', '는') + ' 0.1이 ' + (v - v % 10) + '개입니다.');
}
function ruler(rnd) {
  var c = CK.int(rnd, 0, 15), m = CK.int(rnd, 1, 9), v = c * 10 + m;
  return CK.askN((c ? c + ' cm ' : '') + m + ' mm는 몇 cm일까요?', v, 1, near(v), ' cm', '1 mm는 0.1 cm입니다. ' + m + ' mm는 0.' + m + ' cm입니다.');
}
function compare(rnd) {
  var big = rnd() < .5, v = [];
  while (v.length < 4) { var x = CK.int(rnd, 2, 59); if (x % 10 && v.indexOf(x) < 0) v.push(x); }
  v.sort(function (a, b) { return big ? b - a : a - b; });
  return CK.ask('가장 ' + (big ? '큰' : '작은') + ' 수는?', CK.dec(v[0], 1), v.slice(1).map(function (x) { return CK.dec(x, 1); }), '점 왼쪽 수부터 견주고, 같으면 점 오른쪽 수를 견줍니다.');
}
function readIt(rnd) {
  var D = '영일이삼사오육칠팔구', a = CK.int(rnd, 0, 9), b = CK.int(rnd, 1, 9);
  if (a === b) return null;
  function s(x, y) { return D[x] + ' 점 ' + D[y]; }
  return CK.ask(a + '.' + b + CK.josa(b, '을', '를') + ' 바르게 읽은 것은?', s(a, b), [s(b, a), (a > 1 ? D[a] : '') + (a ? '십' : '') + D[b], s(a, b % 9 + 1), s((a + 1) % 10, b)], '점 왼쪽 수를 읽고 "점", 그다음 오른쪽 수를 읽습니다.');
}
