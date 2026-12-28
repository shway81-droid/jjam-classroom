/* 두 자리 수로 나누기 — 4수01-07 */
'use strict';
courseQuiz({ types: [exact, left, back, story, boxes] });

function form(q, r) { return '몫 ' + q + ', 나머지 ' + r; }
function parts(rnd) { for (;;) { var b = CK.int(rnd, 12, 68), q = CK.int(rnd, 3, 45), r = CK.int(rnd, 1, b - 1); if (b % 10 && b * q + r < 1000) return { a: b * q + r, b: b, q: q, r: r }; } }

function exact(rnd) {
  var p = parts(rnd), a = p.b * p.q;
  return CK.askN(a + ' ÷ ' + p.b + ' = ?', p.q, 0, CK.shuffle(rnd, [p.q + 1, p.q - 1, p.q + 10, p.q > 10 ? p.q - 10 : p.q * 10]), '', p.b + ' × ' + p.q + ' = ' + a);
}
function left(rnd) {
  var p = parts(rnd);
  return CK.ask(p.a + ' ÷ ' + p.b + '의 몫과 나머지는?', form(p.q, p.r), [form(p.q - 1, p.r + p.b), form(p.q + 1, p.r), form(p.q, p.r + 1), form(p.q - 1, p.r)], p.b + ' × ' + p.q + ' = ' + p.b * p.q + ', ' + p.b * p.q + ' + ' + p.r + ' = ' + p.a + '. 나머지는 ' + p.b + '보다 작아야 합니다.');
}
function back(rnd) {
  var p = parts(rnd);
  return CK.askN('어떤 수를 ' + p.b + CK.ro(p.b) + ' 나누었더니<br>몫이 ' + p.q + ', 나머지가 ' + p.r + '입니다. 어떤 수는?', p.a, 0, [p.b * p.q, p.b * p.q - p.r, p.a + 10, p.a + p.b], '', p.b + ' × ' + p.q + ' = ' + p.b * p.q + ', ' + p.b * p.q + ' + ' + p.r + ' = ' + p.a);
}
function thing(rnd) { return CK.pick(rnd, [['사과', '개', '상자'], ['색종이', '장', '묶음'], ['달걀', '개', '판'], ['연필', '자루', '통']]); }
function story(rnd) {
  var p = parts(rnd), t = thing(rnd);
  return CK.askN(t[0] + ' ' + p.a + t[1] + CK.josa(t[1], '을', '를') + ' 한 ' + t[2] + '에 ' + p.b + t[1] + '씩 담으면<br>남는 ' + t[0] + CK.josa(t[0], '은', '는') + ' 몇 ' + t[1] + '일까요?', p.r, 0, [p.q, p.b - p.r, p.r + 1, p.r + 2], t[1], p.a + ' ÷ ' + p.b + '의 몫은 ' + p.q + ', 나머지는 ' + p.r + '입니다.');
}
function boxes(rnd) {
  var p = parts(rnd), t = CK.pick(rnd, [['학생', '명', '버스', '대', '타려면'], ['사람', '명', '배', '척', '타려면']]);
  return CK.askN(t[0] + ' ' + p.a + t[1] + '이 한 ' + t[3] + '에 ' + p.b + t[1] + '씩 모두 ' + t[4] + '<br>' + t[2] + CK.josa(t[2], '은', '는') + ' 적어도 몇 ' + t[3] + ' 필요할까요?', p.q + 1, 0, [p.q, p.r, p.q + 2, p.q + 11], t[3], '몫은 ' + p.q + ', 나머지는 ' + p.r + '입니다. 남은 ' + p.r + t[1] + '도 타야 하므로 1' + t[3] + ' 더 필요합니다.');
}
