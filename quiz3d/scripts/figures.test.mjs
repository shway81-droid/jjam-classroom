// 3D 도형 검사: 접은 전개도가 빈틈없는 기둥이 되는가, 문제에 붙인 도형 자료(m)가 정답과 같은 것을 그리는가
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 화면이 없는 곳에서 불러오려고, 불러올 때 쓰는 것만 흉내 낸다
const pen = new Proxy(function () {}, { get: () => pen, set: () => true, apply: () => pen });   // 무엇을 불러도 되는 붓
const el = () => ({ getContext: () => pen, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, append() {}, appendChild() {}, setAttribute() {}, addEventListener() {} });
globalThis.window ??= globalThis; globalThis.document ??= { createElement: el, head: el(), body: el(), documentElement: el(), querySelector: () => null, getElementById: () => null, addEventListener() {} };
const { solid, paperNet, upgon, ngon } = await import('../shared/course-view3d.js');
const S = await import('../shared/sky-view3d.js');
const { T } = await import('../assets/3d/kit.js');

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const text = (h) => String(h).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').trim();
const num = (h) => Number(text(h).replace(/,/g, '').match(/[\d.]+/)[0]);

// 접은 전개도의 꼭짓점을 모아, 면마다 어느 점을 쓰는지 센다
function corners(net) {
  net.g.updateMatrixWorld(true); const pts = [], use = [];
  for (const s of net.sheets) {
    const a = s.geometry.attributes.position, seen = new Set();
    for (let i = 0; i < a.count; i++) { const p = new T.Vector3().fromBufferAttribute(a, i).applyMatrix4(s.matrixWorld); let k = pts.findIndex((q) => q.distanceTo(p) < 1e-3); if (k < 0) k = pts.push(p) - 1; seen.add(k); }
    for (const k of seen) use[k] = (use[k] || 0) + 1;
  }
  return use;
}

test('정다각기둥 전개도: 밑면이 어느 옆면에 붙어 있어도 접으면 닫힌 기둥이 된다', () => {
  for (let n = 3; n <= 8; n++) for (let up = 0; up < n; up++) for (let down = 0; down < n; down++) {
    const net = paperNet({ w: Array(n).fill(1.1), h: 1.7, turn: 2 * Math.PI / n, root: Math.floor((n - 1) / 2), base: upgon(n, 1.1), up, down, color: () => '#fff' });
    net.set(1); const use = corners(net);
    assert.equal(use.length, 2 * n, `${n}각기둥(${up},${down})의 꼭짓점 수`); assert.ok(use.every((k) => k === 3), `${n}각기둥(${up},${down})에 벌어진 모서리가 있습니다`);
  }
});
test('직육면체 전개도: 접으면 닫힌 상자가 된다', () => {
  for (const [a, b, h] of [[3, 2, 1], [1, 4, 2], [2, 2, 2]]) {
    const net = paperNet({ w: [a, b, a, b], h, turn: Math.PI / 2, root: 0, base: [[0, 0], [a, 0], [a, b], [0, b]], up: 0, down: 0, color: () => '#fff' });
    net.set(1); const use = corners(net); assert.equal(use.length, 8); assert.ok(use.every((k) => k === 3));
  }
});
test('각기둥·각뿔: 그린 면·모서리·꼭짓점의 수', () => {
  for (let n = 3; n <= 10; n++) {
    assert.deepEqual(solid(ngon(n, 1), 2, 0).parts.map((p) => p.length), [n + 2, 3 * n, 2 * n]);
    assert.deepEqual(solid(ngon(n, 1), 2, 1).parts.map((p) => p.length), [n + 1, 2 * n, n + 1]);
  }
});

const SIDES = '삼사오육칠팔구십', nameOf = (n, pyr) => SIDES[n - 3] + '각' + (pyr ? '뿔' : '기둥');
const CHECK = {
  'course-net': (m, q) => m.net === 'prism' ? text(q.a) === nameOf(m.n, 0) : m.net === 'open' ? num(q.a) === m.n * m.side : text(q.q).includes('원주율'),
  'course-solid': (m, q) => m.spin ? { 직사각형: '원기둥', 직각삼각형: '원뿔', 반원: '구' }[m.spin] === text(q.a) : m.see === 'name' ? text(q.a) === nameOf(m.n, m.pyr) : text(q.q).includes(nameOf(m.n, m.pyr)) && num(q.a) === solid(ngon(m.n, 1), 2, m.pyr).parts[m.see].length,
  'course-box': (m, q) => {
    const box = solid([[-1, 1], [1, 1], [1, -1], [-1, -1]], 2, 0), N = 'ㅂㅅㅇㅁㄴㄷㄹㄱ', key = (s) => [...s].sort().join('');
    const at = (w, s) => box.parts[w].find((p) => key(p.ids.map((i) => N[i])) === key(s));
    if (m.see === 'face') { const a = at(0, m.from), b = at(0, m.to); return text(q.a).includes(m.to) && a.at.clone().add(b.at).sub(new T.Vector3(0, 2, 0)).length() < 1e-6; }   // 마주 보는 면
    if (m.see === 'edge') { const d = (s) => { const [i, j] = at(1, s).ids; return box.V[i].clone().sub(box.V[j]).normalize(); }; return m.all.length === 4 && m.all.includes(m.from) && m.all.every((e) => Math.abs(d(e).dot(d(m.from))) > 0.999) && m.all.some((e) => key(text(q.a).replace(/[^ㄱ-ㅎ]/g, '')) === key(e)); }
    if (m.see === 'sum') return num(q.a) === 4 * (m.d[0] + m.d[1] + m.d[2]);
    return num(q.a) === (m.see === 'perp' ? 4 : m.see === 'pairs' ? 3 : box.parts[m.count].length);
  },
  'course-volume': (m, q) => { const [a, b, c] = m.d; return num(q.a) === (m.see === 'open' ? 2 * (a * b + b * c + a * c) : m.hide ? c : a * b * c) && (!m.hide || m.hide === a * b * c); },
  'course-season': (m, q) => {
    const a = text(q.a), name = { 하지: '여름', 동지: '겨울' };
    if (m.see === 'path' && m.season === 1 || m.season === 3) return (name[a] || a) === S.SEASON[m.season];
    if (m.see === 'path' && m.season === 0) return /봄/.test(text(q.q)); if (m.see === 'south') return !!m.flip === text(q.q).includes('크리스마스');
    if (m.see === 'stick' && m.to) return a === (m.to > m.from ? '짧아진다' : '') || /태양 고도가 (낮아서|가장 높은 때)/.test(a);
    return m.see !== 'tilt' || !!m.up === text(q.q).includes('기울지 않은');
  },
};
for (const folder of Object.keys(CHECK)) test(`${folder}: 3D 도형과 정답이 같다`, () => {
  let def; const ctx = vm.createContext({ courseQuiz: (d) => { def = d; } });
  vm.runInContext(read('shared/course-kit.js'), ctx); vm.runInContext(read(`games/${folder}/game.js`), ctx);
  let n = 0;
  for (let i = 0; i < 400; i++) for (const q of ctx.CK.draw(def, 10, Math.random)) if (q.m) { n++; assert.ok(CHECK[folder](q.m, q), JSON.stringify([text(q.q), q.a, q.m])); }
  assert.ok(n > 500, `도형이 붙은 문제가 ${n}개뿐입니다`);
});

test('하늘의 태양: 남중 고도와 낮의 길이가 실제와 같다', () => {
  const up = (i) => { const p = S.skyAt(S.DEC[i], 0, 1); return Math.asin(p.y) * 180 / Math.PI; };
  assert.ok(Math.abs(up(1) - 76) < 1 && Math.abs(up(0) - 52.5) < 1 && Math.abs(up(3) - 29) < 1);
  assert.ok(S.skyAt(0, 0, 1).z < 0 && S.skyAt(0, -90, 1).x < -0.99, '남쪽은 뒤, 동쪽은 왼쪽');
  assert.ok(S.setHour(S.DEC[1]) > 105 && S.setHour(S.DEC[3]) < 75);
});
test('얼마일까: 3D로 놓는 돈이 정답과 같다', () => {
  const src = read('games/money-count/game.js'), fn = src.match(/function moneyOf[\s\S]*?\n}\n/)[0], rows = [...src.matchAll(/\{ q: "([^"]+)", a: "(\d+)원"/g)];
  const moneyOf = vm.runInNewContext('(' + fn + ')'); assert.ok(rows.length >= 25);
  for (const [, q, a] of rows) { const m = moneyOf(q); assert.equal(m.pay ? m.pay - m.price : m.have.reduce((t, h) => t + h[0] * h[1], 0), Number(a), q); }
});
