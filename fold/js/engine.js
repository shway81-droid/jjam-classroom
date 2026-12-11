// 짬짬이 종이접기 — 종이 계산기
// 종이는 평평한 다각형 여러 장(층)이다. 각 장: { pts: [[x,y],...], up: 'color'|'white', z: 층 번호 }
// 접기 = 선으로 자르고, 한쪽을 선에 대해 뒤집어 맨 위로 올린다.
// 모든 접기는 "잡을 점(from)을 갖다 댈 점(to)에 맞춘다"로 적는다. 접는 선은 두 점의 수직이등분선이다.
// 뒤로 접기(mountain: true)는 뒤집은 쪽을 맨 아래로 보낸다. 접었다 펴기(crease: true)는 접었다가 제자리로 돌아와
// 접힌 자리에 선만 남는다(장이 그 선에서 둘로 갈라져 테두리가 선으로 보인다).
// 안으로 접어 넣기(reverse: true)는 반으로 접힌 종이의 끝을 두 겹 사이로 밀어 넣는다 — 모양은 보통 접기와 같고,
// 접힌 쪽이 앞 반 겹들과 뒤 반 겹들 사이에 끼워진다(잡을 점에 겹친 장을 아래 반·위 반으로 나눈다).
// 벌려 눌러 접기(parts: [...])는 한 번의 동작이지만 장마다 다른 선으로 접힌다. 작은 접기 여러 개(parts)를 차례로
// 적용해 끝 모습을 만들고, 움직임은 각 조각이 처음 자리에서 끝 자리로 옮겨 가는 모습으로 그린다.

const EPS = 1e-7;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const flipUp = (u) => (u === 'color' ? 'white' : 'color');

/** 정사각형 색종이. diamond 이면 마름모(뾰족한 모서리가 위)로 놓는다. 한 변 100. */
export function paper({ diamond = false, up = 'white' } = {}) {
  let pts = [[-50, -50], [50, -50], [50, 50], [-50, 50]];
  if (diamond) {
    const a = 50 * Math.SQRT2;
    pts = [[0, -a], [a, 0], [0, a], [-a, 0]];
  }
  return { polys: [{ pts, up, z: 0 }] };
}

/** 접는 선: 중점 m 과 단위 법선 n (from 쪽이 음수) */
function foldLine(from, to) {
  const m = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const v = sub(to, from);
  const len = Math.hypot(v[0], v[1]);
  return { m, n: [v[0] / len, v[1] / len] };
}

/**
 * 볼록 다각형을 선으로 둘로 자른다 (서덜랜드–호지먼, 반평면 하나씩).
 * src 가 있으면(벌려 눌러 접기: 단계를 시작할 때의 자리) 같은 비율로 함께 자른다.
 */
function split(pts, m, n, src = null) {
  const neg = [], pos = [], negS = [], posS = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const sp = src && src[i], sq = src && src[(i + 1) % pts.length];
    const dp = dot(sub(p, m), n), dq = dot(sub(q, m), n);
    if (dp <= EPS) { neg.push(p); if (src) negS.push(sp); }
    if (dp >= -EPS) { pos.push(p); if (src) posS.push(sp); }
    if ((dp < -EPS && dq > EPS) || (dp > EPS && dq < -EPS)) {
      const t = dp / (dp - dq);
      const x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      neg.push(x); pos.push(x);
      if (src) {
        const xs = [sp[0] + (sq[0] - sp[0]) * t, sp[1] + (sq[1] - sp[1]) * t];
        negS.push(xs); posS.push(xs);
      }
    }
  }
  return [cleanPair(neg, src ? negS : null), cleanPair(pos, src ? posS : null)];
}

function area(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return s / 2;
}

/** 겹친 점을 지우고, 넓이가 없으면 null. src 가 있으면 같은 자리의 점을 함께 지운다. 돌려주는 값: { pts, src } */
function cleanPair(pts, src) {
  const out = [], outS = [];
  pts.forEach((p, i) => {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 1e-5) { out.push(p); if (src) outS.push(src[i]); }
  });
  if (out.length > 1) {
    const a = out[0], b = out[out.length - 1];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5) { out.pop(); if (src) outS.pop(); }
  }
  return out.length >= 3 && Math.abs(area(out)) > 0.01 ? { pts: out, src: src ? outS : undefined } : null;
}

function centroid(pts) {
  return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
}
function inBox([x, y], [x0, y0, x1, y1]) {
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

/** 두 다각형이 변(점 두 개)을 맞대고 있는가 */
function sharesEdge(a, b) {
  let k = 0;
  for (const p of a) if (b.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-5)) k++;
  return k >= 2;
}

/** 접기 한 번을 준비한다: 움직이는 장과 가만히 있는 장으로 나눈다 */
function prepareFold(state, step) {
  const { m, n } = foldLine(step.from, step.to);
  const stay = [], movingAll = [], cuts = [];
  for (const poly of state.polys) {
    // piece: 이름 붙은 조각만 접는다(공룡의 머리는 목만 꺾는다 — 선을 길게 이으면 몸까지 걸리므로)
    if (step.piece && poly.piece !== step.piece) { stay.push(poly); continue; }
    // within: [x0, y0, x1, y1] — 한가운데가 이 네모 안에 있는 장만 접는다(개구리 몸통 옆만 접고 머리 세모는 그대로)
    if (step.within && !inBox(centroid(poly.pts), step.within)) { stay.push(poly); continue; }
    const [neg, pos] = split(poly.pts, m, n, poly.src);
    const cut = { poly, neg: neg && { ...poly, ...neg }, pos: pos && { ...poly, ...pos } };
    cuts.push(cut);
    if (cut.neg) movingAll.push(cut.neg);
  }
  let moving = movingAll;
  if (step.layer) {
    // 가운데 한 장만: 잡을 점에 겹친 장을 위에서부터(뒤로 접기면 아래에서부터) 세어 layer 번째 장만 움직인다.
    // 벌려 눌러 접기에서 날개의 뒤 장만 펼칠 때 쓴다.
    // 같은 층이라도 떨어져 있는 다른 날개는 그대로 — 잡을 점의 장과 변을 맞댄 조각만 이어서 고른다.
    const under = movingAll.filter((p) => contains(p.pts, step.from));
    const zs = [...new Set(under.map((p) => p.z))].sort((a, b) => (step.mountain ? a - b : b - a));
    const zz = zs[Math.min(step.layer, zs.length) - 1];
    const same = movingAll.filter((p) => p.z === zz);
    const picked = new Set(same.filter((p) => contains(p.pts, step.from)));
    for (let grew = true; grew; ) {
      grew = false;
      for (const p of same) {
        if (!picked.has(p) && [...picked].some((q) => sharesEdge(p.pts, q.pts))) { picked.add(p); grew = true; }
      }
    }
    moving = [...picked];
  } else if (step.top) {
    // 맨 위 한 장만: 잡을 점(from)에 겹친 장들 중 가장 위층만 움직인다(뒤로 접기면 맨 뒤 한 장).
    // 접히는 쪽 전체에서 가장 위층을 고르면, 앞서 접어 올린 다른 날개(곰의 첫 귀 등)가 딸려 간다.
    // top 이 숫자 n 이면 잡을 점에 겹친 장을 앞에서부터(뒤로 접기면 뒤에서부터) n 겹 세고, 그 층 범위에 드는 장을
    // 접히는 쪽에서 모두 함께 움직인다 — 두 겹 날개(투구·매미), 여러 겹인 비행기 앞쪽 반 등.
    // 범위는 잡을 점의 맨 앞 층까지라, 다른 곳에 먼저 접어 올린 날개(더 위층)는 딸려 가지 않는다.
    let pick;
    if (typeof step.top === 'number') {
      const under = movingAll.filter((p) => contains(p.pts, step.from));
      const zs = [...new Set(under.map((p) => p.z))].sort((a, b) => (step.mountain ? a - b : b - a));
      const lo = Math.min(zs[0], zs[Math.min(step.top, zs.length) - 1]);
      const hi = Math.max(zs[0], zs[Math.min(step.top, zs.length) - 1]);
      pick = (p) => p.z >= lo && p.z <= hi;
    } else {
      const under = movingAll.filter((p) => contains(p.pts, step.from));
      const zs = (under.length ? under : movingAll).map((p) => p.z);
      const top = step.mountain ? Math.min(...zs) : Math.max(...zs);
      pick = (p) => p.z === top;
    }
    moving = movingAll.filter(pick);
  }
  // 접히지 않은 장은 자르지 않은 채로 둔다 — 잘라 두면 접는 선이 지나간 자리에 없는 금이 보인다(집 벽의 X 자 등)
  const moves = new Set(moving);
  for (const c of cuts) {
    if (c.neg && moves.has(c.neg)) { if (c.pos) stay.push(c.pos); } else stay.push(c.poly);
  }
  // 안으로 접어 넣기: 잡을 점에 겹친 장을 아래 반(뒤)·위 반(앞)으로 나누는 층 번호. 이보다 낮으면 뒤 반이다.
  let mid = null;
  if (step.reverse) {
    const zs = [...new Set(state.polys.filter((p) => contains(p.pts, step.from)).map((p) => p.z))].sort((a, b) => a - b);
    mid = zs.length > 1 ? zs[Math.floor(zs.length / 2)] : (zs[0] ?? 0) + 1;
  }
  return { m, n, stay, moving, mid };
}

/** 볼록 다각형이 점을 품는가 (가장자리 포함) */
function contains(pts, pt, eps = 1e-6) {
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const c = (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]);
    if (Math.abs(c) < eps * Math.hypot(b[0] - a[0], b[1] - a[1])) continue;
    if (sign === 0) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}

function rerank(polys) {
  const zs = [...new Set(polys.map((p) => p.z))].sort((a, b) => a - b);
  return polys.map((p) => ({ ...p, z: zs.indexOf(p.z) }));
}

function bboxCenter(polys) {
  const b = bbox(polys);
  return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
}

export function bbox(polys) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of polys) for (const [x, y] of p.pts) {
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}

/**
 * 한 단계를 t(0~1)만큼 진행한 모습. t=1 이면 접은 뒤 상태.
 * 돌려주는 장에는 moving 표시가 붙는다(그림자용).
 */
export function frame(state, step, t) {
  if (step.type === 'flip') {
    // 세로축을 기준으로 뒤집기: 가로로 납작해졌다가 반대 면이 나온다
    const [cx] = bboxCenter(state.polys);
    const c = Math.cos(Math.PI * t);
    const maxZ = Math.max(...state.polys.map((p) => p.z));
    return state.polys.map((p) => ({
      ...p,
      pts: p.pts.map(([x, y]) => [cx + (x - cx) * c, y]),
      up: c < 0 ? flipUp(p.up) : p.up,
      z: c < 0 ? maxZ - p.z : p.z,
      moving: t > 0 && t < 1,
    }));
  }
  if (step.type === 'rotate') {
    const [cx, cy] = bboxCenter(state.polys);
    const ang = (step.deg * Math.PI / 180) * t;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    return state.polys.map((p) => ({
      ...p,
      pts: p.pts.map(([x, y]) => [cx + (x - cx) * cs - (y - cy) * sn, cy + (x - cx) * sn + (y - cy) * cs]),
    }));
  }
  if (step.parts) return squashFrame(state, step, t);
  // 접기: 접히는 부분은 선을 축으로 돌아간다. 위에서 내려다보면 법선 방향 거리가 cos 만큼 줄어든다.
  const { m, n, stay, moving, mid } = prepareFold(state, step);
  // 접었다 펴기: 끝까지 접었다가(t=½) 제자리로 돌아온다. 다 펴면 층 순서도 그대로다.
  if (step.crease && t >= 1) return [...stay, ...moving];
  const u = step.crease ? 1 - Math.abs(1 - 2 * t) : t;
  const c = Math.cos(Math.PI * u);
  const maxStay = stay.length ? Math.max(...stay.map((p) => p.z)) : 0;
  const minStay = stay.length ? Math.min(...stay.map((p) => p.z)) : 0;
  const maxMove = moving.length ? Math.max(...moving.map((p) => p.z)) : 0;
  const minMove = moving.length ? Math.min(...moving.map((p) => p.z)) : 0;
  const maxBack = Math.max(-Infinity, ...moving.filter((p) => mid !== null && p.z < mid).map((p) => p.z));
  const maxFront = Math.max(-Infinity, ...moving.filter((p) => mid !== null && p.z >= mid).map((p) => p.z));
  const moved = moving.map((p) => {
    let z = maxStay + 1 + p.z; // 반을 넘기 전: 원래 순서
    if (step.reverse) {
      // 안으로 접어 넣기: 반을 넘기 전에는 제자리 층에서, 넘은 뒤에는 뒤 반과 앞 반 사이(mid−1 과 mid 사이)에 끼운다.
      // 뒤 반은 앞으로 접힌 것처럼(위에 있던 장이 아래로), 앞 반은 뒤로 접힌 것처럼(바깥 장이 안쪽 아래로) 순서가 뒤집힌다.
      z = p.z;
      if (c < 0) z = p.z < mid ? mid - 1 + 0.01 * (1 + maxBack - p.z) : mid - 0.5 + 0.01 * (1 + maxFront - p.z);
    } else if (c < 0) {
      // 반을 넘은 뒤: 뒤집힌 순서로 — 앞으로 접기는 맨 위에, 뒤로 접기는 맨 아래에 쌓인다
      z = step.mountain ? minStay - 1 - (p.z - minMove) : maxStay + 1 + (maxMove - p.z);
    }
    return {
      ...p, // 벌려 눌러 접기의 src 등은 그대로 따라간다
      pts: p.pts.map((pt) => {
        const d = dot(sub(pt, m), n);
        return [pt[0] - (1 - c) * d * n[0], pt[1] - (1 - c) * d * n[1]];
      }),
      up: c < 0 ? flipUp(p.up) : p.up,
      z,
      moving: t > 0 && t < 1,
      ...(step.name ? { piece: step.name } : {}), // name: 접힌 조각에 이름을 붙여 다음 단계의 piece 로 고른다
    };
  });
  return [...stay, ...moved];
}

/** 벌려 눌러 접기의 끝 모습: 작은 접기(parts)를 차례로 적용한다. 장마다 단계 시작 때의 자리(src)·면·층을 기억해 둔다. */
function applyParts(state, step) {
  let polys = state.polys.map((p) => ({ ...p, src: p.pts, srcUp: p.up, srcZ: p.z }));
  for (const part of step.parts) {
    polys = frame({ polys }, part, 1).map((p) => ({ ...p, moving: undefined }));
    polys = rerankKeep(polys);
  }
  return polys;
}

/** 층 번호를 0,1,2… 로 다시 매기되 다른 값(src 등)은 그대로 둔다 */
function rerankKeep(polys) {
  const zs = [...new Set(polys.map((p) => p.z))].sort((a, b) => a - b);
  return polys.map((p) => ({ ...p, z: zs.indexOf(p.z) }));
}

/** 벌려 눌러 접기의 움직임: 조각마다 처음 자리에서 끝 자리로 옮겨 간다. 반을 넘으면 끝 모습의 면·층으로 바뀐다. */
function squashFrame(state, step, t) {
  const pieces = applyParts(state, step);
  if (t >= 1) return pieces.map(({ pts, up, z, piece }) => (piece ? { pts, up, z, piece } : { pts, up, z }));
  const e = t * t * (3 - 2 * t); // 천천히 시작해 천천히 멈춘다
  return pieces.map((p) => {
    const moved = p.pts.some((q, i) => Math.hypot(q[0] - p.src[i][0], q[1] - p.src[i][1]) > 1e-6);
    return {
      pts: p.pts.map((q, i) => [p.src[i][0] + (q[0] - p.src[i][0]) * e, p.src[i][1] + (q[1] - p.src[i][1]) * e]),
      up: e < 0.5 ? p.srcUp : p.up,
      z: e < 0.5 ? p.srcZ + (moved ? 0.5 : 0) : p.z,
      moving: moved && t > 0,
    };
  });
}

/** 벌려 눌러 접기에서 접히는 선들 — 작은 접기마다 그때의 종이 위에 걸친 부분(점선 그리기용) */
export function partSegments(state, step) {
  const segs = [];
  let st = state;
  for (const part of step.parts) {
    const seg = creaseSegment(st, part);
    if (seg) segs.push(seg);
    st = apply(st, part);
  }
  return segs;
}

/** 단계를 끝까지 적용한 새 상태 */
export function apply(state, step) {
  const polys = frame(state, step, 1).map(({ pts, up, z, piece }) => (piece ? { pts, up, z, piece } : { pts, up, z }));
  return { polys: rerank(polys) };
}

/** 작품의 모든 단계 상태: states[0] = 처음, states[i] = i 단계를 마친 뒤 */
export function run(model) {
  const states = [paper(model.start)];
  for (const step of model.steps) states.push(apply(states[states.length - 1], step));
  return states;
}

/** 접는 선 양 끝 (지금 종이 위에 걸친 부분만) — 점선 그리기용 */
export function creaseSegment(state, step) {
  const { m, n } = foldLine(step.from, step.to);
  const dir = [-n[1], n[0]];
  let lo = Infinity, hi = -Infinity;
  for (const poly of state.polys) {
    const pts = poly.pts;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const dp = dot(sub(p, m), n), dq = dot(sub(q, m), n);
      const hit = (pt) => { const s = dot(sub(pt, m), dir); lo = Math.min(lo, s); hi = Math.max(hi, s); };
      if (Math.abs(dp) < 1e-6) hit(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        const t = dp / (dp - dq);
        hit([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
  }
  if (lo === Infinity) return null;
  const pad = 6;
  return [
    [m[0] + dir[0] * (lo - pad), m[1] + dir[1] * (lo - pad)],
    [m[0] + dir[0] * (hi + pad), m[1] + dir[1] * (hi + pad)],
  ];
}
