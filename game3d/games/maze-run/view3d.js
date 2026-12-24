/* games/maze-run/view3d.js — 미로 찾기를 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, p = await K.props();
  const X = function (b, i) { return i % b.n - (b.n - 1) / 2; }, Z = function (b, i) { return Math.floor(i / b.n) - (b.n - 1) / 2; };
  const flagGeo = K.merge([K.cyl('#FFFFFF', -0.16, 0.5, 0, 0.035, 0.035, 1, 10), K.ball('#FFCA28', -0.16, 1.02, 0, 0.065), K.tint(new T.ConeGeometry(0.22, 0.5, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.15).translate(0.1, 0.8, 0), '#E53935'), K.cyl('#EF9A9A', 0, 0.02, 0, 0.42, 0.42, 0.04, 28)]);
  const stepGeo = K.rbox('#FFC93C', 0, 0.02, 0, 0.78, 0.05, 0.78, 0.02);
  function build(b, maze) {
    const s = b.s, n = b.n = maze.size, w = n / 2, parts = [K.rbox('#7A5B40', 0, -0.5, 0, n + 1.3, 0.6, n + 1.3, 0.1)], rnd = K.random(n * 7 + maze.grid.indexOf(1) + 1);
    b.board.children.slice().forEach(function (m) { b.board.remove(m); }); if (b.land) b.land.geometry.dispose(); if (b.trees) b.trees.geometry.dispose();
    [[0, -w - 0.3, n + 1.2, 0.6, 0.5], [0, w + 0.3, n + 1.2, 0.6, 0.18], [-w - 0.3, 0, 0.6, n, 0.4], [w + 0.3, 0, 0.6, n, 0.4]].forEach(function (t) { parts.push(K.rbox('#4E9E4C', t[0], (t[4] - 0.3) / 2, t[1], t[2], t[4] + 0.3, t[3], 0.1)); });
    maze.grid.forEach(function (v, i) {
      const x = X(b, i), z = Z(b, i);
      if (v === 1) {   // 덤불 벽
        parts.push(K.box('#4A8A45', x, -0.08, z, 1, 0.16, 1), K.rbox('#55AB52', x, 0.2, z, 0.96, 0.44, 0.96, 0.12));
        for (let k = 0; k < 4; k++) parts.push(K.ball(k % 2 ? '#6BC065' : '#5DB45A', x + (k % 2 ? 0.22 : -0.22), 0.4, z + (k > 1 ? 0.22 : -0.22), 0.24, 0.16));
        if (rnd() < 0.5) parts.push(K.ball(rnd() < 0.5 ? '#FF8A9B' : '#FFFFFF', x + (rnd() - 0.5) * 0.5, 0.55, z + (rnd() - 0.5) * 0.5, 0.07));
      } else parts.push(K.box((i + Math.floor(i / n)) % 2 ? '#F7E6BF' : '#EFD9A7', x, -0.08, z, 1, 0.16, 1));
    });
    parts.push(K.torus('#4CAF50', X(b, maze.start), 0.02, Z(b, maze.start), 0.4, 0.045));
    b.land = K.mesh(parts); b.trees = K.plant(p, [['tree_single_A', -w - 0.3, 0.2, -w - 0.4, 1.3], ['tree_single_B', w + 0.3, 0.2, -w - 0.4, 1.5], ['tree_single_B', -w * 0.3, 0.3, -w - 0.5, 1]]);
    b.flag = K.mesh(flagGeo); b.flag.position.set(X(b, maze.end), 0, Z(b, maze.end)); b.board.add(b.land, b.trees, b.flag); b.pads = new Map();
    b.maze = maze; b.x = X(b, maze.start); b.z = Z(b, maze.start); b.todo = []; b.joy = 0; b.want = b.yaw = 0; b.walk = 0; b.len = 0;
    s.fit([-w - 0.6, 0, -w - 0.6], [w + 0.6, 0.5, w + 0.6], 60);
  }
  const view = {
    sync: function (i) {
      const b = game3Dslots[i].b, path = zonePaths[i], maze = getMaze();
      if (b.path !== path) { build(b, maze); b.path = path; }
      path.forEach(function (c) { if (!b.pads.has(c)) { const m = K.mesh(stepGeo); m.position.set(X(b, c), 0, Z(b, c)); m.scale.setScalar(0.01); b.board.add(m); b.pads.set(c, m); b.s.tween(0.16, function (k) { m.scale.setScalar(Math.max(0.01, k)); }); } });
      b.pads.forEach(function (m, c) { m.visible = path.includes(c); });
      const last = path.length ? path[path.length - 1] : maze.start; if (path.length !== b.len) { b.len = path.length; b.todo.push({ x: X(b, last), z: Z(b, last) }); }
    },
    cheer: function (i) { game3Dslots[i].b.todo.push({ cheer: true }); },
  };
  const cellAt = function (s, x, y) { const b = s.b, q = s.hit(x, y, 'y', 0), c = Math.round(q.x + (b.n - 1) / 2), r = Math.round(q.z + (b.n - 1) / 2); return c < 0 || r < 0 || c >= b.n || r >= b.n ? -1 : r * b.n + c; };
  // 시작 칸을 따로 누르지 않아도 옆 칸부터 갈 수 있음
  const first = function (s, c) { if (!s.b.path.length && c !== s.b.maze.start && isAdjacent(s.b.maze.start, c, s.b.n) && !s.b.maze.grid[c]) handleCellTap(s.i, s.b.maze.start); };
  function tick(s, dt, t) {
    const b = s.b, m = b.todo[0]; let moving = 0;
    if (m && m.cheer) { b.todo.shift(); b.joy = 1; b.want = 0; s.confetti(b.x, 1, b.z); }
    else if (m) {
      const dx = m.x - b.x, dz = m.z - b.z, len = Math.hypot(dx, dz), d = Math.min(len, dt * (5.5 + b.todo.length * 2)); moving = 1;
      if (len > 1e-4) { b.want = Math.atan2(dx, dz); b.x += dx / len * d; b.z += dz / len * d; } if (len - d < 1e-3) b.todo.shift();
    }
    b.walk += (moving - b.walk) * Math.min(1, dt * 18); let turn = b.want - b.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); b.yaw += turn * Math.min(1, dt * 18);
    b.hero.g.position.set(b.x, 0.05, b.z); b.hero.g.rotation.y = b.yaw; b.hero.pose(t + s.i, b.walk, false, !!b.joy); b.shade.position.set(b.x, 0.07, b.z); b.flag.rotation.y = Math.sin(t * 2.5) * 0.3;
  }
  await K.start({
    max: 4, sky: '#A6DDF5', api: view, tick: tick, demoSteps: 30,
    make: function (s) { s.b = { s: s, board: new T.Group(), hero: K.kid(K.PLAYER[s.i]), shade: K.shadow(0.6), todo: [], pads: new Map() }; s.b.hero.g.scale.setScalar(0.95); s.root.add(s.b.board, s.b.hero.g, s.b.shade); },
    demo: function (s) { build(s.b, MAZES[0]); [0, 1].forEach(function () {}); s.b.x = 0; s.b.z = -1; },
    reset: function (s) { s.b.path = null; },
    tap: function (s, x, y) { const c = cellAt(s, x, y); s.last = c; if (c < 0) return; first(s, c); handleCellTap(s.i, c); },
    // 손가락을 떼지 않고 길을 따라 그어도 됨 (갈 수 없는 칸은 조용히 넘어감)
    drag: function (s, x, y) {
      const c = cellAt(s, x, y), b = s.b; if (c < 0 || c === s.last) return; s.last = c; first(s, c);
      const end = b.path[b.path.length - 1]; if (end === undefined || b.maze.grid[c] || !isAdjacent(end, c, b.n) || (b.path.includes(c) && c !== b.path[b.path.length - 2])) return;
      handleCellTap(s.i, c);
    },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
