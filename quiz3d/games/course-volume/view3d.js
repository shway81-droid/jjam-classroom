/* games/course-volume/view3d.js — 상자 안을 1 cm³ 나무로 채우고(부피), 상자를 펼친다(겉넓이). 문제는 game.js
   채우고 펼치는 움직임은 답이 정해진 뒤에만 보여 준다 */
'use strict';
(async function () {
  const { K, courseView, solid, paperNet } = await import('../../shared/course-view3d.js'), T = K.T;
  const PAIR = ['#FFD08A', '#A9DCF5', '#C5E8B7'];   // 앞뒤 · 양옆 · 위아래
  const wood = (function () {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#7A5426'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.fillRect(3, 3, 58, 58);
    const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 4; return m;
  })();
  const WOOD = ['#FFD98F', '#F7BE62'].map(function (c) { return new T.MeshLambertMaterial({ map: wood, color: c }); });
  // a × b 개를 깐 나무 한 덩어리
  const tiles = function (a, b) { const g = []; for (let x = 0; x < a; x++) for (let z = 0; z < b; z++) g.push(new T.BoxGeometry(0.98, 0.98, 0.98).translate(x + 0.5, 0.5, -z - 0.5)); return T.mergeGeometries(g); };

  function build(v, m) {
    const d = m.d, k = v.k = 3.6 / Math.max(d[0], d[1], d[2]), a = d[0] * k, b = d[1] * k, h = d[2] * k, f = (h * 0.92 + (a + b) * 0.25 + 1.1) / 3.6, look = { w: 1.75 * f, h: 0.5 * f, bg: '#fff', r: 0.16 * f, px: 0.36 * f };
    v.sol = solid([[-a / 2, b / 2], [a / 2, b / 2], [a / 2, -b / 2], [-a / 2, -b / 2]], h, 0); v.g.add(v.sol.g); v.sol.parts[2].forEach(function (p) { p.mesh.visible = false; });
    v.sol.parts[0].forEach(function (p) { p.mesh.material.opacity = 0.32; });
    v.s.orbit = { c: [0, h / 2 - 0.1, 0], w: a * 0.87 + b * 0.5 + 3.2 * f, h: h * 0.92 + (a + b) * 0.25 + 1.1, az: 28, el: 22 };
    v.tags = [v.face('가로 ' + d[0] + ' cm', look, 0, -0.32, b / 2 + 0.2), v.face('세로 ' + d[1] + ' cm', look, a / 2 + 0.75 * f, -0.2, 0), v.face('높이 ' + (m.hide ? '□' : d[2]) + ' cm', look, -a / 2 - 1.02 * f, h / 2, b / 2)];
    v.free = true;
  }

  function fill(v, m) {
    const s = v.s, a = m.d[0], b = m.d[1], c = m.d[2], box = new T.Group(); box.scale.setScalar(v.k); box.position.set(-a * v.k / 2, 0, b * v.k / 2); v.g.add(box);
    const one = tiles(1, 1), row = tiles(a, 1), floor = tiles(a, b), top = c + 1.2;
    const drop = function (geo, mat, x, y, z, wait, done) { const q = new T.Mesh(geo, mat); q.position.set(x, y, z); q.visible = false; box.add(q); s.tween(0.24, function (k) { q.visible = true; q.position.y = y + (1 - k) * (1 - k) * (top - y); }, done, wait); return q; };
    let t = 0.4; v.sol.parts[0].forEach(function (p) { p.mesh.material.opacity = 0.1; });
    for (let i = 0; i < a; i++) drop(one, WOOD[0], i, 0, 0, t + i * 0.9 / a, function () { v.cap('한 줄에 ' + (i + 1) + '개'); });
    t += 1.5;
    for (let i = 1; i < b; i++) drop(row, WOOD[0], 0, 0, -i, t + i * 1 / b, function () { v.cap('한 층에 ' + a + ' × ' + (i + 1) + ' = ' + a * (i + 1) + '개'); });
    t += 1.7;
    for (let i = 1; i < c; i++) drop(floor, WOOD[i % 2], 0, i, 0, t + i * 1.6 / c, function () { v.cap(a * b + ' × ' + (i + 1) + '층 = ' + a * b * (i + 1) + ' cm³'); });
    if (m.hide) s.tween(0.01, function () {}, function () { v.cap(m.hide + ' ÷ ' + a * b + ' = ' + c + '층'); }, t + 2.3);
    return 7600;
  }

  function open(v, m) {
    const s = v.s, k = v.k, d = m.d, a = d[0] * k, b = d[1] * k, h = d[2] * k, area = [d[0] * d[2], d[1] * d[2], d[0] * d[1]];
    const net = paperNet({ w: [a, b, a, b], h: h, turn: Math.PI / 2, root: 0, base: [[0, 0], [a, 0], [a, b], [0, b]], up: 0, down: 0, color: function (n, i) { return PAIR[n === 'base' ? 2 : i % 2]; } });
    net.g.position.set(-a / 2, 0, b / 2); net.set(1); v.g.add(net.g); v.sol.g.visible = false; v.tags.forEach(function (t) { t.visible = false; });
    s.turn({ az: 0, el: 0, c: [-a / 2 + (a + b), h / 2, b / 2], w: 2 * (a + b) + 0.5, h: h + 2 * b + 0.4 }, 1.7, 0.6); s.tween(2.2, function (q) { net.set(1 - q); }, null, 0.6);
    const tag = function (p, w, y, hh, n) { const t = K.label(area[n] + ' cm²', { w: Math.min(w * 0.94, 1.9), h: Math.min(hh * 0.8, 0.6), px: Math.min(hh * 0.6, 0.42) }); t.position.set(w / 2, y, 0.05); p.add(t); };
    s.tween(0.01, function () {}, function () { net.panel.forEach(function (p, i) { tag(p, i % 2 ? b : a, h / 2, h, i % 2); }); tag(net.top, a, b / 2, b, 2); tag(net.bot, a, -b / 2, b, 2); v.cap('같은 색끼리 넓이가 같아요'); }, 2.9);
    s.tween(0.01, function () {}, function () { v.cap('(' + area[2] + ' + ' + area[1] + ' + ' + area[0] + ') × 2 = ' + 2 * (area[0] + area[1] + area[2]) + ' cm²'); }, 4.4);
    return 7600;
  }
  await courseView({ demo: { see: 'fill', d: [5, 4, 4] }, demoSec: 4.75, demoPad: 24, build: build, reveal: function (v, m) { return m.see === 'fill' ? fill(v, m) : open(v, m); } });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
