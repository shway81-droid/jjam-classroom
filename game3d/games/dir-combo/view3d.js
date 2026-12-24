/* games/dir-combo/view3d.js — 방향 콤비를 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T;
  const p = await K.props();
  // 로켓: 코가 위(+y)
  const rocketGeo = K.merge([K.cyl('#FFFFFF', 0, 0.32, 0, 0.17, 0.14, 0.44, 20), K.cone('#EF5350', 0, 0.68, 0, 0.17, 0.3, 20), K.cyl('#EF5350', 0, 0.13, 0, 0.15, 0.13, 0.08, 20),
    K.ball('#4FC3F7', 0, 0.4, 0.13, 0.08, 0.08, 0.06), K.torus('#455A64', 0, 0, 0, 0.08, 0.02).rotateX(Math.PI / 2).translate(0, 0.4, 0.155)].concat([0, 1, 2].map(function (i) { return K.box('#EF5350', 0, 0.14, -0.2, 0.05, 0.24, 0.16).rotateY(i * Math.PI * 2 / 3); })));
  const flameGeo = K.merge([K.cone('#FF9800', 0, -0.17, 0, 0.1, 0.34).rotateX(0), K.cone('#FFEB3B', 0, -0.1, 0, 0.06, 0.2)]).rotateX(Math.PI);
  const flagGeo = K.merge([K.cyl('#ECEFF1', -0.2, 0.5, 0, 0.03, 0.03, 1, 10), K.ball('#FFCA28', -0.2, 1.02, 0, 0.06)].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return K.box((i + (i >> 2)) % 2 ? '#FFFFFF' : '#263238', -0.1 + (i % 4) * 0.13, 0.62 + (i >> 2) * 0.12, 0, 0.13, 0.12, 0.03); })));
  let b = null;
  const at = function (c, r) { return { x: c - (b.cols - 1) / 2, z: r - (b.rows - 1) / 2 }; };
  const api = {
    build: function (m, pos) {
      const s = b.s, w = (b.cols = m.cols) / 2, d = (b.rows = m.rows) / 2, parts = [], rnd = K.random(m.cols * 31 + m.walls.length), walls = {};
      if (b.land) { s.root.remove(b.land, b.sky); b.land.geometry.dispose(); b.sky.geometry.dispose(); }
      m.walls.forEach(function (q) { walls[q] = 1; });
      parts.push(K.rbox('#7E93C9', 0, -0.42, 0, m.cols + 0.7, 0.5, m.rows + 0.7, 0.12));
      for (let r = 0; r < m.rows; r++) for (let c = 0; c < m.cols; c++) {
        const q = at(c, r), goal = c === m.goal[0] && r === m.goal[1];
        parts.push(K.rbox(goal ? '#FFD54F' : (r + c) % 2 ? '#F1F5FF' : '#DCE6FB', q.x, -0.1, q.z, 0.94, 0.2, 0.94, 0.05));
        if (goal) b.flag.position.set(q.x, 0, q.z - 0.15);
        if (walls[[c, r]]) for (let k = 0; k < 3; k++) {   // 운석
          const z = k ? 0.17 : 0.4, g = new T.IcosahedronGeometry(z, 1), e = g.attributes.position;
          for (let n = 0; n < e.count; n++) { const f = 0.88 + 0.22 * Math.abs(Math.sin(e.getX(n) * 13 + e.getY(n) * 17 + e.getZ(n) * 11 + c + r)); e.setXYZ(n, e.getX(n) * f, e.getY(n) * f, e.getZ(n) * f); }
          g.computeVertexNormals(); parts.push(K.tint(g, k ? '#8C7BA8' : '#A08FBF').translate(q.x + (k ? (k - 1.5) * 0.6 : 0), k ? 0.12 : 0.32, q.z + (k ? 0.28 : 0)));
        }
      }
      b.land = K.mesh(parts); s.root.add(b.land);
      const cl = []; for (let i = 0; i < 9; i++) cl.push([i % 2 ? 'cloud_big' : 'cloud_small', (i % 2 ? 1 : -1) * (w + 1.6 + rnd() * 6), -1.6 - rnd() * 1.5, (i - 4) * 1.5, 0.28 + rnd() * 0.25]);
      b.sky = K.plant(p, cl); b.sky.material = b.white; s.root.add(b.sky);
      const q = at(pos[0], pos[1]); b.x = q.x; b.z = q.z; b.path = []; b.high = 4; b.joy = 0; b.lean = 0; b.yaw = 0;
      s.fit([-w - 0.35, 0, -d - 0.35], [w + 0.35, 0.8, d + 0.35], 55);
    },
    move: function (c, r) { const q = at(c, r); if (q.x === b.x && q.z === b.z && !b.path.length) return; b.path.push(q); },
    bump: function (dx, dz) { b.path.push({ bump: true, x: dx * 0.2, z: dz * 0.2 }); },
    goal: function () { b.path.push({ goal: true }); },
  };
  function tick(s, dt, t) {
    const m = b.path[0]; let ox = 0, oz = 0, go = 0;
    b.high = b.joy ? b.high + dt * (b.joy += dt * 9) : Math.max(0, b.high - dt * 9);
    if (m && m.goal) { b.path.shift(); b.joy = 1; s.confetti(b.x, 0.8, b.z); }
    else if (m && m.bump) {
      m.t = (m.t || 0) + dt * 5; const k = Math.sin(Math.min(1, m.t) * Math.PI); ox = m.x * k; oz = m.z * k; go = 1; if (m.x || m.z) b.yaw = Math.atan2(m.x, m.z);
      if (m.t >= 1) { b.path.shift(); s.puff(10, b.x + m.x * 2.5, 0.4, b.z + m.z * 2.5, { color: ['#A08FBF', '#FFCA28'] }); }
    } else if (m) {
      const dx = m.x - b.x, dz = m.z - b.z, len = Math.hypot(dx, dz), d = Math.min(len, dt * (5 + b.path.length * 2)); go = 1;
      if (len > 1e-4) { b.x += dx / len * d; b.z += dz / len * d; b.yaw = Math.atan2(dx, dz); }
      if (len - d < 1e-3) b.path.shift();
      if (Math.random() < 0.6) s.puff(1, b.x - Math.sin(b.yaw) * 0.4, 0.35, b.z - Math.cos(b.yaw) * 0.4, { color: ['#FFFFFF', '#FFCC80'], up: 0.6, spread: 0.7, g: 1, life: 0.45 });
    }
    b.lean += ((go ? 1.15 : 0) - b.lean) * Math.min(1, dt * 14);
    b.rocket.position.set(b.x + ox, 0.24 + b.high + Math.sin(t * 3) * 0.05, b.z + oz); b.rocket.rotation.y = b.yaw; b.tilt.rotation.x = b.lean;
    b.flame.scale.set(1, (go || b.high > 0.1 ? 1.5 : 0.8) + Math.sin(t * 40) * 0.2, 1);
    b.shade.position.set(b.x + ox, 0.03, b.z + oz); b.shade.scale.setScalar(0.6 / (1 + b.high)); b.flag.rotation.y = Math.sin(t * 2) * 0.25;
  }
  await K.start({
    single: '.board-area', sky: '#A9C8FF', ground: '#B7B4E0', api: api, tick: tick, demoSteps: 45,
    make: function (s) {
      b = { s: s, rocket: new T.Group(), tilt: new T.Group(), flame: K.mesh(flameGeo, K.flat), flag: K.mesh(flagGeo), shade: K.shadow(0.6), path: [], white: new T.MeshLambertMaterial({ color: '#FFFFFF' }) };
      b.tilt.add(K.mesh(rocketGeo), b.flame); b.tilt.scale.setScalar(1.1); b.rocket.add(b.tilt); s.root.add(b.rocket, b.flag, b.shade);
    },
    demo: function () { api.build({ cols: 6, rows: 4, goal: [5, 0], walls: [[2, 1], [3, 2], [1, 3], [4, 0]] }, [1, 1]); b.high = 0.2; api.move(2, 2); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
