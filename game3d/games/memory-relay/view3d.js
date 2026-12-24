/* games/memory-relay/view3d.js — 기억 이어가기를 색 버섯으로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, p = await K.props(), KEYS = ['red', 'blue', 'green', 'yellow'], CAP = ['#EF5350', '#42A5F5', '#66BB6A', '#FFE23D'], TOP = 1.32;
  const stem = K.merge([K.cyl('#FFF3DC', 0, 0.42, 0, 0.36, 0.48, 0.86, 22), K.ball('#2B2118', -0.14, 0.5, 0.38, 0.05, 0.08, 0.04), K.ball('#2B2118', 0.14, 0.5, 0.38, 0.05, 0.08, 0.04), K.ball('#F2A07B', 0, 0.36, 0.43, 0.07, 0.035, 0.03)]);
  const cap = new T.SphereGeometry(1.02, 34, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1), under = new T.CircleGeometry(1.01, 34).rotateX(Math.PI / 2);
  const dots = K.merge([[0, 0.72, 0, 0.2], [0.6, 0.53, 0.2, 0.15], [-0.55, 0.52, 0.35, 0.16], [0.1, 0.5, 0.7, 0.14], [-0.3, 0.55, -0.6, 0.15], [0.45, 0.54, -0.5, 0.14]].map(function (q) { return K.ball('#FFFFFF', q[0], q[1], q[2], q[3], 0.05, q[3]); }));
  let b = null;
  function layout(s) {
    const row = s.wide > 1.55; if (b.row === row) return; b.row = row;
    b.spots = row ? [[-3.75, 0], [-1.25, 0], [1.25, 0], [3.75, 0]] : [[-1.25, -1.15], [1.25, -1.15], [-1.25, 1.25], [1.25, 1.25]];
    b.shrooms.forEach(function (m, i) { m.g.position.set(b.spots[i][0], 0, b.spots[i][1]); });
    if (row) s.fit([-4.8, 0, -1], [4.8, 2.35, 2.2], 26); else s.fit([-2.35, 0, -2.2], [2.35, 1.9, 3.5], 36); b.kids.forEach(function (k, i) { seat(i, true); });
  }
  // 차례인 친구는 앞 가운데, 나머지는 뒤에서 기다림
  function seat(i, now) {
    const k = b.kids[i], me = i === b.turn, spot = b.n === 2 ? 0 : (i < b.turn ? i : i - 1) - 1, q = me ? [0, 0, b.row ? 1.9 : 3.1] : b.row ? [spot * 2.5, 0, -1.6] : [spot * 1.9, 0, -3.3];   // 버섯 사이 빈틈에 서서 가려지지 않게
    if (now) { k.x = q[0]; k.y = q[1]; k.z = q[2]; k.move = null; } else hop(k, q);
  }
  const hop = function (k, q) { k.move = { a: [k.x, k.y, k.z], b: q, t: 0 }; };
  const api = {
    reset: function (n) { b.n = n; b.turn = 0; b.sad = 0; b.joy = 0; b.shrooms.forEach(function (m) { m.lit = m.press = 0; }); b.kids.forEach(function (k, i) { seat(i, true); }); },
    turn: function (i) { b.turn = i; b.kids.forEach(function (k, j) { seat(j); }); },
    // show: 순서를 보여 주는 중이면 버섯만 빛나고, 직접 누르면 친구가 버섯에 뛰어오름
    light: function (key, show) {
      const i = KEYS.indexOf(key), m = b.shrooms[i], q = b.spots[i]; m.lit = show ? 0.46 : 0.3; m.press = 1; b.s.puff(show ? 12 : 8, q[0], TOP + 0.2, q[1], { up: 3, spread: 2.6, color: [CAP[i], '#FFFFFF'], life: 0.55 });
      if (!show) hop(b.kids[b.turn], [q[0], TOP - 0.1, q[1]]);
    },
    ok: function () { b.joy = 1.1; }, fail: function () { b.sad = 2.4; }, win: function () { b.joy = 3; b.s.confetti(0, 3, 0.5); },
  };
  function tick(s, dt, t) {
    layout(s); b.joy = Math.max(0, b.joy - dt); b.sad = Math.max(0, b.sad - dt);
    b.shrooms.forEach(function (m, i) {
      m.lit = Math.max(0, m.lit - dt); m.press = Math.max(0, m.press - dt * 3.4); const on = m.lit > 0, q = Math.sin(m.press * Math.PI) * 0.2;
      m.mat.color.set(CAP[i]).multiplyScalar(on ? 1 : 0.68); m.mat.emissive.set(on ? CAP[i] : '#000000').multiplyScalar(on ? 0.75 : 0); m.halo.visible = on; m.g.scale.set((on ? 1.1 : 1) + q * 0.6, (on ? 1.06 : 1) - q, (on ? 1.1 : 1) + q * 0.6); m.g.rotation.z = Math.sin(t * 1.6 + i * 1.9) * 0.025;
    });
    b.kids.forEach(function (k, i) {
      const v = k.move; let air = false;
      if (v) { v.t = Math.min(1, v.t + dt / 0.2); const e = v.t; air = true; k.x = v.a[0] + (v.b[0] - v.a[0]) * e; k.z = v.a[2] + (v.b[2] - v.a[2]) * e; k.y = v.a[1] + (v.b[1] - v.a[1]) * e + Math.sin(e * Math.PI) * 0.8; if (e === 1) { k.y = v.b[1]; k.move = null; } }
      k.k.g.visible = i < b.n; k.k.g.position.set(k.x, k.y, k.z); k.k.pose(t + i, 0, false, air || (b.joy > 0)); k.k.g.rotation.z = b.sad && i === b.turn ? Math.sin(t * 20) * 0.12 * Math.min(1, b.sad) : 0; b.shades[i].visible = i < b.n && k.y < 0.3; b.shades[i].position.set(k.x, 0.02, k.z);
    });
  }
  await K.start({
    single: '#padGrid', sky: '#BFE8C8', ground: '#7FA98A', api: api, tick: tick, demoSteps: 12, demoPad: 14,
    texts: { '.intro-text': '버섯이 빛난 순서를 함께 외워요!', '.intro-rules li:first-child': '버섯이 순서대로 반짝여요' },
    make: function (s) {
      s.root.add(K.mesh([K.box('#9BD67F', 0, -0.1, 0, 90, 0.1, 90), K.cyl('#B4E39A', 0, -0.045, 0.3, 6.2, 6.3, 0.05, 60)]), K.plant(p, [['tree_single_A', -7.4, 0, -4, 1.5], ['tree_single_B', 7.5, 0, -4.2, 1.6], ['tree_single_B', -4.2, 0, -6, 1.5], ['tree_single_A', 4.4, 0, -6.2, 1.5], ['tree_single_B', -10, 0, -1.5, 1.6], ['tree_single_A', 10.2, 0, -1.8, 1.6], ['tree_single_B', 10.8, 0, -6, 1.8], ['tree_single_A', -11, 0, -6, 1.8]]));
      b = s.b = { s: s, n: 2, turn: 0, joy: 0, sad: 0, shrooms: [], kids: [], shades: [], spots: [] };
      CAP.forEach(function (c) { const g = new T.Group(), mat = new T.MeshLambertMaterial({ color: c }), top = new T.Group(); top.position.y = 0.72; top.add(new T.Mesh(cap, mat), new T.Mesh(under, new T.MeshLambertMaterial({ color: '#E8D3B0' })), K.mesh(dots)); const halo = new T.Mesh(new T.CircleGeometry(1.7, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFFDE0', transparent: true, opacity: 0.75, depthWrite: false })); halo.position.y = 0.02; const sh = K.shadow(1.9); g.add(K.mesh(stem), top, halo, sh); s.root.add(g); b.shrooms.push({ g: g, mat: mat, halo: halo, lit: 0, press: 0 }); });
      for (let i = 0; i < 4; i++) { const k = K.kid(K.PLAYER[i]), sh = K.shadow(0.9); k.g.scale.setScalar(1.35); s.root.add(k.g, sh); b.kids.push({ k: k, x: 0, y: 0, z: 0, move: null }); b.shades.push(sh); }
    },
    demo: function (s) { s.wide = 1.7; layout(s); api.reset(2); b.shrooms[1].lit = 9; },
    reset: function () { b.row = null; b.shrooms.forEach(function (m) { m.lit = 0; }); },
    tap: function (s, x, y) { const i = s.nearest(x, y, b.spots.map(function (q) { return [q[0], 0.85, q[1]]; })), q = b.spots[i], c = s.toScreen(q[0], 0.85, q[1]), e = s.toScreen(q[0] + 1.25, 0.85, q[1]); if (Math.hypot(c.x - x, c.y - y) < e.x - c.x) padEls[KEYS[i]].click(); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
