/* 각도 — 4수03-24, 4수03-25 */
'use strict';
courseQuiz({ types: [measure, plus, tri, quad, flat] });

function deg(a, c, q, why, fig) { return CK.askN(q, a, 0, c.concat([a + 10, a - 10, a + 20]), '°', why, fig); }
function ray(x, y, t, r) { return [x + r * Math.cos(t * Math.PI / 180), y - r * Math.sin(t * Math.PI / 180)]; }

function measure(rnd) {   // 각도기: 바깥 눈금은 왼쪽이 0, 안쪽 눈금은 오른쪽이 0
  var a = CK.int(rnd, 4, 32) * 5, left = rnd() < .5, f = '<path d="M20,190A160,160 0 0 1 340,190Z" fill="#eaf5fd" stroke="#1c2333" stroke-width="2"/>', t = left ? 180 - a : a;
  if (a > 75 && a < 105) return null;
  for (var i = 0; i <= 180; i += 5) {
    var p = ray(180, 190, i, 160), q = ray(180, 190, i, i % 10 ? 153 : 147);
    f += '<path d="M' + p.map(function (n) { return n.toFixed(1); }) + 'L' + q.map(function (n) { return n.toFixed(1); }) + '" stroke="#1c2333" stroke-width="' + (i % 10 ? 1 : 1.8) + '"/>';
    if (i % 10 === 0 && i > 0 && i < 180) { p = ray(180, 190, i, 137); q = ray(180, 190, i, 116); f += '<text class="out" x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1c2333">' + (180 - i) + '</text><text class="in" x="' + q[0].toFixed(1) + '" y="' + (q[1] + 4).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1565C0">' + i + '</text>'; }
  }
  var e = ray(180, 190, t, 172);
  f += '<path class="ray" d="M' + (left ? 8 : 352) + ',190L180,190L' + e.map(function (n) { return n.toFixed(1); }) + '" fill="none" stroke="#D32F2F" stroke-width="4" stroke-linejoin="round"/>';
  return deg(a, [180 - a, a + 5, a - 5], '각도기로 잰 빨간 각의 크기는?', '각의 한 변이 놓인 ' + (left ? '왼쪽' : '오른쪽') + ' 0에서부터 눈금을 읽습니다.', CK.svg(360, 200, f, '각도기 그림'));
}
function plus(rnd) {
  var a = CK.int(rnd, 21, 150), b = CK.int(rnd, 15, 110);
  if (rnd() < .5) return a + b > 180 ? null : deg(a + b, [a + b - 10, a + b + 10, Math.abs(a - b)], a + '° + ' + b + '° = ?', '각도의 합은 자연수의 덧셈처럼 계산합니다. ' + a + ' + ' + b + ' = ' + (a + b));
  return a - b < 11 ? null : deg(a - b, [a - b + 10, a - b - 10, a + b], a + '° − ' + b + '° = ?', '각도의 차는 자연수의 뺄셈처럼 계산합니다. ' + a + ' − ' + b + ' = ' + (a - b));
}
function tri(rnd) {
  var B = CK.int(rnd, 7, 20) * 5, C = CK.int(rnd, 7, 20) * 5, A = 180 - B - C, r = Math.PI / 180;
  if (A < 35 || B === 90 || C === 90) return null;
  var x = Math.sin(C * r) * Math.cos(B * r) / Math.sin(A * r), h = Math.sin(C * r) * Math.sin(B * r) / Math.sin(A * r), lo = Math.min(0, x), hi = Math.max(1, x), w = Math.min(300 / (hi - lo), 150 / h), L = 180 - w * (lo + hi) / 2;
  var P = [[L, 175], [L + w, 175], [L + w * x, 175 - w * h]], T = [B + '°', C + '°', '□'], f = CK.poly(P), g = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
  P.forEach(function (p, i) { var d = Math.hypot(g[0] - p[0], g[1] - p[1]), k = Math.min(.55, (38 + Math.max(0, 50 - parseInt(T[i]) || 0) * 1.2) / d); f += CK.txt((p[0] + (g[0] - p[0]) * k).toFixed(1), (p[1] + (g[1] - p[1]) * k + 6).toFixed(1), T[i], 17); });
  return deg(A, [B + C, 360 - B - C, A + 10], '삼각형입니다. □의 각도는?', '삼각형의 세 각의 크기의 합은 180°입니다. 180 − ' + B + ' − ' + C + ' = ' + A, CK.svg(360, 200, f, '두 각을 쓴 삼각형'));
}
function quad(rnd) {
  var v = [0, 0, 0].map(function () { return CK.int(rnd, 10, 26) * 5; }), s = v[0] + v[1] + v[2], a = 360 - s;
  if (a < 40 || a > 150) return null;
  return deg(a, [Math.abs(s - 180) || a + 30, a + 10, a - 10, a + 20], '사각형의 세 각이 ' + v.map(function (x) { return x + '°'; }).join(', ') + '입니다.<br>나머지 한 각은?', '사각형의 네 각의 크기의 합은 360°입니다. 360 − ' + s + ' = ' + a);
}
function flat(rnd) {
  var two = rnd() < .5, a = CK.int(rnd, 7, two ? 18 : 28) * 5, b = two ? CK.int(rnd, 7, 18) * 5 : 0, v = 180 - a - b;
  if (v < 35 || a === 90 && !two) return null;
  var f = CK.seg([20, 175], [340, 175]) + CK.seg([180, 175], ray(180, 175, a, 145)) + (two ? CK.seg([180, 175], ray(180, 175, a + b, 145)) : '');
  function put(from, to, s) { var p = ray(180, 175, (from + to) / 2, 72); f += CK.txt(p[0].toFixed(1), (p[1] + 6).toFixed(1), s, 18); }
  put(0, a, a + '°'); if (two) put(a, a + b, b + '°'); put(a + b, 180, '□');
  return deg(v, [two ? a + b : a, 360 - a - b, v + 10], '직선 위에 각을 그렸습니다. □의 각도는?', '직선이 이루는 각은 180°입니다. 180 − ' + a + (two ? ' − ' + b : '') + ' = ' + v, CK.svg(360, 190, f, '직선 위의 각'));
}
