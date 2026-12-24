/* games/reaction-race/view3d.js — 신호 반응을 출발 신호등과 자동차로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, p = await K.props(), COLORS = ['#1E88E5', '#E53935', '#FB8C00', '#8E24AA'], Z = 1.1;
  const DIM = ['#5A2A2A', '#5C4E22', '#24482A'], LIT = ['#FF3B30', '#FFC400', '#2BEA5A'], SKY = new T.Color('#BFE6F7'), GO = new T.Color('#C6F8B4');
  // 앞쪽(-z)으로 달리는 자동차. 뒷모습이 보임
  const car = function (c) {
    const list = [K.rbox(c, 0, 0.5, 0, 1.5, 0.46, 2.5, 0.12), K.rbox('#263238', 0, 0.88, -0.1, 1.16, 0.36, 1.15, 0.1), K.rbox(c, 0, 1.02, 0.98, 1.6, 0.09, 0.4, 0.04), K.box(c, -0.55, 0.86, 1, 0.08, 0.3, 0.2), K.box(c, 0.55, 0.86, 1, 0.08, 0.3, 0.2),
      K.ball('#FFFFFF', 0, 1.28, -0.05, 0.34), K.box(c, 0, 1.3, -0.05, 0.14, 0.66, 0.66), K.box('#FF8A80', -0.5, 0.56, 1.27, 0.26, 0.14, 0.05), K.box('#FF8A80', 0.5, 0.56, 1.27, 0.26, 0.14, 0.05), K.box('#FFFFFF', 0, 0.42, 1.27, 0.42, 0.16, 0.05)];
    [-0.78, 0.78].forEach(function (x) { [-0.8, 0.82].forEach(function (z) { list.push(K.tint(new T.CylinderGeometry(0.33, 0.33, 0.28, 18).rotateZ(Math.PI / 2).translate(x, 0.33, z), '#22272B'), K.tint(new T.CylinderGeometry(0.15, 0.15, 0.3, 12).rotateZ(Math.PI / 2).translate(x, 0.33, z), '#CFD8DC')); }); });
    return K.mesh(list);
  };
  const each = function (f) { game3Dslots.forEach(f); };
  const wins = function (i) { const el = document.querySelectorAll('.zones-wrap .zone-label')[i]; if (el && scores[i]) el.dataset.win = ' ⭐' + scores[i]; };
  const lamp = function (b, n) { b.lamps.forEach(function (m, i) { m.material.color.set(i === n ? LIT[i] : DIM[i]); m.scale.setScalar(i === n ? 1.12 : 1); }); b.halo.visible = n >= 0; if (n >= 0) { b.halo.position.x = b.lamps[n].position.x; b.halo.material.color.set(LIT[n]); } };
  const park = function (b) { b.run = 0; b.out = false; b.car.visible = true; b.car.position.set(0, 0, Z); b.car.rotation.set(0, 0, 0); b.car.scale.setScalar(1); };
  const api = {
    // 새 라운드: 차가 뒤에서 들어와 서고, 빨간불
    ready: function () { each(function (s) { const b = s.b, away = b.run || b.out; s.tweens = []; park(b); b.arm.rotation.z = 0; s.scene.background.copy(SKY); lamp(b, 0); if (away || !b.seen) s.tween(0.5, function (k) { b.car.position.z = Z + (1 - K.ease(k)) * 5; }); b.seen = true; }); },
    go: function () { each(function (s) { const b = s.b; lamp(b, 2); s.scene.background.copy(GO); s.tween(0.18, function (k) { b.arm.rotation.z = k * 1.45; }); }); },
    win: function (i) {
      const s = game3Dslots[i], b = s.b; wins(i); b.run = 1; s.puff(20, 0, 0.3, Z + 1.3, { up: 1.6, spread: 3, v: [0, 0, 3], color: ['#ECEFF1', '#CFD8DC'], life: 0.8 });
      s.tween(1.5, function (k) { b.car.position.z = Z - 46 * k * k * (0.35 + 0.65 * k); b.car.rotation.x = k < 0.3 ? 0.13 * Math.sin(k / 0.3 * Math.PI) : 0; }, function () { b.car.visible = false; }); s.confetti(0, 3.2, 0);
    },
    // 너무 일찍 눌러 실격: 차가 빙글 돌고 연기가 남
    out: function (i) { const s = game3Dslots[i], b = s.b; b.out = true; s.say('실격!'); s.tween(0.7, function (k) { const e = K.ease(k); b.car.rotation.y = e * (Math.PI * 2 + 0.75); b.car.position.set(e * 0.25, 0, Z - Math.sin(k * Math.PI) * 0.5); }); },
    none: function () { each(function (s) { lamp(s.b, -1); s.scene.background.copy(SKY); }); },
  };
  function tick(s, dt, t) {
    const b = s.b, thin = s.wide < 0.4; if (b.thin !== thin) { b.thin = thin; s.fit([-2.35, 0, -2.4], [2.35, 3.95, 2.2], thin ? 30 : 13); }   // 좁고 긴 칸은 더 위에서 내려다봄
    if (!b.run && !b.out) b.car.position.y = Math.abs(Math.sin(t * 22 + s.i)) * 0.018;
    if (b.out) { b.smoke -= dt; if (b.smoke < 0) { b.smoke = 0.12; s.puff(2, b.car.position.x, 1.1, b.car.position.z - 0.6, { up: 1.6, spread: 0.7, g: -1, color: ['#78909C', '#B0BEC5'], life: 0.9 }); } }
    b.halo.material.opacity = 0.3 + Math.sin(t * 9) * 0.08;
  }
  await K.start({
    max: 4, sky: '#BFE6F7', api: api, tick: tick, demoSteps: 6, demoPad: 10,
    texts: { '.intro-text': '초록 불이 켜지면 바로 출발!', '.intro-subtext': '초록 불 전에 누르면 실격 · 5라운드 승부' },
    make: function (s) {
      const land = [K.box('#9BD67F', 0, -0.1, -26, 90, 0.1, 110), K.box('#78848C', 0, -0.04, -26, 4.2, 0.1, 110), K.box('#FFFFFF', -2.02, 0.012, -26, 0.12, 0.02, 110), K.box('#FFFFFF', 2.02, 0.012, -26, 0.12, 0.02, 110)];
      for (let i = 0; i < 16; i++) land.push(K.box('#FFFFFF', 0, 0.015, -3.4 - i * 2.6, 0.14, 0.02, 1.2));
      for (let i = 0; i < 20; i++) land.push(K.box(i % 2 ? '#FFFFFF' : '#2B3338', (i % 10 - 4.5) * 0.4, 0.016, -0.95 - Math.floor(i / 10) * 0.3 + (0), 0.4, 0.02, 0.3), K.box((i + Math.floor(i / 10)) % 2 ? '#2B3338' : '#FFFFFF', (i % 10 - 4.5) * 0.4, 0.02, -0.95 - Math.floor(i / 10) * 0.3, 0.4, 0.02, 0.3));
      land.push(K.cyl('#546E7A', -2.35, 1.95, -2.6, 0.1, 0.12, 3.9), K.cyl('#546E7A', 2.35, 1.95, -2.6, 0.1, 0.12, 3.9), K.rbox('#263238', 0, 3.35, -2.6, 3.9, 1.25, 0.4, 0.16), K.box('#546E7A', 0, 3.35, -2.62, 4.8, 0.16, 0.12));
      land.push(K.ball('#8FCB74', -13, -1, -46, 15, 6, 6), K.ball('#7DBD66', 14, -1, -48, 17, 7.5, 6), K.cyl('#546E7A', -2.3, 0.5, -1.7, 0.12, 0.14, 1));
      s.root.add(K.mesh(land), K.plant(p, [['tree_single_A', -3.7, 0, -4.5, 1.5], ['tree_single_B', 3.9, 0, -5.5, 1.7], ['tree_single_B', -4.4, 0, -11, 1.9], ['tree_single_A', 4.6, 0, -13, 1.9], ['tree_single_A', -5.6, 0, -20, 2.2], ['tree_single_B', 5.8, 0, -22, 2.3], ['tree_single_B', -7.5, 0, -7, 1.8], ['tree_single_A', 8, 0, -8, 1.9], ['cloud_big', -6, 11, -34, 1.2], ['cloud_big', 9, 14, -38, 1.3]]));
      const b = s.b = { lamps: [], car: new T.Group(), arm: new T.Group(), run: 0, out: false, smoke: 0 };
      [-1.2, 0, 1.2].forEach(function (x, i) { const m = new T.Mesh(new T.SphereGeometry(0.46, 24, 16), new T.MeshBasicMaterial({ color: DIM[i] })); m.position.set(x, 3.35, -2.35); m.scale.z = 0.4; b.lamps.push(m); s.root.add(m); });
      b.halo = new T.Mesh(new T.CircleGeometry(0.78, 30), new T.MeshBasicMaterial({ transparent: true, opacity: 0.35, depthWrite: false })); b.halo.position.set(0, 3.35, -2.15); s.root.add(b.halo);
      const bar = []; for (let i = 0; i < 9; i++) bar.push(K.box(i % 2 ? '#FFFFFF' : '#E53935', 0.25 + i * 0.5, 0, 0, 0.5, 0.17, 0.1)); b.arm.add(K.mesh(bar)); b.arm.position.set(-2.3, 0.95, -1.7);
      const sh = K.shadow(1); sh.scale.set(2, 1, 3); b.car.add(car(COLORS[s.i]), sh); s.root.add(b.car, b.arm); park(b); lamp(b, 0);    },
    demo: function (s) { s.fit([-2.35, -0.5, -2.4], [2.35, 4.9, 2.2], 13); lamp(s.b, 2); s.b.arm.rotation.z = 1.4; s.scene.background.copy(GO); },
    reset: function (s) { s.b.thin = null; lamp(s.b, 0); s.b.arm.rotation.z = 0; s.scene.background.copy(SKY); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
