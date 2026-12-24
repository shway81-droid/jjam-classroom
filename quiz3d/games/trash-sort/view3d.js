/* games/trash-sort/view3d.js — 쓰레기를 3D로 보여 주고, 답이 정해지면 알맞은 수거함에 던져 넣는다 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, box = K.box, rbox = K.rbox, cyl = K.cyl, ball = K.ball, cone = K.cone, torus = K.torus;
  const BINS = [['종이', '#1565C0'], ['플라스틱', '#388E3C'], ['캔·고철', '#C62828'], ['일반·음식물', '#757575']], AT = function (i) { return (i - 1.5) * 2.5; };
  const lines = function (n, y, w, z0, dz) { return Array.from({ length: n }, function (_, i) { return box('#6B7280', 0, y, z0 + i * dz, w * (i % 3 === 2 ? 0.7 : 1), 0.01, 0.045); }); };
  const tilt = function (list, x) { return list.map(function (g) { return g.rotateX(x); }); };   // 납작한 것은 앞면이 보이게 세움
  const bottle = function (c, cap) { return [cyl(c, 0, 0.55, 0, 0.32, 0.32, 0.9, 24), cone(c, 0, 1.13, 0, 0.32, 0.3, 24), cyl(c, 0, 1.25, 0, 0.11, 0.13, 0.26, 16), cyl(cap, 0, 1.42, 0, 0.14, 0.14, 0.14, 18)]; };
  const can = function (c, d) { return [cyl(c, 0, 0.55, 0, 0.36, 0.36, 0.9, 28), cyl('#CFD8DC', 0, 1.03, 0, 0.3, 0.36, 0.07, 28), cyl('#CFD8DC', 0, 0.07, 0, 0.36, 0.3, 0.07, 28), cyl(d, 0, 0.55, 0, 0.365, 0.365, 0.28, 28), box('#90A4AE', 0, 1.08, 0.08, 0.1, 0.03, 0.22)]; };
  const ITEM = {
    '신문지': function () { return tilt([box('#ECEBE4', 0, 0, 0, 1.3, 0.12, 1.5), box('#22252B', 0, 0.065, -0.56, 1.1, 0.01, 0.2), box('#9AA4B2', -0.28, 0.065, -0.05, 0.5, 0.01, 0.6)].concat(lines(5, 0.065, 0.5, -0.3, 0.13).map(function (g) { return g.translate(0.3, 0, 0); }), lines(3, 0.065, 1.05, 0.4, 0.12)), 0.95); },
    '페트병': function () { return bottle('#A8DDF5', '#1E88E5').concat(cyl('#1E88E5', 0, 0.55, 0, 0.325, 0.325, 0.34, 24)); },
    '음료캔': function () { return can('#E53935', '#FFFFFF'); },
    '바나나껍질': function () { return [0, 1, 2, 3].map(function (i) { return K.merge([ball('#FDD835', 0, 0, 0, 0.17, 0.52, 0.07), ball('#FFF9C4', 0, 0, -0.05, 0.12, 0.42, 0.04)]).rotateX(-1).translate(0, 0.42, 0.42).rotateY(i * Math.PI / 2 + 0.4); }).concat(cyl('#8D6E2F', 0, 0.82, 0, 0.06, 0.1, 0.3, 10)); },
    '박스': function () { return [box('#C99A5B', 0, 0.5, 0, 1.3, 0.9, 1), box('#E8CFA0', 0, 0.96, 0, 0.2, 0.02, 1.01), box('#E8CFA0', 0, 0.82, 0.505, 0.2, 0.28, 0.01), box('#A87B40', 0, 0.955, 0, 1.3, 0.012, 0.03), box('#8D6431', 0.4, 0.3, 0.505, 0.24, 0.2, 0.01)]; },
    '플라스틱컵': function () { return [cyl('#B3E5FC', 0, 0.5, 0, 0.42, 0.3, 0.9, 28), cyl('#E1F5FE', 0, 0.97, 0, 0.45, 0.45, 0.06, 28), cyl('#EF5350', 0.1, 1.25, 0, 0.04, 0.04, 0.6, 10)]; },
    '철캔': function () { return [cyl('#B0BEC5', 0, 0.5, 0, 0.48, 0.48, 0.9, 30), torus('#90A4AE', 0, 0.95, 0, 0.46, 0.04), torus('#90A4AE', 0, 0.62, 0, 0.475, 0.02), torus('#90A4AE', 0, 0.5, 0, 0.475, 0.02), torus('#90A4AE', 0, 0.38, 0, 0.475, 0.02), torus('#90A4AE', 0, 0.06, 0, 0.46, 0.04)]; },
    '달걀껍데기': function () { return [[-0.36, 0.25], [0.38, -0.3]].map(function (p, i) { const z = [ball('#F6D9B8', 0, 0.3, 0, 0.36, 0.32, 0.36), cyl('#FFFFFF', 0, 0.36, 0, 0.35, 0.35, 0.02, 24)]; for (let k = 0; k < 9; k++) z.push(cone('#F6D9B8', Math.cos(k * 0.7) * 0.33, 0.45, Math.sin(k * 0.7) * 0.33, 0.11, 0.22, 4)); return K.merge(z).rotateZ(p[1]).translate(p[0], 0.15, i * 0.1); }); },
    '영수증': function () { return tilt([box('#FFFFFF', 0, 0, 0, 0.8, 0.03, 1.7), box('#22252B', 0, 0.02, -0.66, 0.5, 0.01, 0.12)].concat(lines(7, 0.02, 0.6, -0.42, 0.14), [box('#22252B', 0, 0.02, 0.66, 0.6, 0.01, 0.16)]), 0.95); },
    '기름묻은 피자상자': function () { return [box('#D9B077', 0, 0.15, 0, 1.5, 0.16, 1.5), box('#E8C58F', 0, 0.7, -0.78, 1.5, 1.2, 0.06), cyl('#A9772F', 0.3, 0.235, 0.35, 0.32, 0.32, 0.01, 20), cyl('#A9772F', -0.35, 0.235, -0.2, 0.2, 0.2, 0.01, 16), cyl('#B98A45', -0.1, 0.8, -0.745, 0.25, 0.25, 0.01, 18), ball('#E53935', -0.35, 0.26, 0.4, 0.12, 0.04, 0.12), cyl('#FFCA28', -0.05, 0.25, 0.1, 0.42, 0.42, 0.03, 3)]; },
    '깨진 유리컵': function () { const z = [cyl('#C5EAF2', 0, 0.28, 0, 0.42, 0.36, 0.5, 26)]; for (let k = 0; k < 7; k++) z.push(cone('#C5EAF2', Math.cos(k * 0.9) * 0.34, 0.66, Math.sin(k * 0.9) * 0.34, 0.15, 0.2 + (k * 37 % 5) * 0.09, 3)); return z.concat([cone('#E0F7FA', 0.72, 0.1, 0.2, 0.17, 0.3, 3).rotateZ(-0.1), cone('#E0F7FA', -0.65, 0.08, 0.3, 0.13, 0.24, 3)]); },
    '우유팩': function () { return [box('#FFFFFF', 0, 0.5, 0, 0.72, 0.9, 0.72), cyl('#FFFFFF', 0, 0, 0, 0.42, 0.42, 0.72, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, 0.75, 1).translate(0, 1.08, 0), box('#29B6F6', 0, 0.3, 0.005, 0.73, 0.34, 0.73), box('#ECEFF1', 0, 1.42, 0, 0.72, 0.16, 0.05)]; },
    '과자봉지': function () { return [ball('#FF7043', 0, 0.7, 0, 0.5, 0.62, 0.24), box('#FF7043', 0, 0.7, 0, 0.92, 1.1, 0.12), box('#FFAB91', 0, 1.29, 0, 0.98, 0.12, 0.08), box('#FFAB91', 0, 0.11, 0, 0.98, 0.12, 0.08), ball('#FFE082', 0, 0.72, 0.22, 0.26, 0.2, 0.05), ball('#C98F4E', 0, 0.72, 0.25, 0.16, 0.12, 0.04)]; },
    '스프링노트': function () { const z = [box('#5C6BC0', 0.05, 0, 0, 1.1, 0.14, 1.45), box('#FFFFFF', 0.08, 0.08, -0.35, 0.7, 0.01, 0.3)]; for (let k = 0; k < 9; k++) z.push(torus('#B0BEC5', 0, 0, 0, 0.12, 0.025).rotateX(Math.PI / 2).translate(-0.52, 0, k * 0.16 - 0.64)); return tilt(z, 0.95); },
    '빈 유리병': function () { return [cyl('#4E9F5B', 0, 0.5, 0, 0.3, 0.3, 0.9, 24), cone('#4E9F5B', 0, 1.13, 0, 0.3, 0.42, 24), cyl('#4E9F5B', 0, 1.32, 0, 0.1, 0.12, 0.5, 16), torus('#7CC388', 0, 1.56, 0, 0.1, 0.035), cyl('#FFF8E1', 0, 0.5, 0, 0.305, 0.305, 0.4, 24)]; },
    '페트병뚜껑': function () { const z = [cyl('#1E88E5', 0, 0.3, 0, 0.55, 0.58, 0.42, 32), cyl('#64B5F6', 0, 0.52, 0, 0.44, 0.44, 0.02, 32)]; for (let k = 0; k < 24; k++) z.push(box('#1565C0', 0, 0.3, 0.575, 0.05, 0.36, 0.04).rotateY(k * Math.PI / 12)); return tilt(z, 0.5); },
    '테이크아웃컵': function () { return [cyl('#FFFFFF', 0, 0.55, 0, 0.44, 0.32, 1, 28), cyl('#8D5A34', 0, 0.55, 0, 0.42, 0.36, 0.46, 28), cyl('#4E342E', 0, 1.08, 0, 0.44, 0.47, 0.1, 28), cyl('#4E342E', 0, 1.16, 0, 0.36, 0.42, 0.08, 28)]; },
    '택배 스티로폼': function () { return [rbox('#FFFFFF', 0, 0.02, 0, 1.5, 0.75, 1.1, 0.06), rbox('#F1F5F7', 0, 0.8, 0, 1.6, 0.24, 1.2, 0.06), box('#CFD8DC', 0, 0.78, 0, 1.52, 0.03, 1.12)]; },
    '다 쓴 건전지': function () { return tilt([cyl('#212121', 0, 0.42, 0, 0.3, 0.3, 0.8, 28), cyl('#FFB300', 0, 1.0, 0, 0.3, 0.3, 0.38, 28), cyl('#CFD8DC', 0, 1.22, 0, 0.12, 0.12, 0.1, 18), box('#FFFFFF', 0, 0.45, 0.3, 0.24, 0.06, 0.02), box('#212121', 0, 1.0, 0.3, 0.22, 0.05, 0.02), box('#212121', 0, 1.0, 0.3, 0.05, 0.22, 0.02)], 0.12); },
  };
  const geo = {}; const shape = function (n) { if (!geo[n]) { const g = K.merge(ITEM[n]()), c = new T.Box3().setFromBufferAttribute(g.attributes.position), m = c.getCenter(new T.Vector3()), z = c.getSize(new T.Vector3()), k = 1.5 / Math.max(z.x, z.y, z.z); geo[n] = g.translate(-m.x, -m.y, -m.z).scale(k, k, k); } return geo[n]; };
  const HOME = 2.75; let b = null;
  const api = {
    show: function (item) {
      b.s.tweens.length = 0; b.bins.forEach(function (n) { n.lid.rotation.x = 0; n.g.scale.setScalar(1); }); b.hold.clear(); b.item = K.mesh(shape(item.name)); b.hold.add(b.item); b.hold.position.set(0, HOME, 0.6); b.spin = true; b.hold.rotation.set(0.15, 0, 0);
      b.s.tween(0.35, function (k) { b.hold.scale.setScalar(0.3 + 0.7 * K.ease(k)); });
    },
    toss: function (item) {
      const i = BINS.findIndex(function (n) { return n[0] === item.answer; }), n = b.bins[i], x1 = AT(i), s = b.s; b.spin = false;
      s.tween(0.3, function (k) { n.lid.rotation.x = -1.9 * K.ease(k); });
      s.tween(0.7, function (k) { b.hold.position.set(x1 * K.ease(k), HOME + Math.sin(k * Math.PI) * 0.5 - k * k * 1.7, 0.6 - 0.6 * k); b.hold.rotation.z = k * 5; b.hold.scale.setScalar(1 - k * 0.55); }, function () { b.hold.clear(); s.confetti(x1, 1.9, 0.2); }, 0.2);
      s.tween(0.25, function (k) { n.lid.rotation.x = -1.9 * (1 - k); }, null, 1); s.tween(0.4, function (k) { n.g.scale.set(1 + Math.sin(k * Math.PI) * 0.1, 1 - Math.sin(k * Math.PI) * 0.1, 1); }, null, 0.95);
    },
  };
  await K.start({
    single: '#stage3d', art: '#introIllust', quiz: true, sky: '#D9F0DA', ground: '#9DB89B', api: api, demoSteps: 30, demoPad: 20,
    make: function (s) {
      s.root.add(K.mesh([box('#A9CF9B', 0, -0.2, 0, 90, 0.4, 50), rbox('#D7DBD5', 0, -0.06, 0.1, 11, 0.12, 3, 0.04)]));
      b = { s: s, hold: new T.Group(), bins: BINS.map(function (d, i) {
        const g = new T.Group(), dark = new T.Color(d[1]).multiplyScalar(0.7); g.position.x = AT(i);
        g.add(K.mesh([rbox(d[1], 0, 0.08, 0, 1.9, 1.45, 1.5, 0.1), box('#1B1F24', 0, 1.535, 0, 1.6, 0.01, 1.2)]));
        const lid = new T.Group(); lid.position.set(0, 1.55, -0.75); lid.add(K.mesh([rbox(dark, 0, 0, 0.75, 2, 0.18, 1.62, 0.07), box('#F5F5F5', 0, 0.1, 1.55, 0.6, 0.07, 0.08)])); g.add(lid);
        const t = K.label(d[0], { w: 1.72, h: 0.62, bg: '#FFFFFF', r: 0.14, px: 0.44, color: d[1] }); t.position.set(0, 0.82, 0.77); g.add(t); s.root.add(g); return { g: g, lid: lid };
      }) };
      s.root.add(b.hold); s.fit([-4.8, 0, -0.8], [4.8, 4.35, 0.9], 16);
    },
    tick: function (s, dt, t) { if (b.spin) { b.hold.rotation.y = Math.sin(t * 1.3) * 0.7; b.hold.position.y = HOME + Math.sin(t * 2) * 0.06; } },
    demo: function () { api.show({ name: '페트병' }); },
    reset: function () { b.hold.clear(); b.spin = false; },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
