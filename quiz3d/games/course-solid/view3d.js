/* games/course-solid/view3d.js — 각기둥·각뿔을 돌려 보며 면·모서리·꼭짓점을 센다 (문제는 game.js) */
'use strict';
(async function () {
  const { K, courseView, solid, count, ngon, sheet, rod } = await import('../../shared/course-view3d.js'), T = K.T;
  const P = function (x, y, z) { return new T.Vector3(x, y, z || 0); }, VIEW = { c: [0, 1, 0], w: 4, h: 3.5, az: 0, el: 20 };

  // 종이를 한 바퀴 돌려 만드는 도형. 종이는 축의 오른쪽(+x)에 서 있다
  const PAPER = {
    '직사각형': { pts: [[0, 0], [1.1, 0], [1.1, 2], [0, 2]], made: function (a) { return new T.CylinderGeometry(1.1, 1.1, 2, 48, 1, false, Math.PI / 2, a).translate(0, 1, 0); } },
    '직각삼각형': { pts: [[0, 0], [1.2, 0], [0, 2.1]], made: function (a) { return new T.CylinderGeometry(0.0001, 1.2, 2.1, 48, 1, false, Math.PI / 2, a).translate(0, 1.05, 0); } },
    '반원': { pts: Array.from({ length: 25 }, function (_, i) { const a = -Math.PI / 2 + i * Math.PI / 24; return [Math.cos(a) * 1.1, 1.1 + Math.sin(a) * 1.1]; }), made: function (a) { return new T.SphereGeometry(1.1, 48, 24, Math.PI, a).translate(0, 1.1, 0); } },
  };

  function build(v, m) {
    v.s.orbit = Object.assign({}, VIEW, { c: VIEW.c.slice() });
    if (m.spin) {
      const p = PAPER[m.spin]; v.paper = new T.Group(); v.g.add(v.paper);
      v.paper.add(sheet(p.pts.map(function (a) { return P(a[0], a[1]); }), '#FFB74D', 1)); v.g.add(rod(P(0, -0.35), P(0, 2.55), 0.025, '#1C2333')); v.paper.rotation.y = -0.3;
      return;
    }
    v.sol = solid(ngon(m.n, 1.2), 2, m.pyr); v.g.add(v.sol.g); v.free = true;
    v.tick = function (dt, t) { if (!v.s.held) v.g.rotation.y = Math.sin(t * 0.6) * 0.45; };   // 살짝 흔들려 입체로 보이게
    v.cap('손가락으로 돌려 봐요');
  }

  function reveal(v, m) {
    const s = v.s;
    if (m.spin) {
      const made = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({ color: '#FFCC80', side: T.DoubleSide })); v.g.add(made);
      s.tween(2.6, function (k) { const a = Math.max(0.02, K.ease(k) * Math.PI * 2); v.paper.rotation.y = a - 0.3; made.rotation.y = -0.3; made.geometry.dispose(); made.geometry = PAPER[m.spin].made(a); }, function () { v.paper.visible = false; v.cap(m.cap); }, 0.3);
      s.turn({ el: 32 }, 1.6, 0.6); return 6500;
    }
    v.tick = null; const r0 = v.g.rotation.y; s.tween(0.4, function (k) { v.g.rotation.y = r0 * (1 - k); });
    if (m.see === 'name') {
      // 밑면과 옆면을 다른 색으로 칠하고, 밑면이 보이게 돌려 준다
      v.sol.parts[0].forEach(function (p, i) { s.tween(0.3, function (k) { p.mesh.material.color.set(p.group ? '#FF9F43' : '#7EC4F2'); p.mesh.material.opacity = 0.5 + k * 0.35; }, null, 0.3 + (p.group ? 0 : 0.9 + i * 0.12)); });
      s.turn({ el: m.pyr ? -38 : 48, az: 40 }, 1.4, 0.3); s.turn({ el: 20, az: 360 }, 3, 2.4);
      s.tween(0.01, function () {}, function () { v.cap(m.cap); }, 1.6); return 6500;
    }
    const end = count(v, v.sol, m.see, 0.4); s.turn({ el: 30, az: 330 }, end, 0.4);
    s.tween(0.01, function () {}, function () { v.cap(m.cap); }, end); return end * 1000 + 2400;
  }
  await courseView({ demo: { n: 6, pyr: 0, see: 'name', cap: '' }, demoSec: 1.7, demoPad: 30, build: build, reveal: reveal });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
