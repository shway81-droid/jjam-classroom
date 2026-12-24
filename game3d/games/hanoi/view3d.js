/* games/hanoi/view3d.js — 하노이탑을 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, GAP = 2.3, H = 0.36;
  const COLOR = ['#29B6F6', '#66BB6A', '#FFA726', '#EF5350'], EDGE = ['#0288D1', '#3E9A45', '#F07F0B', '#C93431'];
  const disk = COLOR.map(function (c, i) { const r = 0.42 + i * 0.18; return K.merge([K.cyl(c, 0, 0, 0, r - 0.05, r - 0.05, H - 0.04, 36), K.torus(c, 0, 0, 0, r - 0.09, 0.15), K.torus(EDGE[i], 0, H / 2 - 0.02, 0, r - 0.16, 0.025), K.cyl('#7A4E2B', 0, H / 2 - 0.015, 0, 0.13, 0.13, 0.02, 18)]); });
  function build(b, pegs, n) {
    const s = b.s, top = n * H + 0.55, parts = [K.rbox('#C98A55', 0, -0.17, 0, GAP * 3 + 0.1, 0.34, 2.5, 0.1), K.rbox('#A96D3E', 0, -0.42, 0, GAP * 3 + 0.4, 0.2, 2.8, 0.06)];
    b.board.children.slice().forEach(function (m) { b.board.remove(m); }); if (b.land) b.land.geometry.dispose();
    for (let g = 0; g < 3; g++) { const x = (g - 1) * GAP; parts.push(K.cyl(g === 2 ? '#FFD54F' : '#E2B07A', x, 0.02, 0, 1.03, 1.03, 0.05, 40), K.cyl('#8A5A33', x, top / 2, 0, 0.1, 0.1, top, 16), K.ball(g === 2 ? '#FFCA28' : '#8A5A33', x, top, 0, 0.14)); }
    parts.push(K.star('#FFCA28', 0.3, 0.1).translate(GAP, top + 0.42, 0));
    b.land = K.mesh(parts); b.board.add(b.land); b.disks = {}; b.top = top + 0.25; b.pegs = pegs; b.joy = 0;
    pegs.forEach(function (list, g) { list.forEach(function (size, k) { const m = K.mesh(disk[size - 1]); m.position.set((g - 1) * GAP, 0.04 + H / 2 + k * H, 0); m.peg = g; m.way = []; b.board.add(m); b.disks[size] = m; }); });
    s.fit([-GAP * 1.5 - 0.2, -0.4, -1.3], [GAP * 1.5 + 0.2, top + 0.75, 1.3], 30);
  }
  const view = {
    sync: function (i) {
      const b = game3Dslots[i].b, pegs = zonePegs[i]; if (b.pegs !== pegs) build(b, pegs, diskCount);
      pegs.forEach(function (list, g) {
        list.forEach(function (size, k) {
          const m = b.disks[size], x = (g - 1) * GAP, up = zoneSelected[i] === g && k === list.length - 1, y = up ? b.top : 0.04 + H / 2 + k * H;
          if (m.peg !== g) { m.way = [[(m.peg - 1) * GAP, b.top], [x, b.top], [x, y]]; m.peg = g; }
          else if (!m.way.length || m.way[m.way.length - 1][1] !== y) { if (m.way.length) m.way[m.way.length - 1] = [x, y]; else m.way = [[x, y]]; }
        });
      });
    },
    cheer: function (i) { const b = game3Dslots[i].b; b.s.tween(0.35, function () {}, function () { b.joy = 1; b.s.confetti(GAP, b.top, 0.5); }); },
  };
  function tick(s, dt, t) {
    const b = s.b;
    Object.values(b.disks).forEach(function (m) {
      let left = dt * 17;
      while (left > 0 && m.way.length) {
        const q = m.way[0], dx = q[0] - m.position.x, dy = q[1] - m.position.y, len = Math.hypot(dx, dy), d = Math.min(len, left);
        if (len > 1e-5) { m.position.x += dx / len * d; m.position.y += dy / len * d; } left -= Math.max(d, 1e-4);
        if (len - d < 1e-4) { m.way.shift(); if (!m.way.length && q[1] < b.top) { s.puff(8, q[0], q[1] - 0.1, 0.7, { up: 1, spread: 2.4, color: '#F6E3C0' }); m.sq = 1; } }
      }
      m.sq = Math.max(0, (m.sq || 0) - dt * 5); const k = Math.sin(m.sq * Math.PI) * 0.14; m.scale.set(1 + k, 1 - k, 1 + k);
      m.rotation.z = !m.way.length && m.position.y >= b.top - 0.01 ? Math.sin(t * 5) * 0.06 : 0; m.rotation.y = b.joy ? m.rotation.y + dt * 3 : 0;
    });
    if (b.joy) b.joy += dt;
  }
  await K.start({
    max: 4, sky: '#CDEAF7', api: view, tick: tick, demoSteps: 2, demoPad: 30,
    make: function (s) { s.b = { s: s, gap: GAP, board: new T.Group(), disks: {} }; s.root.add(s.b.board); },
    demo: function (s) { build(s.b, [[4, 3], [], [2]], 4); const m = K.mesh(disk[0]); m.position.set(0.6, 2.35, 0.1); m.rotation.z = -0.2; s.b.board.add(m); },
    reset: function (s) { s.b.pegs = null; },
    tap: function (s, x, y) { handlePegTap(s.i, K.clamp(Math.round(s.hit(x, y, 'z', 0).x / GAP) + 1, 0, 2)); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
