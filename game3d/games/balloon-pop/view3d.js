/* games/balloon-pop/view3d.js — 풍선 터트리기를 3D로 그림
   풍선의 위치와 누르기는 game.js 의 (보이지 않는) 원래 풍선이 맡고, 여기서는 그 자리에 3D 풍선을 띄움 */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, p = await K.props(), made = {};
  const balloon = function (c) {
    const g = K.ball(c, 0, 0, 0, 0.5, 0.6, 0.5), a = g.attributes.position;   // 아래쪽을 살짝 좁힘
    for (let i = 0; i < a.count; i++) { const y = a.getY(i); if (y < 0) { const f = 1 + y * 0.28; a.setX(i, a.getX(i) * f); a.setZ(i, a.getZ(i) * f); } }
    return made[c] = made[c] || K.merge([g, K.ball('#FFFFFF', -0.19, 0.24, 0.37, 0.07, 0.12, 0.05), K.cone(c, 0, -0.63, 0, 0.1, 0.12, 12), K.cyl('#FFFFFF', 0, -0.98, 0, 0.012, 0.012, 0.62, 6)]);
  };
  const look = function (w) { return Math.round(K.clamp(w * 0.1, 29, 62)); };   // 눈에 보이는 풍선 너비
  const live = new Map();
  const put = function (s, c) { const m = K.mesh(balloon(c)); m.color = c; m.seed = Math.random() * 9; s.root.add(m); return m; };
  const api = {
    size: function (w) { return Math.max(50, look(w)); },   // 누르는 자리는 작은 화면에서도 50px 이상
    add: function (i, el, color) { const s = game3Dslots[i]; live.set(el, { s: s, m: put(s, color), w: look(el.parentElement.clientWidth) }); },
    pop: function (el) {
      const q = live.get(el); if (!q) return; live.delete(el); const m = q.m, k = m.scale.x, o = m.position;
      q.s.puff(20, o.x, o.y, o.z, { color: [m.color, m.color, '#FFFFFF'], up: 2.5 * k, spread: 9 * k, life: 0.55 });
      q.s.tween(0.09, function (f) { m.scale.setScalar(k * (1 + f * 0.35)); }, function () { q.s.root.remove(m); });
    },
  };
  function tick(s, dt, t) {
    live.forEach(function (q, el) {
      if (q.s !== s) return; const m = q.m;
      if (!el.isConnected) { s.root.remove(m); live.delete(el); return; }
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.4, c = s.hit(x, y, 'z', 0), e = s.hit(x + q.w / 2, y, 'z', 0);
      m.position.set(c.x + Math.sin(t * 2 + m.seed) * 0.04, c.y, 0); m.scale.setScalar((e.x - c.x) / 0.5); m.rotation.z = Math.sin(t * 2.4 + m.seed) * 0.1; m.rotation.y = Math.sin(t + m.seed) * 0.3;
    });
    s.clouds.position.x = Math.sin(t * 0.15 + s.i) * 0.8;
  }
  await K.start({
    max: 4, zone: '.game-zones .player-zone', sky: '#8ED4F7', api: api, tick: tick,
    make: function (s) {
      const hills = [K.ball('#8FD07A', -5, -6.4, -5, 7, 3.6, 4), K.ball('#7CC46A', 5, -6.8, -4, 8, 3.8, 4), K.ball('#A4DB8B', 0, -7.3, -2, 9, 3.3, 3)];
      s.root.add(K.mesh(hills)); s.root.add(K.plant(p, [['tree_single_A', -3.4, -3.35, -3.2, 1.1], ['tree_single_B', 3.1, -3.4, -3, 1.3], ['trees_B_medium', 0.8, -3.9, -1.6, 1], ['tree_single_B', -1.7, -3.95, -1.2, 0.8]]));
      s.clouds = K.plant(p, [['cloud_big', -3, 2.6, -8, 0.55], ['cloud_small', 3.2, 3.6, -9, 0.6], ['cloud_big', 1.2, 0.3, -10, 0.4], ['cloud_small', -6, -0.2, -9, 0.45], ['cloud_big', 7, 1.4, -10, 0.5]]); s.clouds.material = new T.MeshLambertMaterial({ color: '#FFFFFF' }); s.root.add(s.clouds);
      s.fit([-0.2, -4.4, 0], [0.2, 4.4, 0], 3);
    },
    demo: function (s) { s.demo = [['#F44336', -3.2, 0.6, 1.5], ['#FFEE58', -0.9, -1, 1.7], ['#4CAF50', 1.4, 1.5, 1.4], ['#9C27B0', 3.6, -0.5, 1.6], ['#29B6F6', -5.2, 2, 1.3], ['#FF9800', 5.6, 1.9, 1.3]].map(function (q) { const m = put(s, q[0]); m.position.set(q[1], q[2], 0); m.scale.setScalar(q[3]); m.rotation.z = q[1] * -0.04; return m; }); },
    reset: function (s) { s.demo.forEach(function (m) { s.root.remove(m); }); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
