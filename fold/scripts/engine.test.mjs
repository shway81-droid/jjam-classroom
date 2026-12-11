// 종이 계산기(js/engine.js) — 접어도 종이가 늘거나 줄지 않는지, 접기·뒤집기가 맞게 움직이는지 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paper, apply, frame, run, bbox, creaseSegment } from '../js/engine.js';

const area = (pts) => Math.abs(pts.reduce((s, p, i) => {
  const q = pts[(i + 1) % pts.length];
  return s + p[0] * q[1] - q[0] * p[1];
}, 0) / 2);
const total = (st) => st.polys.reduce((s, p) => s + area(p.pts), 0);
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('색종이 한 장은 넓이 10000(한 변 100)이다 — 네모든 마름모든', () => {
  assert.ok(near(total(paper()), 10000));
  assert.ok(near(total(paper({ diamond: true })), 10000));
});

test('반으로 접으면 두 겹, 넓이 합은 그대로, 보이는 크기는 반', () => {
  const st = apply(paper(), { from: [0, -50], to: [0, 50] });
  assert.equal(st.polys.length, 2);
  assert.ok(near(total(st), 10000));
  const b = bbox(st.polys);
  assert.ok(near(b.y0, 0) && near(b.y1, 50) && near(b.x0, -50) && near(b.x1, 50));
});

test('접힌 쪽은 맨 위로 올라오고 면이 뒤집힌다', () => {
  const st = apply(paper({ up: 'white' }), { from: [0, -50], to: [0, 50] });
  const top = st.polys.reduce((a, b) => (a.z > b.z ? a : b));
  assert.equal(top.up, 'color');
});

test('접는 중(t=0.5)에는 접히는 부분이 선 위에 서 있다 — 넓이가 0 에 가깝게 보인다', () => {
  const step = { from: [0, -50], to: [0, 50] };
  const mid = frame(paper(), step, 0.5);
  const moving = mid.filter((p) => p.moving);
  assert.ok(moving.length > 0);
  for (const p of moving) assert.ok(area(p.pts) < 1e-6);
});

test("'맨 위 한 장만'은 위층만 움직인다", () => {
  const half = apply(paper(), { from: [0, -50], to: [0, 50] });        // 두 겹, y 0..50
  const one = apply(half, { from: [0, 50], to: [0, 30], top: true });  // 아래 끝 위층만 올리기
  const all = apply(half, { from: [0, 50], to: [0, 30] });
  assert.equal(bbox(one.polys).y1, 50);   // 아래층은 남아 있다
  assert.ok(near(bbox(all.polys).y1, 40)); // 다 접으면 아래 끝이 40 으로 올라온다
});

test('뒤집기는 좌우가 바뀌고 모든 면이 뒤집힌다', () => {
  const st = apply(paper({ up: 'white' }), { type: 'flip' });
  assert.ok(st.polys.every((p) => p.up === 'color'));
});

test('접는 선은 지금 종이에 걸쳐 그려진다', () => {
  const seg = creaseSegment(paper(), { from: [-50, 0], to: [50, 0] });
  assert.ok(seg);
  assert.ok(near(seg[0][0], 0) && near(seg[1][0], 0)); // 세로선 x=0
});

test('run 은 처음 + 단계 수만큼 상태를 만든다', () => {
  const m = { start: {}, steps: [{ from: [0, -50], to: [0, 50] }, { type: 'flip' }] };
  assert.equal(run(m).length, 3);
});

test("'맨 위 한 장만'은 잡은 점에 겹친 장들 중 가장 위층을 고른다 — 다른 곳에 올려 둔 날개는 딸려 가지 않는다", () => {
  // 반으로 접은 두 겹(y 0..50) 위에, 오른쪽 아래 모서리만 접어 올려 다른 곳에 높은 층을 만든다
  const half = apply(paper(), { from: [0, -50], to: [0, 50] });
  const flap = apply(half, { from: [50, 50], to: [30, 30] });
  // 왼쪽 아래 모서리를 '한 장만' 접는다 — 잡은 점 (-50,50) 에는 두 겹뿐이다
  const step = { from: [-50, 50], to: [-30, 30], top: true };
  const mid = frame(flap, step, 0.5).filter((p) => p.moving);
  assert.ok(mid.length > 0);
  for (const p of mid) for (const [x] of p.pts) assert.ok(x < 0, '오른쪽 날개가 딸려 갔다');
  const topZ = Math.max(...flap.polys.map((p) => p.z));
  const after = apply(flap, step);
  // 아래 겹은 그대로 남아 넓이 합이 같다
  assert.ok(near(total(after), 10000));
  assert.ok(topZ >= 2);
});

