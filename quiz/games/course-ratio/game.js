/* 비와 비율 — 6수02-02, 6수02-03 */
'use strict';
courseQuiz({ types: [words, base, asFrac, percent, sale] });

function pair(rnd) { for (;;) { var a = CK.int(rnd, 2, 12), b = CK.int(rnd, 2, 12); if (a !== b && a + b !== 2 * a) return [a, b]; } }

function words(rnd) {
  var p = pair(rnd), a = p[0], b = p[1], T = CK.pick(rnd, [['사과', '귤'], ['빨간 공', '파란 공'], ['연필', '지우개'], ['장미', '튤립']]), k = CK.int(rnd, 1, 3);
  var A = T[0] + ' 수', B = T[1] + ' 수', q = k === 1 ? A + '와 ' + B + '의 비는?' : k === 2 ? B + '에 대한 ' + A + '의 비는?' : A + '의 ' + B + '에 대한 비는?';
  return CK.ask(T[0] + ' ' + a + '개와 ' + T[1] + ' ' + b + '개가 있습니다.<br>' + q, a + ' : ' + b, [b + ' : ' + a, a + ' : ' + (a + b), b + ' : ' + (a + b)], k === 1 ? '먼저 말한 ' + A + '를 앞에 씁니다.' : '기준이 되는 ' + B + '를 뒤에 씁니다.');
}
function base(rnd) {
  var p = pair(rnd), a = p[0], b = p[1], t = rnd() < .5;
  return CK.askN('비 ' + a + ' : ' + b + '에서 ' + (t ? '기준량은?' : '비교하는 양은?'), t ? b : a, 0, [t ? a : b, a + b, Math.abs(a - b), a * b], '', '기호 : 의 오른쪽 수가 기준량, 왼쪽 수가 비교하는 양입니다.');
}
function asFrac(rnd) {
  var p = pair(rnd), g = CK.gcd(p[0], p[1]);
  if (g === p[1]) return null;                              // 비율이 자연수면 '분수로'가 어색하다
  return CK.askF('비 ' + p[0] + ' : ' + p[1] + '의 비율을 분수로 나타내면?', p, [[p[1], p[0]], [p[0], p[0] + p[1]], [p[1], p[0] + p[1]]], '비율은 ' + CK.frac('비교하는 양', '기준량') + '이므로 ' + CK.frac(p[0], p[1]) + (g > 1 ? ' = ' + CK.frac(p[0] / g, p[1] / g) : '') + '입니다.');
}
function percent(rnd) {
  var b = CK.pick(rnd, [4, 5, 10, 20, 25, 50]), a = CK.int(rnd, 1, b - 1), v = a * 100 / b, dec = rnd() < .5;
  if (dec) return CK.ask('비 ' + a + ' : ' + b + '의 비율을 소수로 나타내면?', CK.dec(v, 2), [CK.dec(v * 10, 2), CK.dec(v, 3), CK.dec(a * 10 + b, 2), CK.dec(100 - v, 2), CK.dec(v + 10, 2)], a + ' ÷ ' + b + ' = ' + CK.dec(v, 2) + '입니다.');
  return CK.askN('비 ' + a + ' : ' + b + '의 비율을 백분율로 나타내면?', v, 0, [100 - v, a, a * 10, v + 10, v - 5], '%', CK.frac(a, b) + ' × 100 = ' + v + '이므로 ' + v + '%입니다.');
}
function sale(rnd) {
  var P = CK.int(rnd, 2, 20) * 1000, r = CK.pick(rnd, [10, 20, 25, 30, 40, 50]), d = P * r / 100;
  if (rnd() < .5) return CK.askN(P + '원짜리 물건을 ' + (P - d) + '원에 팝니다.<br>할인율은 몇 %일까요?', r, 0, [100 - r, r + 10, r - 5, r + 5], '%', d + '원을 깎았으므로 ' + CK.frac(d, P) + ' × 100 = ' + r + '입니다.');
  return CK.askN(P + '원짜리 물건을 ' + r + '% 할인합니다.<br>얼마에 살 수 있을까요?', P - d, 0, [d, P - r * 10, P + d, P - d + 500, P - d - 500], '원', '깎아 주는 돈이 ' + d + '원이므로 ' + P + ' − ' + d + ' = ' + (P - d));
}
