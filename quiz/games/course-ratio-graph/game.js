/* 띠그래프와 원그래프 — 6수04-02 (6수04-03 함께) */
'use strict';
courseQuiz({ types: [missing, howMany, times, whole, toPercent] });

function topic(rnd) {
  return CK.pick(rnd, [
    { t: '좋아하는 계절별 학생 수', w: '학생', u: '명', n: ['봄', '여름', '가을', '겨울'] },
    { t: '좋아하는 운동별 학생 수', w: '학생', u: '명', n: ['축구', '피구', '농구', '수영'] },
    { t: '좋아하는 과목별 학생 수', w: '학생', u: '명', n: ['국어', '수학', '과학', '체육'] },
    { t: '좋아하는 간식별 학생 수', w: '학생', u: '명', n: ['과일', '빵', '떡', '과자'] },
    { t: '학급 문고의 종류별 책 수', w: '책', u: '권', n: ['동화책', '만화책', '위인전', '과학책'] }
  ]);
}
// 5의 배수 네 개로 100 을 채운다. 모두 다르고 10 이상(칸이 좁으면 글자가 안 들어간다).
function parts(rnd) {
  for (;;) {
    var a = [0, 0, 0].map(function () { return 5 * CK.int(rnd, 2, 10); });
    a.push(100 - a[0] - a[1] - a[2]);
    if (a[3] >= 10 && new Set(a).size === 4) return a;
  }
}
function graph(rnd, T, v, hide) {
  var items = T.n.map(function (n, i) { return { n: n, v: v[i], t: i === hide ? '□%' : v[i] + '%' }; });
  return (rnd() < .5 ? CK.pie : CK.band)(T.t, items);
}

function missing(rnd) {
  var T = topic(rnd), v = parts(rnd), i = CK.int(rnd, 0, 3), a = v[i];
  var o = CK.wrongs(rnd, a, [a - 10, a - 5, a + 5, a + 10], function (x) { return x > 0; });
  return o && { fig: graph(rnd, T, v, i), q: '□에 알맞은 수는?', a: String(a), o: o.map(String),
    why: '전체는 100%입니다. 100 − ' + v.filter(function (_, k) { return k !== i; }).join(' − ') + ' = ' + a };
}
function howMany(rnd) {
  var T = topic(rnd), v = parts(rnd), i = CK.int(rnd, 0, 3), all = CK.pick(rnd, [200, 300, 400, 500]), a = all * v[i] / 100;
  var o = CK.wrongs(rnd, a, v.map(function (x) { return all * x / 100; }).concat([v[i], all - a, a + all / 20]));
  return { fig: graph(rnd, T, v, -1), q: T.w + CK.josa(T.w, '이', '가') + ' 모두 ' + all + T.u + '일 때<br>' + T.n[i] + CK.josa(T.n[i], '은', '는') + ' 몇 ' + T.u + '일까요?', a: a + T.u, o: o.map(function (x) { return x + T.u; }),
    why: all + '의 ' + v[i] + '%는 ' + all + ' × ' + CK.frac(v[i], 100) + ' = ' + a + '입니다.' };
}
function times(rnd) {
  var T = topic(rnd), v = parts(rnd), pairs = [];
  v.forEach(function (x, i) { v.forEach(function (y, j) { if (x > y && x % y === 0) pairs.push([i, j]); }); });
  if (!pairs.length) return null;
  var p = CK.pick(rnd, pairs), a = v[p[0]] / v[p[1]];
  var o = CK.wrongs(rnd, a, [2, 3, 4, 5, 6]);
  return { fig: graph(rnd, T, v, -1), q: T.n[p[0]] + CK.josa(T.n[p[0]], '은', '는') + ' ' + T.n[p[1]] + '의 몇 배일까요?', a: a + '배', o: o.map(function (x) { return x + '배'; }),
    why: v[p[0]] + ' ÷ ' + v[p[1]] + ' = ' + a };
}
function whole(rnd) {
  var T = topic(rnd), v = parts(rnd), i = v.findIndex(function (x) { return [10, 20, 25, 50].indexOf(x) >= 0; });
  if (i < 0) return null;
  var all = CK.pick(rnd, [100, 200, 300, 400]), m = all * v[i] / 100;
  var o = CK.wrongs(rnd, all, [m * v[i], m + 100, all + 100, all / 2, all * 2, all - m], function (x) { return x > m && x < 2000; });
  return o && { fig: graph(rnd, T, v, -1), q: T.n[i] + CK.josa(T.n[i], '이', '가') + ' ' + m + T.u + '이면<br>전체는 몇 ' + T.u + '일까요?', a: all + T.u, o: o.map(function (x) { return x + T.u; }),
    why: '전체 100%는 ' + v[i] + '%의 ' + 100 / v[i] + '배입니다. ' + m + ' × ' + 100 / v[i] + ' = ' + all };
}
function toPercent(rnd) {
  var T = topic(rnd), i = CK.int(rnd, 0, 3), all = CK.pick(rnd, [20, 25, 40, 50]), a = 5 * CK.int(rnd, 2, 12), m = all * a / 100;
  if (m !== Math.floor(m) || m === a) return null;
  var o = CK.wrongs(rnd, a, [m, a + 10, a - 5, 100 - a, all - m, a + 5], function (x) { return x > 0 && x < 100; });
  return o && { q: (T.u === '명' ? '조사한 학생 ' : '학급 문고 ') + all + T.u + ' 가운데 ' + T.n[i] + (T.u === '명' ? CK.josa(T.n[i], '을', '를') + ' 고른 학생은 ' : CK.josa(T.n[i], '은', '는') + ' ') + m + T.u + '입니다.<br>그래프에 몇 %로 나타낼까요?', a: a + '%', o: o.map(function (x) { return x + '%'; }),
    why: CK.frac(m, all) + ' × 100 = ' + a + '이므로 ' + a + '%입니다.' };
}
