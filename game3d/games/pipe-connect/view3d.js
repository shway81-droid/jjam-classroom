/* games/pipe-connect/view3d.js — 파이프 잇기를 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, HALF = Math.PI / 2, R = 0.15, DRY = '#AEBBC6', WET = '#29B6F6', RIM = ['#7D8D9B', '#0288D1'];
  // 가운데에서 dir(0 위, 1 오른쪽, 2 아래, 3 왼쪽) 쪽으로 뻗은 관
  const arm = function (c, rim, dir) { return K.merge([K.cyl(c, 0, 0.25, 0, R, R, 0.5, 20), K.cyl(rim, 0, 0.43, 0, R + 0.055, R + 0.055, 0.11, 20)]).rotateZ(-dir * HALF); };
  const shape = {}, make = function (type) {
    return shape[type] = shape[type] || [DRY, WET].map(function (c, i) { return K.merge([K.ball(type === 'cap' ? (i ? '#0288D1' : '#7D8D9B') : c, 0, 0, 0, type === 'cap' ? 0.27 : R)].concat(getConns(type, 0).map(function (d) { return arm(c, RIM[i], d); }))); });
  };
  const tile = K.rbox('#FFFFFF', 0, 0, 0, 0.92, 0.92, 0.12, 0.05), fixedTile = K.rbox('#FFE9A8', 0, 0, 0, 0.92, 0.92, 0.12, 0.05), bed = K.rbox('#D9E6EE', 0, 0, 0, 0.92, 0.92, 0.08, 0.03);
  const petals = K.merge([0, 1, 2, 3, 4].map(function (k) { const a = k * Math.PI * 0.4; return K.ball('#F06292', Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0, 0.13, 0.13, 0.06); }).concat([K.ball('#FFD54F', 0, 0, 0.05, 0.11, 0.11, 0.08)]));
  const valve = K.merge([K.tint(new T.TorusGeometry(0.2, 0.045, 8, 26), '#43A047'), K.box('#43A047', 0, 0, 0, 0.4, 0.07, 0.05), K.box('#43A047', 0, 0, 0, 0.07, 0.4, 0.05)]);
  function build(b, pz) {
    const n = pz.size; K.clear(b.board, true); if (b.land) b.land.geometry.dispose(); b.pz = pz; b.n = n; b.done = 0;
    b.land = K.mesh([K.rbox('#C98A55', 0, 0, -0.3, n + 0.5, n + 0.5, 0.3, 0.1), K.rbox('#8A5A33', 0, 0, -0.42, n + 0.7, n + 0.7, 0.2, 0.08)]); b.board.add(b.land);
    b.cells = pz.cells.map(function (c, i) {
      const g = new T.Group(); g.position.set(i % n - (n - 1) / 2, (n - 1) / 2 - Math.floor(i / n), 0); b.board.add(g);
      if (c.type === 'empty') { const m = K.mesh(bed); m.position.z = -0.12; g.add(m); return null; }
      const base = K.mesh(c.fixed ? fixedTile : tile); base.position.z = -0.08; const pipe = new T.Group(), two = make(c.type).map(function (q) { return K.mesh(q); }); two[1].visible = false; pipe.add(two[0], two[1]); pipe.position.z = 0.2; g.add(base, pipe);
      if (i === pz.inletPos) { b.valve = K.mesh(valve); b.valve.position.z = 0.55; g.add(b.valve); }
      if (i === pz.outletPos) { b.flower = K.mesh(petals); b.flower.position.z = 0.55; g.add(b.flower); }
      return { g: g, pipe: pipe, two: two, rot: null, a: 0, goal: 0 };
    });
    b.s.fit([-n / 2 - 0.3, -n / 2 - 0.35, 0], [n / 2 + 0.3, n / 2 + 0.3, 0.3], -13);
  }
  const view = {
    sync: function (i) {
      const b = game3Dslots[i].b, pz = getPuzzle(), rots = zoneRots[i], wet = computeConnected(i); if (b.pz !== pz || b.zone !== rots) { build(b, pz); b.zone = rots; }
      b.cells.forEach(function (c, k) {
        if (!c) return;
        if (c.rot === null) { c.rot = rots[k]; c.a = c.goal = -rots[k] * HALF; } else if (c.rot !== rots[k]) { c.goal -= ((rots[k] - c.rot + 4) % 4) * HALF; c.rot = rots[k]; c.pop = 1; }
        const on = wet.has(k); if (on && !c.two[1].visible && b.ready) b.s.puff(5, c.g.position.x, c.g.position.y, 0.5, { color: ['#81D4FA', '#FFFFFF'], up: 1.2, spread: 2, life: 0.4 }); c.two[1].visible = on; c.two[0].visible = !on;
      });
      b.ready = true;
    },
    cheer: function (i) { const b = game3Dslots[i].b; b.done = 0.001; },
  };
  function tick(s, dt, t) {
    const b = s.b;
    b.cells.forEach(function (c) { if (!c) return; c.a += (c.goal - c.a) * Math.min(1, dt * 18); c.pipe.rotation.z = c.a; c.pop = Math.max(0, (c.pop || 0) - dt * 5); c.g.scale.setScalar(1 - Math.sin(c.pop * Math.PI) * 0.08); });
    if (b.valve) b.valve.rotation.z = -t * (b.done ? 6 : 1);
    if (b.flower) { const k = b.done ? Math.min(1, b.done * 2.5) : 0; b.flower.scale.setScalar(0.5 + k * 1.5 + (b.done ? Math.sin(t * 9) * 0.12 : 0)); b.flower.rotation.z = b.done ? Math.sin(t * 5) * 0.4 : 0; }
    if (b.done) { b.done += dt; const o = b.cells[b.pz.outletPos].g.position; if (b.done < 1.3) s.puff(3, o.x, o.y, 0.6, { color: ['#29B6F6', '#81D4FA', '#FFFFFF'], up: 4.5, spread: 3.2, life: 0.8 }); }
  }
  await K.start({
    max: 4, sky: '#D3ECF8', api: view, tick: tick, demoSteps: 20, demoPad: 26,
    make: function (s) { s.b = { s: s, board: new T.Group(), cells: [] }; s.root.add(s.b.board); },
    demo: function (s) { const pz = PUZZLES[1]; build(s.b, pz); s.b.cells.forEach(function (c, i) { if (!c) return; c.a = c.goal = -pz.cells[i].rot * HALF; const on = i < 11; c.two[1].visible = on; c.two[0].visible = !on; }); s.fit([-4.4, -2.3, 0], [4.4, 2.3, 0.3], -13); },
    reset: function (s) { s.b.pz = null; s.b.ready = false; },
    tap: function (s, x, y) { const n = s.b.n, q = s.hit(x, y, 'z', 0.1), c = Math.round(q.x + (n - 1) / 2), r = Math.round((n - 1) / 2 - q.y); if (r < 0 || c < 0 || r >= n || c >= n) return; const cell = getPuzzle().cells[r * n + c]; if (cell.type !== 'empty' && !cell.fixed) handlePipeTap(s.i, r * n + c); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
