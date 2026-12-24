/* 수의 범위 — 6수01-02 */
'use strict';
courseQuiz({ types: [pickOne, count, line, life] });

var MEAN = { '이상': '과 같거나 큰', '이하': '과 같거나 작은', '초과': '보다 큰', '미만': '보다 작은' };
function mean(n, w) { var m = MEAN[w]; return n + (m[0] === '과' ? CK.josa(n, '과', '와') + m.slice(1) : m); }
// 기준이 되는 수를 꼭 보기에 넣는다 — 헷갈리는 곳이 바로 거기다
function around(rnd, n, w) {
  var up = w === '이상' || w === '초과', s = up ? 1 : -1, eq = w === '이상' || w === '이하';
  var a = eq && rnd() < .6 ? n : n + s * CK.int(rnd, 1, 6);
  return { a: a, o: (eq ? [] : [n]).concat(CK.shuffle(rnd, [1, 2, 3, 4, 5]).map(function (d) { return n - s * d; })) };
}
function pickOne(rnd) {
  var n = CK.int(rnd, 12, 90), w = CK.pick(rnd, Object.keys(MEAN)), r = around(rnd, n, w);
  return CK.ask(n + ' ' + w + '인 수는?', String(r.a), r.o.map(String), n + ' ' + w + CK.josa(w, '은', '는') + ' ' + mean(n, w) + ' 수입니다.');
}
function count(rnd) {
  var lo = CK.int(rnd, 10, 60), hi = lo + CK.int(rnd, 4, 9), l = CK.pick(rnd, ['이상', '초과']), h = CK.pick(rnd, ['이하', '미만']);
  var from = l === '이상' ? lo : lo + 1, to = h === '이하' ? hi : hi - 1, a = to - from + 1;
  return CK.askN(lo + ' ' + l + ' ' + hi + ' ' + h + '인 자연수는<br>모두 몇 개일까요?', a, 0, [a + 1, a - 1, a + 2], '개', from + '부터 ' + to + '까지이므로 ' + a + '개입니다.');
}
function line(rnd) {
  var s = CK.int(rnd, 10, 80), i = CK.int(rnd, 1, 3), j = i + CK.int(rnd, 3, 5), L = rnd() < .5, R = rnd() < .5, o = '';
  function X(k) { return 30 + k * 40; }
  o += CK.seg([12, 70], [388, 70]);
  for (var k = 0; k <= 9; k++) o += CK.seg([X(k), 62], [X(k), 78]) + CK.txt(X(k), 102, s + k, 16);
  o += '<path d="M' + X(i) + ',70V38H' + X(j) + 'V70" stroke="#d32f2f" stroke-width="4" fill="none"/>';
  o += '<circle cx="' + X(i) + '" cy="70" r="8" fill="' + (L ? '#d32f2f' : '#fff') + '" stroke="#d32f2f" stroke-width="3.5"/><circle cx="' + X(j) + '" cy="70" r="8" fill="' + (R ? '#d32f2f' : '#fff') + '" stroke="#d32f2f" stroke-width="3.5"/>';
  function say(a, b) { return (s + i) + ' ' + (a ? '이상' : '초과') + ' ' + (s + j) + ' ' + (b ? '이하' : '미만'); }
  return CK.ask('수직선에 나타낸 수의 범위는?', say(L, R), [say(!L, R), say(L, !R), say(!L, !R)], '색칠한 점은 그 수가 들어가고, 빈 점은 들어가지 않습니다.', CK.svg(400, 116, o, '수의 범위를 나타낸 수직선'));
}
function life(rnd) {
  var t = CK.pick(rnd, [
    ['놀이기구는 키가 # cm 이상인 사람만 탈 수 있습니다.<br>탈 수 있는 키는?', '이상', ' cm', 110, 140],
    ['승강기에는 # kg 이하의 짐만 실을 수 있습니다.<br>실을 수 있는 무게는?', '이하', ' kg', 100, 300],
    ['#세 미만은 입장료가 무료입니다.<br>무료로 들어가는 나이는?', '미만', '세', 7, 13],
    ['몸무게가 # kg 초과인 선수만 나가는 경기입니다.<br>나갈 수 있는 몸무게는?', '초과', ' kg', 40, 60],
    ['책을 #권 이상 읽으면 상을 받습니다.<br>상을 받는 사람이 읽은 책 수는?', '이상', '권', 20, 50]
  ]), n = CK.int(rnd, t[3], t[4]), r = around(rnd, n, t[1]);
  return CK.ask(t[0].replace('#', n), r.a + t[2], r.o.map(function (x) { return x + t[2]; }), n + ' ' + t[1] + CK.josa(t[1], '은', '는') + ' ' + mean(n, t[1]) + ' 수입니다.');
}
