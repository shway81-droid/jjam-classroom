/* shared/run-view3d.js — 달리기 퀴즈의 3D 화면 (맞춤법 달리기의 풍경과 네 친구를 옮김. 규칙은 run-quiz.js)
   게임의 view3d.js 가 풍경 색과 첫 그림의 간판만 정해서 부른다. 네 친구 모델은 assets/3d/runners/ 에 있다. */
import * as T from '../assets/3d/three.bundle.js';
const { SEG, LANE, BARREL_AT, STAR_AT, PLAYERS } = RUN;

export function world(look) { return function (canvas, S, lost) { return build(canvas, S, lost, look || {}); }; }

async function build(canvas, S, lost, look) {
  const FINISH = S.FINISH;
  const renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setScissorTest(true);
  const scene = new T.Scene(), SKY = look.sky || '#BFE8FF';
  scene.background = new T.Color(SKY);
  scene.fog = new T.Fog(SKY, 45, 125);
  scene.add(new T.HemisphereLight('#FFFFFF', '#B9CDA0', 2.7));
  const sun = new T.DirectionalLight('#FFF1D0', 2.2); sun.position.set(5, 9, 6); scene.add(sun);

  const loader = new T.GLTFLoader(), load = function (n) { return loader.loadAsync('../../assets/3d/' + (n === 'props' ? '' : 'runners/') + n + '.glb'); };
  const [propFile, ...charFiles] = await Promise.all([load('props')].concat(PLAYERS.map(function (p) { return load(p.model); })));

  // 배경 소품: 모양을 꺼내 가운데 맞춤
  const props = {};
  let map = null;
  propFile.scene.updateMatrixWorld(true);
  propFile.scene.children.forEach(function (n) {
    const parts = [];
    n.traverse(function (m) { if (m.isMesh) { map = m.material.map; parts.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); } });
    const g = T.mergeGeometries(parts), c = new T.Box3().setFromBufferAttribute(g.attributes.position).getCenter(new T.Vector3());
    props[n.name.slice(2)] = g.translate(-c.x, 0, -c.z);
  });
  const propMat = new T.MeshLambertMaterial({ map: map });
  const farMat = new T.MeshLambertMaterial({ map: map, fog: false, color: '#D5E8F2' });
  const landMat = new T.MeshLambertMaterial({ vertexColors: true });
  const put = function (name, x, y, z, s, ry) {
    return props[name].clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(s, s, s)));
  };
  const paint = function (g, fn) {
    const p = g.attributes.position, c = new Float32Array(p.count * 3), o = new T.Color();
    for (let i = 0; i < p.count; i++) { fn(o, p.getX(i), p.getZ(i)); o.toArray(c, i * 3); }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    return g;
  };

  // 땅 한 구간(60m)을 세 가지로 만들어 번갈아 이어 붙임
  const LEN = 60;
  const hill = function (x, z) {
    const d = Math.max(0, Math.abs(x) - 5.5);
    return Math.min(7, d * d * 0.02) + (d > 0 ? Math.sin(x * 0.5) * Math.sin(z * Math.PI * 4 / LEN) * Math.min(0.8, d * 0.12) : 0);
  };
  function makeChunk(seed) {
    let s = seed * 9973;
    const R = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const pick = function (a) { return a[Math.floor(R() * a.length)]; };
    const land = [], things = [], cA = new T.Color(look.grass || '#8CCB54'), cB = new T.Color(look.grass2 || '#B4E070');
    const g = new T.PlaneGeometry(110, LEN, 66, 30).rotateX(-Math.PI / 2).translate(0, 0, -LEN / 2);
    for (let i = 0; i < g.attributes.position.count; i++) g.attributes.position.setY(i, hill(g.attributes.position.getX(i), g.attributes.position.getZ(i)));
    g.computeVertexNormals();
    land.push(paint(g, function (o, x, z) { o.copy(cA).lerp(cB, 0.5 + 0.5 * Math.sin(x * 0.7) * Math.sin(z * Math.PI * 6 / LEN)); }));
    const flat = function (w, y, color) { land.push(paint(new T.PlaneGeometry(w, LEN).rotateX(-Math.PI / 2).translate(0, y, -LEN / 2), function (o) { o.set(color); })); };
    flat(7, 0.03, '#D9A866'); flat(6.3, 0.05, '#F0CE93');
    for (let i = 0; i < 15; i++) land.push(paint(new T.PlaneGeometry(0.18, 1.8).rotateX(-Math.PI / 2).translate(0, 0.07, -2 - i * 4), function (o) { o.set('#FFF3D6'); }));
    const shade = function (x, z, r) {
      const c = new T.CircleGeometry(r, 14).rotateX(-Math.PI / 2).translate(x + r * 0.25, 0, z - r * 0.2), p = c.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i)) + 0.08);
      land.push(paint(c, function (o) { o.set('#6FAE43'); }));
    };
    const plant = function (name, x, z, k, r) { things.push(put(name, x, hill(x, z) - 0.05, z, k, R() * 6.3)); if (r) shade(x, z, r); };
    [-1, 1].forEach(function (side) {
      for (let i = 0; i < 7; i++) { const k = 4 + R() * 1.6; plant(pick(['tree_single_A', 'tree_single_B']), side * (6 + R() * 2.5), -(i + 0.2 + R() * 0.6) * LEN / 7, k, k * 0.36); }
      for (let i = 0; i < 6; i++) plant(pick(['trees_A_medium', 'trees_B_medium', 'trees_A_large']), side * (14 + R() * 8), -(i + R()) * LEN / 6, 5 + R() * 2, 4);
      for (let i = 0; i < 3; i++) plant(pick(['hills_A_trees', 'mountain_A_grass']), side * (30 + R() * 10), -(i + R()) * LEN / 3, 8 + R() * 3);
      for (let i = 0; i < 5; i++) plant(pick(['rock_single_A', 'rock_single_C', 'rock_single_E']), side * (4.3 + R() * 1.2), -R() * LEN, 2.4 + R() * 1.6);
      for (let i = 0; i < 4; i++) { const z = -(seed * 7 + i * 4.4 + (side > 0 ? 22 : 4)) % LEN; things.push(put('fence_wood_straight', side * 4.2, 0, z, 3.8, 0)); }
    });
    const hs = seed % 2 ? 1 : -1, hx = hs * 10.5;
    things.push(put(['building_home_A_red', 'building_windmill_blue', 'building_home_B_green'][seed % 3], hx, hill(hx, -26) - 0.1, -26, 6, -hs * 1.2)); shade(hx, -26, 3.4);
    things.push(put(['building_home_B_red', 'building_home_A_blue', 'building_home_A_red'][seed % 3], -hx, hill(-hx, -48) - 0.1, -48, 5.6, hs * 1.3)); shade(-hx, -48, 3.2);
    return [T.mergeGeometries(land.map(function (q) { q.deleteAttribute('uv'); return q; })), T.mergeGeometries(things)];
  }
  const chunks = [1, 2, 3].map(makeChunk);
  for (let i = -1; i * LEN < FINISH + 140; i++) {
    const c = chunks[(i + 3) % 3];
    [[c[0], landMat], [c[1], propMat]].forEach(function (x) { const m = new T.Mesh(x[0], x[1]); m.position.z = -i * LEN; m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); });
  }

  // 먼 산과 구름: 달리는 사람을 따라감
  const far = [];
  for (let i = 0; i < 13; i++) far.push(put(i % 2 ? 'mountain_A_grass' : 'mountain_B_grass_trees', (i - 6) * 27, -4, -150 - (i % 3) * 14, 17 + (i % 4) * 2.5, i));
  const sky = [];
  for (let i = 0; i < 9; i++) sky.push(put(i % 2 ? 'cloud_big' : 'cloud_small', (i - 4) * 27, 38 + (i * 7) % 16, -130, 5, 0.3));
  const farMesh = new T.Mesh(T.mergeGeometries(far), farMat); farMesh.frustumCulled = false; scene.add(farMesh);
  const cloudMesh = new T.Mesh(T.mergeGeometries(sky), new T.MeshLambertMaterial({ color: '#FFFFFF', emissive: '#9FC4DA', fog: false })); cloudMesh.frustumCulled = false; farMesh.add(cloudMesh);

  // 뛰어넘을 통 (모두 같은 자리)
  S.BARRELS.forEach(function (n) {
    const row = T.mergeGeometries([-2.4, -1.45, -0.5, 0.5, 1.45, 2.4].map(function (x, i) { return put('barrel', x, 0.05, 0, 4.4, i); }));
    const m = new T.Mesh(row, propMat); m.position.z = -(n * SEG + BARREL_AT); scene.add(m);
  });

  // 결승선
  const goal = new T.Group(); goal.position.z = -FINISH;
  const pole = new T.CylinderGeometry(0.2, 0.2, 6, 10), red = new T.MeshLambertMaterial({ color: '#E8483B' });
  [-3.7, 3.7].forEach(function (x) { const m = new T.Mesh(pole, red); m.position.set(x, 3, 0); goal.add(m); });
  const flagTex = drawTex(T, 1024, 200, function (c) {
    for (let i = 0; i < 32; i++) for (let j = 0; j < 6; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#2A2F36'; c.fillRect(i * 32, j * 34, 32, 34); }
    c.fillStyle = '#E8483B'; c.fillRect(290, 22, 444, 156);
    c.fillStyle = '#fff'; c.font = '900 116px "Pretendard Variable", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('도착', 512, 104);
  });
  const banner = new T.Mesh(new T.PlaneGeometry(7.6, 1.5), new T.MeshBasicMaterial({ map: flagTex, side: T.DoubleSide })); banner.position.y = 5.3; goal.add(banner);
  scene.add(goal);

  // 플레이어마다 따로 보이는 것: 층(layer)을 나눠 자기 화면에만 그림
  const starShape = new T.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.2 : 0.42, a = i * Math.PI / 5 + Math.PI / 2; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const starGeo = new T.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2 }).translate(0, 0, -0.06);
  const starMat = new T.MeshLambertMaterial({ color: '#FFC21A', emissive: '#8A5200' });
  // 문: 두 기둥과 간판, 가운데에서 갈라져 열리는 문짝 두 장
  const postGeo = T.mergeGeometries([new T.BoxGeometry(0.24, 3.1, 0.3).translate(-1.36, 1.55, 0), new T.BoxGeometry(0.24, 3.1, 0.3).translate(1.36, 1.55, 0)]);
  const signGeo = new T.BoxGeometry(2.96, 1.48, 0.24), leafGeo = new T.BoxGeometry(1.22, 2.9, 0.12).translate(0.61, 1.47, 0), knobGeo = new T.SphereGeometry(0.1, 10, 8).translate(1.02, 1.4, 0.12);
  const knobMat = new T.MeshLambertMaterial({ color: '#FFE08A' });
  const actors = PLAYERS.map(function (p, i) {
    const own = function (o) { o.traverse(function (x) { x.layers.set(i + 1); }); scene.add(o); return o; };
    const cam = new T.PerspectiveCamera(58, 1, 0.1, 260); cam.layers.enable(i + 1);
    const body = charFiles[i].scene; body.scale.setScalar(0.92);
    body.traverse(function (m) { if (m.isMesh) { m.frustumCulled = false; m.material = new T.MeshLambertMaterial({ map: m.material.map }); } });
    own(body);
    const mixer = new T.AnimationMixer(body), clips = {};
    charFiles[i].animations.forEach(function (a) { clips[a.name] = mixer.clipAction(a); });
    clips.Hit_A.setLoop(T.LoopOnce); clips.Hit_A.clampWhenFinished = true;
    const ring = own(new T.Mesh(new T.CircleGeometry(0.72, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.55, depthWrite: false })));
    const stars = STAR_AT.map(function () { return own(new T.Mesh(starGeo, starMat)); });
    const gates = [0, 1].map(function () {   // 지나간 문과 다음 문을 번갈아 씀
      const g = new T.Group();
      g.userData.sides = [-1, 1].map(function (side) {
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
        const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
        const post = new T.Mesh(postGeo), face = new T.Mesh(signGeo, new T.MeshBasicMaterial({ map: tex }));
        post.position.x = side * LANE; face.position.set(side * LANE, 3.78, 0); g.add(post, face);
        const leaves = [-1, 1].map(function (h) {   // 경첩은 기둥 쪽
          const hinge = new T.Group(), leaf = new T.Mesh(leafGeo), knob = new T.Mesh(knobGeo, knobMat);
          hinge.position.x = side * LANE + h * 1.24; hinge.userData.h = h; hinge.add(leaf, knob); g.add(hinge); return { hinge: hinge, leaf: leaf };
        });
        return { side: side, cv: cv, tex: tex, post: post, leaves: leaves, open: 0 };
      });
      return own(g);
    });
    // 반짝이 조각
    const N = 36, pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3));
    const burst = own(new T.Points(pg, new T.PointsMaterial({ color: '#FFD84A', size: 0.32, transparent: true, depthWrite: false }))); burst.frustumCulled = false; burst.visible = false;
    return { cam: cam, body: body, mixer: mixer, clips: clips, now: null, ring: ring, stars: stars, gates: gates, burst: burst, vel: new Float32Array(N * 3), burstT: 9 };
  });

  const w = { T: T, renderer: renderer, scene: scene, far: farMesh, actors: actors, ratio: Math.min(devicePixelRatio || 1, 1.5) };
  canvas.addEventListener('webglcontextlost', lost);
  return Object.assign({ portrait: portrait(w, look) }, driver(w, S));
}

function drawTex(T, w, h, fn) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'));
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
}

function play(a, name, once) {
  if (a.now === name && !once) return;
  const next = a.clips[name], prev = a.clips[a.now];
  next.reset().fadeIn(0.12).play(); if (prev && prev !== next) prev.fadeOut(0.12);
  a.now = name;
}

// 첫 화면 그림: 네 친구를 한 번만 찍어 둠
function portrait(w, look) {
  const T = w.T, r = w.renderer, cam = new T.PerspectiveCamera(21, 2.3, 0.1, 100);
  cam.position.set(0, 1.8, 13.5); cam.lookAt(0, 1.22, 0);
  w.actors.forEach(function (a, i) {
    cam.layers.enable(i + 1); a.body.position.set((i - 1.5) * 2.4, 0, 0); a.body.rotation.y = -(i - 1.5) * 0.12;
    a.gates.concat(a.stars).forEach(function (o) { o.visible = false; }); a.ring.visible = false;
    play(a, i % 2 ? 'Cheer' : 'Idle'); a.mixer.update(0.7);
  });
  cam.layers.disable(0);
  const lights = w.scene.children.filter(function (o) { return o.isLight; });
  lights.forEach(function (l) { l.layers.enable(1); });
  const bg = w.scene.background; w.scene.background = null;
  r.setPixelRatio(1); r.setSize(1150, 500, false); r.setViewport(0, 0, 1150, 500); r.setScissor(0, 0, 1150, 500);
  r.setClearColor(0, 0); r.render(w.scene, cam);
  const cv = document.createElement('canvas'); cv.width = 1150; cv.height = 500; const c = cv.getContext('2d');
  c.beginPath(); c.roundRect(0, 0, 1150, 500, 60); c.clip();
  const sky = c.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, '#9BDCFF'); sky.addColorStop(0.72, '#DDF5FF'); sky.addColorStop(0.73, '#9BD65F'); sky.addColorStop(1, '#7CC043');
  c.fillStyle = sky; c.fillRect(0, 0, 1150, 500); c.drawImage(r.domElement, 0, 0);
  (look.boards || []).forEach(function (t, k) {   // 양옆에 세운 간판
    const x = k ? 975 : 35; c.fillStyle = '#7A5230'; c.fillRect(x + 62, 200, 16, 190); c.save(); c.translate(x, 120); runSign(c, 140, 110, t[0], '', t[1]); c.restore();
  });
  w.scene.background = bg;
  return cv.toDataURL('image/png');
}


// ── 규칙 쪽에서 부르는 창구 ──
function driver(w, S) {
  let slowT = 0, slowN = 0;
  function mark(a, r, n) {   // 문 n 의 간판을 지금 상태로 그림
    const q = r.qs[n];
    a.gates[n % 2].userData.sides.forEach(function (d) {
      const text = d.side < 0 ? q.left : q.right, color = S.door(text);
      runSign(d.cv.getContext('2d'), 512, 256, text, !r.look[n] ? '' : d.side === q.side ? 'ok' : 'no', color); d.tex.needsUpdate = true;
      d.post.material = matFor(color); d.leaves.forEach(function (l) { l.leaf.material = d.post.material; });
    });
  }
  const mats = {};
  function matFor(color) { return mats[color] = mats[color] || new T.MeshLambertMaterial({ color: color }); }
  function setGate(a, r, n) {
    const g = a.gates[n % 2]; if (n >= S.TOTAL) return;
    g.userData.n = n; g.visible = true; g.position.z = -(n + 1) * SEG; g.userData.sides.forEach(function (d) { d.open = 0; }); mark(a, r, n);
  }
  function sparkle(a, r, color) {
    const p = a.burst.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) {
      p.setXYZ(k, r.x, 1.4, -r.d - 1);
      a.vel[k * 3] = (Math.random() - 0.5) * 9; a.vel[k * 3 + 1] = 2 + Math.random() * 6; a.vel[k * 3 + 2] = -r.v - Math.random() * 6;
    }
    p.needsUpdate = true; a.burst.material.color.set(color); a.burst.visible = true; a.burstT = 0;
  }
  return {
    ratio: function () { return w.ratio; },
    begin: function (runners) {
      w.actors.forEach(function (a, i) {
        const r = runners[i], on = !!r;
        a.gates.concat(a.stars, [a.body, a.ring]).forEach(function (o) { o.visible = on; }); a.burst.visible = false; a.burstT = 9; a.wait = 0;
        if (!on) return;
        a.body.rotation.set(0, Math.PI, 0); play(a, 'Running_A'); setGate(a, r, 0); setGate(a, r, 1);
      });
    },
    act: function (r, what, n) {
      const a = w.actors[r.i];
      if (what === 'run') play(a, 'Running_A');
      else if (what === 'jump') play(a, 'Jump_Idle');
      else if (what === 'bump') play(a, 'Hit_A', true);
      else if (what === 'goal') { play(a, 'Cheer'); sparkle(a, r, PLAYERS[r.i].color); }
      else { mark(a, r, n); a.wait = n + 2; if (what === 'ok') sparkle(a, r, '#FFD84A'); else play(a, 'Hit_A', true); }
    },
    draw: function (runners, dt, raw) {
      const cv = w.renderer.domElement, box = cv.getBoundingClientRect(), key = box.width + 'x' + box.height + '@' + w.ratio;
      if (!box.width || !box.height) return;
      if (w.size !== key) { w.size = key; w.renderer.setPixelRatio(w.ratio); w.renderer.setSize(box.width, box.height, false); }
      runners.forEach(function (r) {
        const a = w.actors[r.i], z = -r.d;
        if (a.wait && r.d > (a.wait - 1) * SEG + 9) { setGate(a, r, a.wait); a.wait = 0; }   // 지나간 문은 화면 뒤로 사라진 다음에 옮김
        a.body.position.set(r.x, r.y + 0.06, z);
        a.body.rotation.y += ((r.time ? 0 : Math.PI + (r.x - r.lane * LANE) * 0.35) - a.body.rotation.y) * Math.min(1, dt * 9);
        a.ring.position.set(r.x, 0.1, z); a.ring.scale.setScalar(1 - Math.min(0.5, r.y * 0.3));
        a.clips.Running_A.timeScale = Math.max(0.6, r.v / 10); a.mixer.update(dt);
        a.stars.forEach(function (m, k) { m.visible = !r.got[k]; m.position.set(r.starLane * LANE, 1.15, -(r.starSeg * SEG + STAR_AT[k])); m.rotation.y = S.clock * 3; });
        // 다가간 쪽 문만 앞으로 열림: 고른 문이 열릴 뿐, 답을 알려 주지는 않음
        a.gates.forEach(function (g) {
          const near = -g.position.z - r.d;
          g.userData.sides.forEach(function (d) {
            const go = d.side === r.lane && near < 9 && near > -1 ? 1 : near <= -1 ? d.open : 0; d.open += (go - d.open) * Math.min(1, dt * 9);
            d.leaves.forEach(function (l) { l.hinge.rotation.y = l.hinge.userData.h < 0 ? d.open * 1.75 : Math.PI - d.open * 1.75; });
          });
        });
        if (a.burstT < 1) {
          a.burstT += dt; const p = a.burst.geometry.attributes.position;
          for (let k = 0; k < p.count; k++) { a.vel[k * 3 + 1] -= 12 * dt; p.setXYZ(k, p.getX(k) + a.vel[k * 3] * dt, p.getY(k) + a.vel[k * 3 + 1] * dt, p.getZ(k) + a.vel[k * 3 + 2] * dt); }
          p.needsUpdate = true; a.burst.material.opacity = 1 - a.burstT;
        } else a.burst.visible = false;
        // 이 사람 칸에 그림
        const b = r.zone.getBoundingClientRect(), cam = a.cam, asp = b.width / b.height, back = asp < 0.75 ? 9.2 : 8.4, x = b.left - box.left, y = box.bottom - b.bottom;
        cam.aspect = asp; cam.fov = (asp < 0.75 ? 62 : 54) + Math.max(0, r.v - RUN.SPEED.base) * 1.1; cam.updateProjectionMatrix();
        cam.position.set(r.x * 0.45, 4.5, z + back); cam.lookAt(r.x * 0.45, asp < 0.75 ? 2.1 : 0.5, z - 7);
        w.far.position.z = z;
        w.renderer.setViewport(x, y, b.width, b.height); w.renderer.setScissor(x, y, b.width, b.height); w.renderer.render(w.scene, cam);
      });
      // 느린 기기에서는 해상도를 낮춤
      slowT += raw; slowN++;
      if (slowT > 2) { if (slowN / slowT < 38 && w.ratio > 0.75 && raw < 0.5) w.ratio = Math.max(0.75, w.ratio - 0.25); slowT = slowN = 0; }
    },
  };
}
