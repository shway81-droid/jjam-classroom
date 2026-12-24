/* shared/sky-view3d.js — 계절의 변화가 쓰는 하늘 부품: 지구, 태양, 공전 길, 땅에서 본 하늘 */
import * as K from '../assets/3d/kit.js';
const T = K.T, RAD = Math.PI / 180;
export const TILT = 23.4 * RAD, NIGHT = '#16224F', DAY = '#D5EEFB';
export const SEASON = ['봄', '여름', '가을', '겨울'];
const P = function (x, y, z) { return new T.Vector3(x, y, z); };
const basic = function (color, opacity) { return new T.MeshBasicMaterial({ color: color, transparent: opacity < 1, opacity: opacity === undefined ? 1 : opacity, depthWrite: !(opacity < 1), side: T.DoubleSide }); };

/* ── 지구 ── 땅은 경도·위도로 적은 간단한 모양이다 */
const LAND = [
  [-10, 36, -9, 43, -2, 44, -4, 48, 2, 51, 8, 54, 10, 58, 5, 59, 6, 62, 14, 68, 25, 71, 40, 67, 60, 69, 75, 72, 100, 77, 115, 74, 140, 73, 160, 70, 180, 69, 178, 64, 163, 60, 160, 53, 156, 57, 158, 61, 143, 59, 136, 54, 141, 50, 135, 43, 129, 41, 129.5, 36, 126.5, 34.5, 126, 38, 121, 40, 118, 38, 122, 36, 121, 31, 121, 28, 115, 23, 108, 21, 109, 13, 105, 9, 100, 13, 103, 2, 99, 8, 97, 17, 91, 22, 87, 21, 80, 15, 78, 8, 73, 17, 70, 22, 62, 25, 56, 27, 50, 30, 52, 24, 59, 23, 52, 16, 44, 12, 38, 20, 34, 28, 36, 36, 28, 37, 26, 40, 23, 37, 19, 42, 13, 45, 18, 40, 16, 38, 10, 44, 3, 43, -1, 37],
  [-6, 35, 10, 37, 20, 32, 32, 31, 35, 25, 43, 12, 51, 12, 41, -2, 40, -15, 35, -24, 30, -32, 19, -35, 12, -17, 13, -5, 9, 4, -5, 5, -13, 9, -17, 15, -16, 24],
  [-168, 66, -156, 71, -128, 70, -110, 68, -95, 72, -82, 68, -94, 60, -82, 55, -79, 52, -78, 62, -65, 60, -56, 52, -66, 45, -70, 42, -76, 35, -81, 31, -80, 25, -83, 30, -90, 30, -97, 27, -97, 20, -90, 21, -87, 20, -88, 16, -83, 14, -83, 9, -77, 8, -86, 11, -95, 16, -105, 20, -110, 27, -117, 33, -124, 41, -124, 48, -135, 58, -152, 59, -165, 55, -158, 59, -165, 62],
  [-77, 8, -62, 10, -50, 1, -35, -6, -39, -17, -48, -27, -58, -35, -65, -42, -68, -53, -74, -50, -71, -30, -71, -18, -81, -6, -78, 2],
  [114, -22, 122, -18, 130, -12, 136, -12, 141, -17, 142, -11, 146, -19, 153, -26, 150, -37, 140, -38, 131, -32, 115, -34],
  [-73, 78, -20, 81, -22, 70, -43, 60, -52, 66], [131, 32, 140, 35, 142, 41, 145, 44, 140, 43, 138, 37, 131, 34], [109, 1, 117, 6, 118, 0, 113, -3], [96, 5, 106, -6, 104, -2],
  [131, -1, 150, -9, 142, -8, 137, -7], [-5, 50, 1, 52, -3, 58, -6, 56], [44, -16, 50, -15, 47, -25, 44, -24], [173, -35, 178, -38, 170, -46, 167, -45],
];
let map = null;
function earthMap() {
  if (map) return map;
  const c = document.createElement('canvas'), W = c.width = 1024, H = c.height = 512, x = c.getContext('2d');
  const at = function (lon, lat) { return [(lon + 180) / 360 * W, (90 - lat) / 180 * H]; };
  x.fillStyle = '#2E86D8'; x.fillRect(0, 0, W, H); x.fillStyle = '#62B558'; x.strokeStyle = '#62B558'; x.lineWidth = 5; x.lineJoin = 'round';
  LAND.forEach(function (l) { x.beginPath(); for (let i = 0; i < l.length; i += 2) x.lineTo.apply(x, at(l[i], l[i + 1])); x.closePath(); x.fill(); x.stroke(); });
  x.fillStyle = '#F4FAFF'; x.fillRect(0, 0, W, H * 0.05); x.fillRect(0, H * 0.9, W, H * 0.1);
  map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; return map;
}
// 위도·경도 → 반지름 r 인 공 위의 점
export const place = function (lat, lon, r) { const a = lat * RAD, o = lon * RAD; return P(Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o)).multiplyScalar(r); };
/* g: 놓을 자리, lean: 자전축 기울기를 담는 묶음, ball: 도는 공(rotation.y 가 커지면 서쪽→동쪽), rod: 자전축, pin: 우리나라 */
export function earth(r) {
  const g = new T.Group(), lean = new T.Group(), m = new T.MeshLambertMaterial(), ball = new T.Mesh(new T.SphereGeometry(r, 48, 32), m); m.map = earthMap(); m.dispose = function () {};
  const pin = new T.Mesh(new T.SphereGeometry(r * 0.07, 14, 10), basic('#FF3D3D')); pin.position.copy(place(37, 127, r * 1.02)); ball.add(pin);
  const rod = K.mesh([K.cyl('#FFD54F', 0, 0, 0, r * 0.03, r * 0.03, r * 2.9, 10), K.ball('#FFD54F', 0, r * 1.45, 0, r * 0.07)], K.flat);
  const night = new T.Mesh(new T.SphereGeometry(r * 1.03, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), basic('#050A24', 0.58)); night.material.side = 0; night.renderOrder = 2;
  lean.add(ball, rod); g.add(lean, night);
  return {
    g: g, lean: lean, ball: ball, rod: rod, pin: pin, night: night,
    // 태양 쪽 방향을 주면 반대쪽 반을 어둡게 한다
    light: function (dir) { night.quaternion.setFromUnitVectors(P(0, 1, 0), dir.clone().normalize().negate()); },
    face: function (lon) { ball.rotation.y = (-90 - lon) * RAD; },   // 이 경도가 앞(+z)을 보게
  };
}
export function sun(r) {
  const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(r, 32, 20), basic('#FFC928')));
  [1.16, 1.36].forEach(function (k, i) { const h = new T.Mesh(new T.SphereGeometry(r * k, 32, 20), basic('#FFE27A', i ? 0.16 : 0.3)); h.material.side = 0; g.add(h); }); return g;
}

/* ── 점을 이은 줄 ── grow(k) 로 처음부터 k 만큼만 보이게 한다 */
export function line(points, r, color, arrow) {
  const n = points.length, g = new T.Group(), far = [0], pos = [], idx = [], N = 8;
  for (let i = 1; i < n; i++) far.push(far[i - 1] + points[i].distanceTo(points[i - 1]));
  const all = far[n - 1], way = function (i) { return points[Math.min(n - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize(); };
  points.forEach(function (p, i) {   // 점마다 고리를 두르고 잇는다
    const d = way(i), a = new T.Vector3().crossVectors(d, Math.abs(d.y) > 0.95 ? P(1, 0, 0) : P(0, 1, 0)).normalize(), b = new T.Vector3().crossVectors(d, a);
    for (let k = 0; k < N; k++) { const t = k / N * Math.PI * 2, q = p.clone().addScaledVector(a, Math.cos(t) * r).addScaledVector(b, Math.sin(t) * r); pos.push(q.x, q.y, q.z); if (i < n - 1) { const u = i * N + k, w = i * N + (k + 1) % N; idx.push(u, w, w + N, u, w + N, u + N); } }
  });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); geo.setIndex(idx); const m = new T.Mesh(geo, basic(color)); g.add(m);
  const tip = arrow ? new T.Mesh(new T.ConeGeometry(r * 4.4, r * 11, 16), basic(color)) : null; if (tip) g.add(tip);
  const o = { g: g, mat: m.material, grow: function (k) {
    k = K.clamp(k, 0, 1); let i = 1; while (i < n - 1 && far[i] < k * all) i++;
    geo.setDrawRange(0, k >= 1 ? idx.length : (i - 1) * N * 6); g.visible = k > 0;
    if (tip) { tip.position.copy(points[i - 1]).lerp(points[i], K.clamp((k * all - far[i - 1]) / (far[i] - far[i - 1]), 0, 1)); tip.quaternion.setFromUnitVectors(P(0, 1, 0), points[i].clone().sub(points[i - 1]).normalize()); }
  } };
  o.grow(1); return o;
}

/* ── 우주에서 본 모습 ── 위(북극 쪽)에서 보면 자전도 공전도 시계 반대 방향이다. season 0 봄(오른쪽) 1 여름(뒤) 2 가을(왼쪽) 3 겨울(앞) */
export const onOrbit = function (season, R) { const a = season * Math.PI / 2; return P(R * Math.cos(a), 0, -R * Math.sin(a)); };
export function orbitLine(R, r, color) { const p = []; for (let i = 0; i <= 72; i++) p.push(onOrbit(i / 18, R)); return line(p, r, color); }
export function move(e, season, R) { e.g.position.copy(onOrbit(season, R)); e.light(e.g.position.clone().negate()); }
// 여름 자리(뒤)에서 북극이 태양(앞)으로 기운다
export const lean = function (e, on) { e.lean.rotation.x = on ? TILT : 0; };

/* ── 땅에서 본 하늘 ── 남쪽을 보고 섰다: 왼쪽(-x) 동, 뒤(-z) 남, 오른쪽(+x) 서. 북위 37.5도의 실제 길이다
   dec: 태양 적위(여름 23.4, 봄·가을 0, 겨울 -23.4) */
export const DEC = [0, 23.4, 0, -23.4];
export function skyAt(dec, hour, R) {
  const f = 37.5 * RAD, d = dec * RAD, h = hour * RAD;
  return P(Math.cos(d) * Math.sin(h), Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h), -(Math.sin(f) * Math.cos(d) * Math.cos(h) - Math.cos(f) * Math.sin(d))).multiplyScalar(R);
}
export const setHour = function (dec) { return Math.acos(-Math.tan(37.5 * RAD) * Math.tan(dec * RAD)) / RAD; };   // 해가 지는 시각각. 뜨는 것은 그 음수
export function skyPath(dec, R, r, color) { const h = setHour(dec), p = []; for (let i = 0; i <= 40; i++) p.push(skyAt(dec, -h + 2 * h * i / 40, R)); return line(p, r, color); }
export function ground(v, R, who) {
  v.g.add(K.mesh([K.cyl('#8CC96B', 0, -0.12, 0, R, R, 0.22, 64), K.cyl('#B98A56', 0, -0.32, 0, R, R * 0.94, 0.2, 64), K.box('#EAF6DC', 0, 0, 0, R * 1.7, 0.01, 0.05), K.box('#EAF6DC', 0, 0, 0, 0.05, 0.01, R * 1.7)]));
  [['동', -1, 0], ['서', 1, 0], ['남', 0, -1], ['북', 0, 1]].forEach(function (d) { v.face(d[0], { w: 0.62, h: 0.62, bg: '#FFFFFF', r: 0.31, px: 0.42 }, d[1] * R * 0.86, 0.36, d[2] * R * 0.86); });
  if (who) { const k = K.kid('#E53935'); k.pose(0, 0); k.g.rotation.y = Math.PI; k.g.scale.setScalar(0.9); v.g.add(k.g); }
}
// 가운데에서 땅과 이루는 각: a 방향(수평)에서 b 방향까지 부채꼴 줄
export function angle(a, b, r, color) { const A = a.clone().normalize(), B = b.clone().normalize(), p = []; for (let i = 0; i <= 16; i++) p.push(A.clone().lerp(B, i / 16).normalize().multiplyScalar(r)); return line(p, 0.045, color); }
