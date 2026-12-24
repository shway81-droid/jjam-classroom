/* games/block-pop/view3d.js — 뭉치 터트리기를 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T;
  // 색마다 앞면 무늬도 달라서 색을 구별하기 어려워도 알아볼 수 있음
  const cube = { 1: ['#F0568F', '#FFC1D8'], 2: ['#38AEEB', '#C5EBFF'], 3: ['#8CC957', '#E2F7CB'] }, geo = {};
  Object.keys(cube).forEach(function (v) {
    const c = cube[v], face = v === '1' ? K.star(c[1], 0.24, 0.05) : v === '2' ? K.cyl(c[1], 0, 0, 0, 0.2, 0.2, 0.08, 24).rotateX(Math.PI / 2) : K.box(c[1], 0, 0, 0, 0.32, 0.32, 0.08).rotateZ(Math.PI / 4);
    geo[v] = K.merge([K.rbox(c[0], 0, 0, 0, 0.94, 0.94, 0.86, 0.12), face.translate(0, 0, 0.44)]);
  });
  function build(b, grid) {
    const s = b.s, N = b.n = grid.length, C = b.c = grid[0].length, w = C / 2, h = N / 2;
    b.board.children.slice().forEach(function (m) { b.board.remove(m); }); if (b.land) b.land.geometry.dispose();
    b.land = K.mesh([K.box('#FFF3DC', 0, 0, -0.56, C + 0.1, N + 0.1, 0.12), K.rbox('#C98A55', -w - 0.22, 0, 0, 0.36, N + 0.1, 1.2, 0.08), K.rbox('#C98A55', w + 0.22, 0, 0, 0.36, N + 0.1, 1.2, 0.08), K.rbox('#B87434', 0, -h - 0.25, 0, C + 0.9, 0.45, 1.5, 0.1), K.cyl('#A8DDB5', 0, -h - 0.75, 0, w + 3, w + 3.2, 0.55, 48)]);
    b.board.add(b.land); b.src = grid;
    b.cells = grid.map(function (row, r) { return row.map(function (v, c) { const m = K.mesh(geo[v]); m.v = v; m.vy = 0; m.position.set(b.x(c), b.y(r) + 5 + (N - r) * 0.25 + c * 0.35, 0); m.tx = b.x(c); m.ty = b.y(r); b.board.add(m); return m; }); });
    s.fit([-w - 0.4, -h - 0.45, 0.4], [w + 0.4, h + 0.15, 0.4], 9);
  }
  const view = {
    sync: function (i) { const b = game3Dslots[i].b; if (b.src !== zoneGrid[i]) build(b, zoneGrid[i]); },
    pop: function (i, r, c) {
      const b = game3Dslots[i].b, g = b.cells, s = b.s;
      floodGroup(g.map(function (row) { return row.map(function (m) { return m ? m.v : 0; }); }), r, c).forEach(function (q) {
        const m = g[q[0]][q[1]]; g[q[0]][q[1]] = null;
        s.tween(0.14, function (k) { m.scale.setScalar(1 + k * 0.28); }, function () { b.board.remove(m); s.puff(7, m.position.x, m.position.y, 0.5, { color: cube[m.v], up: 2.4, spread: 5, v: [0, 0, 2] }); }, (Math.abs(q[0] - r) + Math.abs(q[1] - c)) * 0.025);
      });
      // 아래로 떨어지고, 빈 줄은 왼쪽으로 모임 (game.js 와 같은 규칙)
      const cols = []; for (let x = 0; x < b.c; x++) { const l = g.map(function (row) { return row[x]; }).filter(Boolean); if (l.length) cols.push(l); }
      b.cells = g.map(function (row) { return row.map(function () { return null; }); });
      cols.forEach(function (l, x) { l.forEach(function (m, k) { const y = b.n - l.length + k; b.cells[y][x] = m; m.tx = b.x(x); if (m.ty !== b.y(y)) { m.ty = b.y(y); m.wait = 0.1; } }); });
    },
    nope: function (i, r, c) { const b = game3Dslots[i].b, m = b.cells[r][c]; if (m) b.s.tween(0.3, function (k) { m.rotation.z = Math.sin(k * Math.PI * 4) * 0.16 * (1 - k); }); },
    cheer: function (i) { const s = game3Dslots[i]; s.confetti(0, 0, 1); },
  };
  function tick(s, dt) {
    const b = s.b;
    b.cells.forEach(function (row) { row.forEach(function (m) {
      if (!m) return; if (m.wait > 0) { m.wait -= dt; return; }
      const p = m.position;
      if (p.y > m.ty) { m.vy -= 48 * dt; p.y += m.vy * dt; if (p.y <= m.ty) { p.y = m.ty; m.vy = m.vy < -5 ? -m.vy * 0.2 : 0; if (m.vy) p.y += 0.001; } }
      const dx = m.tx - p.x; if (dx) p.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 12);
    }); });
  }
  await K.start({
    max: 4, sky: '#CBEAF8', api: view, tick: tick, demoSteps: 150, demoPad: 14,
    make: function (s) { const b = s.b = { s: s, board: new T.Group(), cells: [], n: 9, c: 6 }; b.x = function (c) { return c - (b.c - 1) / 2; }; b.y = function (r) { return (b.n - 1) / 2 - r; }; s.root.add(b.board); },
    demo: function (s) { build(s.b, [[1, 2, 2, 3, 1, 1, 3, 2], [1, 1, 2, 3, 3, 1, 2, 2], [3, 1, 1, 2, 3, 3, 2, 1], [3, 3, 1, 2, 2, 1, 1, 1]]); },
    reset: function (s) { s.b.src = null; },
    tap: function (s, x, y) { const b = s.b, q = s.hit(x, y, 'z', 0.44), c = Math.round(q.x + (b.c - 1) / 2), r = Math.round((b.n - 1) / 2 - q.y), g = zoneGrid[s.i]; if (g[r] && g[r][c]) handleCellTap(s.i, r, c); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
