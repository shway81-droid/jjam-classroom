/* games/shape-overlay/view3d.js — 투명한 두 유리판을 3D로 보여 주고, 답이 정해진 뒤에 포갠다 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, X = 2.35, INK = '#4A3A78';
  let b = null;
  const plate = function (mask) {
    const g = new T.Group(), cells = [], frame = [];
    for (let i = 0; i < 9; i++) if (mask & (1 << i)) cells.push(K.rbox('#7E57C2', i % 3 - 1, 1 - Math.floor(i / 3), 0, 0.9, 0.9, 0.1, 0.05));
    g.add(new T.Mesh(new T.BoxGeometry(3, 3, 0.06), K.glass('#BFE3FF', 0.32)));
    if (cells.length) g.add(new T.Mesh(K.merge(cells), new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.86 })));
    [-1.5, 1.5].forEach(function (p) { frame.push(K.box(INK, p, 0, 0, 0.12, 3.12, 0.16), K.box(INK, 0, p, 0, 3.12, 0.12, 0.16)); });
    [-0.5, 0.5].forEach(function (p) { frame.push(K.box('#8E7CC3', p, 0, 0, 0.03, 3, 0.07), K.box('#8E7CC3', 0, p, 0, 3, 0.03, 0.07)); });
    g.add(K.mesh(frame)); return g;
  };
  const put = function (k) {   // 0 떨어져 있음 → 1 포개짐
    b.two.forEach(function (p, i) { const s = i ? 1 : -1; p.position.set(s * X * (1 - k), 1.75, i ? 0.13 + 0.9 * Math.sin(k * Math.PI) : 0); p.rotation.y = -s * 0.3 * (1 - k); });
  };
  const api = {
    show: function (a, c) { b.s.tweens.length = 0; K.clear(b.g); b.two = [plate(a), plate(c)]; b.g.add(b.two[0], b.two[1]); put(0); b.plus.visible = true; b.s.tween(0.3, function (k) { b.g.scale.setScalar(0.85 + 0.15 * K.ease(k)); }); },
    join: function () { b.plus.visible = false; b.s.tween(0.7, function (k) { put(K.ease(k)); }, function () { b.s.puff(16, 0, 1.75, 0.5, { up: 1.5, spread: 5, color: ['#FFFFFF', '#D9CCFF'] }); }); },
  };
  await K.start({
    single: '#msScatter', art: '#introIllust', quiz: true, sky: '#E6DDF7', ground: '#B9AEDB', api: api, demoPad: 34,
    make: function (s) {
      s.root.add(K.mesh(K.rbox('#C9A273', 0, -0.12, 0, 9, 0.24, 3, 0.1)));
      b = { s: s, g: new T.Group(), two: [], plus: K.mesh([K.box('#7E57C2', 0, 1.75, 0, 0.7, 0.18, 0.1), K.box('#7E57C2', 0, 1.75, 0, 0.18, 0.7, 0.1)]) };
      s.root.add(b.g, b.plus); s.fit([-4, 0, -0.4], [4, 3.4, 0.4], 9);
    },
    tick: function () {},
    demo: function () { api.show(11, 274); b.s.tweens.length = 0; put(0.42); b.plus.visible = false; },
    reset: function () { K.clear(b.g); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
