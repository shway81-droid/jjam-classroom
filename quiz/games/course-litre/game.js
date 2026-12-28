/* 들이와 무게 — 4수03-19, 4수03-22, 4수03-23 (4수03-17, 4수03-20 함께) */
'use strict';
courseQuiz({ types: [add, sub, ton, story, CK.facts(`
주사기에 든 물약의 들이로 알맞은 것은? | 5 mL | 5 L | 50 L | 500 L | 1 L는 큰 우유갑만큼이라 주사기에 담을 수 없습니다.
욕조의 들이로 알맞은 것은? | 300 L | 3 mL | 30 mL | 300 mL | 욕조에는 1 L 우유갑 수백 개만큼의 물이 들어갑니다.
종이컵에 가득 담은 물의 들이로 알맞은 것은? | 180 mL | 18 L | 180 L | 1 mL | 종이컵은 1 L보다 작으므로 mL로 나타냅니다.
요구르트 한 병의 들이로 알맞은 것은? | 65 mL | 65 L | 6 L | 650 L | 작은 병의 들이는 mL로 나타냅니다.
야구공 한 개의 무게로 알맞은 것은? | 145 g | 145 kg | 14 kg | 145 t | 가벼운 물건의 무게는 g으로 나타냅니다.
3학년 어린이의 몸무게로 알맞은 것은? | 30 kg | 30 g | 300 g | 30 t | 사람의 몸무게는 kg으로 나타냅니다.
코끼리 한 마리의 무게로 알맞은 것은? | 5 t | 5 g | 50 g | 5 kg | 아주 무거운 것은 t으로 나타냅니다.
연필 한 자루의 무게로 알맞은 것은? | 6 g | 6 kg | 60 kg | 6 t | 연필은 아주 가벼우므로 g으로 나타냅니다.
수박 한 통의 무게로 알맞은 것은? | 7 kg | 7 g | 70 g | 7 t | 수박은 1 kg짜리 설탕 봉지 여러 개만큼 무겁습니다.
무게의 단위가 아닌 것은? | mL | g | kg | t | mL는 들이의 단위입니다.
들이를 나타내는 단위는? | L | kg | cm | t | 그릇에 담을 수 있는 양은 L나 mL로 나타냅니다.
`)] });

var UNIT = [[' L', ' mL', '들이'], [' kg', ' g', '무게']];
function show(v, u) { var a = Math.floor(v / 1000), b = v % 1000; return [a && a + u[0], b && b + u[1]].filter(Boolean).join(' '); }
function pick(q, v, u, why) { return CK.ask(q, show(v, u), [v - 1000, v + 1000, v + 100, v - 100].filter(function (x) { return x > 0; }).map(function (x) { return show(x, u); }), why); }
function two(rnd) { return [0, 1].map(function () { return CK.int(rnd, 1, 7) * 1000 + CK.int(rnd, 1, 9) * 100 + (rnd() < .4 ? 50 : 0); }); }

function add(rnd) {
  var u = CK.pick(rnd, UNIT), p = two(rnd), v = p[0] + p[1];
  return pick(show(p[0], u) + ' + ' + show(p[1], u) + ' = ?', v, u, '1000' + u[1] + CK.josa(u === UNIT[0] ? '터' : '램', '이', '가') + ' 되면 1' + u[0] + CK.josa(u === UNIT[0] ? '터' : '램', '으로', '로') + ' 받아올림합니다. 답은 ' + show(v, u) + '입니다.');
}
function sub(rnd) {
  var u = CK.pick(rnd, UNIT), p = two(rnd), a = Math.max(p[0], p[1]), b = Math.min(p[0], p[1]), v = a - b;
  if (v < 300) return null;
  return pick(show(a, u) + ' − ' + show(b, u) + ' = ?', v, u, '1' + u[0] + CK.josa(u === UNIT[0] ? '터' : '램', '을', '를') + ' 1000' + u[1] + CK.josa(u === UNIT[0] ? '터' : '램', '으로', '로') + ' 바꾸어 받아내림할 수 있습니다. 답은 ' + show(v, u) + '입니다.');
}
function ton(rnd) {
  var n = CK.int(rnd, 2, 20);
  if (rnd() < .5) return CK.askN(n + ' t은 몇 kg일까요?', n * 1000, 0, [n * 100, n * 10, n * 10000], ' kg', '1 t은 1000 kg입니다.');
  return CK.askN(n * 1000 + ' kg은 몇 t일까요?', n, 0, [n * 10, n * 100, n * 1000], ' t', '1000 kg은 1 t입니다.');
}
function story(rnd) {
  var p = two(rnd), a = Math.max(p[0], p[1]), b = Math.min(p[0], p[1]), t = CK.pick(rnd, [
    [0, '물이 ' + show(a, UNIT[0]) + ' 있었습니다. ' + show(b, UNIT[0]) + '를 마셨습니다.<br>남은 물은?', -1],
    [0, '주스 ' + show(a, UNIT[0]) + '와 우유 ' + show(b, UNIT[0]) + '가 있습니다.<br>모두 합하면?', 1],
    [1, '감자를 ' + show(a, UNIT[1]) + ', 고구마를 ' + show(b, UNIT[1]) + ' 샀습니다.<br>모두 합하면?', 1],
    [1, '쌀이 ' + show(a, UNIT[1]) + ' 있었습니다. ' + show(b, UNIT[1]) + '을 먹었습니다.<br>남은 쌀은?', -1]
  ]), v = a + t[2] * b, u = UNIT[t[0]];
  if (v < 300) return null;
  return pick(t[1], v, u, show(a, u) + (t[2] > 0 ? ' + ' : ' − ') + show(b, u) + ' = ' + show(v, u));
}
