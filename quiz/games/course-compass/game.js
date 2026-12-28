/* 원 — 4수03-06 (4수03-07 함께) */
'use strict';
courseQuiz({ types: [name, twice, row, box, open, CK.facts(`
한 원에서 반지름의 길이는 어떨까요? | 모두 같다 | 모두 다르다 | 두 개만 같다 | 아래쪽이 더 길다 | 한 원에서 반지름은 모두 같습니다.
한 원에서 가장 긴 선분은? | 지름 | 반지름 | 중심을 지나지 않는 선분 | 중심에서 원까지 그은 선분 | 원 위의 두 점을 이은 선분 가운데 지름이 가장 깁니다.
한 원에 그을 수 있는 지름은 몇 개일까요? | 셀 수 없이 많다 | 1개 | 2개 | 4개 | 원의 중심을 지나는 선분은 얼마든지 그을 수 있습니다.
한 원에서 지름은 반지름의 몇 배일까요? | 2배 | 3배 | 4배 | 절반 | 지름은 반지름의 2배입니다.
컴퍼스로 원을 그릴 때 침을 꽂은 곳은 원의 무엇이 될까요? | 중심 | 지름 | 반지름 | 둘레 | 침을 꽂은 점이 원의 중심입니다.
컴퍼스의 침과 연필심 사이의 거리는 원의 무엇과 같을까요? | 반지름 | 지름 | 둘레 | 중심 | 벌린 만큼이 원의 반지름이 됩니다.
원을 똑같이 둘로 나누는 선분은? | 지름 | 반지름 | 중심을 지나지 않는 선분 | 원 밖에 그은 선분 | 지름은 원을 똑같이 둘로 나눕니다.
더 큰 원을 그리려면 컴퍼스를 어떻게 해야 할까요? | 더 넓게 벌린다 | 더 좁게 오므린다 | 더 빨리 돌린다 | 더 세게 누른다 | 많이 벌릴수록 반지름이 긴 원이 됩니다.
`)] });

function ring(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#d8ecfb" stroke="#1c2333" stroke-width="2.5"/>'; }
function dot(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="4" fill="#1c2333"/>'; }

function name(rnd) {
  var R = 86, t = CK.int(rnd, 0, 35) * 10, L = CK.shuffle(rnd, ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ']);
  function at(deg, r) { var a = (t + deg) * Math.PI / 180; return [150 + r * Math.cos(a), 110 + r * Math.sin(a)]; }
  var D = [0, 70, 130, 180, 235], p = D.map(function (d) { return at(d, R); }), O = [150, 110], c = at(290, 17);
  var f = ring(150, 110, R) + CK.seg(p[0], p[3]) + CK.seg(O, p[1]) + CK.seg(p[2], p[4]) + CK.seg(p[3], p[4]) + dot(150, 110) + CK.txt(c[0], c[1] + 6, 'ㅇ', 18);
  D.forEach(function (d, i) { var q = at(d, R + 15); f += CK.txt(q[0], q[1] + 6, L[i], 18); });
  var S = { r: '선분 ㅇ' + L[1], d: '선분 ' + L[0] + L[3], a: '선분 ' + L[2] + L[4], b: '선분 ' + L[3] + L[4] }, dia = rnd() < .5;
  return CK.ask('점 ㅇ은 원의 중심입니다.<br>' + (dia ? '지름' : '반지름') + '은 어느 것일까요?', dia ? S.d : S.r, [dia ? S.r : S.d, S.a, S.b], dia ? '원 위의 두 점을 이은 선분 가운데 중심을 지나는 것이 지름입니다.' : '중심과 원 위의 한 점을 이은 선분이 반지름입니다.', CK.svg(300, 220, f, '원 그림'));
}
function twice(rnd) {
  var r = CK.int(rnd, 3, 25), d = r * 2;
  if (rnd() < .5) return CK.askN('반지름이 ' + r + ' cm인 원의 지름은?', d, 0, [r, r * 3, r * 4, r + 2], ' cm', '지름은 반지름의 2배입니다. ' + r + ' × 2 = ' + d);
  return CK.askN('지름이 ' + d + ' cm인 원의 반지름은?', r, 0, [d, d * 2, r + 2, r - 1], ' cm', '반지름은 지름의 절반입니다. ' + d + ' ÷ 2 = ' + r);
}
function row(rnd) {
  var n = CK.int(rnd, 2, 4), r = CK.int(rnd, 2, 9), ends = rnd() < .5, R = [0, 0, 66, 48, 37][n], x0 = 180 - n * R, f = '', a, b, k = ends ? 2 * n : 2 * (n - 1);
  for (var i = 0; i < n; i++) f += ring(x0 + R * (2 * i + 1), 100, R);
  a = ends ? x0 : x0 + R; b = ends ? x0 + 2 * n * R : x0 + R * (2 * n - 1);
  f += CK.seg([a, 100], [b, 100]);
  for (i = 0; i < n; i++) f += dot(x0 + R * (2 * i + 1), 100);
  f += ends ? CK.txt(a - 14, 106, 'ㄱ', 18) + CK.txt(b + 14, 106, 'ㄴ', 18) : CK.txt(a, 88, 'ㄱ', 18) + CK.txt(b, 88, 'ㄴ', 18);
  return CK.askN('반지름이 ' + r + ' cm인 원 ' + n + '개를 맞닿게 그렸습니다.<br>선분 ㄱㄴ의 길이는?', k * r, 0, [n * r, (k + 1) * r, (k - 1) * r, (k + 2) * r], ' cm', '선분 ㄱㄴ은 반지름의 ' + k + '배입니다. ' + r + ' × ' + k + ' = ' + k * r, CK.svg(360, 200, f, '맞닿은 원 그림'));
}
function box(rnd) {
  var r = CK.int(rnd, 2, 15), s = 2 * r;
  return CK.askN('정사각형 안에 꼭 맞는 원을 그렸습니다.<br>원의 반지름은?', r, 0, [s, 2 * s, r + 1, r + 2], ' cm', '원의 지름은 정사각형의 한 변과 같은 ' + s + ' cm이므로 반지름은 ' + r + ' cm입니다.',
    CK.svg(300, 210, CK.poly([[80, 15], [230, 15], [230, 165], [80, 165]], '#fff3d6') + ring(155, 90, 75) + dot(155, 90) + CK.txt(155, 192, s + ' cm', 20), '정사각형 안에 그린 원'));
}
function open(rnd) {
  var r = CK.int(rnd, 2, 12), d = 2 * r;
  if (rnd() < .5) return CK.askN('지름이 ' + d + ' cm인 원을 그리려면<br>컴퍼스를 몇 cm만큼 벌려야 할까요?', r, 0, [d, 2 * d, r + 1, r + 2], ' cm', '컴퍼스는 반지름만큼 벌립니다. ' + d + ' ÷ 2 = ' + r);
  return CK.askN('컴퍼스를 ' + r + ' cm만큼 벌려서 원을 그렸습니다.<br>원의 지름은?', d, 0, [r, r * 3, r * 4, d + 1], ' cm', '벌린 만큼이 반지름입니다. ' + r + ' × 2 = ' + d);
}
