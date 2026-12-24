/* games/sokoban/view3d.js — 상자 밀기를 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, N = GRID_SIZE, M = (N - 1) / 2, SPEED = 5.2;
  const X = function (i) { return i % N - M; }, Z = function (i) { return Math.floor(i / N) - M; };
  const crate = function (body, frame) {
    const e = [K.rbox(body, 0, 0.4, 0, 0.74, 0.74, 0.74, 0.03)];
    [-1, 1].forEach(function (a) { [-1, 1].forEach(function (c) { e.push(K.box(frame, a * 0.35, 0.4, c * 0.35, 0.12, 0.8, 0.12), K.box(frame, 0, 0.4 + a * 0.35, c * 0.35, 0.8, 0.12, 0.12), K.box(frame, a * 0.35, 0.4 + c * 0.35, 0, 0.12, 0.12, 0.8)); }); });
    return K.merge(e);
  };
  const crateGeo = crate('#E0A45E', '#B87434'), doneGeo = K.merge([crate('#7CCB74', '#3F9A48'), K.star('#FFD740', 0.24, 0.06).rotateX(-Math.PI / 2).translate(0, 0.84, 0)]);
  const goalGeo = K.merge([K.cyl('#FFE082', 0, 0.015, 0, 0.42, 0.42, 0.03, 32), K.star('#FFB300', 0.27, 0.05).rotateX(-Math.PI / 2).translate(0, 0.05, 0)]);

  function build(b, st, walls, goals) {
    const s = b.s, parts = [K.rbox('#8C6A4F', 0, -0.4, 0, N + 0.3, 0.5, N + 0.3, 0.1)];
    b.board.children.slice().forEach(function (m) { b.board.remove(m); }); if (b.floor) b.floor.geometry.dispose();
    for (let i = 0; i < N * N; i++) {
      const x = X(i), z = Z(i);
      if (walls.has(i)) {
        const h = Math.floor(i / N) === N - 1 ? 0.28 : 0.62;   // 앞쪽 벽은 낮게 해서 안이 보이게
        parts.push(K.rbox('#D9775E', x, h / 2, z, 0.99, h, 0.99, 0.05), K.box('#F3D9C8', x, h * 0.52, z, 1.0, 0.035, 1.0));
      } else parts.push(K.box((i + Math.floor(i / N)) % 2 ? '#F6E3C0' : '#EBD2A6', x, -0.08, z, 1, 0.16, 1));
    }
    b.floor = K.mesh(parts); b.board.add(b.floor); b.goals = [];
    goals.forEach(function (i) { const m = K.mesh(goalGeo); m.position.set(X(i), 0, Z(i)); b.board.add(m); b.goals.push(m); });
    b.boxes = new Map(); b.goalSet = goals;
    st.boxes.forEach(function (i) { const m = new T.Group(); m.a = K.mesh(crateGeo); m.b = K.mesh(doneGeo); m.add(m.a, m.b, K.shadow(1.15)); m.position.set(X(i), 0, Z(i)); m.b.visible = goals.has(i); m.a.visible = !goals.has(i); b.board.add(m); b.boxes.set(i, m); });
    b.st = st; b.pos = st.pos; b.x = X(st.pos); b.z = Z(st.pos); b.todo = []; b.joy = 0; b.yaw = b.want = 0; b.walk = 0; b.pushing = 0;
    s.fit([-N / 2, 0, -N / 2], [N / 2, 0.7, N / 2], 57);
  }
  const view = {
    sync: function (i) {
      const b = game3Dslots[i].b, st = zoneStates[i];
      if (b.st !== st) { build(b, st, levelStatic.walls, levelStatic.goals); return; }
      if (st.pos === b.pos) return;
      const act = { x: X(st.pos), z: Z(st.pos), dx: X(st.pos) - X(b.pos), dz: Z(st.pos) - Z(b.pos) }, m = b.boxes.get(st.pos);
      if (m) { const to = Array.from(st.boxes).find(function (k) { return !b.boxes.has(k); }); b.boxes.delete(st.pos); b.boxes.set(to, m); act.box = m; act.on = b.goalSet.has(to); }
      b.pos = st.pos; b.todo.push(act);
    },
    bump: function (i, dr, dc) { const b = game3Dslots[i].b; if (b.todo.length < 2) b.todo.push({ bump: true, dx: dc, dz: dr }); },
    cheer: function (i) { game3Dslots[i].b.todo.push({ cheer: true }); },
  };
  function tick(s, dt, t) {
    const b = s.b; let m = b.todo[0], ox = 0, oz = 0, moving = 0, push = false;
    if (m && m.cheer) { b.todo.shift(); b.joy = 1; b.want = 0; s.confetti(b.x, 1, b.z); }
    else if (m && m.bump) { b.want = Math.atan2(m.dx, m.dz); m.t = (m.t || 0) + dt * 6; const k = Math.sin(Math.min(1, m.t) * Math.PI) * 0.12; ox = m.dx * k; oz = m.dz * k; push = true; if (m.t >= 1) b.todo.shift(); }
    else if (m) {
      b.want = Math.atan2(m.dx, m.dz); moving = 1; push = !!m.box; const left = Math.abs(m.x - b.x) + Math.abs(m.z - b.z), d = Math.min(left, dt * (SPEED + (b.todo.length - 1) * 3));
      b.x += m.dx * d; b.z += m.dz * d;
      if (m.box) { m.box.position.x = b.x + m.dx * 1; m.box.position.z = b.z + m.dz * 1; if (Math.random() < 0.4) s.puff(1, b.x + m.dx * 0.7, 0.08, b.z + m.dz * 0.7, { color: '#E8D5B0', up: 0.8, spread: 1 }); }
      if (left - d < 1e-3) {
        b.x = m.x; b.z = m.z; b.todo.shift();
        if (m.box) { const was = m.box.b.visible; m.box.b.visible = m.on; m.box.a.visible = !m.on; if (m.on && !was) { s.puff(14, m.box.position.x, 0.8, m.box.position.z, { color: ['#FFCA28', '#FFFFFF'], up: 3 }); const q = m.box; s.tween(0.3, function (k) { q.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.16); }); } }
      }
    }
    b.walk += (moving - b.walk) * Math.min(1, dt * 18); let turn = b.want - b.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); b.yaw += turn * Math.min(1, dt * 18);
    b.hero.g.position.set(b.x + ox, 0, b.z + oz); b.hero.g.rotation.y = b.yaw; b.hero.pose(t + s.i, b.walk, push, !!b.joy); b.shade.position.x = b.x; b.shade.position.z = b.z;
    b.goals.forEach(function (g, n) { g.scale.setScalar(1 + Math.sin(t * 3 + n) * 0.04); });
  }
  await K.start({
    max: 2, sky: '#BFE3F2', api: view, tick: tick, demoSteps: 40,
    make: function (s) {
      const b = s.b = { s: s, board: new T.Group(), hero: K.kid(K.PLAYER[s.i]), shade: K.shadow(0.6), todo: [], goals: [] };
      b.hero.g.scale.setScalar(0.98); s.root.add(b.board, b.hero.g, b.shade);
    },
    demo: function (s) {
      const l = parseLevel(LEVELS[1]); build(s.b, { pos: 13, boxes: l.boxes }, l.walls, l.goals); s.b.want = Math.PI / 2;
    },
    reset: function (s) { s.b.st = null; },
    swipe: function (s, dr, dc) { handleMove(s.i, dr < 0 ? 'up' : dr > 0 ? 'down' : dc < 0 ? 'left' : 'right'); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
