/* 혼합 계산 — 6수01-01 */
'use strict';
courseQuiz({ types: [plain, bracket, long, first] });

function made(expr, a, cands, why) { return CK.askN(expr + ' = ?', a, 0, cands.concat([a + 10, a - 10, a + 5]), '', why + ' 답은 ' + a + '입니다.'); }

function plain(rnd) {
  var b = CK.int(rnd, 2, 9), c = CK.int(rnd, 2, 9), a, k = CK.int(rnd, 1, 3);
  if (k === 1) { a = CK.int(rnd, 3, 30); return made(a + ' + ' + b + ' × ' + c, a + b * c, [(a + b) * c], '곱셈을 먼저 계산합니다.'); }
  if (k === 2) { a = b * c + CK.int(rnd, 2, 30); return made(a + ' − ' + b + ' × ' + c, a - b * c, [(a - b) * c], '곱셈을 먼저 계산합니다.'); }
  a = c * CK.int(rnd, 2, 9);
  return made(a + ' + ' + b * c + ' ÷ ' + c, a + b, [(a + b * c) / c, a - b], '나눗셈을 먼저 계산합니다.');
}
function bracket(rnd) {
  var b = CK.int(rnd, 2, 9), c = CK.int(rnd, 2, 9), a = CK.int(rnd, 2, 12), k = CK.int(rnd, 1, 4), w = '괄호 안을 먼저 계산합니다.';
  if (k === 1) return made('(' + a + ' + ' + b + ') × ' + c, (a + b) * c, [a + b * c], w);
  if (k === 2) { b += c; return made(a + ' × (' + b + ' − ' + c + ')', a * (b - c), [a * b - c], w); }
  if (k === 3) { a += b + c + 5; return made(a + ' − (' + b + ' + ' + c + ')', a - b - c, [a - b + c], w); }
  return made(a * b * c + ' ÷ (' + b + ' × ' + c + ')', a, [a * c * c], w);
}
function long(rnd) {
  var b = CK.int(rnd, 2, 9), c = CK.int(rnd, 2, 9), d = CK.int(rnd, 2, 9), a = CK.int(rnd, 5, 30), k = CK.int(rnd, 1, 3);
  if (k === 1) return a + b * c > d && made(a + ' + ' + b + ' × ' + c + ' − ' + d, a + b * c - d, [(a + b) * c - d], '곱셈을 먼저, 그다음 앞에서부터 계산합니다.');
  if (k === 2) { a = b * c - CK.int(rnd, 1, b * c - 1); return made('(' + a + ' + ' + (b * c - a) + ') ÷ ' + c + ' × ' + d, b * d, [b * c + d, a + b * d], '괄호를 먼저, 그다음 앞에서부터 계산합니다.'); }
  return b * c > d && made(b + ' × ' + c + ' − ' + a * d + ' ÷ ' + a, b * c - d, [b * c + d], '곱셈과 나눗셈을 먼저, 뺄셈을 나중에 계산합니다.');
}
function first(rnd) {
  var n = CK.shuffle(rnd, [2, 3, 4, 5, 6, 7, 8, 9]), a = n[0] + 10, b = n[1], d = n[2], e = n[3], c = d + e * CK.int(rnd, 1, 3);
  if (c === b) return null;
  return CK.ask(a + ' + ' + b + ' × (' + c + ' − ' + d + ') ÷ ' + e + '<br>가장 먼저 계산할 부분은?', c + ' − ' + d, [a + ' + ' + b, b + ' × ' + c, d + ' ÷ ' + e], '괄호가 있으면 괄호 안을 가장 먼저 계산합니다.');
}
