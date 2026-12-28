/* 세 자리 수의 덧셈과 뺄셈 — 4수01-03 */
'use strict';
courseQuiz({ types: [add, sub, blank, story] });

function pair(rnd) {   // 받아올림이나 받아내림이 한 번은 있는 두 수(큰 수, 작은 수)
  for (;;) {
    var a = CK.int(rnd, 214, 978), b = CK.int(rnd, 118, 789);
    if (a - b > 25 && (a % 10 < b % 10 || a % 100 < b % 100) && b % 10 && a % 10) return [a, b];
  }
}
function near(v) { return [v - 10, v + 100, v + 10, v - 100]; }

function add(rnd) {
  var p = pair(rnd), s = p[0] + p[1];
  return CK.askN(p[0] + ' + ' + p[1] + ' = ?', s, 0, CK.shuffle(rnd, near(s)), '', '일의 자리부터 더하고, 10이 되면 윗자리로 받아올림합니다. 답은 ' + s + '입니다.');
}
function sub(rnd) {
  var p = pair(rnd), s = p[0] - p[1];
  return CK.askN(p[0] + ' − ' + p[1] + ' = ?', s, 0, CK.shuffle(rnd, near(s)), '', '일의 자리부터 빼고, 뺄 수 없으면 윗자리에서 받아내림합니다. 답은 ' + s + '입니다.');
}
function blank(rnd) {
  var p = pair(rnd), d = p[0] - p[1];
  if (rnd() < .5) return CK.askN('□ + ' + p[1] + ' = ' + p[0] + '<br>□에 알맞은 수는?', d, 0, [p[0] + p[1]].concat(near(d)), '', p[0] + ' − ' + p[1] + ' = ' + d);
  return CK.askN('□ − ' + p[1] + ' = ' + d + '<br>□에 알맞은 수는?', p[0], 0, [Math.abs(d - p[1])].concat(near(p[0])), '', d + ' + ' + p[1] + ' = ' + p[0]);
}
function story(rnd) {
  var p = pair(rnd), a = p[0], b = p[1], t = CK.pick(rnd, [
    ['줄넘기를 어제는 ' + b + '번, 오늘은 ' + a + '번 했습니다.', '어제와 오늘 모두 몇 번 했을까요?', '오늘은 어제보다 몇 번 더 했을까요?', '번'],
    ['도서관에 동화책이 ' + a + '권, 과학책이 ' + b + '권 있습니다.', '두 책은 모두 몇 권일까요?', '동화책은 과학책보다 몇 권 더 많을까요?', '권'],
    ['밤을 형은 ' + a + '개, 동생은 ' + b + '개 주웠습니다.', '두 사람이 주운 밤은 모두 몇 개일까요?', '형은 동생보다 몇 개 더 주웠을까요?', '개'],
    ['박물관에 어린이가 ' + a + '명, 어른이 ' + b + '명 왔습니다.', '모두 몇 명 왔을까요?', '어린이는 어른보다 몇 명 더 많을까요?', '명']
  ]), all = rnd() < .5, v = all ? a + b : a - b;
  return CK.askN(t[0] + '<br>' + t[all ? 1 : 2], v, 0, [all ? a - b : a + b].concat(near(v)), t[3], a + (all ? ' + ' : ' − ') + b + ' = ' + v);
}
