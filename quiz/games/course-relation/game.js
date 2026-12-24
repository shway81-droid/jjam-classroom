/* 대응 관계 — 6수02-01 */
'use strict';
courseQuiz({ types: [rule, value, story] });

function make(rnd) {
  var op = CK.pick(rnd, ['+', '−', '×', '÷', '×']), k = CK.int(rnd, 2, 9), x = [], s = CK.int(rnd, 1, 4);
  for (var i = 0; i < 4; i++) x.push(op === '÷' ? k * (s + i) : op === '−' ? k + s + i : s + i);
  return { op: op, k: k, x: x, y: x.map(function (n) { return run(op, n, k); }) };
}
function run(op, n, k) { return op === '+' ? n + k : op === '−' ? n - k : op === '×' ? n * k : n / k; }
function table(r) {
  return '<table class="cq-t"><tr><th>□</th>' + r.x.map(function (n) { return '<td>' + n + '</td>'; }).join('') + '</tr><tr><th>△</th>' + r.y.map(function (n) { return '<td>' + n + '</td>'; }).join('') + '</tr></table>';
}
function say(op, k) { return '△ = □ ' + op + ' ' + k; }
function words(op, k) { return op === '+' ? '△는 □보다 ' + k + ' 큰 수입니다.' : op === '−' ? '△는 □보다 ' + k + ' 작은 수입니다.' : op === '×' ? '△는 □의 ' + k + '배입니다.' : '△는 □를 ' + k + CK.ro(k) + ' 나눈 몫입니다.'; }
var BACK = { '+': '−', '−': '+', '×': '÷', '÷': '×' };

function rule(rnd) {
  var r = make(rnd), d = r.y[0] - r.x[0], c = [say(BACK[r.op], r.k)];
  // 첫 칸만 맞는 식 — 한 칸만 보고 고르면 걸린다
  if (r.op === '×' && d > 0) c.push(say('+', d));
  if (r.op === '÷') c.push(say('−', -d));
  if (r.op === '+' && r.y[0] % r.x[0] === 0) c.push(say('×', r.y[0] / r.x[0]));
  c.push(say(r.op, r.k + 1), say(r.op, r.k - 1));
  return CK.ask('□와 △ 사이의 대응 관계를<br>식으로 나타내면?', say(r.op, r.k), c, words(r.op, r.k), table(r));
}
function value(rnd) {
  var r = make(rnd), n = r.op === '÷' ? r.k * CK.int(rnd, 9, 12) : CK.int(rnd, 14, 20), a = run(r.op, n, r.k);
  return CK.askN('□가 ' + n + '일 때 △는?', a, 0, [run(BACK[r.op], n, r.k), r.y[3] + r.y[1] - r.y[0], a + r.k, a - r.k, a + 1], '', words(r.op, r.k) + ' ' + n + ' ' + r.op + ' ' + r.k + ' = ' + a, table(r));
}
function story(rnd) {
  var k = CK.int(rnd, 2, 9), t = CK.pick(rnd, [
    ['한 상자에 사과를 #개씩 담습니다.<br>상자 수가 □, 사과 수가 △일 때 알맞은 식은?', '×'],
    ['한 모둠에 학생이 #명씩 앉습니다.<br>모둠 수가 □, 학생 수가 △일 때 알맞은 식은?', '×'],
    ['형은 나보다 #살 많습니다.<br>내 나이가 □, 형의 나이가 △일 때 알맞은 식은?', '+'],
    ['동생은 나보다 #살 적습니다.<br>내 나이가 □, 동생의 나이가 △일 때 알맞은 식은?', '−'],
    ['색종이를 #명이 똑같이 나누어 가집니다.<br>색종이 수가 □, 한 명이 가지는 수가 △일 때 알맞은 식은?', '÷']
  ]);
  return CK.ask(t[0].replace('#', k), say(t[1], k), CK.shuffle(rnd, ['+', '−', '×', '÷'].map(function (o) { return say(o, k); })), words(t[1], k));
}
