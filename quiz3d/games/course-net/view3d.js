/* games/course-net/view3d.js — 전개도가 접혀 각기둥·원기둥이 되는 모습 (문제는 game.js)
   접는 움직임은 답이 정해진 뒤에만 보여 준다. 'open' 문제는 거꾸로 기둥을 펼쳐 보여 준다 */
'use strict';
(async function () {
  const { K, courseView, paperNet, upgon, rod } = await import('../../shared/course-view3d.js'), T = K.T;
  const SIDE = '#BFE0F7', SIDE2 = '#A5D2F1', BASE = '#FFD9A8', LOOK = { w: 3.1, h: 0.8, bg: '#FFFFFF', r: 0.25, px: 0.58 };
  const P = function (x, y, z) { return new T.Vector3(x, y, z); };

  // 정n각형 기둥의 전개도 — 가운데 옆면은 그대로 두고 양옆이 뒤로 말린다
  function prism(v, n, s, h, up, down) {
    const root = Math.floor((n - 1) / 2);
    const net = paperNet({ w: Array(n).fill(s), h: h, turn: 2 * Math.PI / n, root: root, base: upgon(n, s), up: up, down: down, color: function (k, i) { return k === 'base' ? BASE : i % 2 ? SIDE2 : SIDE; } });
    net.g.position.set(-s / 2, -h / 2, 0); v.g.add(net.g);
    const tall = h + 2 * Math.max.apply(null, upgon(n, s).map(function (p) { return p[1]; }));
    net.flat = { c: [(net.wide / 2 - net.left) - s / 2, 0, 0], w: net.wide + 0.5, h: tall + 0.4, az: 0, el: 0 };
    const deep = s / 2 / Math.tan(Math.PI / n), size = Math.max(3.2, s / Math.sin(Math.PI / n) + 1.4);
    net.shut = { c: [0, 0, -deep], w: size, h: Math.max(h + 1.5, size), az: 32, el: 26 };
    return net;
  }

  // 원기둥의 전개도 — 옆면이 둥글게 말리고 두 원이 접힌다. 반지름 1, 옆면의 가로 2π
  function cylinder(v) {
    const H = 2.7, W = 2 * Math.PI, N = 64, flat = new T.MeshLambertMaterial({ color: SIDE, side: T.DoubleSide }), band = new T.MeshBasicMaterial({ color: '#F57C00', side: T.DoubleSide });
    const strip = function (y0, y1, mat, out) {
      const g = new T.BufferGeometry(), a = new T.BufferAttribute(new Float32Array(N * 18), 3); g.setAttribute('position', a); const m = new T.Mesh(g, mat); m.frustumCulled = false; v.g.add(m);
      return function (k) {
        const at = function (i) { const s = (i / N - 0.5) * W, q = k * s, R = k < 1e-3 ? 0 : 1 / k; return R ? [Math.sin(q) * (R + out), -(1 - Math.cos(q)) * R + Math.cos(q) * out] : [s, out]; };
        for (let i = 0; i < N; i++) { const p = at(i), r = at(i + 1); [[p, y0], [r, y0], [r, y1], [p, y0], [r, y1], [p, y1]].forEach(function (c, j) { a.setXYZ(i * 6 + j, c[0][0], c[1], c[0][1]); }); }
        a.needsUpdate = true; g.computeVertexNormals();
      };
    };
    const parts = [strip(-H / 2, H / 2, flat, 0), strip(H / 2 - 0.1, H / 2, band, 0.012), strip(-H / 2, -H / 2 + 0.1, band, 0.012)];
    const disc = function (side) {
      const pin = new T.Group(); pin.position.y = side * H / 2; v.g.add(pin);
      const c = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshLambertMaterial({ color: BASE, side: T.DoubleSide })), r = new T.Mesh(new T.TorusGeometry(1, 0.045, 8, 48), band);
      c.position.y = r.position.y = side; pin.add(c, r); return pin;
    };
    const top = disc(1), bot = disc(-1);
    top.add(rod(P(0, 1, 0.03), P(1, 1, 0.03), 0.03, '#1C2333')); const dot = new T.Mesh(new T.SphereGeometry(0.07, 12, 8), new T.MeshBasicMaterial({ color: '#1C2333' })); dot.position.set(0, 1, 0.03); top.add(dot);
    return {
      set: function (k) { const a = K.ease(K.clamp(k * 1.5, 0, 1)), b = K.ease(K.clamp(k * 2.4 - 1.4, 0, 1)); parts.forEach(function (f) { f(a); }); top.rotation.x = -b * Math.PI / 2; bot.rotation.x = b * Math.PI / 2; },
      flat: { c: [1.2, 0, 0], w: W + 3.4, h: H + 4.5, az: 0, el: 0 }, shut: { c: [0, 0, -1], w: 4.4, h: 4.6, az: 30, el: 24 },
    };
  }

  function build(v, m) {
    if (m.net === 'cyl') {
      v.net = cylinder(v); v.net.set(0); v.s.orbit = Object.assign({}, v.net.flat);
      v.tags = [v.face(m.r, LOOK, 2.75, 2.36, 0.1), v.face(m.h, LOOK, 4.85, 0, 0.1)]; if (m.w) v.tags.push(v.face(m.w, Object.assign({}, LOOK, { w: 4 }), 0, 0, 0.1));
      return;
    }
    if (m.net === 'prism') { v.net = prism(v, m.n, m.s, m.h, m.up, m.down); v.net.set(0); v.s.orbit = Object.assign({}, v.net.flat); v.tags = []; return; }
    // 'open' — 접힌 기둥에서 시작한다
    const s = Math.min(1.5, 6.6 / m.n), r = Math.floor((m.n - 1) / 2); v.net = prism(v, m.n, s, 1.7, r, r); v.net.set(1); v.s.orbit = Object.assign({}, v.net.shut);
    v.tags = [v.face(m.side + ' cm', { w: 1.3, h: 0.5, bg: '#fff', r: 0.16, px: 0.36 }, 0, -1.2, 0.25)];
  }

  function reveal(v, m) {
    const s = v.s, net = v.net;
    if (m.net === 'open') {
      s.turn(net.flat, 1.6, 0.3); s.tween(2.2, function (k) { net.set(1 - k); }, null, 0.3);
      v.tags.forEach(function (t) { t.visible = false; });
      for (let i = 0; i < m.n; i++) s.tween(0.01, function () {}, function () {
        const w = net.wide / m.n, t = v.face(m.side + ' cm', { w: w * 0.92, h: 0.5, bg: '#fff', r: 0.14, px: 0.34 }, w / 2, 0.85, 0.06, net.panel[i]); t.renderOrder = 3;
        v.cap(m.side + ' × ' + (i + 1) + ' = ' + m.side * (i + 1) + ' cm');
      }, 2.6 + i * 0.3);
      return 7000;
    }
    v.tags.forEach(function (t) { t.visible = false; });
    s.tween(2.6, function (k) { net.set(k); }, function () { v.cap(m.net === 'cyl' ? m.cap : '밑면 2개 · 옆면 ' + m.n + '개'); }, 0.3);
    s.turn(net.shut, 1.6, 1.2); s.turn({ az: net.shut.az + 360 }, 3, 3.4);
    return 7600;
  }
  await courseView({ demo: { net: 'prism', n: 5, s: 1.1, h: 1.8, up: 2, down: 2 }, demoSec: 1.45, demoPad: 20, demoView: { c: [0, 0, -0.5], w: 4.6, h: 4.9, az: 38, el: 24 }, build: build, reveal: reveal });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
