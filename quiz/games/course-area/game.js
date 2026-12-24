/* 둘레와 넓이 — 6수03-11, 6수03-12, 6수03-13, 6수03-14 */
'use strict';
courseQuiz({ types: [perimeter, rect, para, tri, trap, rhom, unit] });

function fig(pts, labels, extra) { return CK.svg(360, 210, CK.poly(pts) + (extra || '') + labels.map(function (l) { return CK.txt(l[1], l[2], l[0]); }).join(''), '도형 그림'); }
function area(name, a, c, why, f) { return CK.askN(name + '의 넓이는?', a, 0, c.concat([a + 10, a - 10, a + 5]), ' cm²', why + ' = ' + a, f); }

function perimeter(rnd) {
  var a = CK.int(rnd, 5, 15), b = CK.int(rnd, 3, 12), k = CK.int(rnd, 1, 3);
  if (a <= b) return null;
  if (k === 1) return CK.askN('직사각형의 둘레는?', 2 * (a + b), 0, [a + b, a * b, 2 * a + b], ' cm', '(' + a + ' + ' + b + ') × 2 = ' + 2 * (a + b), fig([[60, 40], [280, 40], [280, 160], [60, 160]], [['가로 ' + a + ' cm', 170, 186], ['세로', 312, 92], [b + ' cm', 312, 114]]));
  if (k === 2) return CK.askN('평행사변형의 둘레는?', 2 * (a + b), 0, [a + b, a * b, 2 * a + b], ' cm', '(' + a + ' + ' + b + ') × 2 = ' + 2 * (a + b), fig([[95, 40], [285, 40], [225, 160], [35, 160]], [['밑변 ' + a + ' cm', 130, 186], ['옆 변 ' + b + ' cm', 306, 116]]));
  var n = CK.int(rnd, 3, 8);
  return CK.askN('한 변이 ' + a + ' cm인 정' + CK.SIDES[n] + '각형의 둘레는?', a * n, 0, [a * (n - 1), a * (n + 1), a + n, a * a], ' cm', '변이 ' + n + '개이므로 ' + a + ' × ' + n + ' = ' + a * n);
}
function rect(rnd) {
  var a = CK.int(rnd, 4, 15), b = rnd() < .35 ? a : CK.int(rnd, 3, 12), sq = a === b;
  return area(sq ? '정사각형' : '직사각형', a * b, [2 * (a + b), a + b, a * b * 2], a + ' × ' + b, sq
    ? fig([[105, 30], [235, 30], [235, 160], [105, 160]], [['가로 ' + a + ' cm', 170, 186], ['세로 ' + b + ' cm', 286, 102]])
    : fig([[60, 40], [270, 40], [270, 160], [60, 160]], [['가로 ' + a + ' cm', 165, 186], ['세로', 305, 92], [b + ' cm', 305, 114]]));
}
function para(rnd) {
  var a = CK.int(rnd, 4, 15), h = CK.int(rnd, 3, 10), s = h + CK.int(rnd, 1, 3);
  return area('평행사변형', a * h, [a * s, 2 * (a + s), a * h / 2, a + h], a + ' × ' + h, fig([[95, 40], [275, 40], [215, 160], [35, 160]], [['밑변 ' + a + ' cm', 125, 186], ['높이 ' + h + ' cm', 146, 106], ['옆 변 ' + s + ' cm', 296, 118]], CK.seg([95, 40], [95, 160], 1)));
}
function tri(rnd) {
  var a = CK.int(rnd, 4, 16), h = CK.int(rnd, 3, 12);
  if (a * h % 2) return null;
  return area('삼각형', a * h / 2, [a * h, a + h, a * h * 2], a + ' × ' + h + ' ÷ 2', fig([[120, 30], [290, 160], [50, 160]], [['밑변 ' + a + ' cm', 170, 186], ['높이 ' + h + ' cm', 172, 130]], CK.seg([120, 30], [120, 160], 1)));
}
function trap(rnd) {
  var a = CK.int(rnd, 3, 9), b = a + CK.int(rnd, 2, 7), h = CK.int(rnd, 3, 10);
  if ((a + b) * h % 2) return null;
  return area('사다리꼴', (a + b) * h / 2, [(a + b) * h, b * h, a * h, a + b + h], '(' + a + ' + ' + b + ') × ' + h + ' ÷ 2', fig([[110, 45], [220, 45], [290, 160], [50, 160]], [['윗변 ' + a + ' cm', 165, 34], ['아랫변 ' + b + ' cm', 170, 186], ['높이 ' + h + ' cm', 162, 112]], CK.seg([110, 45], [110, 160], 1)));
}
function rhom(rnd) {
  var a = CK.int(rnd, 6, 16), b = CK.int(rnd, 4, 12);
  if (a <= b || a * b % 2) return null;
  return area('마름모', a * b / 2, [a * b, 2 * (a + b), a + b], a + ' × ' + b + ' ÷ 2', fig([[40, 100], [165, 30], [290, 100], [165, 170]], [['한 대각선 ' + a + ' cm', 165, 200], ['다른 대각선', 288, 40], [b + ' cm', 288, 62]], CK.seg([40, 100], [290, 100], 1) + CK.seg([165, 30], [165, 170], 1)));
}
function unit(rnd) {
  var n = CK.int(rnd, 2, 9), u = CK.pick(rnd, [['m²', 'cm²', 10000, '1 m = 100 cm이므로 1 m² = 10000 cm²'], ['km²', 'm²', 1000000, '1 km = 1000 m이므로 1 km² = 1000000 m²']]), back = rnd() < .4;
  if (back) return CK.ask(n * u[2] + ' ' + u[1] + '는 몇 ' + u[0] + '일까요?', n + ' ' + u[0], [n * 10 + ' ' + u[0], n * 100 + ' ' + u[0], n * 1000 + ' ' + u[0]], u[3] + '입니다.');
  return CK.ask(n + ' ' + u[0] + '는 몇 ' + u[1] + '일까요?', n * u[2] + ' ' + u[1], [n * u[2] / 100 + ' ' + u[1], n * u[2] / 10 + ' ' + u[1], n * u[2] * 10 + ' ' + u[1]], u[3] + '입니다.');
}
