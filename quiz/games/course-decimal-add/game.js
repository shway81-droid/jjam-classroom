/* 소수의 덧셈과 뺄셈 — 4수01-16 */
'use strict';
courseQuiz({ types: [add, sub, blank, story] });

// 모두 0.01 이 몇 개인지로 계산한다
function one(rnd, tenths) { for (;;) { var v = tenths ? CK.int(rnd, 3, 89) * 10 : CK.int(rnd, 25, 899); if (tenths ? v % 100 : v % 10) return v; } }
function two(rnd) { var k = CK.int(rnd, 0, 3); return [one(rnd, k === 1 || k === 3), one(rnd, k >= 2)]; }
function s(v) { return CK.dec(v, 2); }
function off(rnd, v) { return CK.shuffle(rnd, [v + 10, v - 10, v + 100, v - 100]); }
function slip(a, b) { return a % 10 === 0 && b % 10 ? [a / 10 + b] : b % 10 === 0 && a % 10 ? [a + b / 10] : []; }   // 오른쪽 끝을 맞추어 쓴 실수

function add(rnd) {
  var p = two(rnd), v = p[0] + p[1];
  return CK.askN(s(p[0]) + ' + ' + s(p[1]) + ' = ?', v, 2, slip(p[0], p[1]).concat(off(rnd, v)), '', '소수점의 자리를 맞추어 같은 자리끼리 더합니다. 답은 ' + s(v) + '입니다.');
}
function sub(rnd) {
  var p = two(rnd), a = Math.max(p[0], p[1]), b = Math.min(p[0], p[1]), v = a - b;
  if (v < 5) return null;
  return CK.askN(s(a) + ' − ' + s(b) + ' = ?', v, 2, off(rnd, v).concat([v + 20, v + 30]), '', '소수점의 자리를 맞추어 같은 자리끼리 빼면 답은 ' + s(v) + '입니다.');
}
function blank(rnd) {
  var p = two(rnd), a = p[0], b = p[1], t = a + b;
  return CK.askN('□ + ' + s(b) + ' = ' + s(t) + '<br>□에 알맞은 수는?', a, 2, [t + b].concat(off(rnd, a), [a + 20, a + 30]), '', s(t) + ' − ' + s(b) + ' = ' + s(a));
}
function story(rnd) {
  var p = two(rnd), a = Math.max(p[0], p[1]), b = Math.min(p[0], p[1]), t = CK.pick(rnd, [
    ['끈 ' + s(a) + ' m와 ' + s(b) + ' m를 겹치지 않게 이었습니다.<br>모두 몇 m일까요?', 1, ' m'], ['우유 ' + s(a) + ' L에서 ' + s(b) + ' L를 마셨습니다.<br>남은 우유는?', -1, ' L'],
    ['가방은 ' + s(a) + ' kg, 신발은 ' + s(b) + ' kg입니다.<br>가방은 신발보다 몇 kg 더 무거울까요?', -1, ' kg'], ['학교까지 ' + s(a) + ' km, 도서관까지 ' + s(b) + ' km를 걸었습니다.<br>모두 몇 km 걸었을까요?', 1, ' km']
  ]), v = a + t[1] * b;
  if (v < 5) return null;
  return CK.askN(t[0], v, 2, [a - t[1] * b].concat(off(rnd, v), [v + 20, v + 30]), t[2], s(a) + (t[1] > 0 ? ' + ' : ' − ') + s(b) + ' = ' + s(v));
}
