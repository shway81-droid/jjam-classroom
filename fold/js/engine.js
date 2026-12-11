// 짬짬이 종이접기 — 종이 계산기
// 종이는 평평한 다각형 여러 장(층)이다. 각 장: { pts: [[x,y],...], up: 'color'|'white', z: 층 번호 }
// 접기 = 선으로 자르고, 한쪽을 선에 대해 뒤집어 맨 위로 올린다.
// 모든 접기는 "잡을 점(from)을 갖다 댈 점(to)에 맞춘다"로 적는다. 접는 선은 두 점의 수직이등분선이다.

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

/** 볼록 다각형을 선으로 둘로 자른다 (서덜랜드–호지먼, 반평면 하나씩) */
function split(pts, m, n) {
  const neg = [], pos = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const dp = dot(sub(p, m), n), dq = dot(sub(q, m), n);
    if (dp <= EPS) neg.push(p);
    if (dp >= -EPS) pos.push(p);
    if ((dp < -EPS && dq > EPS) || (dp > EPS && dq < -EPS)) {
      const t = dp / (dp - dq);
      const x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      neg.push(x); pos.push(x);
    }
  }
  return [clean(neg), clean(pos)];
}

function area(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return s / 2;
}

function clean(pts) {
  const out = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 1e-5) out.push(p);
  }
  if (out.length > 1) {
    const a = out[0], b = out[out.length - 1];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5) out.pop();
  }
  return out.length >= 3 && Math.abs(area(out)) > 0.01 ? out : null;
}

/** 접기 한 번을 준비한다: 움직이는 장과 가만히 있는 장으로 나눈다 */
function prepareFold(state, step) {
  const { m, n } = foldLine(step.from, step.to);
  const stay = [], movingAll = [];
  for (const poly of state.polys) {
    const [neg, pos] = split(poly.pts, m, n);
    if (neg) movingAll.push({ ...poly, pts: neg });
    if (pos) stay.push({ ...poly, pts: pos });
  }
  let moving = movingAll;
  if (step.top) {
    // 맨 위 한 장만: 잡을 점(from)에 겹친 장들 중 가장 위층만 움직인다.
    // 접히는 쪽 전체에서 가장 위층을 고르면, 앞서 접어 올린 다른 날개(곰의 첫 귀 등)가 딸려 간다.
    const under = movingAll.filter((p) => contains(p.pts, step.from));
    const top = Math.max(...(under.length ? under : movingAll).map((p) => p.z));
    moving = movingAll.filter((p) => p.z === top);
    for (const p of movingAll) if (p.z !== top) stay.push(p);
  }
  return { m, n, stay, moving };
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
  // 접기: 접히는 부분은 선을 축으로 돌아간다. 위에서 내려다보면 법선 방향 거리가 cos 만큼 줄어든다.
  const { m, n, stay, moving } = prepareFold(state, step);
  const c = Math.cos(Math.PI * t);
  const maxStay = stay.length ? Math.max(...stay.map((p) => p.z)) : 0;
  const maxMove = moving.length ? Math.max(...moving.map((p) => p.z)) : 0;
  const moved = moving.map((p) => ({
    pts: p.pts.map((pt) => {
      const d = dot(sub(pt, m), n);
      return [pt[0] - (1 - c) * d * n[0], pt[1] - (1 - c) * d * n[1]];
    }),
    up: c < 0 ? flipUp(p.up) : p.up,
    // 반을 넘기 전에는 원래 순서, 넘은 뒤에는 뒤집힌 순서로 맨 위에 쌓인다
    z: maxStay + 1 + (c < 0 ? maxMove - p.z : p.z),
    moving: t > 0 && t < 1,
  }));
  return [...stay, ...moved];
}

/** 단계를 끝까지 적용한 새 상태 */
export function apply(state, step) {
  const polys = frame(state, step, 1).map(({ pts, up, z }) => ({ pts, up, z }));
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
