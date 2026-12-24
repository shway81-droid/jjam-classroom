/* games/dots-and-boxes/view3d.js — 도트 앤 박스를 울타리와 집으로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, p = await K.props(), U = 1.6, N = 5, COLORS = ['#29B6F6', '#EF5350', '#66BB6A', '#FFA726'], DARK = ['#0277BD', '#B71C1C', '#2E7D32', '#E65100'];
  const at = function (i) { return (i - 2) * U; }, L = U - 0.22;
  const fence = COLORS.map(function (c, i) {
    const list = [K.box(DARK[i], 0, 0.2, 0, L, 0.09, 0.07), K.box(DARK[i], 0, 0.42, 0, L, 0.09, 0.07)];
    for (let k = 0; k < 5; k++) { const x = (k - 2) * L / 5; list.push(K.box(c, x, 0.29, 0.03, 0.17, 0.54, 0.07), K.tint(new T.ConeGeometry(0.12, 0.13, 4).rotateY(Math.PI / 4).scale(1, 1, 0.45).translate(x, 0.62, 0.03), c)); }
    return K.merge(list);
  });
  // 양쪽 밝기가 다른 박공지붕 (위에서 봐도 집으로 보이게)
  const roof = function (c, d) { return K.merge([-1, 1].map(function (side) { return K.tint(new T.BoxGeometry(0.66, 0.08, 0.92).rotateZ(-side * 0.72).translate(side * 0.235, 0.82, 0), side < 0 ? c : d); }).concat([K.tint(new T.CylinderGeometry(0.48, 0.48, 0.68, 3).rotateX(Math.PI / 2).scale(0.98, 0.72, 1).translate(0, 0.76, 0), '#FFF8E7'), K.box('#FFFFFF', 0, 1.05, 0, 0.1, 0.07, 0.94)])); };
  const house = COLORS.map(function (c, i) {
    return K.merge([K.rbox('#FFF8E7', 0, 0.32, 0, 0.82, 0.62, 0.7, 0.04), roof(c, DARK[i]), K.box(DARK[i], 0, 0.21, 0.36, 0.22, 0.4, 0.04), K.box('#81D4FA', -0.26, 0.38, 0.36, 0.16, 0.17, 0.03), K.box('#81D4FA', 0.26, 0.38, 0.36, 0.16, 0.17, 0.03), K.box('#B07B52', -0.27, 1.02, -0.2, 0.13, 0.34, 0.13)]);
  });
  let b = null;
  const api = {
    reset: function (n) { b.s.tweens = []; b.s.root.remove(b.built); b.built = new T.Group(); b.s.root.add(b.built); b.n = n; b.turn = 0; b.used = {}; },
    line: function (dir, r, c, who) {
      const m = K.mesh(fence[who]), x = dir === 'h' ? at(c) + U / 2 : at(c), z = dir === 'h' ? at(r) : at(r) + U / 2; b.used[dir + r + c] = 1; if (dir === 'v') m.rotation.y = Math.PI / 2;
      m.position.set(x, 0, z); m.scale.y = 0.01; b.built.add(m); b.s.puff(8, x, 0.1, z, { up: 1.6, spread: 2.2, color: ['#D7B98E', '#FFFFFF'], life: 0.45 });
      b.s.tween(0.26, function (k) { m.scale.y = Math.max(0.01, K.ease(k) * (1 + Math.sin(k * Math.PI) * 0.45)); });
    },
    house: function (r, c, who) {
      const m = K.mesh(house[who]), x = at(c) + U / 2, z = at(r) + U / 2; m.position.set(x, 0, z); m.scale.setScalar(0.01); b.built.add(m);
      b.s.tween(0.45, function (k) { m.scale.setScalar(Math.max(0.01, 1.12 * K.ease(k) * (1 + Math.sin(k * Math.PI) * 0.35))); m.rotation.y = (1 - K.ease(k)) * 3; }, function () { b.s.puff(16, x, 1, z, { up: 3, spread: 3, color: [COLORS[who], '#FFFFFF', '#FFCA28'], life: 0.7 }); }, 0.16); b.joy[who] = 1.3;
    },
    turn: function (who) { b.turn = who; },
  };
  // 누른 곳에서 가장 가까운, 아직 비어 있는 선. 이미 세운 울타리를 누르면 아무 일도 없음
  function pick(s, x, y) {
    const q = s.hit(x, y, 'y', 0.12), u = q.x / U + 2, v = q.z / U + 2; let best = null, far = 0.42;
    const see = function (d, dir, r, c) { if (d < far) { far = d; best = [dir, r, c]; } };
    for (let r = 0; r < N; r++) for (let c = 0; c < N - 1; c++) { see(Math.abs(v - r) + Math.max(0, Math.abs(u - c - 0.5) - 0.36), 'h', r, c); see(Math.abs(u - r) + Math.max(0, Math.abs(v - c - 0.5) - 0.36), 'v', c, r); }
    return best && !b.used[best.join('')] ? best : null;
  }
  function tick(s, dt, t) {
    b.kids.forEach(function (k, i) { k.g.visible = i < b.n && s.wide > 1.5; b.joy[i] = Math.max(0, b.joy[i] - dt); k.pose(t, 0, false, b.joy[i] > 0); if (i === b.turn && !b.joy[i]) k.g.position.y = Math.abs(Math.sin(t * 5)) * 0.25; else k.g.position.y = 0; });
    b.rings.forEach(function (m, i) { m.visible = b.kids[i].g.visible && i === b.turn; });
  }
  await K.start({
    single: '.board-wrapper', sky: '#A9DB8E', ground: '#7FA46A', api: api, tick: tick, demoSteps: 90, demoPad: 14,
    texts: { '.intro-text': '울타리를 세워 땅을 둘러막아요!', '.intro-subtext': '마지막 네 번째 울타리를 세운 사람이 그 땅에 집을 지어요. 집을 지으면 한 번 더!' },
    make: function (s) {
      const list = [K.box('#A9DB8E', 0, -0.2, 0, 90, 0.1, 90), K.rbox('#93CC76', 0, -0.09, 0, U * 4 + 0.9, 0.16, U * 4 + 0.9, 0.05)];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) list.push(K.box((r + c) % 2 ? '#B9E59F' : '#AEDD92', at(c) + U / 2, -0.005, at(r) + U / 2, U, 0.03, U));
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) list.push(K.cyl('#8D6E63', at(c), 0.32, at(r), 0.1, 0.12, 0.66, 12), K.ball('#FFF3D6', at(c), 0.68, at(r), 0.13));
      for (let r = 0; r < N; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 3; k++) { const d = at(c) + U / 2 + (k - 1) * 0.4; list.push(K.box('#F1E2B8', d, 0.018, at(r), 0.24, 0.02, 0.13), K.box('#F1E2B8', at(r), 0.018, d, 0.13, 0.02, 0.24)); }
      s.root.add(K.mesh(list), K.plant(p, [['tree_single_A', -7.6, 0, -3.8, 1.2], ['tree_single_B', 7.7, 0, -3.9, 1.3], ['tree_single_B', -9.4, 0, 0.4, 1.3], ['tree_single_A', 9.5, 0, 0.2, 1.3], ['tree_single_A', -3, 0, -5.8, 1.1], ['tree_single_B', 2.6, 0, -5.9, 1.1]]));
      b = s.b = { s: s, built: new T.Group(), used: {}, n: 2, turn: 0, kids: [], rings: [], joy: [0, 0, 0, 0] }; s.root.add(b.built);
      [[-4.75, -1.9], [4.75, -1.9], [-4.6, 0.9], [4.6, 0.9]].forEach(function (q, i) { const k = K.kid(COLORS[i]), ring = K.mesh(K.torus('#FFCA28', q[0], 0.05, q[1], 0.5, 0.08)); k.g.scale.setScalar(1.3); k.g.position.set(q[0], 0, q[1]); s.root.add(k.g, ring); b.kids.push(k); b.rings.push(ring); });
      s.fit([-3.5, 0, -3.4], [3.5, 0.7, 3.5], 47);
    },
    demo: function () { api.reset(2); [['h', 1, 1, 0], ['h', 2, 1, 1], ['v', 1, 1, 0], ['v', 1, 2, 0], ['h', 2, 2, 1], ['h', 3, 2, 1], ['v', 2, 2, 0], ['v', 2, 3, 1], ['h', 1, 2, 0], ['v', 0, 3, 1]].forEach(function (q) { api.line.apply(null, q); }); api.house(1, 1, 0); api.house(2, 2, 1); b.joy = [0, 0, 0, 0]; b.s.fit([-5.9, 0, -2.5], [5.9, 0.7, 2.9], 46); },
    reset: function () { api.reset(2); b.s.fit([-3.5, 0, -3.4], [3.5, 0.7, 3.5], 47); },
    tap: function (s, x, y) { const q = pick(s, x, y); if (q) document.querySelector('.line-hit[data-dir="' + q[0] + '"][data-row="' + q[1] + '"][data-col="' + q[2] + '"]').click(); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
