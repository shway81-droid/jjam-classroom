/* assets/3d/kit.js — 짬짬이 3D 게임이 함께 쓰는 부품
   규칙과 점수는 각 게임의 game.js 가 맡고, view3d.js 는 이 부품으로 보여 주기만 함.
   3D를 못 쓰는 기기에서는 원래 2D 화면이 그대로 나옴

   짬짬이 게임(3D)의 game3d/assets/3d/ 를 2026-12-24 22:10 에 복사했음. 그 뒤로는 따로 고침.
   퀴즈에만 더한 것: s.orbit·s.turn(빙 돌려 보는 카메라) · o.host(그릴 칸) · o.css(false 면 kit.css 를 안 씀) · label(글자판) */
import * as T from './three.bundle.js';
export { T };

export const PLAYER = ['#0288D1', '#E53935', '#388E3C', '#F57C00'];
const V = T.Vector3;

// ── 모양 만들기: 색을 꼭짓점에 넣어 한 덩어리로 합침 (그리는 횟수를 줄임) ──
export function tint(g, color) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new T.Color(color);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  return g;
}
export const merge = function (list) { return T.mergeGeometries(list); };
export const ball = function (color, x, y, z, sx, sy, sz) { return tint(new T.SphereGeometry(1, 22, 15).scale(sx, sy || sx, sz || sx).translate(x, y, z), color); };
export const box = function (color, x, y, z, w, h, d) { return tint(new T.BoxGeometry(w, h, d).translate(x, y, z), color); };
export const cyl = function (color, x, y, z, top, bottom, h, seg) { return tint(new T.CylinderGeometry(top, bottom, h, seg || 24).translate(x, y, z), color); };
export const cone = function (color, x, y, z, r, h, seg) { return tint(new T.ConeGeometry(r, h, seg || 16).translate(x, y, z), color); };
export const torus = function (color, x, y, z, R, r) { return tint(new T.TorusGeometry(R, r, 10, 36).rotateX(Math.PI / 2).translate(x, y, z), color); };
// 모서리를 둥글린 상자
export function rbox(color, x, y, z, w, h, d, r) {
  r = r || 0.08;
  const a = w / 2 - r, b = d / 2 - r, s = new T.Shape();
  s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b);
  const g = new T.ExtrudeGeometry(s, { depth: h - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2 });
  return tint(g.rotateX(-Math.PI / 2).translate(x, y - h / 2 + r, z), color);
}
export function star(color, R, h) {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, k = i % 2 ? R * 0.48 : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
  return tint(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }).translate(0, 0, -h / 2), color);
}

export const paint = new T.MeshLambertMaterial({ vertexColors: true });
export const flat = new T.MeshBasicMaterial({ vertexColors: true });
export const glass = function (color, opacity) { return new T.MeshLambertMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false }); };
export const mesh = function (geo, mat) { return new T.Mesh(Array.isArray(geo) ? merge(geo) : geo, mat || paint); };
const shadeGeo = new T.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2);
const shadeMat = new T.MeshBasicMaterial({ color: '#1E3A4C', transparent: true, opacity: 0.26, depthWrite: false });
export const shadow = function (size) { const m = new T.Mesh(shadeGeo, shadeMat); m.scale.set(size, 1, size); m.position.y = 0.02; return m; };
export const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
export const ease = function (k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2; };
export const random = function (seed) { return function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; };

// ── 나무·바위·구름 (무료 모델) ──
let propsReady = null;
export function props() {
  propsReady = propsReady || new T.GLTFLoader().loadAsync('../../assets/3d/props.glb').then(function (file) {
    const shape = {}; let map = null;
    file.scene.updateMatrixWorld(true);
    file.scene.children.forEach(function (n) {
      const parts = [];
      n.traverse(function (m) { if (m.isMesh) { map = m.material.map; parts.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); } });
      const g = T.mergeGeometries(parts), c = new T.Box3().setFromBufferAttribute(g.attributes.position).getCenter(new V());
      shape[n.name.slice(2)] = g.translate(-c.x, 0, -c.z);
    });
    return { shape: shape, mat: new T.MeshLambertMaterial({ map: map }) };
  });
  return propsReady;
}
// 이름·크기·자리 목록을 한 덩어리로 합침: [이름, x, y, z, 크기]
export function plant(p, list) {
  return new T.Mesh(T.mergeGeometries(list.map(function (t, i) { return p.shape[t[0]].clone().rotateY(i * 1.7).scale(t[4], t[4], t[4]).translate(t[1], t[2], t[3]); })), p.mat);
}

// 그림 글자(이모지)를 판에 붙임
export function emoji(text, size) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 70);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: map, transparent: true, alphaTest: 0.2 }));
}
// 글자판. o: { w, h 크기, color 글자색, bg 바탕색, r 둥글기, px 글자 크기 }
export function label(text, o) {
  const k = 160, c = document.createElement('canvas'), W = c.width = Math.round(o.w * k), H = c.height = Math.round(o.h * k), x = c.getContext('2d');
  if (o.bg) { x.fillStyle = o.bg; x.beginPath(); x.roundRect(0, 0, W, H, (o.r || 0) * k); x.fill(); }
  let px = (o.px || o.h * 0.72) * k; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = o.color || '#1C2333';
  do { x.font = '900 ' + px + 'px "Pretendard Variable", sans-serif'; px *= 0.94; } while (x.measureText(text).width > W * 0.92);
  x.fillText(text, W / 2, H * 0.54);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(o.w, o.h), new T.MeshBasicMaterial({ map: map, transparent: true, alphaTest: 0.05, side: o.both ? T.DoubleSide : 0 }));
}
// 묶음을 비우고 메모리도 돌려줌 (keep: 함께 쓰는 모양이면 지우지 않음)
export function clear(g, keep) {
  g.children.slice().forEach(function (m) { g.remove(m); if (!keep) m.traverse(function (n) { if (n.geometry) n.geometry.dispose(); if (n.material && n.material.map) { n.material.map.dispose(); n.material.dispose(); } }); });
}

// ── 어린이 캐릭터 ── 앞쪽 +z, 발바닥 y=0, 키 약 1
export function kid(color) {
  const g = new T.Group(), body = new T.Group(), skin = '#FFD2A8', hair = '#5B3A22'; g.add(body);
  body.add(mesh([
    ball(color, 0, 0.36, 0, 0.19, 0.2, 0.16), ball(skin, 0, 0.72, 0, 0.23, 0.22, 0.21),
    ball(hair, 0, 0.8, -0.05, 0.245, 0.2, 0.22), ball(color, 0, 0.86, -0.02, 0.24, 0.13, 0.23), box(color, 0, 0.84, 0.23, 0.3, 0.035, 0.18),
    ball('#2B2118', -0.085, 0.71, 0.195, 0.03, 0.042, 0.02), ball('#2B2118', 0.085, 0.71, 0.195, 0.03, 0.042, 0.02), ball('#F2A07B', 0, 0.655, 0.215, 0.035, 0.018, 0.012),
    ball('#FFCA28', 0, 0.38, -0.17, 0.14, 0.15, 0.08)]));
  const limb = function (c, x, y, len, r, tip) { const m = mesh([cyl(c, 0, -len / 2, 0, r, r, len, 10), ball(tip, 0, -len, 0.02, r * 1.25, r, r * 1.5)]); m.position.set(x, y, 0); body.add(m); return m; };
  const legs = [limb('#3E4E68', -0.08, 0.22, 0.18, 0.06, '#FFFFFF'), limb('#3E4E68', 0.08, 0.22, 0.18, 0.06, '#FFFFFF')];
  const arms = [limb(color, -0.19, 0.45, 0.17, 0.045, skin), limb(color, 0.19, 0.45, 0.17, 0.045, skin)];
  return {
    g: g,
    // walk: 0~1 걷기 세기, t: 시간, push: 팔 앞으로, joy: 만세
    pose: function (t, walk, push, joy) {
      const s = Math.sin(t * 16) * 0.9 * walk;
      legs[0].rotation.x = s; legs[1].rotation.x = -s;
      arms.forEach(function (a, i) { const side = i ? 1 : -1; a.rotation.x = joy ? 0 : push ? -1.45 : side * s; a.rotation.z = joy ? side * (2.5 + Math.sin(t * 14) * 0.25) : side * 0.18; });
      body.position.y = joy ? Math.abs(Math.sin(t * 7)) * 0.3 : Math.abs(Math.sin(t * 16)) * 0.05 * walk;
      body.scale.y = 1 + (walk || joy ? 0 : Math.sin(t * 3) * 0.018);
    },
  };
}

// ── 화면 한 칸 (플레이어마다 하나) ──
const dotMap = (function () {
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); return new T.CanvasTexture(c);
})();
const BITS = 90;
function makeSlot(i, o) {
  const scene = new T.Scene(), root = new T.Group();
  scene.background = new T.Color(o.sky || '#8FD3F4'); scene.add(root);
  scene.add(new T.HemisphereLight('#FFFFFF', o.ground || '#8AA8B8', 2.1));
  const sun = new T.DirectionalLight('#FFF1D8', 1.8); sun.position.set(-6, 9, 6); scene.add(sun);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(BITS * 3).fill(-99), 3));
  geo.setAttribute('color', new T.BufferAttribute(new Float32Array(BITS * 3).fill(1), 3));
  const dust = new T.Points(geo, new T.PointsMaterial({ size: 0.2, map: dotMap, alphaTest: 0.5, vertexColors: true })); dust.frustumCulled = false; scene.add(dust);
  const bits = Array.from({ length: BITS }, function () { return { life: 0, v: [0, 0, 0] }; }); let next = 0;
  const cam = new T.PerspectiveCamera(o.fov || 30, 1, 0.1, 400), col = new T.Color();
  let key = '', min = new V(-1, 0, -1), max = new V(1, 0, 1), dir = new V(0, 1, 1);
  const s = {
    i: i, scene: scene, root: root, cam: cam, tweens: [], zone: null, area: null, wide: 1, dust: dust,
    // 이 상자가 빈자리(area)에 꼭 들어오게 카메라를 맞춤. tilt: 내려다보는 각도(도)
    fit: function (a, b, tilt) { min.set(a[0], a[1], a[2]); max.set(b[0], b[1], b[2]); const r = tilt * Math.PI / 180; dir.set(0, Math.sin(r), Math.cos(r)); key = ''; },
    // 빙 돌려 보는 카메라. { c: [x,y,z] 가운데, w·h: 화면에 들어올 크기, az: 옆으로 돈 각도, el: 내려다보는 각도 }(도). 멀리서 좁게 봐서 원근이 거의 없음
    orbit: null, held: false,
    // orbit 을 sec 초 동안 바꿈. to 에는 바꿀 것만. held(손으로 돌리는 중)면 멈춤
    turn: function (to, sec, wait) {
      let from = null;
      return s.tween(sec, function (k) {
        if (s.held) return;
        from = from || Object.assign({}, s.orbit); const e = ease(k);
        ['az', 'el', 'w', 'h'].forEach(function (n) { if (to[n] !== undefined) s.orbit[n] = from[n] + (to[n] - from[n]) * e; });
        if (to.c) s.orbit.c = from.c.map(function (a, i) { return a + (to.c[i] - a) * e; });
      }, null, wait);
    },
    aim: function (z, a) {
      s.zone = z; s.area = a; s.wide = a.width / Math.max(1, a.height);
      if (s.orbit && a.width && a.height) {
        const b = s.orbit, A = b.az * Math.PI / 180, E = b.el * Math.PI / 180, t = 2 * Math.tan(cam.fov * Math.PI / 360);
        const d = Math.max(b.w * z.height / a.width, b.h * z.height / a.height) / t, m = new V(b.c[0], b.c[1], b.c[2]);
        cam.aspect = z.width / z.height; cam.far = d + 60; cam.near = Math.max(0.5, d - 60);
        cam.up.set(-Math.sin(A) * Math.sin(E), Math.cos(E), -Math.cos(A) * Math.sin(E));
        cam.position.set(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)).multiplyScalar(d).add(m); cam.lookAt(m);
        cam.setViewOffset(z.width, z.height, z.width / 2 - (a.left - z.left + a.width / 2), z.height / 2 - (a.top - z.top + a.height / 2), z.width, z.height);
        cam.updateMatrixWorld(); key = ''; return;
      }
      const k = [z.width, z.height, a.left - z.left, a.top - z.top, a.width, a.height].map(Math.round).join();
      if (k === key || !a.width || !a.height) return; key = k;
      const mid = min.clone().add(max).multiplyScalar(0.5), p = new V(); let lo = 1, hi = 300, r;
      cam.aspect = z.width / z.height; cam.clearViewOffset();
      const measure = function (d) {
        cam.position.copy(mid).addScaledVector(dir, d); cam.lookAt(mid); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        for (let n = 0; n < 8; n++) {
          p.set(n & 1 ? max.x : min.x, n & 2 ? max.y : min.y, n & 4 ? max.z : min.z).project(cam);
          if (Math.abs(p.z) > 1) return null;
          x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
        }
        return { x0: x0, x1: x1, y0: y0, y1: y1 };
      };
      for (let n = 0; n < 26; n++) {
        const d = (lo + hi) / 2; r = measure(d);
        if (!r || (r.x1 - r.x0) * z.width / 2 > a.width || (r.y1 - r.y0) * z.height / 2 > a.height) lo = d; else hi = d;
      }
      r = measure(hi);
      const px = ((r.x0 + r.x1) / 2 + 1) / 2 * z.width, py = (1 - (r.y0 + r.y1) / 2) / 2 * z.height;
      cam.setViewOffset(z.width, z.height, px - (a.left - z.left + a.width / 2), py - (a.top - z.top + a.height / 2), z.width, z.height);
      cam.updateProjectionMatrix();
    },
    // 화면 좌표 → 축(axis)이 value 인 평면 위의 점
    hit: function (x, y, axis, value) {
      const o3 = cam.position, d = new V((x - s.zone.left) / s.zone.width * 2 - 1, 1 - (y - s.zone.top) / s.zone.height * 2, 0.5).unproject(cam).sub(o3);
      const t = (value - o3[axis]) / d[axis]; return d.multiplyScalar(t).add(o3);
    },
    toScreen: function (x, y, z) { const p = new V(x, y, z).project(cam); return { x: s.zone.left + (p.x + 1) / 2 * s.zone.width, y: s.zone.top + (1 - p.y) / 2 * s.zone.height }; },
    // 가장 가까운 것 고르기: points = [[x,y,z], ...]
    nearest: function (x, y, points) {
      let best = -1, far = 1e9;
      points.forEach(function (q, n) { const p = s.toScreen(q[0], q[1], q[2]), d = Math.hypot(p.x - x, (p.y - y) * (q[3] || 1)); if (d < far) { far = d; best = n; } });
      return best;
    },
    tween: function (sec, fn, done, wait) { const t = { t: -(wait || 0), sec: sec, fn: fn, done: done }; s.tweens.push(t); return t; },
    puff: function (n, x, y, z, q) {
      q = q || {}; const w = q.spread === undefined ? 2.4 : q.spread, v = q.v || [0, 0, 0], up = q.up === undefined ? 2 : q.up;
      for (let k = 0; k < n; k++) {
        const j = next++ % BITS, b = bits[j]; b.life = (q.life || 0.6) * (0.7 + Math.random() * 0.5); b.g = q.g === undefined ? 9 : q.g; b.floor = q.floor === undefined ? -99 : q.floor;
        b.v = [v[0] + (Math.random() - 0.5) * w, v[1] + up * (0.5 + Math.random()), v[2] + (Math.random() - 0.5) * w];
        geo.attributes.position.setXYZ(j, x, y, z); col.set(Array.isArray(q.color) ? q.color[k % q.color.length] : q.color || '#FFFFFF'); geo.attributes.color.setXYZ(j, col.r, col.g, col.b);
      }
      geo.attributes.color.needsUpdate = true;
    },
    confetti: function (x, y, z) { s.puff(46, x, y, z, { color: ['#FFCA28', '#EF5350', '#29B6F6', '#66BB6A', '#FFFFFF'], up: 6, spread: 6, life: 1.3 }); },
    step: function (dt) {
      const run = s.tweens; s.tweens = [];
      run.forEach(function (t) {
        if (t.off) return;
        t.t += dt; if (t.t < 0) { s.tweens.push(t); return; }
        const k = Math.min(1, t.t / t.sec); t.fn(k);
        if (k < 1) s.tweens.push(t); else if (t.done) t.done();
      });
      const a = geo.attributes.position; let any = false;
      bits.forEach(function (b, j) {
        if (b.life <= 0) return; any = true;
        b.life -= dt; b.v[1] -= b.g * dt;
        a.setXYZ(j, a.getX(j) + b.v[0] * dt, b.life <= 0 ? -99 : Math.max(b.floor, a.getY(j) + b.v[1] * dt), a.getZ(j) + b.v[2] * dt);
      });
      if (any) a.needsUpdate = true;
    },
    say: function (text) {
      const el = document.createElement('div'); el.className = 'k3-say'; el.textContent = text;
      const host = s.areaEl; if (!host) return; const old = host.querySelector('.k3-say'); if (old) old.remove();
      host.appendChild(el); el.addEventListener('animationend', function () { el.remove(); });
    },
  };
  return s;
}

/* 게임 시작점
   o.max     칸 수(최대 인원)      o.single  판 하나를 함께 쓰는 게임이면 그 자리의 선택자
   o.make    (slot) → 칸마다 필요한 것 만들기      o.tick (slot, dt, t)
   o.demo    (slot) 첫 화면 그림용 상태            o.api  game.js 가 window.game3D 로 부르는 함수들
   o.tap / o.swipe / o.drag  손가락 입력           o.zone 칸 선택자 */
export async function start(o) {
  if (o.css !== false) {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '../../assets/3d/kit.css';
  const cssReady = new Promise(function (ok, no) { css.onload = ok; css.onerror = no; }); document.head.appendChild(css); await cssReady;
  }
  const screen = document.getElementById('gameScreen'), canvas = document.createElement('canvas'), host = o.host ? document.querySelector(o.host) : screen;
  canvas.className = 'k3-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const gl = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); gl.setScissorTest(true);
  const slots = Array.from({ length: o.single ? 1 : o.max }, function (_, i) { return makeSlot(i, o); });
  slots.forEach(function (s) { o.make(s); });

  // 첫 화면 그림
  let art = document.querySelector(o.art || '.intro-illustration, .intro-preview');
  if (!art) { art = document.createElement('div'); art.className = 'intro-preview'; document.querySelector('.intro-body').prepend(art); }
  if (o.quiz) document.body.classList.add('k3-quiz');   // 위: 함께 보는 문제, 아래: 답 단추
  Object.keys(o.texts || {}).forEach(function (q) { const el = document.querySelector(q); if (el) el.textContent = o.texts[q]; });
  if (art && o.demo) {
    const s = slots[0], W = 960, H = 540, m = o.demoPad || 20; o.demo(s);
    s.aim({ left: 0, top: 0, width: W, height: H }, { left: m, top: m, width: W - m * 2, height: H - m * 2 });
    for (let n = 0; n < (o.demoSteps || 1); n++) { s.step(1 / 60); o.tick(s, 1 / 60, n / 60); }
    gl.setPixelRatio(1); gl.setSize(W, H, false); gl.setViewport(0, 0, W, H); gl.setScissor(0, 0, W, H); gl.render(s.scene, s.cam);
    const img = new Image(); img.alt = ''; img.src = canvas.toDataURL('image/jpeg', 0.9); art.replaceChildren(img); art.classList.add('k3-intro');
    if (o.reset) o.reset(s);
  }
  screen.prepend(canvas);

  const places = function () {
    if (o.single) { const a = document.querySelector(o.single); a.classList.add('k3-area'); a.k3 = slots[0]; slots[0].areaEl = a; return [[host, a]]; }
    return Array.from(screen.querySelectorAll(o.zone || '.zones-wrap .zone')).map(function (z, i) {
      let a = z.querySelector('.k3-area');
      if (!a) { a = document.createElement('div'); a.className = 'k3-area'; z.insertBefore(a, z.children[1] || null); }
      a.k3 = slots[i]; slots[i].areaEl = a; return [z, a];
    });
  };
  let ratio = Math.min(devicePixelRatio || 1, 1.5), size = '';
  const draw = function (dt, t) {
    const base = canvas.getBoundingClientRect(), W = base.width, H = base.height; if (!W || !H) return;
    const k = W + 'x' + H + '@' + ratio; if (k !== size) { size = k; gl.setPixelRatio(ratio); gl.setSize(W, H, false); }
    places().forEach(function (p, i) {
      const s = slots[i], z = p[0].getBoundingClientRect(), x = z.left - base.left, y = base.bottom - z.bottom;
      s.aim(z, p[1].getBoundingClientRect()); s.step(dt); o.tick(s, dt, t);
      gl.setViewport(x, y, z.width, z.height); gl.setScissor(x, y, z.width, z.height); gl.render(s.scene, s.cam);
    });
  };
  let last = 0, clock = 0, slowT = 0, slowN = 0;
  const frame = function (t) {
    requestAnimationFrame(frame);
    const raw = (t - last) / 1000; last = t;
    if (!screen.classList.contains('active')) { slowT = slowN = 0; return; }
    const dt = clamp(raw, 0, 0.05); clock += dt; draw(dt, clock);
    slowT += raw; slowN++;   // 느린 기기에서는 해상도를 낮춤
    if (slowT > 2) { if (slowN / slowT < 38 && ratio > 0.75 && raw < 0.5) ratio = Math.max(0.75, ratio - 0.25); slowT = slowN = 0; }
  };

  // 손가락 입력 (여러 명이 동시에 눌러도 따로 처리)
  const downs = new Map();
  screen.addEventListener('pointerdown', function (e) {
    const a = e.target.closest('.k3-area'); if (!a || !a.k3 || !a.k3.zone || !window.game3D) return;
    downs.set(e.pointerId, { x: e.clientX, y: e.clientY, s: a.k3 });
    if (o.tap) o.tap(a.k3, e.clientX, e.clientY);
  });
  addEventListener('pointermove', function (e) {
    const d = downs.get(e.pointerId); if (!d) return;
    if (o.drag) o.drag(d.s, e.clientX, e.clientY);
    if (!o.swipe) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    downs.delete(e.pointerId);
    if (Math.abs(dx) > Math.abs(dy)) o.swipe(d.s, 0, Math.sign(dx)); else o.swipe(d.s, Math.sign(dy), 0);
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function (e) { downs.delete(e.pointerId); }); });

  // 이미 2D로 시작한 판은 2D로 끝내고, 다음 판부터 3D로 바꿈
  const turnOn = function () {
    if (screen.classList.contains('active')) return false;
    document.body.classList.add('k3d'); window.game3D = o.api; window.game3Dslots = slots; requestAnimationFrame(frame); return true;
  };
  if (!turnOn()) { const id = setInterval(function () { if (turnOn()) clearInterval(id); }, 300); }
}
