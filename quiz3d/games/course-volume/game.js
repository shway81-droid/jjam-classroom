/* 겉넓이와 부피 — 6수03-17, 6수03-18, 6수03-19 */
'use strict';
courseQuiz({ types: [volume, surface, cube, height, unit] });

// 3D 화면(view3d.js)이 그릴 자료를 문제에 붙인다. 문제와 정답은 quiz/ 와 같다
function with3d(q, m) { if (q) q.m = m; return q; }
function dims(rnd) { return [CK.int(rnd, 3, 10), CK.int(rnd, 2, 8), CK.int(rnd, 2, 9)]; }
function draw(d) { return CK.box(['가로 ' + d[0] + ' cm', '세로 ' + d[1] + ' cm', '높이 ' + d[2] + ' cm']); }

function volume(rnd) {
  var d = dims(rnd), a = d[0] * d[1] * d[2], s = d[0] * d[1] + d[1] * d[2] + d[0] * d[2];
  return with3d(CK.askN('직육면체의 부피는?', a, 0, [2 * s, d[0] * d[1], s, a + d[0], a + 10], ' cm³', d.join(' × ') + ' = ' + a, draw(d)), { see: 'fill', d: d });
}
function surface(rnd) {
  var d = dims(rnd), x = d[0] * d[1], y = d[1] * d[2], z = d[0] * d[2], a = 2 * (x + y + z);
  return with3d(CK.askN('직육면체의 겉넓이는?', a, 0, [x + y + z, d[0] * d[1] * d[2], a - 2 * x, a + 2 * x], ' cm²', '(' + x + ' + ' + y + ' + ' + z + ') × 2 = ' + a, draw(d)), { see: 'open', d: d });
}
function cube(rnd) {
  var n = CK.int(rnd, 2, 10), v = rnd() < .5, a = v ? n * n * n : n * n * 6;
  return with3d(CK.askN('한 모서리가 ' + n + ' cm인 정육면체의 ' + (v ? '부피는?' : '겉넓이는?'), a, 0, [v ? n * n * 6 : n * n * n, n * n * 4, n * n, n * 12], v ? ' cm³' : ' cm²', v ? n + ' × ' + n + ' × ' + n + ' = ' + a : '한 면의 넓이가 ' + n * n + ' cm²이고 면이 6개입니다. ' + n * n + ' × 6 = ' + a), { see: v ? 'fill' : 'open', d: [n, n, n] });
}
function height(rnd) {
  var d = dims(rnd), a = d[2], v = d[0] * d[1] * a;
  return with3d(CK.askN('부피가 ' + v + ' cm³일 때<br>□에 알맞은 수는?', a, 0, [a + 1, a + 2, a - 1, d[0] + d[1], a * 2], '', v + ' ÷ (' + d[0] + ' × ' + d[1] + ') = ' + a, draw([d[0], d[1], '□'])), { see: 'fill', d: d, hide: v });
}
function unit(rnd) {
  var n = CK.int(rnd, 2, 9), M = 1000000;
  if (rnd() < .5) return CK.ask(n + ' m³는 몇 cm³일까요?', n * M + ' cm³', [n * 100, n * 1000, n * 10000, n * 100000].reverse().map(function (x) { return x + ' cm³'; }), '1 m³ = 1000000 cm³입니다.');
  return CK.ask(n * M + ' cm³는 몇 m³일까요?', n + ' m³', [n * 10, n * 100, n * 1000].map(function (x) { return x + ' m³'; }), '1000000 cm³ = 1 m³입니다.');
}
