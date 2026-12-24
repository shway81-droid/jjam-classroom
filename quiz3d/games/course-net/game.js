/* 각기둥과 원기둥의 전개도 — 6수03-06, 6수03-08 */
'use strict';
courseQuiz({ types: [fold, width, radius, prism, CK.facts(`
원기둥의 전개도에서 옆면은 어떤 모양일까요? | 직사각형 | 원 | 삼각형 | 반원 | 옆면을 펼치면 직사각형이 됩니다.
원기둥의 전개도에서 옆면의 가로와 길이가 같은 것은? | 밑면의 둘레 | 밑면의 지름 | 밑면의 반지름 | 원기둥의 높이 | 옆면이 밑면을 한 바퀴 둘러싸기 때문입니다.
원기둥의 전개도에서 옆면의 세로와 길이가 같은 것은? | 원기둥의 높이 | 밑면의 둘레 | 밑면의 지름 | 밑면의 반지름 | 옆면의 세로는 원기둥의 높이와 같습니다.
원기둥의 전개도에는 원이 몇 개 있을까요? | 2개 | 1개 | 3개 | 4개 | 두 밑면이 합동인 원입니다.
각기둥의 전개도란 무엇일까요? | 각기둥의 모서리를 잘라 펼친 그림 | 각기둥을 위에서 본 그림 | 각기둥을 반으로 자른 그림 | 각기둥의 그림자를 그린 그림 | 모서리를 잘라 평면 위에 펼쳐 놓은 그림입니다.
전개도를 접었을 때 만나는 두 선분의 길이는 어떨까요? | 서로 같다 | 한쪽이 2배이다 | 한쪽이 3배이다 | 언제나 다르다 | 겹쳐서 한 모서리가 되므로 길이가 같습니다.
전개도에서 접는 선은 보통 어떻게 그릴까요? | 점선 | 실선 | 물결선 | 굵은 선 | 자르는 선은 실선, 접는 선은 점선으로 그립니다.
`)] });

// 3D 화면(view3d.js)이 그릴 자료를 문제에 붙인다. 문제와 정답은 quiz/ 와 같다
function with3d(q, m) { if (q) q.m = m; return q; }
function pname(n) { return CK.SIDES[n] + '각기둥'; }
function ring(n, s, x, y, up) {                               // 변 하나가 (x,y)-(x+s,y) 인 정n각형
  var p = [[x, y]], a = 0;
  for (var i = 1; i < n; i++) { p.push([p[i - 1][0] + s * Math.cos(a), p[i - 1][1] + (up ? -1 : 1) * s * Math.sin(a)]); a += 2 * Math.PI / n; }
  return p;
}
function fold(rnd) {
  var n = CK.int(rnd, 3, 6), s = { 3: 62, 4: 54, 5: 44, 6: 38 }[n], x = (300 - n * s) / 2, k = CK.int(rnd, 0, n - 1), m = CK.int(rnd, 0, n - 1), h = CK.int(rnd, 60, 80), o = '';
  for (var i = 0; i < n; i++) o += CK.poly([[x + i * s, 84], [x + i * s + s, 84], [x + i * s + s, 84 + h], [x + i * s, 84 + h]], '#d8ecfb', 'side');
  o += CK.poly(ring(n, s, x + k * s, 84, true), '#ffe3c2', 'base') + CK.poly(ring(n, s, x + m * s, 84 + h, false), '#ffe3c2', 'base');
  return with3d(CK.ask('전개도를 접으면<br>어떤 도형이 될까요?', pname(n), CK.shuffle(rnd, [3, 4, 5, 6].filter(function (j) { return j !== n; })).map(pname), '밑면이 ' + CK.SIDES[n] + '각형 2개, 옆면이 직사각형 ' + n + '개입니다.', CK.svg(300, 248, o, '전개도 그림')), { net: 'prism', n: n, s: s / 40, h: h / 40, up: k, down: m });
}
function cyl(a, b, w) {
  return CK.svg(340, 236, '<circle cx="150" cy="38" r="32" fill="#ffe3c2" stroke="#1c2333" stroke-width="2.5"/><circle cx="150" cy="198" r="32" fill="#ffe3c2" stroke="#1c2333" stroke-width="2.5"/>' +
    CK.poly([[50, 70], [250, 70], [250, 166], [50, 166]]) + CK.seg([150, 38], [182, 38]) + CK.txt(240, 44, a) + CK.txt(294, 124, b) + (w ? CK.txt(150, 126, w) : ''), '원기둥의 전개도');
}
function pi(rnd) { return CK.pick(rnd, [300, 310, 314]); }
function width(rnd) {
  var r = CK.int(rnd, 2, 9), p = pi(rnd), h = CK.int(rnd, 5, 15), a = 2 * r * p;
  return with3d(CK.askN('옆면의 가로는 몇 cm일까요?<br>(원주율: ' + CK.dec(p, 2) + ')', a, 2, [r * p, r * r * p, 2 * r * 100, h * 100, a + p], ' cm', '밑면의 둘레와 같습니다. ' + r + ' × 2 × ' + CK.dec(p, 2) + ' = ' + CK.dec(a, 2), cyl('반지름 ' + r + ' cm', '높이 ' + h + ' cm')), { net: 'cyl', r: '반지름 ' + r + ' cm', h: '높이 ' + h + ' cm', cap: '밑면의 둘레 = 옆면의 가로 = ' + CK.dec(a, 2) + ' cm' });
}
function radius(rnd) {
  var r = CK.int(rnd, 2, 9), p = pi(rnd), h = CK.int(rnd, 5, 15);
  return with3d(CK.askN('밑면의 반지름은 몇 cm일까요?<br>(원주율: ' + CK.dec(p, 2) + ')', r, 0, [2 * r, 4 * r, r + 1, r - 1], ' cm', CK.dec(2 * r * p, 2) + ' ÷ ' + CK.dec(p, 2) + ' ÷ 2 = ' + r, cyl('반지름 □ cm', '높이 ' + h + ' cm', '가로 ' + CK.dec(2 * r * p, 2) + ' cm')), { net: 'cyl', r: '반지름 □ cm', h: '높이 ' + h + ' cm', w: '가로 ' + CK.dec(2 * r * p, 2) + ' cm', cap: '옆면의 가로 = 밑면의 둘레' });
}
function prism(rnd) {
  var n = CK.int(rnd, 3, 8), s = CK.int(rnd, 3, 9);
  return with3d(CK.askN('밑면이 한 변 ' + s + ' cm인 정' + CK.SIDES[n] + '각형인 각기둥입니다.<br>전개도에서 옆면을 이어 붙인 가로는 몇 cm일까요?', n * s, 0, [n * s * 2, s, (n + 1) * s, (n - 1) * s], ' cm', '밑면의 둘레와 같습니다. ' + s + ' × ' + n + ' = ' + n * s), { net: 'open', n: n, side: s });
}
