/* games/share-equal/view3d.js — 똑같이 나누기 문제를 3D로 그림 (규칙은 game.js)
   나누는 모습은 답이 정해진 뒤에만 보여 줌 */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, leaf = '#66BB6A';
  const dots = function (c, n, r, y, s) { const a = []; for (let i = 0; i < n; i++) { const q = i * 2.4, d = r * Math.sqrt((i + 0.5) / n); a.push(K.ball(c, Math.cos(q) * d, y, Math.sin(q) * d, s)); } return a; };
  const THING = {
    '🍪': [K.cyl('#D9A05B', 0, 0.09, 0, 0.27, 0.3, 0.13, 22)].concat(dots('#5D3A22', 6, 0.24, 0.16, 0.045)),
    '🍬': [K.ball('#EC407A', 0, 0.2, 0, 0.21), K.cone('#F8BBD0', -0.3, 0.2, 0, 0.14, 0.2, 10), K.cone('#F8BBD0', 0.3, 0.2, 0, 0.14, 0.2, 10), K.torus('#FFFFFF', 0, 0.2, 0, 0.19, 0.035)],
    '🍎': [K.ball('#E53935', 0, 0.23, 0, 0.26, 0.24, 0.26), K.cyl('#6D4C2F', 0, 0.5, 0, 0.02, 0.025, 0.14, 8), K.ball(leaf, 0.1, 0.5, 0, 0.1, 0.03, 0.05)],
    '🍓': [K.cone('#E53935', 0, 0, 0, 0.23, 0.34, 18).rotateX(Math.PI).translate(0, 0.2, 0), K.ball('#E53935', 0, 0.34, 0, 0.225, 0.1, 0.225), K.cone(leaf, 0, 0.45, 0, 0.17, 0.1, 6)],
    '🌰': [K.ball('#8D5524', 0, 0.2, 0, 0.27, 0.2, 0.25), K.cone('#6D3F1A', 0, 0.38, 0, 0.12, 0.14, 12), K.ball('#E3C39A', 0, 0.09, 0, 0.23, 0.1, 0.21)],
    '🍊': [K.ball('#FB8C00', 0, 0.23, 0, 0.27, 0.23, 0.27), K.ball(leaf, 0, 0.46, 0, 0.07, 0.03, 0.07), K.ball(leaf, 0.1, 0.47, 0.02, 0.1, 0.025, 0.05)],
    '🫐': [K.ball('#5C6BC0', 0, 0.23, 0, 0.25), K.torus('#303F9F', 0, 0.45, 0, 0.08, 0.035)],
    '🍩': [K.torus('#D9A05B', 0, 0.12, 0, 0.2, 0.12), K.torus('#F48FB1', 0, 0.17, 0, 0.2, 0.1)].concat([0, 1, 2, 3, 4, 5].map(function (i) { return K.ball(['#FFFFFF', '#FFEE58', '#4FC3F7'][i % 3], Math.cos(i * 1.05) * 0.2, 0.27, Math.sin(i * 1.05) * 0.2, 0.03); })),
  };
  const geo = {}, thing = function (e) { return geo[e] = geo[e] || K.merge(THING[e] || THING['🍪']); };
  const dish = {
    '바구니': [K.cyl('#C98A55', 0, 0.12, 0, 1.0, 0.9, 0.2, 36), K.torus('#A96D3E', 0, 0.26, 0, 1.0, 0.1), K.torus('#E2B07A', 0, 0.12, 0, 0.97, 0.09)],
    '접시': [K.cyl('#FFFFFF', 0, 0.08, 0, 1.08, 0.75, 0.12, 40), K.torus('#4FC3F7', 0, 0.15, 0, 1.0, 0.05)],
    '상자': [K.box('#D7A868', 0, 0.05, 0, 1.9, 0.1, 1.7), K.box('#C4914F', 0, 0.25, -0.85, 2, 0.5, 0.1), K.box('#C4914F', 0, 0.16, 0.85, 2, 0.32, 0.1), K.box('#B98343', -0.97, 0.22, 0, 0.1, 0.42, 1.7), K.box('#B98343', 0.97, 0.22, 0, 0.1, 0.42, 1.7)],
    '친구': [K.cyl('#FFFFFF', 0, 0.08, 0, 1.08, 0.75, 0.12, 40), K.torus('#FFB74D', 0, 0.15, 0, 1.0, 0.05)],
  };
  Object.keys(dish).forEach(function (k) { dish[k] = K.merge(dish[k]); });
  let b = null;
  const spot = function (k, n) { const rows = Math.ceil(n / 3), r = Math.floor(k / 3), c = Math.min(3, n - r * 3); return [(k % 3 - (c - 1) / 2) * 0.56, 0.16, (r - (rows - 1) / 2) * 0.5]; };   // 그릇 안 자리
  const api = {
    show: function (q) {
      K.clear(b.board, true); if (b.land) b.land.geometry.dispose(); b.q = q; b.kids = []; b.joy = false; b.s.areaEl && b.s.areaEl.classList.remove('k3-done');
      // 물건은 열 개씩 한 줄로 놓음 (답이 보이지 않게)
      const cols = Math.min(10, q.total), rows = Math.ceil(q.total / 10), w = Math.max(q.groups * 2.35, 6.4), back = q.per === '친구' ? -1.95 : -1.2;
      b.land = K.mesh([K.rbox('#E2B07A', 0, -0.12, back - (rows - 1) * 0.31, 6.6, 0.2, rows * 0.62 + 0.3, 0.06)]); b.board.add(b.land);
      b.things = Array.from({ length: q.total }, function (_, i) { const m = K.mesh(thing(q.item)), x = (i % 10 - (cols - 1) / 2) * 0.64, z = back - Math.floor(i / 10) * 0.62; m.position.set(x, 0, z); b.board.add(m); b.s.tween(0.22, function (k) { m.scale.setScalar(K.ease(k)); }, null, Math.min(0.3, i * 0.012)); m.scale.setScalar(0.001); return m; });
      b.at = Array.from({ length: q.groups }, function (_, g) { const x = (g - (q.groups - 1) / 2) * 2.35, m = K.mesh(dish[q.per] || dish['접시']); m.position.set(x, 0, 0.6); b.board.add(m); if (q.per === '친구') { const kid = K.kid(['#29B6F6', '#EF5350', '#66BB6A', '#FFA726', '#AB47BC'][g]); kid.g.scale.setScalar(1.25); kid.g.position.set(x + 0.78, 0, -0.42); b.board.add(kid.g); b.kids.push(kid); } return x; });
      b.s.fit([-w / 2 - 0.1, 0, back - (rows - 1) * 0.62 - 0.2], [w / 2 + 0.1, 0.5, 2.1], 48);
    },
    share: function () {
      const q = b.q, n = q.total; b.s.areaEl.classList.add('k3-done'); b.s.say(q.total + ' ÷ ' + q.groups + ' = ' + n / q.groups);
      b.things.forEach(function (m, i) {
        const g = i % q.groups, t = spot(Math.floor(i / q.groups), n / q.groups), x0 = m.position.x, z0 = m.position.z, x1 = b.at[g] + t[0], z1 = 0.6 + t[2]; m.scale.setScalar(1);
        b.s.tween(0.3, function (k) { const e = K.ease(k); m.position.set(x0 + (x1 - x0) * e, t[1] * e + Math.sin(k * Math.PI) * 1.1, z0 + (z1 - z0) * e); }, i === n - 1 ? function () { b.joy = true; } : null, i / n * 0.75);
      });
    },
  };
  await K.start({
    single: '#problemExpr', quiz: true, sky: '#FFE9C7', ground: '#C9A77E', api: api, demoSteps: 90, demoPad: 26,
    make: function (s) { b = { s: s, board: new T.Group(), kids: [] }; s.root.add(K.mesh(K.box('#F6D7A4', 0, -0.32, 0, 80, 0.2, 60), K.flat), b.board); },
    tick: function (s, dt, t) { b.kids.forEach(function (k) { k.pose(t, 0, false, b.joy); }); },
    demo: function () { api.show({ total: 12, groups: 3, item: '🍪', per: '바구니' }); b.things.forEach(function (m, i) { if (i < 6) { const t = spot(Math.floor(i / 3), 2); m.position.set(b.at[i % 3] + t[0], t[1], 0.6 + t[2]); } }); },
    reset: function () { K.clear(b.board, true); b.kids = []; },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
