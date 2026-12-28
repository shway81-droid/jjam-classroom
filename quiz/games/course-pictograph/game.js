/* 그림그래프 — 4수04-01 (4수04-03 함께) */
'use strict';
courseQuiz({ types: [read, diff, both, most, show] });

function topic(rnd) {
  return CK.pick(rnd, [
    { t: '마을별 심은 나무 수', n: ['가람', '나래', '다솜', '라온'], s: ' 마을', u: '그루', w: '나무' },
    { t: '반별 모은 빈 병 수', n: ['1반', '2반', '3반', '4반'], s: '', u: '개', w: '빈 병' },
    { t: '농장별 기르는 닭의 수', n: ['햇살', '구름', '바람', '이슬'], s: ' 농장', u: '마리', w: '닭' },
    { t: '좋아하는 과일별 학생 수', n: ['사과', '딸기', '포도', '귤'], s: '', u: '명', w: '학생' }
  ]);
}
function data(rnd) { var v = []; while (v.length < 4) { var x = CK.int(rnd, 1, 5) * 10 + CK.int(rnd, 1, 8); if (v.indexOf(x) < 0) v.push(x); } return v; }
function draw(T, v, k) {   // 큰 원 하나는 10k, 작은 원 하나는 k
  var o = '<rect x="4" y="4" width="502" height="200" fill="#fff" stroke="#1c2333" stroke-width="2"/><path d="M104,4v200" stroke="#1c2333" stroke-width="2"/>';
  v.forEach(function (n, i) {
    var y = 29 + i * 50, x = 128;
    if (i) o += '<path d="M4,' + (y - 25) + 'h502" stroke="#1c2333" stroke-width="1"/>';
    o += CK.txt(54, y + 7, T.n[i], 20);
    for (var a = 0; a < Math.floor(n / 10); a++, x += 37) o += '<circle class="big" cx="' + x + '" cy="' + y + '" r="16" fill="#f59f3b" stroke="#1c2333" stroke-width="1.5"/>';
    x -= 6;
    for (a = 0; a < n % 10; a++, x += 23) o += '<circle class="small" cx="' + x + '" cy="' + y + '" r="8" fill="#7cc8e6" stroke="#1c2333" stroke-width="1.5"/>';
  });
  o += '<circle cx="180" cy="226" r="13" fill="#f59f3b" stroke="#1c2333" stroke-width="1.5"/>' + CK.txt(236, 233, 10 * k + T.u, 18) + '<circle cx="320" cy="226" r="8" fill="#7cc8e6" stroke="#1c2333" stroke-width="1.5"/>' + CK.txt(368, 233, k + T.u, 18);
  return '<figure class="cq-g"><figcaption>' + T.t + '</figcaption>' + CK.svg(510, 246, o, '그림그래프') + '</figure>';
}
function set(rnd) { var T = topic(rnd), v = data(rnd), k = rnd() < .6 ? 1 : 10; return { T: T, v: v, k: k, f: draw(T, v, k), who: function (i) { return T.n[i] + T.s; }, u: T.u }; }

function read(rnd) {
  var S = set(rnd), i = CK.int(rnd, 0, 3), n = S.v[i], a = n * S.k, ten = Math.floor(n / 10), one = n % 10;
  return CK.askN(S.who(i) + CK.josa(S.who(i), '은', '는') + ' 몇 ' + S.u + '일까요?', a, 0, [(one * 10 + ten) * S.k, (ten + one) * S.k, a + S.k, a + 10 * S.k], S.u, '큰 그림 ' + ten + '개와 작은 그림 ' + one + '개이므로 ' + a + S.u + '입니다.', S.f);
}
function diff(rnd) {
  var S = set(rnd), i = CK.int(rnd, 0, 3), j = CK.int(rnd, 0, 3), a = (S.v[i] - S.v[j]) * S.k;
  if (a <= 0) return null;
  return CK.askN(S.who(i) + CK.josa(S.who(i), '은', '는') + ' ' + S.who(j) + '보다 몇 ' + S.u + ' 더 많을까요?', a, 0, [a + 10 * S.k, (S.v[i] + S.v[j]) * S.k, a - 10 * S.k, a + S.k, a + 2 * S.k], S.u, S.v[i] * S.k + ' − ' + S.v[j] * S.k + ' = ' + a, S.f);
}
function both(rnd) {
  var S = set(rnd), i = CK.int(rnd, 0, 2), j = CK.int(rnd, i + 1, 3), a = (S.v[i] + S.v[j]) * S.k;
  return CK.askN(S.who(i) + CK.josa(S.who(i), '과', '와') + ' ' + S.who(j) + CK.josa(S.who(j), '은', '는') + ' 모두 몇 ' + S.u + '일까요?', a, 0, [a - 10 * S.k, a + 10 * S.k, a + S.k], S.u, S.v[i] * S.k + ' + ' + S.v[j] * S.k + ' = ' + a, S.f);
}
function most(rnd) {
  var S = set(rnd), big = rnd() < .5, x = (big ? Math.max : Math.min).apply(null, S.v), i = S.v.indexOf(x);
  return CK.ask('수가 가장 ' + (big ? '많은' : '적은') + ' 것은?', S.who(i), [0, 1, 2, 3].filter(function (k) { return k !== i; }).map(S.who), '큰 그림의 수부터 견주고, 같으면 작은 그림의 수를 견줍니다.', S.f);
}
function show(rnd) {
  var T = topic(rnd), a = CK.int(rnd, 1, 6), b = CK.int(rnd, 1, 8), k = rnd() < .5 ? 1 : 10;
  if (a === b) return null;
  function s(x, y) { return '큰 그림 ' + x + '개, 작은 그림 ' + y + '개'; }
  return CK.ask('큰 그림이 ' + 10 * k + T.u + ', 작은 그림이 ' + k + T.u + '일 때<br>' + T.w + ' ' + (10 * a + b) * k + T.u + CK.josa(T.u, '은', '는') + ' 어떻게 나타낼까요?', s(a, b), [s(b, a), s(a + 1, b), s(a, b + 1), s(a + b, b)], 10 * a * k + T.u + CK.josa(T.u, '은', '는') + ' 큰 그림 ' + a + '개, ' + b * k + T.u + CK.josa(T.u, '은', '는') + ' 작은 그림 ' + b + '개로 나타냅니다.');
}
