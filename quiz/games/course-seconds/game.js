/* 초와 시간 — 4수03-13, 4수03-14 */
'use strict';
courseQuiz({ types: [clock, toSec, toMin, add, sub, story] });

function span(t) { var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return [h && h + '시간', m && m + '분', s && s + '초'].filter(Boolean).join(' '); }
function when(t) { return Math.floor(t / 3600) + '시 ' + Math.floor(t % 3600 / 60) + '분 ' + t % 60 + '초'; }
function pick(q, t, c, f, why) { return CK.ask(q, f(t), c.filter(function (x) { return x > 0; }).map(f), why); }

function clock(rnd) {
  var h = CK.int(rnd, 1, 12), m = CK.int(rnd, 1, 11) * 5 + CK.int(rnd, 0, 4), s = CK.int(rnd, 1, 11) * 5, f = '<circle cx="110" cy="110" r="100" fill="#fff" stroke="#1c2333" stroke-width="4"/>';
  if (Math.abs(m - s) < 4) return null;
  function p(turn, r) { var a = turn * 2 * Math.PI - Math.PI / 2; return (110 + r * Math.cos(a)).toFixed(1) + ',' + (110 + r * Math.sin(a)).toFixed(1); }
  for (var i = 0; i < 60; i++) f += '<path d="M' + p(i / 60, 97) + 'L' + p(i / 60, i % 5 ? 91 : 86) + '" stroke="#1c2333" stroke-width="' + (i % 5 ? 1.2 : 3) + '"/>';
  for (i = 1; i <= 12; i++) { var q = p(i / 12, 73).split(','); f += CK.txt(q[0], +q[1] + 6, i, 17); }
  f += '<path class="h" d="M110,110L' + p((h % 12 + m / 60 + s / 3600) / 12, 46) + '" stroke="#1c2333" stroke-width="8" stroke-linecap="round"/>' +
    '<path class="m" d="M110,110L' + p((m + s / 60) / 60, 72) + '" stroke="#1c2333" stroke-width="5" stroke-linecap="round"/>' +
    '<path class="s" d="M110,110L' + p(s / 60, 88) + '" stroke="#D32F2F" stroke-width="2.2"/><circle cx="110" cy="110" r="6" fill="#D32F2F"/>';
  function t(a, b, c) { return a + '시 ' + b + '분 ' + c + '초'; }
  return CK.ask('시계가 나타내는 시각은?', t(h, m, s), CK.shuffle(rnd, [t(h, s, m), t(h, m, s / 5), t(h % 12 + 1, m, s)]), '빨간 초바늘이 숫자 ' + s / 5 + CK.josa(s / 5, '을', '를') + ' 가리키면 ' + s + '초입니다.', CK.svg(220, 220, f, '초바늘이 있는 시계'));
}
function toSec(rnd) {
  var m = CK.int(rnd, 1, 6), s = CK.int(rnd, 1, 11) * 5, t = m * 60 + s;
  return CK.askN(m + '분 ' + s + '초는 몇 초일까요?', t, 0, [m * 100 + s, t - 10, t + 60, t + 10], '초', '1분은 60초입니다. ' + m * 60 + ' + ' + s + ' = ' + t);
}
function toMin(rnd) {
  var m = CK.int(rnd, 1, 6), s = CK.int(rnd, 1, 11) * 5, t = m * 60 + s;
  return pick(t + '초는 몇 분 몇 초일까요?', t, [Math.floor(t / 100) * 60 + t % 100 % 60, t + 60, t - 10, t + 10, t - 60], span, m + '분은 ' + m * 60 + '초이고 ' + s + '초가 남습니다.');
}
function two(rnd) { var h = rnd() < .4; return [0, 1].map(function () { return (h ? CK.int(rnd, 1, 3) * 3600 : 0) + CK.int(rnd, 5, 40) * 60 + CK.int(rnd, 1, 11) * 5; }); }
function add(rnd) {
  var p = two(rnd), t = p[0] + p[1];
  if (p[0] % 60 + p[1] % 60 <= 60) return null;
  return pick(span(p[0]) + ' + ' + span(p[1]) + ' = ?', t, [t - 60, t + 60, t - 10, t + 10], span, '초끼리 더해 60초가 넘으면 1분으로 받아올림합니다. 답은 ' + span(t) + '입니다.');
}
function sub(rnd) {
  var p = two(rnd), a = Math.max(p[0], p[1]), b = Math.min(p[0], p[1]), t = a - b;
  if (a % 60 >= b % 60 || t < 200) return null;
  return pick(span(a) + ' − ' + span(b) + ' = ?', t, [t + 60, t - 60, t + 10, t - 10], span, '초끼리 뺄 수 없으면 1분을 60초로 받아내림합니다. 답은 ' + span(t) + '입니다.');
}
function story(rnd) {
  var a = CK.int(rnd, 1, 9) * 3600 + CK.int(rnd, 2, 40) * 60 + CK.int(rnd, 1, 11) * 5, d = CK.int(rnd, 3, 50) * 60 + CK.int(rnd, 1, 11) * 5, b = a + d;
  var w = CK.pick(rnd, ['달리기', '만화 영화', '청소', '줄넘기 연습']), v = CK.josa(w, '을', '를');
  if (rnd() < .5) return pick(w + v + ' ' + when(a) + '에 시작해서<br>' + span(d) + ' 동안 했습니다. 끝난 시각은?', b, [b - 60, b + 60, b + 10, b - 10], when, '시작한 시각에 걸린 시간을 더합니다.');
  return pick(w + v + ' ' + when(a) + '에 시작해서<br>' + when(b) + '에 끝냈습니다. 걸린 시간은?', d, [d + 60, d - 60, d + 10, d - 10], span, '끝난 시각에서 시작한 시각을 빼면 됩니다.');
}
