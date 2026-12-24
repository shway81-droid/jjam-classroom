/* games/dice-sum/view3d.js — 주사위 합을 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, UP = new T.Vector3(0, 1, 0), H = 0.8;
  const NORMAL = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0] };
  const a = 0.42, PIP = { 1: [[0, 0]], 2: [[-a, -a], [a, a]], 3: [[-a, -a], [0, 0], [a, a]], 4: [[-a, -a], [a, -a], [-a, a], [a, a]], 5: [[-a, -a], [a, -a], [0, 0], [-a, a], [a, a]], 6: [[-a, -a], [a, -a], [-a, 0], [a, 0], [-a, a], [a, a]] };
  const turn = function (from, to) { return new T.Quaternion().setFromUnitVectors(from, to); }, vec = function (n) { return new T.Vector3().fromArray(NORMAL[n]); };
  const dieGeo = (function () {
    const list = [K.rbox('#FFFFFF', 0, 0, 0, H * 2, H * 2, H * 2, 0.17)];
    for (let n = 1; n <= 6; n++) PIP[n].forEach(function (p) { list.push(K.cyl(n === 1 ? '#E53935' : '#263238', p[0], H, p[1], n === 1 ? 0.24 : 0.16, n === 1 ? 0.24 : 0.16, 0.03, 22).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(turn(UP, vec(n))))); });
    return K.merge(list);
  })();
  let b = null;
  const spin = new T.Quaternion();
  const roll = function (d, n, wait, sec) {
    const x0 = -8, z0 = -2.5, x1 = d.x, yaw = (Math.random() - 0.5) * 0.5, axis = new T.Vector3(Math.random() * 0.5, Math.random() * 0.4, -1).normalize();
    const end = new T.Quaternion().setFromAxisAngle(UP, yaw).multiply(turn(vec(n), UP)); d.m.visible = false; if (d.tw) d.tw.off = true;
    d.tw = b.s.tween(sec, function (k) {
      d.m.visible = true; const e = 1 - Math.pow(1 - k, 2), y = Math.abs(Math.cos(k * Math.PI * 2.5)) * Math.pow(1 - k, 1.3) * 3;
      d.m.position.set(x0 + (x1 - x0) * e, H + y, z0 * (1 - e)); spin.setFromAxisAngle(axis, Math.pow(1 - k, 1.4) * 13); d.m.quaternion.copy(end).premultiply(spin);
    }, function () { b.s.puff(6, x1, 0.1, 0.8, { up: 1, spread: 2.5, color: '#D7F0D0' }); }, wait);
  };
  const api = {
    roll: function (p, q) { b.v = [p, q]; roll(b.dice[0], p, 0, 0.75); roll(b.dice[1], q, 0.1, 0.75); b.plus.visible = false; b.s.tween(0.2, function (k) { b.plus.visible = true; b.plus.scale.setScalar(k); }, null, 0.8); },
    done: function () { b.s.say(b.v[0] + ' + ' + b.v[1] + ' = ' + (b.v[0] + b.v[1])); b.dice.forEach(function (d, i) { b.s.tween(0.45, function (k) { d.m.position.y = H + Math.sin(k * Math.PI) * 0.9; }, null, i * 0.12); }); },
  };
  await K.start({
    single: '#flagDisplay', art: '#introFlagRow', quiz: true, sky: '#CBE9F6', api: api, demoSteps: 90, demoPad: 40,
    make: function (s) {
      s.root.add(K.mesh([K.cyl('#4CAF7A', 0, -0.2, 0, 4.6, 4.6, 0.4, 64), K.torus('#B87434', 0, 0.02, 0, 4.7, 0.26), K.torus('#D99A5B', 0, 0.2, 0, 4.7, 0.12)]));
      b = { s: s, v: [1, 1], dice: [-1.7, 1.7].map(function (x) { const m = K.mesh(dieGeo); s.root.add(m); return { m: m, x: x }; }), plus: K.mesh([K.box('#FFF59D', 0, 0.04, 0, 0.9, 0.06, 0.24), K.box('#FFF59D', 0, 0.04, 0, 0.24, 0.06, 0.9)]) };
      s.root.add(b.plus); s.fit([-4, 0, -2], [4, 1.7, 2.2], 62);
    },
    tick: function () {},
    demo: function () { api.roll(5, 3); },
    reset: function () { b.dice.forEach(function (d) { d.m.visible = false; }); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
