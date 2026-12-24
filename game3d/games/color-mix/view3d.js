/* games/color-mix/view3d.js — 두 친구가 물감을 큰 병에 부어 섞는 모습 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, p = await K.props(), R = 0.98, SIDE = [-1, 1], HAND = 2.05;
  const pail = K.merge([K.tint(new T.CylinderGeometry(0.44, 0.34, 0.62, 26, 1, true), '#ECEFF1'), K.tint(new T.CylinderGeometry(0.4, 0.3, 0.6, 26, 1, true).scale(-1, 1, 1), '#90A4AE'), K.cyl('#B0BEC5', 0, -0.3, 0, 0.34, 0.34, 0.03), K.torus('#B0BEC5', 0, 0.31, 0, 0.44, 0.035)]);
  const plain = function (c) { return new T.MeshBasicMaterial({ color: c || '#FFFFFF' }); };   // 물감 색은 빛에 흔들리지 않게 그대로 보여 줌
  let b = null;
  const rest = function (i) { const c = b.cups[i]; c.g.position.set(SIDE[i] * HAND, 1.2, 0.95); c.g.rotation.z = 0; };
  const level = function (m, y, h) { m.visible = h > 0.01; m.scale.y = Math.max(0.01, h); m.position.y = y + h / 2; };
  const api = {
    reset: function () { b.s.tweens = []; b.state = 'pick'; b.joy = false; b.cups.forEach(function (c, i) { c.hex = null; c.paint.visible = false; c.flow.visible = false; rest(i); }); b.liquid.forEach(function (m) { level(m, 0.1, 0); }); },
    pick: function (i, hex) { const c = b.cups[i]; c.hex = hex; c.paint.material.color.set(hex); c.flow.material.color.set(hex); c.paint.visible = true; b.s.tween(0.25, function (k) { c.g.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.18); }); b.s.puff(6, SIDE[i] * HAND, 1.8, 1, { up: 2, spread: 1.4, color: hex, life: 0.4 }); },
    // 둘 다 고르면 병에 부음
    pour: function () {
      b.state = 'pour'; b.liquid.forEach(function (m, i) { m.material.color.set(b.cups[i].hex); });
      b.cups.forEach(function (c, i) {
        const x0 = SIDE[i] * HAND, x1 = SIDE[i] * 0.86;
        b.s.tween(0.2, function (k) { const e = K.ease(k); c.g.position.set(x0 + (x1 - x0) * e, 1.2 + 1.97 * e, 0.95 - 0.85 * e); c.g.rotation.z = SIDE[i] * e * 1.75; }, function () { c.flow.visible = true; c.paint.visible = false; });
        b.s.tween(0.3, function (k) { level(b.liquid[i], 0.1 + (i ? 0.72 * k : 0), 0.72 * k); }, function () { c.flow.visible = false; b.s.tween(0.3, function (k) { const e = K.ease(k); c.g.position.set(x1 + (x0 - x1) * e, 3.17 - 1.97 * e, 0.1 + 0.85 * e); c.g.rotation.z = SIDE[i] * (1 - e) * 1.75; }); }, 0.2);
      });
    },
    // 섞인 색이 드러남. hex 가 없으면(규칙에 없는 짝) 두 색의 가운데 색
    mix: function (hex, ok) {
      const from = b.cups.map(function (c) { return new T.Color(c.hex); }), to = hex ? new T.Color(hex) : from[0].clone().lerp(from[1], 0.5); b.state = 'mix'; b.joy = ok; b.result = to.getHexString();
      b.s.puff(16, 0, 1.7, 0, { up: 3, spread: 1.6, color: '#' + to.getHexString(), life: 0.7 });
      b.s.tween(0.45, function (k) { b.liquid.forEach(function (m, i) { m.material.color.copy(from[i]).lerp(to, K.ease(k)); }); }, function () { b.state = 'done'; if (ok) b.s.confetti(0, 2.8, 0.4); });
    },
    timeup: function (h1, h2, hex) { api.pick(0, h1); api.pick(1, h2); b.s.tween(0.3, function () {}, function () { api.pour(); b.s.tween(0.5, function () {}, function () { api.mix(hex, false); }); }); },
  };
  function tick(s, dt, t) {
    const stir = b.state === 'mix' ? 1 : 0; b.jar.rotation.z = Math.sin(t * 34) * 0.035 * stir;
    b.kids.forEach(function (k, i) { k.pose(t + i, 0, !b.joy, b.joy); const c = b.cups[i]; if (b.state === 'pick') c.g.position.y = 1.2 + Math.sin(t * 3 + i) * 0.03; c.g.visible = !b.joy || b.state !== 'done'; c.flow.position.x = SIDE[i] * 0.36; });
    if (b.state === 'mix' || b.state === 'done') b.bubbles.forEach(function (m, i) { const q = (t * 0.7 + i / 6) % 1; m.visible = true; m.position.set(Math.cos(i * 2.4) * 0.6, 0.2 + q * 1.25, 0.72 + Math.sin(i) * 0.1); m.scale.setScalar(0.05 + (i % 3) * 0.025); }); else b.bubbles.forEach(function (m) { m.visible = false; });
  }
  await K.start({
    single: '.target-area', sky: '#DDF1FB', ground: '#B9C7CF', api: api, tick: tick, demoSteps: 75, demoPad: 14,
    texts: { '.intro-text': '물감을 하나씩 부어 목표 색을 만들어요!' },
    make: function (s) {
      s.root.add(K.mesh([K.cyl('#F3D9B1', 0, -0.35, 0, 4.4, 4.6, 0.5, 60), K.box('#CBE7B8', 0, -0.7, 0, 90, 0.1, 60), K.cyl('#FFFFFF', 0, 0.0, 0, 1.35, 1.45, 0.14, 40)]), K.plant(p, [['tree_single_A', -6.6, -0.65, -3, 1.6], ['tree_single_B', 6.7, -0.65, -3.2, 1.7], ['tree_single_B', -9.2, -0.65, -2, 1.6], ['tree_single_A', 9.4, -0.65, -2, 1.6]]));
      b = s.b = { s: s, state: 'pick', joy: false, kids: [], cups: [], liquid: [], bubbles: [], jar: new T.Group() }; s.root.add(b.jar);
      for (let i = 0; i < 2; i++) { const m = new T.Mesh(new T.CylinderGeometry(R - 0.07, R - 0.07, 1, 40), plain()); b.jar.add(m); b.liquid.push(m); }
      for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.55 })); b.jar.add(m); b.bubbles.push(m); }
      const wall = new T.Mesh(new T.CylinderGeometry(R, R, 2.1, 44, 1, true), K.glass('#E1F5FE', 0.22)); wall.position.y = 1.13; b.jar.add(wall, K.mesh([K.torus('#90CAF9', 0, 2.18, 0, R + 0.03, 0.055), K.torus('#90CAF9', 0, 0.09, 0, R, 0.05)]));
      const shine = new T.Mesh(new T.PlaneGeometry(0.1, 1.3), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6, depthWrite: false })); shine.position.set(-0.6, 1.25, 0.86); b.jar.add(shine);
      SIDE.forEach(function (d, i) {
        const k = K.kid(K.PLAYER[i]); k.g.scale.setScalar(2.35); k.g.position.set(d * (HAND + 0.5), -0.1, 0); k.g.rotation.y = -d * 0.35; s.root.add(k.g); b.kids.push(k);
        const g = new T.Group(), paint = new T.Mesh(new T.CircleGeometry(0.4, 26).rotateX(-Math.PI / 2), plain()), flow = new T.Mesh(new T.CylinderGeometry(0.09, 0.12, 2.1, 12), plain()); paint.position.y = 0.24; g.add(K.mesh(pail, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), paint); flow.position.set(d * 0.36, 1.85, 0.1); flow.visible = paint.visible = false; s.root.add(g, flow); b.cups.push({ g: g, paint: paint, flow: flow, hex: null }); rest(i);
      });
      s.fit([-3.2, -0.05, 0], [3.2, 3.65, 0.6], 14);
    },
    demo: function () { api.pick(0, '#E53935'); api.pick(1, '#FDD835'); b.liquid.forEach(function (m, i) { m.material.color.set('#FB8C00'); level(m, 0.1 + i * 0.72, 0.72); }); b.state = 'demo'; },
    reset: function () { api.reset(); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
