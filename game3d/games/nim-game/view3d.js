/* games/nim-game/view3d.js — 돌 가져가기를 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, p = await K.props(), N = 15;
  // 첫째 돌(마지막에 남는 돌)은 빨간 돌: 가져가는 사람이 져요
  const stone = function (c, d) { return K.merge([K.ball(c, 0, 0.3, 0, 0.5, 0.32, 0.44), K.ball(d, -0.14, 0.47, 0.08, 0.2, 0.12, 0.16)]); };
  const looks = [stone('#90A4AE', '#B7C6CE'), stone('#A1887F', '#C4ADA5'), stone('#78909C', '#A3B6BF')], red = stone('#EF5350', '#FF9A97');
  let b = null;
  const home = function (i) { return [(i % 5 - 2) * 1.22 + (Math.floor(i / 5) % 2 ? 0.18 : -0.1), (Math.floor(i / 5) - 1) * 1.08]; };
  const api = {
    reset: function () { b.got = [0, 0]; b.turn = 0; b.stones.forEach(function (m, i) { const q = home(i); m.position.set(q[0], 0, q[1]); m.scale.setScalar(1); m.rotation.set(0, i * 1.3, 0); m.taken = false; b.s.tween(0.4, function (k) { m.position.y = (1 - K.ease(k)) * 5; }, function () { b.s.puff(3, q[0], 0.05, q[1] + 0.3, { up: 0.8, spread: 1.5, color: '#E9DDBF' }); }, i * 0.03); m.position.y = 5; }); },
    // 오른쪽 끝(큰 번호)부터 n개를 가져간 사람 쪽으로 옮김
    take: function (who, n) {
      b.stones.filter(function (m) { return !m.taken; }).slice(-n).reverse().forEach(function (m, k) {
        m.taken = true; const c = b.got[who]++, side = who ? 1 : -1, x1 = side * (4.75 + (c % 3) * 0.86), z1 = 1.25 - Math.floor(c / 3) * 0.78, x0 = m.position.x, z0 = m.position.z, r0 = m.rotation.y;
        b.s.tween(0.42, function (q) { const e = K.ease(q); m.position.set(x0 + (x1 - x0) * e, Math.sin(q * Math.PI) * 2.2, z0 + (z1 - z0) * e); m.scale.setScalar(1 - 0.22 * e); m.rotation.y = r0 + e * 4 * side; }, function () { b.s.puff(5, x1, 0.1, z1 + 0.3, { up: 1, spread: 2, color: '#FFFFFF' }); }, k * 0.1);
      });
    },
    turn: function (who) { b.turn = who; },
  };
  function tick(s, dt, t) {
    const left = b.stones.filter(function (m) { return !m.taken; });
    if (left.length <= 3) left.forEach(function (m, i) { m.rotation.z = Math.sin(t * 18 + i) * 0.05; });
    b.kids.forEach(function (k, i) { const mine = b.turn === i; k.pose(t, 0, false, false); k.g.position.y = 0.12 + (mine ? Math.abs(Math.sin(t * 5)) * 0.22 : 0); b.mats[i].visible = mine; });
  }
  await K.start({
    single: '#stonesArea', sky: '#CDEBF8', api: api, tick: tick, demoSteps: 90, demoPad: 20,
    make: function (s) {
      const land = [K.cyl('#A8DD8C', 0, -0.3, 0, 9.4, 9.8, 0.5, 70), K.cyl('#EAD9AE', 0, -0.04, 0, 3.75, 3.85, 0.08, 60)];
      [-1, 1].forEach(function (d, i) { land.push(K.rbox(['#B3E5FC', '#FFCDD2'][i], d * 5.62, -0.02, 0.45, 2.9, 0.1, 2.9, 0.04)); });
      s.root.add(K.mesh(land), K.plant(p, [['tree_single_A', -3.6, 0, -3.1, 1.1], ['tree_single_B', 3.7, 0, -3.2, 1.2], ['tree_single_B', -8, 0, -2.6, 1.2], ['tree_single_A', 8, 0, -2.6, 1.2]]));
      b = { s: s, turn: 0, got: [0, 0], stones: [], kids: [], mats: [] };
      for (let i = 0; i < N; i++) { const m = K.mesh(i ? looks[i % 3] : red); s.root.add(m); b.stones.push(m); }
      [-1, 1].forEach(function (d, i) { const k = K.kid(K.PLAYER[i]), ring = K.mesh([K.torus('#FFCA28', d * 5.62, 0.06, -1.9, 0.62, 0.09)]); k.g.scale.setScalar(1.5); k.g.position.set(d * 5.62, 0, -1.9); k.g.rotation.y = -d * 0.35; s.root.add(k.g, ring); b.kids.push(k); b.mats.push(ring); });
      s.fit([-7.1, 0, -2.2], [7.1, 1, 2], 40);
    },
    demo: function () { api.reset(); b.s.step(0.05); api.take(0, 3); api.take(1, 2); },
    reset: function () { b.got = [0, 0]; },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
