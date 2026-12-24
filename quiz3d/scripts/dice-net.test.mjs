// 주사위 전개도: 3D로 접었을 때 마주 보는 면이 문제의 규칙(합이 7)과 같은가
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../assets/3d/three.bundle.js';

const src = readFileSync(new URL('../games/dice-net/view3d.js', import.meta.url), 'utf8');
const HINGE = Function('X', 'Y', 'return ' + src.match(/const HINGE = (\{[\s\S]*?\n  \});/)[1])(new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0));

test('접으면 여섯 면이 상자가 되고, 앞-뒤 · 위-아래 · 왼-오른이 마주 본다', () => {
  const net = new T.Group(), g = {}, out = {};
  for (const n of Object.keys(HINGE)) { const h = HINGE[n]; g[n] = new T.Group(); g[n].position.set(h[0][0], h[0][1], 0); g[n].quaternion.setFromAxisAngle(h[2], h[3] * Math.PI / 2); (h[4] ? g[h[4]] : net).add(g[n]); }
  net.position.z = 0.5; net.updateMatrixWorld(true);
  for (const n of Object.keys(HINGE)) {
    const c = new T.Vector3(HINGE[n][1][0], HINGE[n][1][1], 0).applyMatrix4(g[n].matrixWorld), out1 = new T.Vector3(0, 0, 1).transformDirection(g[n].matrixWorld);
    assert.ok(Math.abs(c.length() - 0.5) < 1e-6, `${n} 면이 상자 겉에 있지 않습니다`);
    assert.ok(c.clone().multiplyScalar(2).distanceTo(out1) < 1e-6, `${n} 면의 수가 바깥을 보지 않습니다`);
    out[n] = c;
  }
  for (const [a, b] of [['front', 'back'], ['top', 'bottom'], ['left', 'right']]) assert.ok(out[a].clone().add(out[b]).length() < 1e-6, `${a}·${b} 가 마주 보지 않습니다`);
});
