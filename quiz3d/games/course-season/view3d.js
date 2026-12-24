/* games/course-season/view3d.js — 태양 고도와 계절 (문제는 game.js)
   m.see: stick 막대와 그림자 · noon 남중 고도 · path 계절마다 다른 태양의 길 · room 교실에 드는 햇빛 · warm 햇빛이 닿는 넓이
          · tilt 기울어진 자전축과 공전 · south 남반구와 북반구 · two 여름과 겨울의 그림자
   각도·이름·움직임은 답이 정해진 뒤에만 나온다 */
'use strict';
(async function () {
  const { K, courseView } = await import('../../shared/course-view3d.js'), S = await import('../../shared/sky-view3d.js'), T = K.T, RAD = Math.PI / 180;
  const V = function (x, y, z) { return new T.Vector3(x, y, z || 0); }, TAG = { w: 1.3, h: 0.56, bg: '#FFFFFF', r: 0.28, px: 0.4 };
  const HOT = '#E65100', COLD = '#1565C0', COLOR = ['#43A047', HOT, '#43A047', COLD];
  const after = function (v, wait, fn) { v.s.tween(0.01, function () {}, fn, wait); };
  // xy 평면의 볼록한 모양을 z 로 두껍게 — 햇빛 줄기
  const beam = function (pts, z0, z1, color, opacity) {
    const g = new T.Group(), side = function (z) { const a = []; for (let i = 1; i < pts.length - 1; i++) [0, i, i + 1].forEach(function (j) { a.push(pts[j][0], pts[j][1], z); }); return a; };
    const a = side(z0).concat(side(z1)); pts.forEach(function (p, i) { const q = pts[(i + 1) % pts.length]; a.push(p[0], p[1], z0, q[0], q[1], z0, q[0], q[1], z1, p[0], p[1], z0, q[0], q[1], z1, p[0], p[1], z1); });
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(a), 3));
    g.add(new T.Mesh(b, new T.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false, side: T.DoubleSide }))); return g;
  };

  /* 막대 하나: 태양은 왼쪽, 그림자는 오른쪽. set(고도) */
  const STICK = 1.3;
  function stick(v, z, far) {
    const g = new T.Group(); g.position.z = z; v.g.add(g); g.add(K.mesh([K.cyl('#6D4C41', 0, STICK / 2, 0, 0.07, 0.07, STICK, 14), K.ball('#E53935', 0, STICK, 0, 0.12)]));
    const dark = new T.Mesh(new T.PlaneGeometry(1, 0.2).rotateX(-Math.PI / 2).translate(0.5, 0, 0), new T.MeshBasicMaterial({ color: '#33503A' })); dark.position.y = 0.015; const sun = S.sun(0.36); g.add(dark, sun);
    const o = { g: g, sun: sun, dark: dark, len: 0, set: function (el) { o.el = el; o.len = STICK / Math.tan(el * RAD); dark.scale.x = o.len; sun.position.set(-Math.cos(el * RAD) * far, Math.sin(el * RAD) * far, 0); } };
    return o;
  }
  function floor(v, d) { v.sky(S.DAY); v.g.add(K.mesh([K.rbox('#A5D68A', 0.4, -0.16, 0, 8.4, 0.3, d, 0.12)])); }
  // 막대 끝과 그림자 끝을 이은 실, 그림자와 이루는 각
  function thread(v, o) {
    const l = S.line([V(0, STICK), V(o.len, 0.03)], 0.025, '#E53935'), a = S.angle(V(-1, 0), V(-Math.cos(o.el * RAD), Math.sin(o.el * RAD)), 0.75, '#E53935'); a.g.position.set(o.len, 0.03, 0); o.g.add(l.g, a.g);
    v.face('태양 고도', { w: 1.6, h: 0.5, bg: '#E53935', color: '#FFFFFF', r: 0.25, px: 0.34 }, o.len + 0.75, 0.72, 0.2, o.g);
  }
  function buildStick(v, m) { floor(v, 2.4); v.o = stick(v, 0, 3.3); v.o.set(m.from); v.s.orbit = { c: [0.3, 1.45, 0], w: 9, h: 4.7, az: 0, el: 10 }; }
  function revealStick(v, m) {
    if (m.to === undefined) { thread(v, v.o); v.cap(m.cap); return 5500; }
    v.s.tween(3, function (k) { v.o.set(m.from + (m.to - m.from) * K.ease(k)); }, function () { v.cap(m.cap); }, 0.2); return 6500;
  }

  function buildTwo(v) { floor(v, 3.6); v.two = [stick(v, -0.95, 3.3), stick(v, 0.95, 3.3)]; v.two.forEach(function (o) { o.sun.visible = o.dark.visible = false; }); v.s.orbit = { c: [0.3, 1.35, 0], w: 9, h: 5.4, az: -18, el: 30 }; }
  function revealTwo(v) {
    [[0, 76, '여름', HOT], [1, 29, '겨울', COLD]].forEach(function (x, i) {
      after(v, 0.2 + i * 1.3, function () { const o = v.two[x[0]]; o.sun.visible = o.dark.visible = true; o.set(x[1]); o.dark.material.color.set(x[3]); v.face(x[2], Object.assign({}, TAG, { bg: x[3], color: '#FFFFFF' }), Math.max(o.len, 0.6) + 0.95, 0.35, 0, o.g); });
    }); after(v, 2.2, function () { v.cap('겨울 그림자가 더 길어요'); }); return 6500;
  }

  function dome(v) { v.sky(S.DAY); S.ground(v, 2.9, true); v.s.orbit = { c: [0, 1.25, 0], w: 9, h: 5.6, az: 48, el: 20 }; }
  function buildNoon(v) { dome(v); }
  function revealNoon(v, m) {
    const sun = S.sun(0.32), trail = S.skyPath(0, 3.3, 0.03, '#FF9800'); v.g.add(sun, trail.g);
    v.s.tween(2.4, function (k) { const h = -90 + 90 * K.ease(k); sun.position.copy(S.skyAt(0, h, 3.3)); trail.grow((h + 90) / 180); }, function () {
      const p = S.skyAt(0, 0, 3.3), l = S.line([V(0, 0.03, 0), p], 0.025, '#E53935'), a = S.angle(V(0, 0, -1), p, 1.4, '#E53935'); a.g.position.y = 0.03; v.g.add(l.g, a.g); v.cap(m.cap);
    }, 0.1); return 7000;
  }
  function buildPath(v) { dome(v); v.path = [0, 1, 3].map(function (i) { const p = S.skyPath(S.DEC[i], 3.3, 0.035, '#90A4AE'); v.g.add(p.g); return { i: i, p: p }; }); }
  function revealPath(v, m) {
    v.path.forEach(function (x, n) {   // 이름표는 화면 옆으로 벌려 서로 겹치지 않게
      const top = S.skyAt(S.DEC[x.i], 0, 3.3), side = [1.75, -0.95, 1.35][n]; x.p.mat.color.set(COLOR[x.i]);
      v.face(x.i ? S.SEASON[x.i] : '봄·가을', Object.assign({}, TAG, { w: x.i ? 1.05 : 1.7, bg: COLOR[x.i], color: '#FFFFFF' }), top.x + side * 0.67, top.y + [0.3, 0.42, 0.25][n], top.z - side * 0.74);
    });
    const go = function (i, wait, sec) {
      const sun = S.sun(0.3), h = S.setHour(S.DEC[i]); sun.visible = false; v.g.add(sun);
      v.s.tween(sec, function (k) { sun.visible = true; sun.position.copy(S.skyAt(S.DEC[i], -h + 2 * h * k, 3.3)); }, function () { if (m.season === 'all') sun.visible = false; else sun.position.copy(S.skyAt(S.DEC[i], 0, 3.3)); }, wait);
    };
    v.cap(m.cap); if (m.season === 'all') { go(3, 0.4, 2.2); go(1, 2.8, 3.4); return 7600; } go(m.season, 0.4, 3.6); return 7000;
  }

  /* 교실: 왼쪽 벽에 창문, 햇빛은 왼쪽에서 */
  function buildRoom(v) {
    v.sky(S.DAY); const W = '#F3E3C3', z = 1.5;
    v.g.add(K.mesh([K.box('#D9B27C', 0, -0.08, 0, 6.4, 0.16, z * 2), K.box(W, 0, 1.6, -z, 6.4, 3.2, 0.12), K.box(W, -3.2, 0.5, 0, 0.14, 1, z * 2), K.box(W, -3.2, 2.85, 0, 0.14, 0.7, z * 2), K.box(W, -3.2, 1.75, -1.25, 0.14, 1.5, 0.5), K.box(W, -3.2, 1.75, 1.25, 0.14, 1.5, 0.5),
      K.box('#2E7D5B', 0.8, 1.9, -1.4, 2.6, 1.1, 0.06), K.box('#8D6E63', 0.8, 1.32, -1.38, 2.7, 0.08, 0.12)]));
    [-1.4, 0.2, 1.8].forEach(function (x) { v.g.add(K.mesh([K.box('#C98F4E', x, 0.72, -0.35, 0.8, 0.08, 0.6), K.box('#90A4AE', x - 0.33, 0.35, -0.35, 0.06, 0.7, 0.5), K.box('#90A4AE', x + 0.33, 0.35, -0.35, 0.06, 0.7, 0.5)])); });
    v.s.orbit = { c: [-0.3, 1.5, 0], w: 8.6, h: 4.6, az: 14, el: 20 };
  }
  function revealRoom(v) {
    const show = function (el, name, color, wait) { after(v, wait, function () {
      if (v.ray) v.ray.forEach(function (x) { v.g.remove(x); }); const t = Math.tan(el * RAD), a = -3.13 + 1 / t, b = -3.13 + 2.5 / t, end = Math.min(b, 3.2), top = (b - end) * t;
      const pts = [[-3.13, 1], [-3.13, 2.5]]; if (top > 0) pts.push([end, top], [end, 0]); else pts.push([b, 0]); pts.push([a, 0]);
      v.ray = [beam(pts, -1, 1, '#FFD54F', 0.3), K.mesh(K.box('#FFE082', (a + end) / 2, 0.012, 0, end - a, 0.02, 2), K.flat)]; v.ray.forEach(function (x) { v.g.add(x); }); v.cap(name);
    }); };
    show(76, '여름: 창가에만 들어와요', HOT, 0.2); show(29, '겨울: 깊숙이 들어와요', COLD, 2.8); return 7500;
  }

  /* 같은 굵기의 햇빛이 닿는 넓이 */
  function buildWarm(v) {
    v.sky(S.DAY); v.lamp = [];
    [[-2.3, 90], [2, 32]].forEach(function (x) {
      const g = new T.Group(), a = x[1] * RAD; g.position.x = x[0]; v.g.add(g); g.add(K.mesh([K.rbox('#A5D68A', 0, -0.14, 0, 3.7, 0.26, 2, 0.1), K.box('#3949AB', 0, 0.01, 0, 3.2, 0.03, 1.5)]));
      const s = S.sun(0.46); s.position.set(-Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0); g.add(s); v.lamp.push({ g: g, a: a });
    }); v.s.orbit = { c: [-0.4, 1.3, 0], w: 9.4, h: 4.8, az: 0, el: 18 };
  }
  function revealWarm(v, m) {
    v.lamp.forEach(function (l, i) {
      after(v, 0.3 + i * 1.1, function () {
        const c = Math.cos(l.a), s = Math.sin(l.a), w = 0.42, up = 2.7, half = w / s, p = [[-half, 0.03], [half, 0.03], [-c * up + s * w, s * up + c * w], [-c * up - s * w, s * up - c * w]];
        l.g.add(beam(p, -w, w, '#FFD54F', 0.42), K.mesh(K.box(i ? '#FFB74D' : '#FF5722', 0, 0.035, 0, half * 2, 0.02, w * 2), K.flat));
        v.face(i ? '넓게 퍼져요' : '좁게 모여요', { w: 2.1, h: 0.52, bg: i ? COLD : HOT, color: '#FFFFFF', r: 0.26, px: 0.36 }, 0, -0.62, 0.9, l.g);
      });
    }); after(v, 2.2, function () { v.cap(m.cap); }); return 7000;
  }

  /* 공전하는 지구. up: 자전축을 세운다 */
  function buildTilt(v) {
    v.sky(S.NIGHT, true); v.g.add(S.sun(0.8), S.orbitLine(3.4, 0.022, '#8FA3E8').g); v.e = S.earth(0.6); v.e.rod.visible = false; S.move(v.e, 2, 3.4); v.g.add(v.e.g); v.s.orbit = { c: [0, 0.05, 0], w: 9.4, h: 5.7, az: 0, el: 28 };
  }
  function revealTilt(v, m) {
    v.e.g.visible = false;
    [0, 1, 2, 3].forEach(function (i) { after(v, 0.2 + i * 0.6, function () {
      const e = S.earth(0.6), p = S.onOrbit(i, 3.4); S.lean(e, !m.up); S.move(e, i, 3.4); e.face(127 - i * 60); v.g.add(e.g);
      v.face(m.up ? '똑같아요' : S.SEASON[i], Object.assign({}, TAG, { w: m.up ? 1.6 : 1.1, bg: m.up ? '#546E7A' : COLOR[i], color: '#FFFFFF' }), p.x + (i % 2 ? 1.5 : 0), i % 2 ? 0 : -1.15, p.z);
    }); }); after(v, 2.8, function () { v.cap(m.cap || '자전축이 기울어진 채 공전해요'); }); return 7500;
  }

  function buildSouth(v, m) {
    v.sky(S.NIGHT, true); const s = S.sun(1.1); s.position.set(-4.4, 0, 0); v.e = S.earth(1.55); v.e.g.position.x = 0.8; v.e.lean.rotation.z = m.flip ? -S.TILT : S.TILT; v.e.light(V(-1, 0, 0)); v.e.face(155); v.g.add(s, v.e.g);
    const a = new T.Mesh(new T.SphereGeometry(0.11, 14, 10), new T.MeshBasicMaterial({ color: '#FFEB3B' })); a.position.copy(S.place(-27, 137, 1.58)); v.e.ball.add(a); v.s.orbit = { c: [-0.7, 0, 0], w: 10, h: 5, az: 0, el: 6 };
  }
  function revealSouth(v, m) {
    const n = m.flip ? 3 : 1; v.face('북반구 ' + S.SEASON[n], { w: 2.4, h: 0.6, bg: COLOR[n], color: '#FFFFFF', r: 0.3, px: 0.42 }, 2.75, 0.95, 0.5, v.e.g); v.face('남반구 ' + S.SEASON[4 - n], { w: 2.4, h: 0.6, bg: COLOR[4 - n], color: '#FFFFFF', r: 0.3, px: 0.42 }, 2.75, -0.95, 0.5, v.e.g);
    v.cap(m.flip ? '12월: 남반구가 태양 쪽으로 기울어요' : '북반구와 남반구의 계절은 반대예요'); return 6500;
  }

  const SCENE = { stick: [buildStick, revealStick], noon: [buildNoon, revealNoon], path: [buildPath, revealPath], room: [buildRoom, revealRoom], warm: [buildWarm, revealWarm], tilt: [buildTilt, revealTilt], south: [buildSouth, revealSouth], two: [buildTwo, revealTwo] };
  await courseView({ demo: { see: 'path', season: 1, cap: '' }, demoSec: 1.7, demoPad: 14, demoView: { w: 8, h: 4.9 }, build: function (v, m) { v.ray = null; SCENE[m.see][0](v, m); }, reveal: function (v, m) { return SCENE[m.see][1](v, m); } });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
