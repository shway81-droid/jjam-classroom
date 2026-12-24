/* games/ice-slide/view3d.js — 펭귄 빙판길을 3D로 그림
   규칙과 점수는 game.js 가 맡고, 여기서는 보여 주기만 함. 3D를 못 쓰는 기기는 원래 2D 화면 그대로 나옴 */
'use strict';

(async function () {
  const T = await import('../../assets/3d/three.bundle.js');
  const canvas = document.getElementById('iceView');
  const renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setScissorTest(true);
  const SEA = '#5CC3E8', GAP = 80, MID = (ICE_GRID - 1) / 2, RIDE = 9.5;   // GAP: 판과 판 사이, RIDE: 1초에 미끄러지는 칸 수
  const scene = new T.Scene(); scene.background = new T.Color(SEA);
  scene.add(new T.HemisphereLight('#FFFFFF', '#7DB4D2', 2.0));
  const sun = new T.DirectionalLight('#FFF0D2', 1.75); sun.position.set(-7, 8, 4); scene.add(sun);

  // ── 재료 ──
  const file = await new T.GLTFLoader().loadAsync('../../assets/3d/props.glb');
  const shape = {}; let map = null;
  file.scene.updateMatrixWorld(true);
  file.scene.children.forEach(function (n) {
    const parts = [];
    n.traverse(function (m) { if (m.isMesh) { map = m.material.map; parts.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); } });
    const g = T.mergeGeometries(parts), c = new T.Box3().setFromBufferAttribute(g.attributes.position).getCenter(new T.Vector3());
    shape[n.name.slice(2)] = g.translate(-c.x, 0, -c.z);
  });
  const paintMat = new T.MeshLambertMaterial({ vertexColors: true });
  const treeMat = new T.MeshLambertMaterial({ map: map, color: '#D9F2FF' }), rockMat = new T.MeshLambertMaterial({ map: map, color: '#E6EEF5' });
  const tint = function (g, color) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new T.Color(color);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  };
  const ball = function (color, x, y, z, sx, sy, sz) { return tint(new T.SphereGeometry(1, 20, 14).scale(sx, sy || sx, sz || sx).translate(x, y, z), color); };
  const box = function (color, x, y, z, w, h, d) { return tint(new T.BoxGeometry(w, h, d).translate(x, y, z), color); };
  let seed = 7; const rnd = function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; };

  // ── 빙판 섬 (모든 판이 같은 모양을 나눠 씀) ──
  const land = [tint(new T.CylinderGeometry(5.9, 5.3, 1.3, 40).translate(0, -0.75, 0), '#EAF6FC'), tint(new T.CylinderGeometry(6.35, 6.35, 0.1, 40).translate(0, -1.32, 0), '#B9ECFA')];
  for (let r = 1; r < ICE_GRID - 1; r++) for (let c = 1; c < ICE_GRID - 1; c++) land.push(box((r + c) % 2 ? '#9ADDF5' : '#B6E9FA', c - MID, -0.05, r - MID, 1, 0.14, 1));
  for (let k = 0; k < ICE_GRID; k++) [[0, k], [ICE_GRID - 1, k], [k, 0], [k, ICE_GRID - 1]].forEach(function (p) {   // 둘레 눈벽: 앞쪽은 낮게 해서 빙판이 보이게
    const front = p[0] === ICE_GRID - 1;
    land.push(ball(k % 2 ? '#FFFFFF' : '#F1F9FD', p[1] - MID, 0, p[0] - MID, 0.6, front ? 0.36 : 0.62 + rnd() * 0.12, 0.6));
  });
  // 이글루
  land.push(ball('#F4FBFF', 2.6, -0.1, -4.2, 1.25, 1.15, 1.1), tint(new T.CylinderGeometry(0.5, 0.5, 0.8, 18).rotateX(Math.PI / 2).translate(2.6, 0.25, -3.2), '#DDF0F8'), tint(new T.CircleGeometry(0.36, 18).translate(2.6, 0.28, -2.79), '#2F6D8C'));
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.3, d = 9 + rnd() * 13; land.push(tint(new T.CylinderGeometry(0.7 + rnd() * 1.2, 0.8 + rnd(), 0.3, 7).translate(Math.cos(a) * d, -1.35, Math.sin(a) * d), i % 3 ? '#F2FBFF' : '#D3F1FB')); }
  const islandGeo = T.mergeGeometries(land);
  const trees = [], caps = [];
  [[-4.4, -2.4, 2.1], [-3.4, -3.7, 2.5], [-1.9, -4.5, 2.1], [0.2, -4.7, 1.9], [4.6, -2.2, 2.2], [-4.9, -0.6, 1.6], [4.95, 0.2, 1.6]].forEach(function (t, i) {
    trees.push(shape[i % 2 ? 'tree_single_A' : 'tree_single_B'].clone().rotateY(i).scale(t[2], t[2], t[2]).translate(t[0], -0.1, t[1]));
    caps.push(tint(new T.ConeGeometry(0.2 * t[2] * 0.55, 0.3 * t[2], 9).translate(t[0], 1.0 * t[2] - 0.1, t[1]), '#FFFFFF'));
  });
  const treeGeo = T.mergeGeometries(trees), capGeo = T.mergeGeometries(caps);
  const rockGeo = shape.rock_single_E.clone().scale(1.75, 2.7, 1.9), rockCap = ball('#FFFFFF', 0, 0.42, 0, 0.27, 0.13, 0.23);

  // ── 펭귄 ── 앞쪽 +z, 발바닥 y=0
  function makePenguin(color) {
    const D = '#26384F', body = T.mergeGeometries([
      ball(D, 0, 0.42, 0, 0.32, 0.38, 0.29), ball('#FFFFFF', 0, 0.38, 0.09, 0.25, 0.31, 0.23),
      ball(D, 0, 0.88, 0, 0.27, 0.25, 0.25), ball('#FFFFFF', -0.09, 0.85, 0.11, 0.13, 0.15, 0.15), ball('#FFFFFF', 0.09, 0.85, 0.11, 0.13, 0.15, 0.15),
      ball('#1B2430', -0.1, 0.91, 0.235, 0.04, 0.055, 0.03), ball('#1B2430', 0.1, 0.91, 0.235, 0.04, 0.055, 0.03),
      tint(new T.ConeGeometry(0.075, 0.2, 10).rotateX(Math.PI / 2).translate(0, 0.83, 0.32), '#FF9A1F'),
      ball('#FF9A1F', -0.14, 0.04, 0.1, 0.12, 0.045, 0.17), ball('#FF9A1F', 0.14, 0.04, 0.1, 0.12, 0.045, 0.17),
      tint(new T.TorusGeometry(0.24, 0.07, 8, 20).rotateX(Math.PI / 2).translate(0, 0.67, 0), color), tint(new T.BoxGeometry(0.12, 0.26, 0.06).rotateZ(-0.2).translate(0.15, 0.53, 0.28), color)]);
    const wing = ball(D, 0, -0.16, 0, 0.07, 0.22, 0.13);
    const g = new T.Group(), tilt = new T.Group(); g.add(tilt); tilt.add(new T.Mesh(body, paintMat));
    const wings = [-1, 1].map(function (s) { const w = new T.Mesh(wing, paintMat); w.position.set(s * 0.32, 0.58, 0); tilt.add(w); return w; });
    return { g: g, tilt: tilt, wings: wings };
  }
  const fishGeo = T.mergeGeometries([ball('#FF7A3D', 0, 0, 0, 0.27, 0.17, 0.1), tint(new T.ConeGeometry(0.17, 0.24, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.35).translate(-0.33, 0, 0), '#FFB23D'), ball('#FFFFFF', 0.14, 0.04, 0.08, 0.045), ball('#1B2430', 0.15, 0.04, 0.115, 0.022)]);
  const shadowMat = new T.MeshBasicMaterial({ color: '#2B6E8E', transparent: true, opacity: 0.32, depthWrite: false });
  const disc = new T.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2);

  // ── 플레이어별 판 ──
  const boards = ICE_PLAYER_CONFIG.map(function (p, i) {
    const root = new T.Group(); root.position.x = i * GAP; scene.add(root);
    root.add(new T.Mesh(islandGeo, paintMat), new T.Mesh(treeGeo, treeMat), new T.Mesh(capGeo, paintMat));
    const rocks = new T.Group(), pen = makePenguin(p.dot), fish = new T.Mesh(fishGeo, paintMat);
    const shade = new T.Mesh(disc, shadowMat), ring = new T.Mesh(new T.TorusGeometry(0.4, 0.05, 8, 32).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFC21A' }));
    const trail = new T.Mesh(new T.PlaneGeometry(1, 0.5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false }));
    const N = 40, dust = new T.BufferGeometry(); dust.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3).fill(-50), 3));
    const snow = new T.Points(dust, new T.PointsMaterial({ color: '#FFFFFF', size: 0.17, transparent: true, depthWrite: false })); snow.frustumCulled = false;
    root.add(rocks, pen.g, fish, shade, ring, trail, snow);
    return { i: i, root: root, rocks: rocks, pen: pen, fish: fish, shade: shade, ring: ring, trail: trail, snow: snow, bits: Array.from({ length: N }, function () { return { life: 0, v: [0, 0, 0] }; }), bit: 0, cam: new T.PerspectiveCamera(32, 1, 0.1, 200), x: 0, z: 0, yaw: 0, want: 0, lie: 0, move: null, squash: 0, push: null, joy: 0, eaten: false };
  });

  function puff(b, n, x, z, vx, vz, up) {
    for (let k = 0; k < n; k++) {
      const j = b.bit++ % b.bits.length, s = b.bits[j]; s.life = 0.5 + Math.random() * 0.25;
      s.v = [vx + (Math.random() - 0.5) * 2.6, up * (0.5 + Math.random()), vz + (Math.random() - 0.5) * 2.6];
      b.snow.geometry.attributes.position.setXYZ(j, x, 0.12, z);
    }
  }
  function say(i, text) {
    const zone = iceGetZone(i); if (!zone) return;
    const old = zone.querySelector('.ice-say'); if (old) old.remove();
    const el = document.createElement('div'); el.className = 'ice-say'; el.textContent = text; zone.appendChild(el);
    el.addEventListener('animationend', function () { el.remove(); });
  }

  // ── game.js 가 부르는 것 ──
  const view = {
    setBoard: function (i, level, pos) {
      const b = boards[i]; b.rocks.clear();
      level.rocks.forEach(function (r, k) {
        const g = new T.Group(); g.position.set(r.col - MID, 0, r.row - MID); g.rotation.y = (k % 3 - 1) * 0.25;
        const sh = new T.Mesh(disc, shadowMat); sh.scale.set(1.25, 1, 1.15); sh.position.set(0.08, 0.03, -0.05);
        g.add(new T.Mesh(rockGeo, rockMat), new T.Mesh(rockCap, paintMat), sh); b.rocks.add(g);
      });
      b.x = pos.col - MID; b.z = pos.row - MID; b.yaw = b.want = 0; b.lie = 0; b.move = b.push = null; b.joy = 0; b.squash = 0; b.eaten = false; b.trail.material.opacity = 0;
      b.goal = { x: level.fish.col - MID, z: level.fish.row - MID };
    },
    slide: function (i, row, col, done) {
      const b = boards[i], x = col - MID, z = row - MID, len = Math.abs(x - b.x) + Math.abs(z - b.z), dx = Math.sign(x - b.x), dz = Math.sign(z - b.z);
      b.want = Math.atan2(dx, dz); b.push = null;
      const over = (b.goal.x - b.x) * dx + (b.goal.z - b.z) * dz, off = Math.abs((b.goal.x - b.x) * dz) + Math.abs((b.goal.z - b.z) * dx);
      b.move = { x0: b.x, z0: b.z, x: x, z: z, dx: dx, dz: dz, len: len, d: 0, v: 3, done: done, passed: off < 0.1 && over > 0.1 && over < len - 0.1 };
    },
    nudge: function (i, dr, dc) { const b = boards[i]; b.want = Math.atan2(dc, dr); b.push = { dx: dc, dz: dr, t: 0 }; puff(b, 5, b.x + dc * 0.4, b.z + dr * 0.4, 0, 0, 1.4); },
    cheer: function (i) { const b = boards[i]; b.joy = 0.001; b.want = 0; b.eaten = true; puff(b, 24, b.x, b.z, 0, 0, 4.5); },
  };

  // ── 움직임 ──
  let clock = 0;
  function animate(b, dt) {
    const m = b.move;
    if (m) {
      m.v = Math.min(RIDE, m.v + dt * 40); m.d = Math.min(m.len, m.d + m.v * dt);
      b.x = m.x0 + m.dx * m.d; b.z = m.z0 + m.dz * m.d; b.lie = Math.min(1, b.lie + dt * 9);
      if (Math.random() < dt * 60) puff(b, 1, b.x - m.dx * 0.35, b.z - m.dz * 0.35, -m.dx * 1.5, -m.dz * 1.5, 1.2);
      b.trail.position.set((m.x0 + b.x) / 2, 0.035, (m.z0 + b.z) / 2); b.trail.rotation.y = m.dz ? Math.PI / 2 : 0; b.trail.scale.x = Math.max(0.01, m.d); b.trail.material.opacity = 0.6;
      if (m.d >= m.len) {
        b.move = null; b.squash = 1; puff(b, 9, b.x + m.dx * 0.42, b.z + m.dz * 0.42, -m.dx * 1.2, -m.dz * 1.2, 2);
        if (m.passed) say(b.i, '앗, 지나쳤어요!');
        m.done();
      }
    } else { b.lie = Math.max(0, b.lie - dt * 5); b.trail.material.opacity = Math.max(0, b.trail.material.opacity - dt * 1.1); }

    let turn = b.want - b.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); b.yaw += turn * Math.min(1, dt * 22);
    b.squash = Math.max(0, b.squash - dt * 4);
    let ox = 0, oz = 0, hop = 0, spin = 0;
    if (b.push) { b.push.t += dt * 6; const k = Math.sin(Math.min(1, b.push.t) * Math.PI) * 0.16; ox = b.push.dx * k; oz = b.push.dz * k; if (b.push.t >= 1) b.push = null; }
    if (b.joy) { b.joy += dt; hop = Math.abs(Math.sin(b.joy * 6.5)) * 0.55; spin = Math.min(1, b.joy / 0.7) * Math.PI * 2; }
    const p = b.pen, idle = !m && !b.joy;
    p.g.scale.setScalar(1.22); p.g.position.set(b.x + ox, 0.03 + hop, b.z + oz); p.g.rotation.y = b.yaw + spin;
    p.tilt.rotation.x = b.lie * 1.35; p.tilt.position.set(0, b.lie * 0.27, -b.lie * 0.42); p.tilt.rotation.z = idle ? Math.sin(clock * 3 + b.i) * 0.05 : 0;
    const q = Math.sin(b.squash * Math.PI) * 0.16; p.tilt.scale.set(1 + q, 1 - q + (idle ? Math.sin(clock * 3 + b.i) * 0.012 : 0), 1 + q);
    p.wings.forEach(function (w, k) { const s = k ? 1 : -1; w.rotation.z = s * (b.joy ? 1.4 + Math.sin(b.joy * 26) * 0.6 : 0.22 + b.lie * 0.9); });
    b.shade.position.set(b.x + ox + 0.05, 0.045, b.z + oz - 0.03); b.shade.scale.setScalar(1 - hop * 0.5);

    b.fish.visible = !b.eaten; b.ring.visible = !b.eaten;
    b.fish.position.set(b.goal.x, 0.52 + Math.sin(clock * 3.2) * 0.08, b.goal.z); b.fish.rotation.y = Math.sin(clock * 1.6) * 0.7; b.fish.scale.setScalar(1.5);
    b.ring.position.set(b.goal.x, 0.07, b.goal.z); b.ring.scale.setScalar(1 + Math.sin(clock * 4) * 0.07);

    const a = b.snow.geometry.attributes.position;
    b.bits.forEach(function (s, k) {
      if (s.life <= 0) return;
      s.life -= dt; s.v[1] -= 9 * dt;
      a.setXYZ(k, a.getX(k) + s.v[0] * dt, s.life <= 0 ? -50 : Math.max(0.05, a.getY(k) + s.v[1] * dt), a.getZ(k) + s.v[2] * dt);
    });
    a.needsUpdate = true;
  }

  // 판이 칸의 빈자리(화살표 위쪽)에 꼭 맞게 카메라 거리와 중심을 맞춤
  function aim(b, vw, vh, cx, cy, w, h) {
    const cam = b.cam, t = Math.tan(cam.fov * Math.PI / 360), dist = Math.max(8.1 / (2 * t * (w / vh)), 6.9 / (2 * t * (h / vh)));
    cam.aspect = vw / vh; cam.setViewOffset(vw, vh, vw / 2 - cx, vh / 2 - cy, vw, vh);
    cam.position.set(b.root.position.x, dist * 0.83, 0.1 + dist * 0.56); cam.lookAt(b.root.position.x, 0, -0.3);
  }

  let ratio = Math.min(devicePixelRatio || 1, 1.5), size = '';
  function draw() {
    const base = canvas.getBoundingClientRect(), W = base.width, H = base.height;
    if (!W || !H) return;
    if (size !== W + 'x' + H + '@' + ratio) { size = W + 'x' + H + '@' + ratio; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }
    for (let i = 0; i < icePlayerCount; i++) {
      const zone = iceGetZone(i), wrap = document.getElementById('ice-wrap-' + i); if (!zone) continue;
      const z = zone.getBoundingClientRect(), w = wrap.getBoundingClientRect(), b = boards[i];
      aim(b, z.width, z.height, w.left - z.left + w.width / 2, w.top - z.top + w.height / 2, w.width, w.height);
      const x = z.left - base.left, y = base.bottom - z.bottom;
      renderer.setViewport(x, y, z.width, z.height); renderer.setScissor(x, y, z.width, z.height); renderer.render(scene, b.cam);
    }
  }
  let last = 0, slowT = 0, slowN = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const raw = (t - last) / 1000; last = t;
    if (!iceGameScreen.classList.contains('active') || !iceCurLevelDef || !boards[0].goal) { slowT = slowN = 0; return; }
    const dt = Math.min(0.05, Math.max(0, raw)); clock += dt;
    for (let i = 0; i < icePlayerCount; i++) if (boards[i].goal) animate(boards[i], dt);
    draw();
    slowT += raw; slowN++;   // 느린 기기에서는 해상도를 낮춤
    if (slowT > 2) { if (slowN / slowT < 38 && ratio > 0.75 && raw < 0.5) ratio = Math.max(0.75, ratio - 0.25); slowT = slowN = 0; }
  }

  // ── 빙판을 손가락으로 밀기 ──
  const starts = new Map();
  iceZonesWrap.addEventListener('pointerdown', function (e) {
    const wrap = e.target.closest('.ice-grid-wrap'); if (wrap) starts.set(e.pointerId, { x: e.clientX, y: e.clientY, i: +wrap.id.split('-').pop() });
  });
  addEventListener('pointermove', function (e) {
    const s = starts.get(e.pointerId); if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    starts.delete(e.pointerId);
    if (Math.abs(dx) > Math.abs(dy)) iceHandleMove(s.i, 0, Math.sign(dx)); else iceHandleMove(s.i, Math.sign(dy), 0);
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function (e) { starts.delete(e.pointerId); }); });

  // ── 첫 화면 그림 ──
  view.setBoard(0, ICE_LEVEL_LIBRARY[7], { row: 1, col: 1 }); animate(boards[0], 0.016);
  renderer.setPixelRatio(1); renderer.setSize(960, 560, false); renderer.setViewport(0, 0, 960, 560); renderer.setScissor(0, 0, 960, 560);
  aim(boards[0], 960, 560, 480, 290, 760, 520); renderer.render(scene, boards[0].cam);
  const img = new Image(); img.src = canvas.toDataURL('image/jpeg', 0.9); img.alt = '';
  document.querySelector('.intro-illustration').replaceChildren(img); size = '';

  // 이미 2D로 시작한 판이 있으면 그 판은 2D로 끝내고 다음 판부터 3D로 바꿈
  const turnOn = function () { if (iceGameScreen.classList.contains('active')) return false; document.body.classList.add('ice3d'); ice3D = view; requestAnimationFrame(frame); return true; };
  if (!turnOn()) { const id = setInterval(function () { if (turnOn()) clearInterval(id); }, 300); }
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
