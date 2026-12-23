/* 짬짬이 글쓰기 — 인형뽑기 기계

   위쪽은 장면 계산(순수 함수, scripts/claw.test.mjs 가 잰다), 아래쪽은 SVG 그리기(DOM).

   어느 주제가 나올지는 장면보다 먼저 정한다(prompts.pick). 장면은 그 서랍 색 캡슐을 집으러 가는 연출일 뿐이다 —
   그래서 놓치는 일이 없고 한 번 뽑기가 늘 8초 안에 끝난다. 물리 계산은 없다. 처음부터 끝까지 미리 짠 시간표다.

   좌표는 SVG viewBox 0 0 760 560 기준. */

export const VIEW = { w: 760, h: 560 };
export const RAIL_Y = 62;        // 레일
export const REST_Y = 120;       // 집게 끝이 쉬는 높이
export const HOME_X = 330;       // 집게가 쉬는 자리
export const CHUTE_X = 668;      // 출구 위
export const TRAY_Y = 500;       // 떨어진 캡슐이 놓이는 높이
export const R = 30;             // 캡슐 반지름
export const COLS = [90, 170, 250, 330, 410, 490, 570];
export const LIMIT_MS = 8000;

const ROWS = [
  { y: 398, xs: COLS },
  { y: 346, xs: COLS.slice(0, 6).map((x) => x + 40) },
  { y: 294, xs: COLS },
];

/* 씨앗이 같으면 같은 수를 내는 작은 난수기 */
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 기계 안 캡슐 놓기 — 켜 둔 서랍 수에 따라 14~20개. 서랍마다 적어도 둘씩 들어간다. */
export function layout(seed, drawerIds) {
  const rand = rng(seed);
  const ids = drawerIds.length ? drawerIds : ['day'];
  const n = Math.max(14, Math.min(20, 12 + ids.length * 2));
  const slots = [];
  for (const row of ROWS) for (const x of row.xs) slots.push({ x, y: row.y });
  const order = [];
  for (let i = 0; i < n; i += 1) order.push(ids[i % ids.length]);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return slots.slice(0, n).map((s, i) => ({
    id: i,
    drawer: order[i],
    x: Math.round(s.x + (rand() - 0.5) * 10),
    y: Math.round(s.y + (rand() - 0.5) * 6),
    tilt: Math.round((rand() - 0.5) * 50),
  }));
}

/* 집게 바로 아래(가장 위에 있는) 캡슐 — ← → 로 집게를 옮겨 서랍을 고를 때 쓴다. */
export function under(capsules, x) {
  let best = null;
  for (const c of capsules) {
    if (Math.abs(c.x - x) > 44) continue;
    if (!best || c.y < best.y) best = c;
  }
  return best;
}

/* 장면 시간표. target 은 집을 캡슐의 서랍(또는 캡슐 id). 같은 씨앗·같은 입력이면 같은 장면이 나온다. */
export function plan(seed, capsules, { drawer, capsuleId = null, fromX = HOME_X, reduced = false } = {}) {
  const rand = rng(seed ^ 0x9E3779B9);
  let target = capsuleId !== null ? capsules.find((c) => c.id === capsuleId) : null;
  if (!target) {
    const mine = capsules.filter((c) => c.drawer === drawer);
    if (!mine.length) return null;
    const top = Math.min(...mine.map((c) => c.y));
    const high = mine.filter((c) => c.y <= top + 20);      // 위에 놓인 것부터 집는다
    target = high[Math.floor(rand() * high.length)];
  }
  if (reduced) {
    const steps = [{ name: 'pop', ms: 1000, at: 0 }];
    return { target, fromX, steps, total: 1000, reduced: true };
  }
  const dx = Math.abs(target.x - fromX);
  const list = [
    ['move', Math.round(Math.max(200, Math.min(1600, (dx / 480) * 1600)))],
    ['down', 1000],
    ['grab', 400],
    ['up', 1000],
    ['carry', 1400],
    ['drop', 500],
    ['open', 800],
  ];
  let at = 0;
  const steps = list.map(([name, ms]) => { const s = { name, ms, at }; at += ms; return s; });
  return { target, fromX, steps, total: at, reduced: false };
}

const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2);
const lerp = (a, b, k) => a + (b - a) * k;

/* 시간 t(ms) 의 모습: 집게 자리(x, y)·오므린 정도(grip 0~1)·뽑힌 캡슐 자리(cap)·열린 정도(open 0~1)·지금 단계 */
export function pose(pl, t) {
  const grabY = pl.target.y - R - 4;
  const tt = Math.max(0, Math.min(pl.total, t));
  if (pl.reduced) {
    const k = tt / pl.total;
    return { step: 'pop', x: pl.fromX, y: REST_Y, grip: 0, cap: { x: CHUTE_X, y: TRAY_Y }, open: ease(k), done: tt >= pl.total };
  }
  let cur = pl.steps[pl.steps.length - 1];
  for (const s of pl.steps) { if (tt < s.at + s.ms) { cur = s; break; } }
  const k = ease(Math.min(1, (tt - cur.at) / cur.ms));
  const out = { step: cur.name, x: pl.target.x, y: REST_Y, grip: 0, cap: { x: pl.target.x, y: pl.target.y }, open: 0, done: tt >= pl.total };
  switch (cur.name) {
    case 'move': out.x = lerp(pl.fromX, pl.target.x, k); break;
    case 'down': out.y = lerp(REST_Y, grabY, k); break;
    case 'grab': out.y = grabY; out.grip = k; break;
    case 'up':
      out.y = lerp(grabY, REST_Y, k); out.grip = 1;
      out.cap = { x: pl.target.x, y: out.y + R + 4 };
      break;
    case 'carry':
      out.x = lerp(pl.target.x, CHUTE_X, k); out.grip = 1;
      out.cap = { x: out.x, y: REST_Y + R + 4 };
      break;
    case 'drop':
      out.x = CHUTE_X; out.grip = 1 - k;
      out.cap = { x: CHUTE_X, y: lerp(REST_Y + R + 4, TRAY_Y, k * k) };
      break;
    default:   // open
      out.x = CHUTE_X;
      out.cap = { x: CHUTE_X, y: TRAY_Y };
      out.open = k;
  }
  return out;
}

/* ------------------------------------------------------------------ 그리기 (DOM) */

const NS = 'http://www.w3.org/2000/svg';
function el(name, attrs, parent) {
  const n = document.createElementNS(NS, name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}

function capsule(parent, c, color) {
  const g = el('g', { class: 'cap', transform: `translate(${c.x} ${c.y}) rotate(${c.tilt || 0})` }, parent);
  el('circle', { r: R, fill: '#FFFFFF', stroke: 'rgba(40,30,10,0.35)', 'stroke-width': 2 }, g);
  el('path', { class: 'cap-top', d: `M${-R} 0 A${R} ${R} 0 0 1 ${R} 0 Z`, fill: color }, g);
  el('path', { d: `M${-R} 0 H${R}`, stroke: 'rgba(40,30,10,0.35)', 'stroke-width': 2 }, g);
  el('ellipse', { cx: -10, cy: -14, rx: 8, ry: 5, fill: 'rgba(255,255,255,0.55)', transform: 'rotate(-30 -10 -14)' }, g);
  return g;
}

/* svg 안에 기계를 그리고, 장면을 갱신하는 손잡이를 돌려준다. */
export function mount(svg, capsules, colorOf) {
  svg.setAttribute('viewBox', `0 0 ${VIEW.w} ${VIEW.h}`);
  svg.textContent = '';
  // 몸통
  el('rect', { x: 8, y: 8, width: 744, height: 544, rx: 34, fill: '#C98A12' }, svg);
  el('rect', { x: 8, y: 8, width: 744, height: 544, rx: 34, fill: 'none', stroke: '#7A5200', 'stroke-width': 6 }, svg);
  // 유리
  el('rect', { x: 34, y: 34, width: 692, height: 410, rx: 20, fill: '#FFF8E6' }, svg);
  el('rect', { x: 34, y: 34, width: 692, height: 410, rx: 20, fill: 'none', stroke: '#7A5200', 'stroke-width': 4 }, svg);
  // 출구 칸막이와 받침
  el('path', { d: 'M618 444 V250', stroke: '#7A5200', 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
  el('rect', { x: 600, y: 462, width: 136, height: 76, rx: 16, fill: '#3B2A05' }, svg);
  el('rect', { x: 34, y: 462, width: 548, height: 76, rx: 16, fill: '#B37A0C' }, svg);
  const label = el('text', { x: 308, y: 512, 'text-anchor': 'middle', 'font-size': 34, 'font-weight': 900, fill: '#FFF3D0' }, svg);
  label.textContent = '무엇을 쓸까요?';
  // 캡슐
  const pile = el('g', {}, svg);
  const nodes = new Map();
  for (const c of capsules) nodes.set(c.id, capsule(pile, c, colorOf(c.drawer)));
  // 고른 자리 표시
  const ring = el('circle', { r: R + 7, fill: 'none', stroke: '#1F7AE0', 'stroke-width': 5, 'stroke-dasharray': '10 8', visibility: 'hidden' }, svg);
  // 레일과 집게
  el('rect', { x: 50, y: RAIL_Y - 7, width: 660, height: 14, rx: 7, fill: '#7A5200' }, svg);
  const claw = el('g', {}, svg);
  const cable = el('line', { x1: 0, y1: RAIL_Y, x2: 0, y2: REST_Y - 36, stroke: '#4A3A1A', 'stroke-width': 5 }, claw);
  el('rect', { x: -26, y: RAIL_Y - 14, width: 52, height: 28, rx: 9, fill: '#4A3A1A' }, claw);
  const head = el('g', {}, claw);
  el('rect', { x: -16, y: -40, width: 32, height: 18, rx: 6, fill: '#4A3A1A' }, head);
  const left = el('path', { d: 'M-8 -24 L-30 -4 L-22 26', fill: 'none', stroke: '#4A3A1A', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, head);
  const right = el('path', { d: 'M8 -24 L30 -4 L22 26', fill: 'none', stroke: '#4A3A1A', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, head);

  function setClaw(x, y, grip) {
    claw.setAttribute('transform', `translate(${x} 0)`);
    cable.setAttribute('y2', y - 36);
    head.setAttribute('transform', `translate(0 ${y})`);
    const a = 16 * (1 - grip) - 6 * grip;     // 벌림 → 오므림
    left.setAttribute('transform', `rotate(${a} -8 -24)`);
    right.setAttribute('transform', `rotate(${-a} 8 -24)`);
  }
  setClaw(HOME_X, REST_Y, 0);

  return {
    aim(x, cap) {
      setClaw(x, REST_Y, 0);
      if (cap) { ring.setAttribute('cx', cap.x); ring.setAttribute('cy', cap.y); ring.setAttribute('visibility', 'visible'); }
      else ring.setAttribute('visibility', 'hidden');
    },
    draw(pl, p) {
      ring.setAttribute('visibility', 'hidden');
      setClaw(p.x, p.y, p.grip);
      const node = nodes.get(pl.target.id);
      if (!node) return;
      const spin = p.step === 'open' || p.step === 'pop' ? 0 : (pl.target.tilt || 0);
      node.setAttribute('transform', `translate(${p.cap.x} ${p.cap.y}) rotate(${spin})`);
      if (p.step !== 'move' && p.step !== 'down' && p.step !== 'grab') svg.appendChild(node);   // 든 캡슐은 맨 위에
      const top = node.querySelector('.cap-top');
      if (top) top.setAttribute('transform', `translate(0 ${-18 * p.open}) rotate(${-24 * p.open} ${-R} 0)`);
    },
  };
}
