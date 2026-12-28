/* 삼각형 — 4수03-08, 4수03-09 */
'use strict';
courseQuiz({ types: [angles, sides, isoAngle, isoSide, kindOf, CK.facts(`
정삼각형의 한 각의 크기는? | 60° | 90° | 45° | 180° | 세 각의 크기가 모두 같으므로 180 ÷ 3 = 60입니다.
정삼각형에 대한 설명으로 알맞은 것은? | 세 변의 길이가 모두 같다 | 두 변의 길이만 같다 | 한 각이 직각이다 | 한 각이 둔각이다 | 정삼각형은 세 변의 길이가 모두 같은 삼각형입니다.
이등변삼각형에 대한 설명으로 알맞은 것은? | 두 각의 크기가 같다 | 세 각이 모두 직각이다 | 네 변의 길이가 같다 | 같은 각이 하나도 없다 | 길이가 같은 두 변에 있는 두 각의 크기가 같습니다.
예각삼각형은 어떤 삼각형일까요? | 세 각이 모두 예각이다 | 한 각만 예각이다 | 두 각만 예각이다 | 한 각이 직각이다 | 세 각이 모두 90°보다 작아야 예각삼각형입니다.
둔각삼각형에는 둔각이 몇 개 있을까요? | 1개 | 2개 | 3개 | 0개 | 둔각이 두 개이면 세 각의 합이 180°를 넘습니다.
직각삼각형에는 직각이 몇 개 있을까요? | 1개 | 2개 | 3개 | 0개 | 직각이 두 개이면 삼각형을 만들 수 없습니다.
정삼각형은 각의 크기로 나누면 어떤 삼각형일까요? | 예각삼각형 | 직각삼각형 | 둔각삼각형 | 어느 것도 아니다 | 세 각이 모두 60°이므로 예각삼각형입니다.
이등변삼각형이라고 할 수 있는 것은? | 정삼각형 | 세 변의 길이가 모두 다른 삼각형 | 정사각형 | 네 변의 길이가 같은 사각형 | 정삼각형은 두 변의 길이가 같으므로 이등변삼각형입니다.
`)] });

// 세 각으로 삼각형을 그린다. 꼭짓점은 왼쪽 아래, 오른쪽 아래, 위
function shape(B, C) {
  var r = Math.PI / 180, x = Math.tan(C * r) / (Math.tan(B * r) + Math.tan(C * r)), h = x * Math.tan(B * r), w = Math.min(230, 140 / h), L = 180 - w / 2;
  return [[L, 165], [L + w, 165], [L + w * x, 165 - w * h]];
}
function draw(P, body, name) { return CK.svg(360, 200, CK.poly(P) + body, name || '삼각형 그림'); }
function tick(a, b) { var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / d * 8, (a[0] - b[0]) / d * 8]; return '<path d="M' + (m[0] - n[0]).toFixed(1) + ',' + (m[1] - n[1]).toFixed(1) + 'L' + (m[0] + n[0]).toFixed(1) + ',' + (m[1] + n[1]).toFixed(1) + '" stroke="#D32F2F" stroke-width="3"/>'; }

function angles(rnd) {
  var k = CK.int(rnd, 0, 2), a = k === 0 ? CK.int(rnd, 13, 17) * 5 : k === 1 ? 90 : CK.int(rnd, 19, 28) * 5, b = 5 * CK.int(rnd, 4, (180 - a) / 5 - 4), c = 180 - a - b, N = ['예각삼각형', '직각삼각형', '둔각삼각형'];
  if (k === 0 && (b >= 90 || c >= 90) || b < 20 || c < 20 || a === 60 && b === 60) return null;
  return CK.ask('세 각의 크기가 ' + CK.shuffle(rnd, [a, b, c]).map(function (x) { return x + '°'; }).join(', ') + '인 삼각형은?', N[k], N.filter(function (_, i) { return i !== k; }).concat(['정삼각형']), ['세 각이 모두 90°보다 작습니다.', '한 각이 90°입니다.', '한 각이 90°보다 큰 각입니다.'][k]);
}
function sides(rnd) {
  function s(v) { return CK.shuffle(rnd, v).join(' cm, ') + ' cm'; }
  function other() { for (;;) { var v = [CK.int(rnd, 4, 12), CK.int(rnd, 4, 12), CK.int(rnd, 4, 12)].sort(function (a, b) { return a - b; }); if (v[0] !== v[1] && v[1] !== v[2] && v[0] + v[1] > v[2]) return v; } }
  var a = CK.int(rnd, 5, 12), b = CK.int(rnd, 3, 2 * a - 1);
  if (a === b) return null;
  return CK.ask('이등변삼각형의 세 변의 길이가 될 수 있는 것은?', s([a, a, b]), [s(other()), s(other()), s(other()), s(other())], '이등변삼각형은 두 변의 길이가 같습니다.');
}
function isoAngle(rnd) {
  var b = CK.int(rnd, 6, 15) * 5, top = 180 - 2 * b, P = shape(b, b), ask = CK.int(rnd, 0, 2), a = ask === 2 ? b : ask === 0 ? top : b, f = tick(P[0], P[2]) + tick(P[1], P[2]);
  if (b === 60) return null;
  var e = 40 + Math.max(0, 45 - b) * 1.6, L = [P[0][0] + e, 158], R = [P[1][0] - e, 158], T = [180, P[2][1] + 46];
  if (P[1][0] - P[0][0] < 130) { L = [P[0][0] - 26, 160]; R = [P[1][0] + 26, 160]; }
  if (ask === 2) f += CK.txt(T[0], T[1], top + '°', 18) + CK.txt(L[0], L[1], '□', 20);
  else if (ask === 0) f += CK.txt(L[0], L[1], b + '°', 18) + CK.txt(T[0], T[1], '□', 20);
  else f += CK.txt(L[0], L[1], b + '°', 18) + CK.txt(R[0], R[1], '□', 20);
  return CK.askN('이등변삼각형입니다. □의 각도는?', a, 0, [ask === 1 ? top : 180 - b, ask === 2 ? 180 - top : 90 - b, a + 10, a + 5], '°', ask === 1 ? '이등변삼각형은 두 각의 크기가 같습니다.' : ask === 0 ? '180 − ' + b + ' − ' + b + ' = ' + top : '180 − ' + top + ' = ' + 2 * b + '이고, 두 각이 같으므로 ' + 2 * b + ' ÷ 2 = ' + b + '입니다.', draw(P, f));
}
function isoSide(rnd) {
  if (rnd() < .4) { var s = CK.int(rnd, 4, 25); return rnd() < .5 ? CK.askN('한 변이 ' + s + ' cm인 정삼각형의 세 변의 길이의 합은?', 3 * s, 0, [2 * s, 4 * s, s + 3], ' cm', s + ' × 3 = ' + 3 * s) : CK.askN('세 변의 길이의 합이 ' + 3 * s + ' cm인 정삼각형의 한 변은?', s, 0, [3 * s - 3, s + 1, s + 3], ' cm', 3 * s + ' ÷ 3 = ' + s); }
  var a = CK.int(rnd, 5, 15), b = CK.int(rnd, 3, 2 * a - 1);
  if (a === b) return null;
  return CK.askN('이등변삼각형의 길이가 같은 두 변은 각각 ' + a + ' cm이고<br>나머지 한 변은 ' + b + ' cm입니다. 세 변의 길이의 합은?', 2 * a + b, 0, [a + b, a + 2 * b, 2 * (a + b)], ' cm', a + ' + ' + a + ' + ' + b + ' = ' + (2 * a + b));
}
function kindOf(rnd) {
  var k = CK.int(rnd, 0, 2), N = ['예각삼각형', '직각삼각형', '둔각삼각형'], b = CK.int(rnd, 5, 15) * 5, c = CK.int(rnd, 5, 15) * 5, a = 180 - b - c;
  if (a < 25 || (k === 0 ? a > 80 || b > 80 || c > 80 : k === 1 ? a !== 90 : a < 100) || a === 60 && b === 60) return null;
  var P = shape(b, c), m = k === 1 ? '<path class="sq" d="' + mark(P) + '" fill="none" stroke="#D32F2F" stroke-width="2.5"/>' : '';
  return CK.ask('그림은 어떤 삼각형일까요?', N[k], N.filter(function (_, i) { return i !== k; }).concat(['정삼각형']), ['세 각이 모두 직각보다 작습니다.', '한 각이 직각입니다.', '한 각이 직각보다 큰 각입니다.'][k], draw(P, m));
}
function mark(P) {   // 위 꼭짓점의 직각 표시
  function u(q) { var d = Math.hypot(q[0] - P[2][0], q[1] - P[2][1]); return [(q[0] - P[2][0]) / d * 15, (q[1] - P[2][1]) / d * 15]; }
  var a = u(P[0]), b = u(P[1]);
  return [[a[0], a[1]], [a[0] + b[0], a[1] + b[1]], [b[0], b[1]]].map(function (v, i) { return (i ? 'L' : 'M') + (P[2][0] + v[0]).toFixed(1) + ',' + (P[2][1] + v[1]).toFixed(1); }).join('');
}
