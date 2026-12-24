/* 각기둥과 각뿔, 원기둥 — 6수03-05, 6수03-07 */
'use strict';
var FACTS = CK.facts(`
원기둥의 두 밑면은 어떤 모양일까요? | 원 | 삼각형 | 사각형 | 오각형 | 서로 평행하고 합동인 원 두 개입니다.
원뿔의 꼭짓점은 몇 개일까요? | 1개 | 0개 | 2개 | 4개 | 뾰족한 부분의 점 하나가 원뿔의 꼭짓점입니다.
원뿔의 밑면은 몇 개일까요? | 1개 | 0개 | 2개 | 3개 | 원뿔의 밑면은 원 한 개입니다.
원기둥에서 두 밑면에 수직인 선분의 길이를 무엇이라고 할까요? | 높이 | 모선 | 지름 | 둘레 | 두 밑면 사이의 거리가 높이입니다.
원뿔에서 꼭짓점과 밑면인 원의 둘레의 한 점을 이은 선분은? | 모선 | 높이 | 지름 | 대각선 | 한 원뿔에서 모선의 길이는 모두 같습니다.
어느 방향에서 보아도 원으로 보이는 입체도형은? | 구 | 원기둥 | 원뿔 | 각기둥 | 구는 위, 앞, 옆에서 본 모양이 모두 원입니다.
반원 모양 종이를 지름을 기준으로 한 바퀴 돌리면 만들어지는 도형은? | 구 | 원기둥 | 원뿔 | 각뿔 | 반원의 지름을 기준으로 돌리면 구가 됩니다.
직사각형 종이를 한 변을 기준으로 한 바퀴 돌리면 만들어지는 도형은? | 원기둥 | 원뿔 | 구 | 각기둥 | 돌린 변의 길이가 원기둥의 높이가 됩니다.
직각삼각형 종이를 직각을 낀 변을 기준으로 한 바퀴 돌리면 만들어지는 도형은? | 원뿔 | 원기둥 | 구 | 각뿔 | 기준이 된 변이 원뿔의 높이가 됩니다.
각기둥의 옆면은 어떤 모양일까요? | 직사각형 | 삼각형 | 원 | 오각형 | 각기둥의 옆면은 모두 직사각형입니다.
각뿔의 옆면은 어떤 모양일까요? | 삼각형 | 직사각형 | 원 | 사다리꼴 | 각뿔의 옆면은 한 꼭짓점에서 만나는 삼각형입니다.
원기둥과 원뿔의 같은 점은? | 밑면이 원이다 | 밑면이 2개이다 | 꼭짓점이 있다 | 옆면이 평평하다 | 밑면은 둘 다 원이지만 개수는 다릅니다.
`);
// 종이를 한 바퀴 돌리는 문제는 3D로 돌려 보여 준다
FACTS.facts.forEach(function (q) { var t = q.q.match(/^(반원|직사각형|직각삼각형) .*한 바퀴 돌리면/); if (t) q.m = { spin: t[1], cap: q.a }; });
courseQuiz({ types: [look, parts, back, look, FACTS] });

// 3D 화면(view3d.js)이 그릴 자료를 문제에 붙인다. 문제와 정답은 quiz/ 와 같다
function with3d(q, m) { if (q) q.m = m; return q; }
function name(n, k) { return CK.SIDES[n] + '각' + (k ? '뿔' : '기둥'); }

function draw(n, pyr) {
  var top = [], bot = [], o = '', off = { 3: 100, 4: 65, 5: 100, 6: 75 }[n] * Math.PI / 180, front = [];
  for (var i = 0; i < n; i++) { var a = off + i * 2 * Math.PI / n, x = 120 + 82 * Math.cos(a), y = 26 * Math.sin(a); top.push([x, 42 + y]); bot.push([x, 168 + y]); }
  for (i = 0; i < n; i++) front.push((top[i][0] - top[(i + 1) % n][0]) > 0);           // 앞에서 보이는 옆면인가
  for (i = 0; i < n; i++) {
    var j = (i + 1) % n, p = (i + n - 1) % n;
    if (front[i]) o += CK.poly(pyr ? [bot[i], bot[j], [120, 22]] : [bot[i], bot[j], top[j], top[i]], i % 2 ? '#d8ecfb' : '#bcdcf3');
    else o = CK.seg(bot[i], bot[j], 1) + o;
    if (!front[i] && !front[p]) o = CK.seg(bot[i], pyr ? [120, 22] : top[i], 1) + o;
  }
  if (!pyr) o += CK.poly(top, '#eaf5fd');
  return CK.svg(240, 206, CK.poly(bot, 'none', 'base').replace(/stroke="#1c2333"/, 'stroke="none"') + o, '입체도형 그림').replace('<svg', '<svg data-top="' + (pyr ? 1 : n) + '"');
}
function look(rnd) {
  var n = CK.int(rnd, 3, 6), k = CK.int(rnd, 0, 1), m = n === 6 ? 5 : n + 1;
  return with3d(CK.ask('이 입체도형의 이름은?', name(n, k), [name(n, 1 - k), name(m, k), name(m, 1 - k)], '밑면이 ' + CK.SIDES[n] + '각형이고 옆면이 ' + (k ? '삼각형이므로 ' : '직사각형이므로 ') + name(n, k) + '입니다.', draw(n, k)), { n: n, pyr: k, see: 'name', cap: '밑면 ' + CK.SIDES[n] + '각형 · 옆면 ' + (k ? '삼각형' : '직사각형') });
}
var W = ['면', '모서리', '꼭짓점'];
function num(n, k, w) { return k ? [n + 1, 2 * n, n + 1][w] : [n + 2, 3 * n, 2 * n][w]; }
function rule(k, w) { return k ? ['밑면의 변의 수 + 1', '밑면의 변의 수 × 2', '밑면의 변의 수 + 1'][w] : ['밑면의 변의 수 + 2', '밑면의 변의 수 × 3', '밑면의 변의 수 × 2'][w]; }
function parts(rnd) {
  var n = CK.int(rnd, 3, 8), k = CK.int(rnd, 0, 1), w = CK.int(rnd, 0, 2), a = num(n, k, w);
  return with3d(CK.askN(name(n, k) + '의 ' + W[w] + CK.josa(W[w], '은', '는') + '<br>모두 몇 개일까요?', a, 0, [num(n, 1 - k, w), num(n, k, (w + 1) % 3), num(n, k, (w + 2) % 3), n], '개', rule(k, w) + '이므로 ' + a + '개입니다.'), { n: n, pyr: k, see: w, cap: W[w] + ' ' + a + '개' });
}
function back(rnd) {
  var n = CK.int(rnd, 3, 8), k = CK.int(rnd, 0, 1), w = CK.int(rnd, 0, 2), a = num(n, k, w);
  return CK.ask(W[w] + CK.josa(W[w], '이', '가') + ' ' + a + '개인 ' + (k ? '각뿔' : '각기둥') + '은?', name(n, k), CK.shuffle(rnd, [3, 4, 5, 6, 7, 8].filter(function (m) { return Math.abs(m - n) < 4; })).map(function (m) { return name(m, k); }), (k ? '각뿔' : '각기둥') + '의 ' + W[w] + ' 수는 ' + rule(k, w) + '입니다.');
}
