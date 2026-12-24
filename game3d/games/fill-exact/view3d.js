/* games/fill-exact/view3d.js — 딱 맞게 채우기의 물통을 3D로 그림 (숫자 단추와 규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, H = 3.6, W = 1.25, DROP = ['#4FC3F7', '#81D4FA', '#FFFFFF'];
  const water = new T.MeshLambertMaterial({ color: '#29B6F6', transparent: true, opacity: 0.78 });
  const jugGeo = [0, 1].map(function (i) { const c = K.PLAYER[i]; return K.merge([K.cyl(c, 0, 0, 0, 0.42, 0.34, 0.86, 28), K.torus('#FFFFFF', 0, 0.43, 0, 0.42, 0.045), K.cyl('#4FC3F7', 0, 0.42, 0, 0.38, 0.38, 0.03, 28), K.tint(new T.TorusGeometry(0.24, 0.06, 10, 24), c).translate(i ? 0.5 : -0.5, 0.02, 0)]); });
  let b = null;
  function marks(n) {
    if (b.n === n) return; b.n = n; if (b.marks) { b.tank.remove(b.marks); b.marks.geometry.dispose(); }
    const e = []; for (let k = 1; k < n; k++) { const big = k % 5 === 0, w = big ? 0.72 : 0.36; e.push(K.box('#17465E', -W * 0.86 + w / 2, k / n * H, W * 0.88, w, big ? 0.05 : 0.03, 0.02)); }   // 눈금 한 칸 = 1
    e.push(K.torus('#FFB300', 0, H, 0, W + 0.04, 0.05)); b.marks = K.mesh(e); b.tank.add(b.marks);
  }
  const api = {
    level: function (total, target) { marks(target); b.to = total / target; if (!total) { b.over = 0; b.done = 0; } },
    pour: function (who, n) { const j = b.jugs[who]; j.t = 0.0001; j.n = n; },
    full: function () { b.done = 0.0001; b.s.tween(0.3, function () {}, function () { b.s.confetti(0, H + 0.4, 0.5); }); },
    spill: function () { b.over = 0.0001; b.to = 1.06; },
  };
  function tick(s, dt, t) {
    b.now += (b.to - b.now) * Math.min(1, dt * (b.to < b.now ? 14 : 8)); const y = Math.max(0.002, b.now) * H;
    b.water.scale.y = y; b.top.position.y = y + 0.01; b.top.scale.setScalar(1); b.top.rotation.x = 0; b.top.visible = b.water.visible = b.now > 0.004;
    b.jugs.forEach(function (j, i) {
      const side = i ? 1 : -1; let k = 0;
      if (j.t) { j.t += dt * 1.9; k = j.t < 0.25 ? K.ease(j.t / 0.25) : j.t < 0.75 ? 1 : 1 - K.ease(Math.min(1, (j.t - 0.75) / 0.25)); if (j.t >= 1) j.t = 0; }
      j.g.position.set(side * (2.75 - k * 1.55), H - 0.5 + k * 1.35 + Math.sin(t * 2.5 + i) * 0.04, 0.2); j.g.rotation.z = side * k * 1.75;
      const on = k > 0.9; j.stream.visible = on; if (on) { const top = H + 0.7, d = 0.05 + j.n * 0.016; j.stream.position.set(side * 0.55, (top + y) / 2, 0.2); j.stream.scale.set(d, top - y, d); if (Math.random() < 0.7) s.puff(2, side * 0.55, y + 0.05, 0.3, { color: DROP, up: 1.4, spread: 1.4, life: 0.35 }); }
    });
    if (b.over) { b.over += dt; b.tank.rotation.z = Math.sin(b.over * 26) * 0.07 * Math.max(0, 1 - b.over * 1.6); if (b.over < 0.5) [-1, 1].forEach(function (e) { s.puff(3, e * W, H, 0.3, { color: DROP, v: [e * 2.4, 0, 1], up: 2, spread: 1.4, life: 0.9 }); }); } else b.tank.rotation.z = 0;
    const q = b.done ? (b.done += dt) : 0; b.tank.scale.setScalar(q ? 1 + Math.sin(Math.min(1, q * 2.4) * Math.PI) * 0.07 : 1);
  }
  await K.start({
    single: '.target-area', sky: '#D8F0FA', api: api, tick: tick, demoSteps: 50,
    make: function (s) {
      const tank = new T.Group(), g = K.glass('#BFE9FA', 0.28); g.side = T.DoubleSide;
      b = { s: s, tank: tank, now: 0, to: 0, over: 0, done: 0, n: 0 };
      b.water = new T.Mesh(new T.CylinderGeometry(W * 0.95, W * 0.95, 1, 40, 1).translate(0, 0.5, 0), water); b.water.renderOrder = 1;
      b.top = new T.Mesh(new T.CircleGeometry(W * 0.95, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#9BE1FF' })); b.top.renderOrder = 2;
      const wall = new T.Mesh(new T.CylinderGeometry(W, W, H + 0.35, 40, 1, true).translate(0, (H + 0.35) / 2, 0), g); wall.renderOrder = 3;
      tank.add(b.water, b.top, wall, K.mesh([K.cyl('#FFFFFF', 0, -0.08, 0, W + 0.1, W + 0.16, 0.18, 40), K.torus('#FFFFFF', 0, H + 0.35, 0, W, 0.06)]));
      s.root.add(tank, K.mesh([K.cyl('#A8DDB5', 0, -0.42, 0, 5.4, 5.6, 0.5, 60), K.cyl('#C98A55', 0, -0.17, 0, 1.75, 1.85, 0.06, 40)]));
      b.jugs = jugGeo.map(function (e) { const j = { g: K.mesh(e), stream: new T.Mesh(new T.CylinderGeometry(1, 1, 1, 12), new T.MeshLambertMaterial({ color: '#4FC3F7' })), t: 0, n: 2 }; s.root.add(j.g, j.stream); return j; });
      s.fit([-3.7, -0.35, 0], [3.7, H + 1.25, 0], 12);
    },
    demo: function () { api.level(7, 10); api.pour(1, 3); },
    reset: function () { api.level(0, 10); b.now = 0; b.jugs.forEach(function (j) { j.t = 0; }); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
