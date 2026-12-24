/* 합동 — 6수03-01 */
'use strict';
courseQuiz({ types: [point, side, angle, length, CK.facts(`
모양과 크기가 같아서 포개었을 때 완전히 겹치는 두 도형을 무엇이라고 할까요? | 서로 합동인 도형 | 서로 닮은 도형 | 서로 평행한 도형 | 서로 수직인 도형 | 완전히 겹치는 두 도형을 서로 합동이라고 합니다.
합동인 두 도형에서 서로 같지 않을 수도 있는 것은? | 놓인 방향 | 대응변의 길이 | 대응각의 크기 | 넓이 | 돌리거나 뒤집어 놓아도 합동입니다.
합동인 두 도형에 대한 설명으로 옳은 것은? | 대응변의 길이가 서로 같다 | 색깔이 서로 같다 | 놓인 방향이 서로 같다 | 넓이가 서로 다르다 | 합동이면 대응변의 길이와 대응각의 크기가 같습니다.
직사각형 종이를 잘라 합동인 삼각형 두 개를 만들려면 어떻게 자를까요? | 대각선을 따라 자른다 | 가로로 반을 자른다 | 세로로 반을 자른다 | 한쪽 귀퉁이만 자른다 | 대각선으로 자르면 똑같은 직각삼각형 두 개가 됩니다.
한 변의 길이가 같으면 언제나 서로 합동인 도형은? | 정사각형 두 개 | 직사각형 두 개 | 마름모 두 개 | 평행사변형 두 개 | 정사각형은 한 변만 같아도 모양과 크기가 똑같습니다.
합동인 두 삼각형에서 대응각은 모두 몇 쌍일까요? | 3쌍 | 1쌍 | 2쌍 | 6쌍 | 삼각형은 각이 3개이므로 대응각도 3쌍입니다.
`)] });

// 세 각이 모두 다른 삼각형 하나와, 그것을 돌리거나 뒤집은 삼각형
function pair(rnd) {
  var T = CK.pick(rnd, [[40, 60, 80], [35, 55, 90], [35, 60, 85], [50, 60, 70], [35, 65, 80], [40, 55, 85], [40, 65, 75]]);
  T = CK.shuffle(rnd, T);
  var s = T.map(function (a) { return Math.sin(a * Math.PI / 180); }), big = Math.max.apply(null, s), c = 125 * s[2] / big, b = 125 * s[1] / big, A = T[0] * Math.PI / 180;
  var P = center([[0, 0], [c, 0], [b * Math.cos(A), -b * Math.sin(A)]]);
  var flip = rnd() < .5 ? -1 : 1, t = CK.pick(rnd, [70, 110, 160, 200, 250, 290]) * Math.PI / 180;
  var Q = P.map(function (p) { var x = p[0] * flip, y = p[1]; return [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]; });
  var order = CK.shuffle(rnd, [0, 1, 2]), n2 = [];            // 두 번째 도형의 이름은 차례를 섞는다
  order.forEach(function (i, k) { n2[i] = 'ㄹㅁㅂ'[k]; });
  return { P: P.map(function (p) { return [p[0] + 105, p[1] + 116]; }), Q: Q.map(function (p) { return [p[0] + 315, p[1] + 116]; }), n1: ['ㄱ', 'ㄴ', 'ㄷ'], n2: n2, ang: T };
}
function center(P) { var x = (P[0][0] + P[1][0] + P[2][0]) / 3, y = (P[0][1] + P[1][1] + P[2][1]) / 3; return P.map(function (p) { return [p[0] - x, p[1] - y]; }); }
function out(p, c, d) { var x = p[0] - c[0], y = p[1] - c[1], l = Math.sqrt(x * x + y * y); return [Math.round(p[0] + x / l * d), Math.round(p[1] + y / l * d + 6)]; }
function draw(t, marks) {
  function one(P, n, cx, fill) {
    return CK.poly(P, fill) + P.map(function (p, i) { var o = out(p, [cx, 116], 16); return CK.txt(o[0], o[1], n[i], 19); }).join('');
  }
  return CK.svg(420, 234, one(t.P, t.n1, 105, '#d8ecfb') + one(t.Q, t.n2, 315, '#ffe3c2') + (marks || ''), '합동인 두 삼각형');
}
var HEAD = '두 삼각형은 서로 합동입니다.<br>';
function name(n, i, j) { return [n[i], n[j]].sort().join(''); }

function point(rnd) {
  var t = pair(rnd), i = CK.int(rnd, 0, 2);
  return CK.ask(HEAD + '점 ' + t.n1[i] + '의 대응점은?', '점 ' + t.n2[i], ['점 ' + t.n2[(i + 1) % 3], '점 ' + t.n2[(i + 2) % 3], '점 ' + t.n1[(i + 1) % 3]], '두 도형을 포개면 점 ' + t.n1[i] + CK.josa({ 'ㄱ': '역', 'ㄴ': '은', 'ㄷ': '귿' }[t.n1[i]], '과', '와') + ' 점 ' + t.n2[i] + '이 겹칩니다.', draw(t));
}
function side(rnd) {
  var t = pair(rnd), i = CK.int(rnd, 0, 2), j = (i + 1) % 3, k = (i + 2) % 3;
  return CK.ask(HEAD + '변 ' + name(t.n1, i, j) + '의 대응변은?', '변 ' + name(t.n2, i, j), ['변 ' + name(t.n2, j, k), '변 ' + name(t.n2, i, k), '변 ' + name(t.n1, j, k)], '포개었을 때 겹치는 변이 대응변입니다.', draw(t));
}
function angle(rnd) {
  var t = pair(rnd), i = CK.int(rnd, 0, 2);
  // 각의 한가운데 방향으로, 뾰족한 각일수록 멀리 놓아야 숫자가 변에 닿지 않는다
  var m = t.P.map(function (p, k) {
    function dir(q) { var x = q[0] - p[0], y = q[1] - p[1], l = Math.sqrt(x * x + y * y); return [x / l, y / l]; }
    var a = dir(t.P[(k + 1) % 3]), b = dir(t.P[(k + 2) % 3]), h = t.ang[k] * Math.PI / 360, x = a[0] + b[0], y = a[1] + b[1], d = Math.max(17, 13 / Math.sin(h)) / Math.sqrt(x * x + y * y);
    return CK.txt(Math.round(p[0] + x * d), Math.round(p[1] + y * d + 5), t.ang[k] + '°', 13);
  }).join('');
  return CK.ask(HEAD + '각 ' + t.n2[i] + '의 크기는?', t.ang[i] + '°', [t.ang[(i + 1) % 3] + '°', t.ang[(i + 2) % 3] + '°', (180 - t.ang[i]) + '°'].concat([t.ang[i] + 5 + '°']), '대응각은 각 ' + t.n1[i] + '이고, 대응각의 크기는 서로 같습니다.', draw(t, m));
}
function length(rnd) {
  var t = pair(rnd), i = CK.int(rnd, 0, 2), g = [105, 116];
  var L = [0, 1, 2].map(function (k) { var p = t.P[k], q = t.P[(k + 1) % 3]; return Math.round(Math.sqrt(Math.pow(p[0] - q[0], 2) + Math.pow(p[1] - q[1], 2)) / 12); });
  if (new Set(L).size < 3) return null;
  var m = L.map(function (v, k) { var p = t.P[k], q = t.P[(k + 1) % 3], o = out([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], g, 19); return CK.txt(o[0], o[1], v + ' cm', 14); }).join('');
  return CK.askN(HEAD + '변 ' + name(t.n2, i, (i + 1) % 3) + '의 길이는?', L[i], 0, [L[(i + 1) % 3], L[(i + 2) % 3], L[0] + L[1], L[i] + 2], ' cm', '대응변은 변 ' + name(t.n1, i, (i + 1) % 3) + '이고, 대응변의 길이는 서로 같습니다.', draw(t, m));
}
