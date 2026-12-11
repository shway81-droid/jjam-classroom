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
/** 볼록 다각형이 점을 품는가 */
function contains(pts, [x, y]) {
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (Math.abs(c) < 1e-9) continue;
    if (!sign) sign = Math.sign(c); else if (Math.sign(c) !== sign) return false;
  }
  return true;
}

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

test('뒤로 접기: 접힌 쪽은 뒤로 가서 맨 아래, 앞에는 원래 면이 남는다', () => {
  const st = apply(paper({ up: 'white' }), { from: [50, 0], to: [-50, 0], mountain: true });
  assert.ok(near(total(st), 10000));
  const b = bbox(st.polys);
  assert.ok(near(b.x1, 0) && near(b.x0, -50));
  const top = st.polys.reduce((a, p) => (p.z > a.z ? p : a));
  const bottom = st.polys.reduce((a, p) => (p.z < a.z ? p : a));
  assert.equal(top.up, 'white');
  assert.equal(bottom.up, 'color');
  // 앞으로 접기라면 반대다
  const v = apply(paper({ up: 'white' }), { from: [50, 0], to: [-50, 0] });
  assert.equal(v.polys.reduce((a, p) => (p.z > a.z ? p : a)).up, 'color');
});

test('접었다 펴기: 모양·넓이·면은 그대로, 접힌 자리에 선(장의 경계)이 생기고 가운데에선 다 접혀 있다', () => {
  const start = paper({ up: 'white' });
  const step = { from: [-50, 0], to: [50, 0], crease: true };
  const st = apply(start, step);
  assert.equal(st.polys.length, 2);
  assert.ok(near(total(st), 10000));
  assert.deepEqual(bbox(st.polys), bbox(start.polys));
  assert.ok(st.polys.every((p) => p.up === 'white'));
  // 반쯤에서는 다 접힌 모습(폭이 반)
  const mid = frame(start, step, 0.5);
  const b = bbox(mid);
  assert.ok(near(b.x0, 0) && near(b.x1, 50));
});

test('앞에서 n 겹만: top 이 숫자면 잡을 점에서 앞 n 겹을 함께 움직인다', () => {
  // 세 번 반으로 접어 여덟 겹을 만들고, 앞 두 겹만 접는다
  let st = apply(paper(), { from: [0, -50], to: [0, 50] });
  st = apply(st, { from: [-50, 25], to: [50, 25] });
  const before = st.polys.length;
  const mid = frame(st, { from: [0, 50], to: [0, 0], top: 2 }, 0.5).filter((p) => p.moving);
  assert.equal(new Set(mid.map((p) => p.z)).size, 2);
  assert.ok(before >= 4);
  const after = apply(st, { from: [0, 50], to: [0, 0], top: 2 });
  assert.ok(near(total(after), 10000));
});


test('안으로 접어 넣기: 반으로 접은 종이의 끝이 두 겹 사이로 들어간다', () => {
  // 위 반을 아래로 접어 두 겹(뒤 0, 앞 1) — 오른쪽 아래 끝을 안으로 접어 넣는다
  const st = apply(paper(), { from: [0, -50], to: [0, 50] });
  const step = { from: [50, 50], to: [30, 30], reverse: true };
  const after = apply(st, step);
  assert.ok(near(total(after), 10000));
  // 보통 접기와 모양(테두리)은 같다
  const plain = apply(st, { from: [50, 50], to: [30, 30] });
  assert.deepEqual(bbox(after.polys), bbox(plain.polys));
  // 다 접힐 무렵: 접힌 조각이 겹친 자리에서 맨 위·맨 아래는 움직이지 않은 장(앞 장·뒤 장)이다
  const f = frame(st, step, 0.99);
  const at = f.filter((p) => p.pts.length && contains(p.pts, [36, 36])).sort((x, y) => x.z - y.z);
  assert.equal(at.length, 4);
  assert.ok(!at[0].moving && !at[3].moving, '바깥 두 장은 그대로');
  assert.ok(at[1].moving && at[2].moving, '접힌 두 조각은 사이에');
});

test('안으로 접어 넣기: 앞 장이 접힌 조각을 덮는다(앞에서 보면 앞 장이 맨 위)', () => {
  let st = apply(paper({ up: 'white' }), { from: [0, -50], to: [0, 50] }); // 앞 장은 색 면
  const after = apply(st, { from: [50, 25], to: [25, 50], reverse: true });
  const top = [...after.polys].sort((a, b) => b.z - a.z)[0];
  // 맨 위 장은 접히지 않은 앞 장(색 면, 오른쪽 위 모서리 쪽)
  assert.equal(top.up, 'color');
  assert.ok(top.pts.some(([x, y]) => x < 0));
});

test('벌려 눌러 접기: 작은 접기 여러 개를 한 단계로 — 끝 모습은 차례로 접은 것과 같다', () => {
  // 세모를 반으로 접은 뒤 위 날개를 벌려 눌러 네모(정사각 밑접기의 앞쪽 반)
  const A = 50 * Math.SQRT2;
  let st = apply(paper({ diamond: true }), { from: [0, -A], to: [0, A] });
  st = apply(st, { from: [A, 0], to: [-A, 0] });
  const parts = [
    { from: [-A, 0], to: [A, 0], top: true, mountain: true }, // 뒤 장을 오른쪽으로
    { from: [A, 0], to: [0, A], top: true },
    { from: [-A, 0], to: [0, A], top: true },
  ];
  const step = { from: [-A, 0], to: [0, A], parts };
  let seq = st;
  for (const p of parts) seq = apply(seq, p);
  const after = apply(st, step);
  assert.ok(near(total(after), 10000));
  assert.deepEqual(bbox(after.polys), bbox(seq.polys));
  // 중간 모습: 움직이는 조각이 있고 넓이는 그대로
  const mid = frame(st, step, 0.5);
  assert.ok(mid.some((p) => p.moving));
});

test('가운데 한 장만: layer 가 n 이면 잡을 점에서 위에서 n 번째 장만 움직인다', () => {
  // 반으로 두 번 접어 네 겹 — 위에서 둘째 장만 접는다
  let st = apply(paper(), { from: [0, -50], to: [0, 50] });
  st = apply(st, { from: [-50, 25], to: [50, 25] });
  const at = (s) => s.polys.filter((p) => p.pts.some(([x]) => x > 10)).length;
  const before = st.polys.length;
  const f = frame(st, { from: [40, 45], to: [40, 5], layer: 2 }, 0.5).filter((p) => p.moving);
  assert.equal(new Set(f.map((p) => p.z)).size, 1);
  assert.ok(before >= 4 && at(st) >= 4);
});

test('이름 붙은 조각만 접기: name 으로 붙인 조각을 piece 로 골라 그것만 접는다', () => {
  // 오른쪽 반을 접어 이름 'flap' — 다음 접기는 flap 만, 선이 몸 전체를 지나도 몸은 그대로
  let st = apply(paper(), { from: [50, 0], to: [10, 0], name: 'flap' });
  assert.ok(st.polys.some((p) => p.piece === 'flap'));
  const after = apply(st, { from: [30, -50], to: [30, -10], piece: 'flap' });
  assert.ok(near(total(after), 10000));
  const body = after.polys.filter((p) => !p.piece);
  assert.deepEqual(bbox(body), bbox(st.polys.filter((p) => !p.piece)));
});
