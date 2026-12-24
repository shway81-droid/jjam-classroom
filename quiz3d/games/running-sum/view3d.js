/* games/running-sum/view3d.js — 기차가 수를 싣고 두 산 사이를 지나간다 (규칙과 시간은 game.js)
   수레는 하나씩만 보이고, 모든 수레를 한꺼번에 보여 주는 것은 답이 정해진 뒤다 */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, GAP = 6.6, COLOR = ['#EF5350', '#42A5F5', '#FFB300', '#66BB6A', '#AB47BC'];
  let b = null;
  const wheels = function (xs) { return xs.map(function (x) { return K.cyl('#37474F', 0, 0, 0, 0.3, 0.3, 0.16, 20).rotateX(Math.PI / 2).translate(x, 0.3, 0.72); }); };
  const engineGeo = K.merge([K.rbox('#D84315', 0, 0.45, 0, 3.2, 0.3, 1.4, 0.08), K.cyl('#37474F', 0, 0, 0, 0.62, 0.62, 2, 28).rotateZ(Math.PI / 2).translate(0.55, 1.32, 0), K.rbox('#F4511E', -0.95, 0.7, 0, 1.2, 1.7, 1.4, 0.1), K.rbox('#FFD54F', -0.95, 2.4, 0, 1.5, 0.18, 1.6, 0.06),
    K.box('#B3E5FC', -0.95, 1.8, 0.72, 0.7, 0.6, 0.02), K.cyl('#37474F', 1.05, 2.2, 0, 0.26, 0.18, 0.7, 18), K.cyl('#FFD54F', 0, 0, 0, 0.3, 0.3, 0.12, 20).rotateZ(Math.PI / 2).translate(1.6, 1.32, 0)].concat(wheels([-1, 0, 1])));
  const wagon = function (n, i) {
    const g = new T.Group(), c = COLOR[i % 5], list = [K.rbox('#6D4C41', 0, 0.45, 0, 3.4, 0.22, 1.4, 0.07), K.rbox(c, 0, 0.62, 0, 3.2, 1.75, 1.3, 0.1)].concat(wheels([-1, 1]));
    for (let k = 0; k < n; k++) { const m = Math.min(n, 5), up = k >= 5; list.push(K.ball('#FFF176', (k % 5 - ((up ? n - 5 : m) - 1) / 2) * 0.58, up ? 2.98 : 2.6, 0.1, 0.27)); }   // 실은 공의 개수도 그 수와 같다
    g.add(K.mesh(list)); const t = K.label(String(n), { w: 2.1, h: 1.55, bg: '#FFFDF5', r: 0.24, px: 1.5 }); t.position.set(0, 1.5, 0.68); g.add(t); return g;
  };
  const place = function (x) { b.engine.position.x = x + GAP; b.cars.forEach(function (c, i) { c.position.x = x - i * GAP; }); };
  const load = function (list) { K.clear(b.train); b.engine = K.mesh(engineGeo.clone()); b.cars = list.map(wagon); b.train.add(b.engine); b.cars.forEach(function (c) { b.train.add(c); }); b.list = list; };
  const near = function () { b.hills.visible = true; b.s.fit([-3, 0, -0.8], [3, 4.3, 0.8], 7); };
  const api = {
    // 수레 i 가 (i + 0.5) × sec 에 한가운데 오고, 그때 잠깐 느려져 수를 읽을 수 있다
    run: function (list, sec) {
      b.s.tweens.length = 0; load(list); near(); const n = list.length;
      b.s.tween((n + 0.5) * sec, function (k) { const w = k * (n + 0.5) - 0.5; b.move = true; place(GAP * (w - 0.145 * Math.sin(w * 2 * Math.PI))); }, function () { b.move = false; b.train.visible = false; });
      b.train.visible = true;
    },
    sum: function () {
      const n = b.list.length, gap = 3.7, W = n * gap; b.s.tweens.length = 0; b.move = false; b.hills.visible = false; b.train.visible = true; b.s.fit([-W / 2, 0, -0.8], [W / 2, 4.3, 0.8], 9);
      b.s.tween(0.7, function (k) { const x = -(1 - K.ease(k)) * W * 1.4; b.engine.position.x = x + W / 2 + 1.9; b.cars.forEach(function (c, i) { c.position.x = x + W / 2 - gap / 2 - (n - 1 - i) * gap; }); });
      b.s.say(b.list.join(' + ') + ' = ' + b.list.reduce(function (p, q) { return p + q; }, 0));
    },
  };
  await K.start({
    single: '.rs-track', art: '#introIllust', quiz: true, sky: '#BFE6F7', ground: '#93B08A', api: api, demoPad: 20,
    make: function (s) {
      const rail = [K.box('#8D9B6A', 0, -0.35, 0, 160, 0.2, 60), K.box('#B9A788', 0, -0.16, 0, 160, 0.14, 2.4), K.box('#78909C', 0, -0.03, 0.72, 160, 0.08, 0.12), K.box('#78909C', 0, -0.03, -0.72, 160, 0.08, 0.12)];
      for (let i = 0; i < 70; i++) rail.push(K.box('#7A5A3C', i * 1.1 - 38, -0.08, 0, 0.34, 0.06, 2.1));
      s.root.add(K.mesh(rail)); s.root.add(K.mesh([-26, -13, 1, 14, 27].map(function (x, i) { return K.ball(i % 2 ? '#8CC68A' : '#79B87C', x, -1, -14, 9, 5 + i % 3, 4); })));
      // 양옆의 산과 굴 — 다음 수레를 가린다
      const hill = []; [-1, 1].forEach(function (d) { hill.push(K.box('#6FA85E', d * 24.3, 2.2, 0, 42, 5, 3.4), K.box('#8FC97B', d * 24.3, 4.8, 0, 42.2, 0.5, 3.6), K.box('#8E8E93', d * 3.45, 2.15, 0, 0.5, 4.9, 3.7), K.box('#B0B0B8', d * 3.45, 4.75, 0, 0.8, 0.5, 4)); for (let i = 0; i < 9; i++) hill.push(K.ball('#5B9450', d * (5.6 + i * 3.1), 0.7 + (i * 1.7) % 2.6, 1.7, 0.7, 0.5, 0.15)); });
      b = { s: s, train: new T.Group(), hills: K.mesh(hill), cars: [], list: [] }; s.root.add(b.train, b.hills); near();
    },
    tick: function (s, dt) { b.puff = (b.puff || 0) - dt; if (b.move && b.puff < 0 && Math.abs(b.engine.position.x) < 3) { b.puff = 0.12; s.puff(2, b.engine.position.x + 1.05, 2.7, 0, { g: -2, up: 0.8, spread: 0.6, life: 0.7 }); } },
    demo: function () { load([3, 5]); b.hills.visible = false; b.engine.position.x = 3.7; b.cars[0].position.x = 0; b.cars[1].position.x = -3.7; b.s.fit([-5.4, 0, -0.8], [5.4, 3.2, 0.8], 12); },
    reset: function () { K.clear(b.train); b.cars = []; near(); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
