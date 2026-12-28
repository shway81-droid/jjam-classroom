/* 계산식의 규칙 — 4수02-02, 4수02-03 */
'use strict';
courseQuiz({ types: [next, result, balance, same] });

function rule(rnd) {   // i 번째 식 [왼쪽, 연산, 오른쪽, 결과]
  var k = CK.int(rnd, 0, 3), a, b, x, y;
  if (k < 2) {
    x = CK.pick(rnd, [100, 100, 10, 0]); y = CK.pick(rnd, [100, 10, 0]);
    if (!x && !y || k && x === y && rnd() < .5) return null;
    a = CK.int(rnd, 210, 540); b = CK.int(rnd, 101, 190);
    if (k && a + 5 * x < b + 5 * y) return null;
    return function (i) { var p = a + i * x, q = b + i * y; return [p, k ? '−' : '+', q, k ? p - q : p + q]; };
  }
  a = CK.int(rnd, 1, 4) * 10; b = CK.int(rnd, 11, 25);
  if (k === 2) return function (i) { return [a * (i + 1), '×', b, a * (i + 1) * b]; };
  return function (i) { return [a * b * (i + 1), '÷', a, b * (i + 1)]; };
}
function eq(e) { return e[0] + ' ' + e[1] + ' ' + e[2] + ' = ' + e[3]; }
function table(rows) { return '<table class="cq-t">' + rows.map(function (r, i) { return '<tr><th>' + ['첫째', '둘째', '셋째', '넷째'][i] + '</th><td>' + r + '</td></tr>'; }).join('') + '</table>'; }
function calc(a, o, b) { return o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : a / b; }

function next(rnd) {
  var f = rule(rnd);
  if (!f) return null;
  var e = f(3), g = f(4), h = f(2), mul = e[1] === '×' || e[1] === '÷', d = e[1] === '÷' ? e[2] : 10;
  var c = [g, [e[0] + d, e[1], e[2]], [e[0], e[1], mul ? e[2] * 2 : e[2] + 10], [h[0] + 1 * d, e[1], h[2]], [e[0] + 2 * d, e[1], e[2]]].map(function (x) { return [x[0], x[1], x[2], calc(x[0], x[1], x[2])]; });
  return CK.ask('규칙에 따라 넷째에 올 계산식은?', eq(e), c.filter(function (x) { return x[3] === Math.floor(x[3]) && x[3] > 0; }).map(eq), '수가 일정하게 커지거나 그대로인 규칙을 찾습니다.', table([0, 1, 2].map(function (i) { return eq(f(i)); })));
}
function result(rnd) {
  var f = rule(rnd);
  if (!f) return null;
  var e = f(3), s = f(3)[3] - f(2)[3];
  return CK.askN('계산 결과의 규칙을 보고 □에 알맞은 수를 찾으면?', e[3], 0, [e[3] + (s || 100), f(2)[3] + (s ? 0 : 10), e[3] + 10, e[3] + 1], '', s ? '계산 결과가 ' + Math.abs(s) + '씩 ' + (s > 0 ? '커집니다.' : '작아집니다.') : '계산 결과가 모두 같습니다.', table([0, 1, 2].map(function (i) { return eq(f(i)); }).concat([e[0] + ' ' + e[1] + ' ' + e[2] + ' = □'])));
}
function balance(rnd) {
  var k = CK.int(rnd, 0, 2), a, b, t, v, d;
  if (k === 0) { a = CK.int(rnd, 21, 79); b = CK.int(rnd, 12, 60); d = CK.int(rnd, 2, 9); v = b - d; return CK.askN(a + ' + ' + b + ' = ' + (a + d) + ' + □<br>□에 알맞은 수는?', v, 0, [b, b + d, a + b, v + 1], '', a + '에서 ' + (a + d) + CK.ro(a + d) + ' ' + d + '만큼 커졌으므로 ' + b + '에서 ' + d + '만큼 줄입니다.'); }
  if (k === 1) { a = CK.int(rnd, 41, 90); b = CK.int(rnd, 12, 35); d = CK.int(rnd, 2, 9); v = b + d; return CK.askN(a + ' − ' + b + ' = ' + (a + d) + ' − □<br>□에 알맞은 수는?', v, 0, [b, b - d, a - b, v + 1], '', a + '에서 ' + (a + d) + CK.ro(a + d) + ' ' + d + '만큼 커졌으므로 빼는 수도 ' + d + '만큼 키웁니다.'); }
  t = CK.int(rnd, 2, 4); a = CK.int(rnd, 3, 12); v = CK.int(rnd, 3, 12); b = v * t;
  return CK.askN(a + ' × ' + b + ' = ' + a * t + ' × □<br>□에 알맞은 수는?', v, 0, [b, b * t, a * b, v + 1, v + 2], '', a * t + CK.josa(a * t, '은', '는') + ' ' + a + '의 ' + t + '배이므로 ' + b + CK.josa(b, '을', '를') + ' ' + t + CK.ro(t) + ' 나눕니다.');
}
function same(rnd) {
  function e(ok) { var a = CK.int(rnd, 15, 60), b = CK.int(rnd, 12, 40), d = CK.int(rnd, 3, 11), plus = rnd() < .5; if (!plus) a += 40; return a + (plus ? ' + ' : ' − ') + b + ' = ' + (a + d) + (plus ? ' + ' : ' − ') + (plus ? b + (ok ? -d : d) : b + (ok ? d : -d)); }
  return CK.ask('등호(=)를 바르게 쓴 식은?', e(true), [e(false), e(false), e(false), e(false)], '등호의 왼쪽과 오른쪽은 크기가 같아야 합니다.');
}
