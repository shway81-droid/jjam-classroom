/* games/course-cubes/view3d.js — 쌓기나무를 3D로 그린다 (문제는 game.js)
   m = { H: 자리마다 쌓은 개수, see: 'count' | 'front' | 'side' | 'top', plan: 위에서 본 모양에 수만 써 준 문제인지 }
   처음 보는 방향은 원래 그림과 같다(앞과 옆의 가운데, 35.26도) — CK.cubesClear 가 확인한 "가려진 곳 없음"이 그대로 맞는다 */
'use strict';
(async function () {
  const { K, courseView } = await import('../../shared/course-view3d.js'), T = K.T;
  const ISO = { az: 45, el: 35.264 };
  const SEE = { front: { az: 0, el: 0, cap: '앞에서 본 모양' }, side: { az: 90, el: 0, cap: '옆에서 본 모양' }, top: { az: 0, el: 90, cap: '위에서 본 모양' } };
  const ROWS = ['#FFC861', '#7CCBEA', '#F79AA9'];
  // 나무마다 테두리가 보여야 셀 수 있다
  const edge = (function () {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#5F3F17'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.fillRect(4, 4, 120, 120);
    const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 4; return m;
  })();
  const cubeGeo = new T.BoxGeometry(1, 1, 1);
  const wood = function (color) { return new T.MeshLambertMaterial({ map: edge.clone(), color: color }); };

  function build(v, m) {
    const H = m.H, R = H.length, C = H[0].length;
    v.rows = []; v.cubes = []; v.tiles = [];
    v.g.add(K.mesh([K.box('#CDBB95', 0, -0.09, 0, C + 0.16, 0.1, R + 0.16)]));
    H.forEach(function (r, y) {
      const row = new T.Group(); row.position.z = y - (R - 1) / 2; v.g.add(row); v.rows.push(row);
      row.add(K.mesh([K.box('#CDBB95', 0, -0.06, 0, C, 0.04, 1)]));
      const mat = wood('#FFD07A');
      r.forEach(function (n, x) {
        const px = x - (C - 1) / 2;
        const tile = m.plan && n ? K.label(String(n), { w: 0.96, h: 0.96, bg: '#FFF3D6', px: 0.62 }) : K.mesh([K.box('#F6EDD8', 0, 0, 0, 0.95, 0.03, 0.95)]);
        if (m.plan && n) { tile.rotation.x = -Math.PI / 2; tile.position.set(px, 0.02, 0); v.tiles.push(tile); } else tile.position.set(px, -0.03, 0);
        if (!m.plan || n) row.add(tile);
        for (let z = 0; z < n; z++) {
          const c = new T.Mesh(cubeGeo.clone(), mat); c.position.set(px, z + 0.5, 0); c.at = z; c.visible = !m.plan; row.add(c); v.cubes.push(c);
        }
      });
    });
    const tag = { w: 0.9, h: 0.6, color: '#1C2333', px: 0.5 };
    v.face('앞', tag, 0, m.plan ? 0 : -0.1, R / 2 + 0.55); if (!m.plan) v.face('옆', tag, C / 2 + 0.55, -0.1, 0);
    v.s.orbit = m.plan ? { c: [0, 0, 0.25], w: 4.4, h: 4.2, az: 0, el: 90 } : { c: [0, 1.05, 0], w: 5.2, h: 5.2, az: ISO.az, el: ISO.el };
  }

  const tags = function (v, on) { v.faces.forEach(function (f) { f.visible = on; }); };

  function look(v, m, wait) {
    const to = SEE[m.see];
    v.s.turn({ az: to.az, el: to.el, w: 4.6, h: 4.6, c: [0, m.see === 'top' ? 0 : 1.3, 0] }, 1, wait);
    v.s.tween(0.01, function () {}, function () { v.cap(to.cap); tags(v, m.see === 'top'); }, wait + 0.6);
    v.s.turn({ az: ISO.az, el: ISO.el, w: 5.2, h: 5.2, c: [0, 1.05, 0] }, 1, wait + 3.6);
    v.s.tween(0.01, function () {}, function () { v.cap(''); tags(v, true); }, wait + 4.4);
  }

  function reveal(v, m) {
    const s = v.s;
    if (m.see === 'count') {
      // 뒷줄부터 한 줄씩 떼어 놓고 세어 준 다음, 한 바퀴 돌려 숨은 곳이 없는지 보여 준다
      const mid = (v.rows.length - 1) / 2; let sum = 0;
      tags(v, false); v.s.turn({ w: 6.4, h: 5.9, c: [0, 1.1, 0] }, 0.8, 0);
      v.rows.forEach(function (row, y) {
        const n = m.H[y].reduce(function (a, b) { return a + b; }, 0), z0 = row.position.z, z1 = (y - mid) * 1.8, mat = row.children.find(function (c) { return c.at !== undefined; }).material;
        s.tween(0.8, function (k) { row.position.z = z0 + (z1 - z0) * K.ease(k); });
        s.tween(0.45, function (k) { row.position.y = Math.sin(k * Math.PI) * 0.35; }, function () { row.position.y = 0; }, 0.9 + y * 0.7);
        s.tween(0.01, function () {}, function () {
          sum += n; mat.color.set(ROWS[y]);
          const tag = v.face(String(n), { w: 0.9, h: 0.9, bg: '#fff', r: 0.45, px: 0.62 }, -2.2, 0.6, 0, row); tag.material.depthTest = false; tag.renderOrder = 2;   // 줄마다 센 수가 나무에 가리지 않게
          v.cap(m.H.slice(0, y + 1).map(function (r) { return r.reduce(function (a, b) { return a + b; }, 0); }).join(' + ') + (y === v.rows.length - 1 ? ' = ' + sum : ''));
        }, 0.9 + y * 0.7);
      });
      v.s.turn({ az: ISO.az + 360 }, 3.2, 1.2 + v.rows.length * 0.7);
      return 7600;
    }
    if (m.plan) {
      // 수가 적힌 자리에 그만큼 쌓아 올린 뒤 앞에서 본다
      v.s.turn({ az: ISO.az, el: ISO.el, w: 5.2, h: 5.2, c: [0, 1.05, 0] }, 0.9, 0);
      v.cubes.forEach(function (c) { s.tween(0.3, function (k) { c.visible = true; c.position.y = c.at + 0.5 + (1 - k) * (1 - k) * 2; }, null, 0.7 + c.at * 0.35); });
      look(v, m, 2.2); return 8000;
    }
    look(v, m, 0.2); return 6500;
  }
  await courseView({ demoPad: 36, demo: { H: [[3, 2, 1], [2, 1, 1], [1, 1, 0]], see: 'count' }, build: build, reveal: reveal });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
