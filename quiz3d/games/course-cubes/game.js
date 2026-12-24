/* 쌓기나무 — 6수03-09, 6수03-10. 문제는 quiz/ 와 같고, m 은 view3d.js 가 그릴 자료다 */
'use strict';
courseQuiz({ types: [howMany, viewFront, howMany, viewSide, viewTop, fromNumbers] });

// 가려서 안 보이는 곳이 없는 쌓기나무 (3칸 × 2~3칸, 3층까지)
function build(rnd, min) {
  for (;;) {
    var R = CK.int(rnd, 2, 3), H = [];
    for (var y = 0; y < R; y++) H.push([0, 1, 2].map(function (x) { return Math.max(0, CK.int(rnd, 1, 4) - Math.floor((x + y) / 2) - CK.int(rnd, 0, 1)); }).map(function (n) { return Math.min(3, n); }));
    var t = CK.cubeTotal(H), rows = H.every(function (r) { return r.some(Boolean); }), cols = [0, 1, 2].every(function (x) { return H.some(function (r) { return r[x]; }); });
    // 빈 줄이 없고, 모두 이어져 있고, 다 보여야 한다
    if (t >= min && t <= 13 && rows && cols && joined(H) && CK.cubesClear(H)) return H;
  }
}
function joined(H) {
  var all = [], seen = {};
  H.forEach(function (r, y) { r.forEach(function (n, x) { if (n) all.push(x + ',' + y); }); });
  (function go(k) {
    if (seen[k] || all.indexOf(k) < 0) return;
    seen[k] = 1;
    var p = k.split(',').map(Number);
    go(p[0] + 1 + ',' + p[1]); go(p[0] - 1 + ',' + p[1]); go(p[0] + ',' + (p[1] + 1)); go(p[0] + ',' + (p[1] - 1));
  })(all[0]);
  return Object.keys(seen).length === all.length;
}

function howMany(rnd) {
  var H = build(rnd, 5), t = CK.cubeTotal(H);
  var o = CK.wrongs(rnd, t, [t - 2, t - 1, t + 1, t + 2]);
  return { m: { H: H, see: 'count' }, fig: CK.cubes(H), q: '쌓기나무는 모두 몇 개일까요?', a: t + '개', o: o.map(function (n) { return n + '개'; }),
    why: '뒷줄부터 세면 ' + H.map(function (r) { return r.reduce(function (a, b) { return a + b; }, 0); }).join(' + ') + ' = ' + t + '개입니다.' };
}

// 층 수를 조금씩 바꾼 오답
function near(rnd, v) {
  var c = [v.slice().reverse()];
  for (var i = 0; i < 12; i++) { var w = v.slice(), k = CK.int(rnd, 0, v.length - 1); w[k] = CK.int(rnd, 1, 3); c.push(w); }
  return CK.wrongs(rnd, CK.tower(v), c.map(CK.tower));
}
function viewFront(rnd) {
  var H = build(rnd, 5), v = CK.front(H), o = near(rnd, v);
  return o && { m: { H: H, see: 'front' }, fig: CK.cubes(H), q: '<b>앞</b>에서 본 모양은?', a: CK.tower(v), o: o, why: '앞에서 보면 왼쪽부터 ' + v.join('층, ') + '층으로 보입니다.' };
}
function viewSide(rnd) {
  var H = build(rnd, 5), v = CK.side(H), o = near(rnd, v);
  return o && { m: { H: H, see: 'side' }, fig: CK.cubes(H), q: '<b>옆</b>에서 본 모양은?', a: CK.tower(v), o: o, why: '옆에서 보면 왼쪽부터 ' + v.join('층, ') + '층으로 보입니다.' };
}
function viewTop(rnd) {
  var H = build(rnd, 5), a = CK.top(H), c = [];
  for (var i = 0; i < 12; i++) { var G = H.map(function (r) { return r.slice(); }), y = CK.int(rnd, 0, G.length - 1), x = CK.int(rnd, 0, 2); G[y][x] = G[y][x] ? 0 : 1; if (G[y].some(Boolean)) c.push(CK.top(G)); }
  var o = CK.wrongs(rnd, a, c);
  return o && { m: { H: H, see: 'top' }, fig: CK.cubes(H), q: '<b>위</b>에서 본 모양은?', a: a, o: o, why: '위에서 보면 쌓은 층 수와 관계없이 쌓은 자리만 보입니다.' };
}
function fromNumbers(rnd) {
  var H = build(rnd, 5), v = CK.front(H), o = near(rnd, v);
  return o && { m: { H: H, see: 'front', plan: true }, fig: CK.numMap(H), q: '위에서 본 모양에 쌓은 개수를 썼습니다.<br><b>앞</b>에서 본 모양은?', a: CK.tower(v), o: o, why: '세로줄마다 가장 큰 수만큼 보입니다. 왼쪽부터 ' + v.join('층, ') + '층입니다.' };
}
