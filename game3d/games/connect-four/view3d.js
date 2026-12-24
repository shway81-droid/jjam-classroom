/* games/connect-four/view3d.js — 네 줄 잇기를 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, C = 7, N = 6, G = 95;
  const X = function (c) { return c - (C - 1) / 2; }, Y = function (r) { return (N - 1) / 2 - r; };
  const COLOR = ['#29B6F6', '#EF5350'], DARK = ['#0288D1', '#C62828'];
  const disc = COLOR.map(function (c, i) { return K.merge([K.cyl(c, 0, 0, 0, 0.44, 0.44, 0.24, 36), K.torus(DARK[i], 0, 0.115, 0, 0.3, 0.035), K.star('#FFFFFF', 0.13, 0.02).rotateX(-Math.PI / 2).translate(0, 0.12, 0)]).rotateX(Math.PI / 2); });
  const plate = function (z, color) {
    const s = new T.Shape(), w = C / 2 + 0.12, h = N / 2 + 0.12;
    s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h); s.lineTo(-w, h); s.lineTo(-w, -h);
    for (let r = 0; r < N; r++) for (let c = 0; c < C; c++) { const o = new T.Shape(); o.absarc(X(c), Y(r), 0.4, 0, Math.PI * 2, true); s.holes.push(o); }
    return K.tint(new T.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, z - 0.05), color);
  };
  const frame = K.merge([plate(0.22, '#FFC93C'), plate(-0.22, '#E5A91F'), K.box('#E5A91F', -3.66, 0, 0, 0.14, 6.3, 0.5), K.box('#E5A91F', 3.66, 0, 0, 0.14, 6.3, 0.5), K.box('#E5A91F', 0, -3.12, 0, 7.4, 0.16, 0.5),
    K.rbox('#F08A24', -3.8, -2.95, 0, 0.42, 1.5, 1.9, 0.1), K.rbox('#F08A24', 3.8, -2.95, 0, 0.42, 1.5, 1.9, 0.1), K.cyl('#A8DDB5', 0, -3.95, 0, 7.4, 7.6, 0.5, 60), K.torus('#FFFFFF', 0, -3.69, 0, 6.6, 0.05)]);
  const ringGeo = K.torus('#FFFFFF', 0, 0, 0, 0.44, 0.06).rotateX(Math.PI / 2);
  let b = null;
  const api = {
    reset: function () { b.board.children.slice().forEach(function (m) { b.board.remove(m); }); b.discs = {}; b.win = null; b.count = Array(C).fill(0); b.player = 0; b.busy = false; },
    drop: function (row, col, p) {
      const m = K.mesh(disc[p]); m.position.set(X(col), 3.7, 0); m.vy = 0; m.to = Y(row); m.spin = (Math.random() - 0.5) * 3; b.board.add(m); b.discs[[row, col]] = m; b.count[col]++; b.busy = true;
    },
    turn: function (p) { b.player = p; b.busy = false; },
    win: function (line) {
      b.win = line.map(function (q) { const m = b.discs[q], r = K.mesh(ringGeo, K.flat); r.position.z = 0.34; m.add(r); return m; }); b.t = 0;
      b.win.forEach(function (m) { b.s.puff(14, m.position.x, m.to, 0.6, { color: ['#FFCA28', '#FFFFFF', COLOR[b.player]], up: 4, spread: 4, life: 1 }); });
    },
  };
  function tick(s, dt, t) {
    Object.values(b.discs).forEach(function (m) {
      if (m.still) return;
      m.vy -= G * dt; m.position.y += m.vy * dt; m.rotation.z += m.spin * dt;
      if (m.position.y <= m.to) { m.position.y = m.to; if (m.vy < -4) { if (m.vy < -10) s.puff(5, m.position.x, m.to - 0.4, 0.4, { up: 1.2, spread: 1.6 }); m.vy *= -0.3; } else { m.still = true; } }
    });
    if (b.win) { b.t += dt; b.win.forEach(function (m, i) { const k = Math.max(0, Math.sin(b.t * 7 - i * 0.6)); m.position.z = 0.12 + k * 0.35; m.scale.setScalar(1 + k * 0.1); }); }
    b.ghost.forEach(function (g, c) { g[0].visible = !b.win && !b.busy && b.player === 0 && b.count[c] < N; g[1].visible = !b.win && !b.busy && b.player === 1 && b.count[c] < N; const y = 3.78 + Math.sin(t * 4 + c * 0.5) * 0.07; g[0].position.y = g[1].position.y = y; });
  }
  await K.start({
    single: '.board-area', sky: '#D4EDFA', api: api, tick: tick, demoSteps: 90, demoPad: 8,
    make: function (s) {
      b = { s: s, board: new T.Group(), discs: {}, count: Array(C).fill(0), player: 0 };
      b.ghost = Array.from({ length: C }, function (_, c) { return [0, 1].map(function (p) { const m = K.mesh(disc[p]); m.position.set(X(c), 3.78, 0); m.scale.setScalar(0.8); s.root.add(m); return m; }); });
      s.root.add(K.mesh(frame), b.board); s.fit([-4.1, -3.7, 0], [4.1, 4.25, 0], 13);
    },
    demo: function () { api.reset(); [[5, 3, 0], [4, 3, 1], [5, 2, 0], [5, 4, 1], [4, 2, 0], [3, 3, 1], [5, 5, 0], [3, 2, 1], [4, 4, 0]].forEach(function (q) { api.drop(q[0], q[1], q[2]); }); },
    reset: function () { api.reset(); },
    tap: function (s, x, y) { const c = Math.round(s.hit(x, y, 'z', 0.2).x + (C - 1) / 2); if (c >= 0 && c < C) window.game3DInput.drop(c); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
