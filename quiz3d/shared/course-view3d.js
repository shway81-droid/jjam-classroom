/* shared/course-view3d.js — 교과 퀴즈의 그림 자리에 3D 도형을 보여 준다.
   문제·보기·점수는 course-quiz.js 가 맡고, 여기서는 그림만 바꾼다. 3D를 못 여는 기기에서는 원래 그림이 그대로 나온다.
   game.js 의 문제에 m(도형 자료)이 있을 때만 3D를 보여 주고, 글로만 된 문제에는 아무것도 그리지 않는다.

   courseView({
     demo:   첫 화면 그림과 카드 그림에 쓸 m
     demoSec: 답이 나온 뒤 몇 초의 모습을 그림으로 쓸지 (없으면 문제를 낸 모습) · demoView 그때 보는 쪽 · demoPad 둘레 여백
     build:  (v, m) → 문제를 낼 때의 모습. 답이 드러나는 움직임은 여기 넣지 않는다
     reveal: (v, m) → 답이 정해진 뒤의 움직임. 까닭을 보여 줄 시간(ms)을 돌려주면 그만큼 기다린다
   })
   v = { s: kit 의 화면 한 칸, g: 도형을 담는 묶음, face(글자판), cap(글자) } */
import * as K from '../assets/3d/kit.js';
export { K };

export async function courseView(o) {
  const T = K.T; let v = null, dragX = 0, dragY = 0, open = false;
  const clear = function () { v.s.tweens.length = 0; v.faces.length = 0; K.clear(v.g); v.g.rotation.set(0, 0, 0); v.g.position.set(0, 0, 0); v.g.scale.setScalar(1); v.tick = null; v.free = false; v.cap(''); v.sky('#EAF5FC'); };
  const setup = function (s) {
    v = {
      s: s, g: new T.Group(), faces: [], tick: null,
      free: false,   // build 에서 true 로 두면 답이 나오기 전에도 손가락으로 돌려 볼 수 있다(돌려 보며 세는 문제)
      // 늘 보는 사람을 향하는 글자판
      face: function (text, look, x, y, z, parent) { const m = K.label(text, look); m.position.set(x, y, z); (parent || v.g).add(m); v.faces.push(m); return m; },
      // 뒤 배경색. dark 면 문제 글자를 밝게
      sky: function (color, dark) { s.scene.background.set(color); document.body.classList.toggle('fig-dark', !!dark); },
      cap: function (text) {
        const host = s.areaEl; if (!host) return;
        let el = host.querySelector('.c3-cap'); if (!el) { el = document.createElement('div'); el.className = 'c3-cap'; host.appendChild(el); }
        el.textContent = text;
      },
    };
    s.root.add(v.g);
  };
  const api = {
    show: function (q) {
      v.s.held = open = false; clear();
      v.g.visible = !!q.m; document.body.classList.toggle('fig3d', !!q.m);
      if (q.m) o.build(v, q.m);
    },
    reveal: function (q) { if (!q.m) return 0; open = true; v.s.held = false; v.cap(''); return o.reveal(v, q.m) || 0; },
  };
  await K.start({
    single: '#problemFig', host: '.cq-panel', css: false, fov: 8, sky: '#EAF5FC', ground: '#C9D6DC', api: api, demoPad: o.demoPad || 10, demoSteps: o.demoSec ? Math.round(o.demoSec * 60) : 1,
    make: setup,
    demo: function () { o.build(v, o.demo); if (o.demoSec) o.reveal(v, o.demo); Object.assign(v.s.orbit, o.demoView); },
    reset: clear,
    tick: function (s, dt, t) {
      if (v.tick) v.tick(dt, t);
      const q = new T.Quaternion(), p = new T.Quaternion();
      s.cam.getWorldQuaternion(q);
      v.faces.forEach(function (m) { m.parent.getWorldQuaternion(p).invert(); m.quaternion.copy(p.multiply(q)); });
    },
    // 답이 나온 뒤에는 손가락으로 돌려 볼 수 있다. 돌려 보는 동안에는 다음 문제로 넘어가지 않는다
    tap: function (s, x, y) { dragX = x; dragY = y; },
    drag: function (s, x, y) {
      if (!(open || v.free) || !v.g.visible) return;
      if (!s.held && Math.hypot(x - dragX, y - dragY) < 8) return;
      s.held = true;
      s.orbit.az -= (x - dragX) * 0.5; s.orbit.el = K.clamp(s.orbit.el + (y - dragY) * 0.4, -20, 89.9); dragX = x; dragY = y;
      if (open && window.courseHold) window.courseHold();
    },
  });
}

/* ── 도형 부품 ── 각기둥·각뿔·직육면체와 전개도 */
const T = K.T, vec = function (p) { return new T.Vector3(p[0], p[1], p[2] || 0); };
export const GROUP = ['#E53935', '#1E88E5', '#2E9E4F'];

// 두 점을 잇는 가는 막대
export function rod(a, b, r, color) {
  const d = b.clone().sub(a), m = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 10), new T.MeshBasicMaterial({ color: color }));
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
}
// 꼭짓점 차례대로 이은 납작한 면 (볼록한 도형만)
export function sheet(pts, color, opacity) {
  const a = []; for (let i = 1; i < pts.length - 1; i++) [pts[0], pts[i], pts[i + 1]].forEach(function (p) { a.push(p.x, p.y, p.z); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(a), 3)); g.computeVertexNormals();
  return new T.Mesh(g, new T.MeshLambertMaterial({ color: color, side: T.DoubleSide, transparent: opacity < 1, opacity: opacity, depthWrite: !(opacity < 1) }));
}
// 정n각형의 꼭짓점 [x, z] — 바닥 가운데가 원점
export const ngon = function (n, r) { return Array.from({ length: n }, function (_, i) { const a = Math.PI / 2 + Math.PI / n + i * 2 * Math.PI / n; return [r * Math.cos(a), r * Math.sin(a)]; }); };

/* 속이 비치는 각기둥(pyr 이면 각뿔). base = 밑면 꼭짓점 [x, z] 목록, h = 높이. 바닥은 y = 0
   점 번호: 아래 0..n-1, 위 n..2n-1 (각뿔은 꼭대기 하나 n). parts[0] 면 · [1] 모서리 · [2] 꼭짓점, 저마다 at(가운데)·group(묶어 세는 차례) */
export function solid(base, h, pyr) {
  const n = base.length, g = new T.Group(), V = base.map(function (p) { return vec([p[0], 0, p[1]]); });
  if (pyr) V.push(vec([0, h, 0])); else base.forEach(function (p) { V.push(vec([p[0], h, p[1]])); });
  const parts = [[], [], []], mid = function (ids) { const c = vec([0, 0, 0]); ids.forEach(function (i) { c.add(V[i]); }); return c.multiplyScalar(1 / ids.length); };
  const add = function (w, ids, mesh, group) { mesh.renderOrder = w ? 0 : 1; g.add(mesh); parts[w].push({ ids: ids, mesh: mesh, at: mid(ids), group: group }); };
  const face = function (ids, group) { add(0, ids, sheet(ids.map(function (i) { return V[i]; }), '#9AD0F5', 0.5), group); };
  const edge = function (a, b, group) { add(1, [a, b], rod(V[a], V[b], 0.028, '#1C2333'), group); };
  const ring = function (o) { return base.map(function (_, i) { return i + o; }); };
  base.forEach(function (_, i) { const j = (i + 1) % n; face(pyr ? [i, j, n] : [i, j, n + j, n + i], 0); });
  face(ring(0), 1); if (!pyr) face(ring(n), 1);
  base.forEach(function (_, i) { edge(i, (i + 1) % n, 0); });
  if (!pyr) base.forEach(function (_, i) { edge(n + i, n + (i + 1) % n, 1); });
  base.forEach(function (_, i) { edge(i, pyr ? n : n + i, pyr ? 1 : 2); });
  V.forEach(function (p, i) { const m = new T.Mesh(new T.SphereGeometry(0.065, 14, 10), new T.MeshBasicMaterial({ color: '#1C2333' })); m.position.copy(p); add(2, [i], m, i < n ? 0 : 1); });
  return { g: g, V: V, n: n, parts: parts, h: h };
}
// 면(0)·모서리(1)·꼭짓점(2)을 하나씩 칠하며 세어 준다. 다 세는 데 걸리는 초를 돌려준다
export function count(v, sol, w, wait) {
  const list = sol.parts[w], gap = Math.min(0.45, 4.2 / list.length), c = vec([0, sol.h / 2, 0]);
  list.forEach(function (p, i) {
    v.s.tween(0.25, function (k) {
      p.mesh.material.color.set(GROUP[p.group]); if (!w) p.mesh.material.opacity = 0.72;
      if (w === 1) p.mesh.scale.set(1 + k * 1.3, 1, 1 + k * 1.3); if (w === 2) p.mesh.scale.setScalar(1 + k);
    }, null, wait + i * gap);
    v.s.tween(0.01, function () {}, function () {
      const out = p.at.clone().sub(c).multiplyScalar(w ? 1.17 : 1.04).add(c), t = v.face(String(i + 1), { w: 0.36, h: 0.36, bg: '#fff', r: 0.18, px: 0.25, color: GROUP[p.group] }, out.x, out.y, out.z, sol.g);
      t.material.depthTest = false; t.renderOrder = 4;
    }, wait + i * gap);
  });
  return wait + list.length * gap;
}

/* 접었다 펴는 전개도. 옆면을 한 줄로 이어 붙이고 밑면 둘을 위아래에 단다.
   o = { w: 옆면의 가로 목록, h, turn: 이웃한 옆면이 꺾이는 각(라디안), root: 움직이지 않는 옆면, base: 밑면 꼭짓점(변 하나가 (0,0)-(w,0), 위로 펼친 모양), up·down: 밑면이 붙은 옆면, color(이름, 번호) }
   set(0) 펼친 모양 · set(1) 접은 모양. 접으면 뒤(-z)로 말린다 */
export function paperNet(o) {
  const g = new T.Group(), n = o.w.length, hinge = [], panel = [], out = [];
  const paper = function (parent, pts, color) {
    const p = pts.map(vec), m = sheet(p, color, 1); parent.add(m); out.push(m);
    p.forEach(function (a, i) { parent.add(rod(a, p[(i + 1) % p.length], 0.022, '#1C2333')); });
  };
  for (let i = 0; i < n; i++) panel.push(new T.Group());
  g.add(panel[o.root]);
  for (let i = o.root + 1; i < n; i++) { panel[i - 1].add(panel[i]); panel[i].position.x = o.w[i - 1]; hinge.push([panel[i], 'y', o.turn, 0]); }
  for (let i = o.root - 1; i >= 0; i--) {   // 왼쪽 옆면은 오른쪽 변을 축으로 돈다
    const pin = new T.Group(); panel[i + 1].add(pin); pin.add(panel[i]); panel[i].position.x = -o.w[i]; hinge.push([pin, 'y', -o.turn, 0]);
  }
  o.w.forEach(function (w, i) { paper(panel[i], [[0, 0], [w, 0], [w, o.h], [0, o.h]], o.color('side', i)); });
  const top = new T.Group(), bot = new T.Group();
  top.position.y = o.h; panel[o.up].add(top); paper(top, o.base, o.color('base', 0)); hinge.push([top, 'x', -Math.PI / 2, 1]);
  panel[o.down].add(bot); paper(bot, o.base.map(function (p) { return [p[0], -p[1]]; }), o.color('base', 1)); hinge.push([bot, 'x', Math.PI / 2, 1]);
  return {
    g: g, panel: panel, top: top, bot: bot, sheets: out,
    left: o.w.slice(0, o.root).reduce(function (a, b) { return a + b; }, 0), wide: o.w.reduce(function (a, b) { return a + b; }, 0),
    set: function (k) { hinge.forEach(function (x) { x[0].rotation[x[1]] = x[2] * K.ease(K.clamp(k * 1.6 - x[3] * 0.6, 0, 1)); }); },
  };
}
// 변 하나가 (0,0)-(s,0) 인 정n각형을 위쪽으로
export function upgon(n, s) {
  const p = [[0, 0]]; let a = 0;
  for (let i = 1; i < n; i++) { p.push([p[i - 1][0] + s * Math.cos(a), p[i - 1][1] + s * Math.sin(a)]); a += 2 * Math.PI / n; }
  return p;
}
