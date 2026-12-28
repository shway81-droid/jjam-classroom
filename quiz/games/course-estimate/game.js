/* 어림셈 — 4수01-08 */
'use strict';
courseQuiz({ types: [form, sum, times, share, price, over] });

function near(rnd, base, w) { var e = CK.int(rnd, 1, w); return rnd() < .5 ? base - e : base + e; }
function about(q, a, c, unit, why) { return CK.askN(q, a, 0, c.concat([a * 2, a * 3, a * 4]), unit, why); }

function form(rnd) {
  var A = CK.int(rnd, 3, 9) * 100, B = CK.int(rnd, 1, A / 100 - 1) * 100, a = near(rnd, A, 9), b = near(rnd, B, 9), op = rnd() < .5 ? ' + ' : ' − ';
  var c = [[A - 100, B], [A, B + 100], [A + 100, B + 100], [A - 100, B + 100]].filter(function (x) { return x[0] > x[1]; });
  return CK.ask(a + op + b + CK.josa(b, '을', '를') + ' 어림하여 계산하려고 합니다.<br>가장 알맞은 식은?', A + op + B, CK.shuffle(rnd, c).map(function (x) { return x[0] + op + x[1]; }), a + CK.josa(a, '은', '는') + ' ' + A + '에, ' + b + CK.josa(b, '은', '는') + ' ' + B + '에 가깝습니다.');
}
function sum(rnd) {
  var A = CK.int(rnd, 3, 9) * 100, B = CK.int(rnd, 1, A / 100 - 1) * 100, a = near(rnd, A, 6), b = near(rnd, B, 6), plus = rnd() < .5, v = plus ? A + B : A - B;
  return about(a + (plus ? ' + ' : ' − ') + b + CK.josa(b, '을', '를') + ' 어림하면 약 얼마일까요?', v, [v - 100, v + 100, v + 200], '', A + (plus ? ' + ' : ' − ') + B + ' = ' + v + '이므로 약 ' + v + '입니다.');
}
function times(rnd) {
  var u = rnd() < .5 ? 100 : 10, A = CK.int(rnd, u === 100 ? 2 : 4, 9) * u, a = near(rnd, A, u === 100 ? 4 : 1), b = CK.int(rnd, 3, 9), v = A * b;
  return about(a + ' × ' + b + CK.josa(b, '을', '를') + ' 어림하면 약 얼마일까요?', v, CK.shuffle(rnd, [v / 10, v * 10, v + A, v - A]), '', A + ' × ' + b + ' = ' + v + '이므로 약 ' + v + '입니다.');
}
function share(rnd) {
  var b = CK.int(rnd, 3, 9), v = CK.int(rnd, 2, 9) * 10, A = b * v, a = A - CK.int(rnd, 1, 2);
  return about(a + ' ÷ ' + b + CK.josa(b, '을', '를') + ' 어림하면 약 얼마일까요?', v, [v + 10, v - 10, v * 10, v / 10], '', A + ' ÷ ' + b + ' = ' + v + '이므로 약 ' + v + '입니다.');
}
function price(rnd) {
  var A = CK.int(rnd, 4, 9) * 100, a = A - 10, n = CK.int(rnd, 2, 6), v = A * n, t = CK.pick(rnd, ['지우개', '사탕', '색종이 묶음', '풍선']);
  return about('한 개에 ' + a + '원인 ' + t + CK.josa(t, '을', '를') + ' ' + n + '개 사려고 합니다.<br>값을 어림하면 약 얼마일까요?', v, [v - A, v + A, v + 2 * A], '원', a + '원을 ' + A + '원으로 보면 ' + A + ' × ' + n + ' = ' + v + '입니다.');
}
function over(rnd) {
  var L = CK.int(rnd, 5, 9) * 100;
  function e(total) { var A = CK.int(rnd, 1, total / 100 - 1) * 100; return near(rnd, A, 8) + ' + ' + near(rnd, total - A, 8); }
  return CK.ask('계산 결과가 ' + L + '보다 큰 것은?', e(L + 100), [e(L - 100), e(L - 200), e(L - 100), e(L - 200)], '몇백으로 어림하면 정답만 약 ' + (L + 100) + CK.josa(0, '이', '가') + ' 됩니다.');
}
