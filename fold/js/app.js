// 짬짬이 종이접기 — 화면
import { MODELS, GROUPS, TIERS, startWords } from './models.js';
import { run, frame, bbox, creaseSegment, partSegments } from './engine.js';
import { faceSVG, faceBox } from './face.js';

const WHITE = '#FFFDF8';
const EDGE = '#3B3B36';
const GRAB = '#E4572E';
const TARGET = '#1F7AE0';

// 한 단계 되풀이 시간(ms): 접기 전 보여 주기 → 접기 → 접은 뒤 멈춤
const T_BEFORE = 900, T_FOLD = 1700, T_AFTER = 1700;
const T_LOOP = T_BEFORE + T_FOLD + T_AFTER;

const $ = (id) => document.getElementById(id);
const screens = ['home', 'ready', 'play', 'done'];
const show = (name) => screens.forEach((s) => ($(s).hidden = s !== name));
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const fmt = (n) => n.toFixed(2);

let model = null, states = [], idx = 0, loopStart = 0, vb = null, vbFrom = null, vbTo = null, vbStart = 0, raf = 0;

// 움직임 시계: 멈추면 서고, 느리게면 반 빠르기로 간다(loopStart 도 이 시계로 잰다)
const SLOW = 0.5;
let clock = 0, lastNow = 0, paused = false, slow = sessionStorage.getItem('fold-slow') === '1';

// ---------------------------------------------------------------- 그리기 도구

function polysSVG(polys, color, sw) {
  return [...polys].sort((a, b) => a.z - b.z).map((p) =>
    `<polygon points="${p.pts.map((q) => q.map(fmt).join(',')).join(' ')}" fill="${p.up === 'color' ? color : WHITE}"` +
    ` stroke="${EDGE}" stroke-width="${sw}" stroke-linejoin="round" vector-effect="non-scaling-stroke"${p.moving ? ' class="lifted"' : ''}/>`
  ).join('');
}

function union(...boxes) {
  const b = boxes.filter(Boolean);
  return {
    x0: Math.min(...b.map((v) => v.x0)), y0: Math.min(...b.map((v) => v.y0)),
    x1: Math.max(...b.map((v) => v.x1)), y1: Math.max(...b.map((v) => v.y1)),
  };
}

/** 상자를 화면 비율에 맞춰 여백을 두고 맞춘다 → [x, y, w, h] */
function fit(b, aspect, pad = 0.14) {
  let w = b.x1 - b.x0, h = b.y1 - b.y0;
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  w *= 1 + pad * 2; h *= 1 + pad * 2;
  if (w / h > aspect) h = w / aspect; else w = h * aspect;
  return [cx - w / 2, cy - h / 2, w, h];
}

function thumb(svg, polys, color, { face = null, pad = 0.12, sw = 1.6 } = {}) {
  let b = bbox(polys);
  if (face) { const fb = faceBox(face); if (fb) b = union(b, bbox(fb.polys)); }
  svg.setAttribute('viewBox', fit(b, 1, pad).map(fmt).join(' '));
  svg.innerHTML = polysSVG(polys, color, sw) + (face ? faceSVG(face) : '');
}

// ---------------------------------------------------------------- 1. 작품 고르기

// 고르던 난이도·칸은 새로 고침해도 남긴다(수업 중 다른 작품으로 넘어갈 때 다시 고르지 않게)
let tier = sessionStorage.getItem('fold-tier') || TIERS[0].id;
if (!TIERS.some((t) => t.id === tier)) tier = TIERS[0].id;
let group = sessionStorage.getItem('fold-group') || GROUPS[0].id;
if (!GROUPS.some((g) => g.id === group)) group = GROUPS[0].id;

function tabButton(text, n, selected, onClick, cls = 'tab') {
  const b = document.createElement('button');
  b.className = cls;
  b.setAttribute('role', 'tab');
  b.setAttribute('aria-selected', String(selected));
  b.disabled = n === 0;
  b.innerHTML = `${text}<span class="tab-n">${n}</span>`;
  b.addEventListener('click', onClick);
  return b;
}

function renderHome() {
  const inTier = MODELS.filter((m) => m.tier === tier);
  // 고른 칸이 이 난이도에서 비어 있으면 작품이 있는 첫 칸으로
  if (!inTier.some((m) => m.group === group)) group = (GROUPS.find((g) => inTier.some((m) => m.group === g.id)) || GROUPS[0]).id;
  const tiers = $('tiers');
  tiers.innerHTML = '';
  for (const t of TIERS) {
    tiers.appendChild(tabButton(t.name, MODELS.filter((m) => m.tier === t.id).length, t.id === tier, () => {
      tier = t.id; sessionStorage.setItem('fold-tier', tier); renderHome();
    }, 'tier'));
  }
  // 안내 문구는 짧게 — 길면 난이도·칸 단추가 다음 줄로 밀려 1280×720 에서 카드 둘째 줄이 잘린다
  $('home-sub').textContent = TIERS.find((t) => t.id === tier).say;
  const tabs = $('tabs');
  tabs.innerHTML = '';
  for (const g of GROUPS) {
    tabs.appendChild(tabButton(g.name, inTier.filter((m) => m.group === g.id).length, g.id === group, () => {
      group = g.id; sessionStorage.setItem('fold-group', group); renderHome();
    }));
  }
  const box = $('cards');
  box.innerHTML = '';
  MODELS.forEach((m, i) => {
    if (m.tier !== tier || m.group !== group) return;
    const st = run(m);
    const card = document.createElement('button');
    card.className = 'card';
    card.innerHTML = `<svg></svg><span class="card-name">${m.name}</span>` +
      `<span class="card-meta"><span>${m.steps.length}번 접기</span><span class="stars">${'★'.repeat(m.level)}${'☆'.repeat(3 - m.level)}</span></span>`;
    thumb(card.querySelector('svg'), st[st.length - 1].polys, m.color, { face: m, pad: 0.16 });
    card.addEventListener('click', () => openReady(i));
    box.appendChild(card);
  });
  $('topbar-right').innerHTML = '';
  show('home');
}

// ---------------------------------------------------------------- 2. 준비

function openReady(i) {
  model = MODELS[i];
  states = run(model);
  const words = startWords(model.start);
  const upFill = model.start.up === 'white' ? WHITE : model.color;
  const backFill = model.start.up === 'white' ? model.color : WHITE;
  $('ready-name').textContent = model.name;
  $('ready-say').textContent = words.say;
  $('ready-list').innerHTML =
    `<li><span class="swatch" style="background:${upFill}"></span><span><b>${words.face}</b>이 위로</span></li>` +
    `<li><span class="swatch ${model.start.diamond ? 'diamond' : ''}"></span><span>${model.start.diamond ? '<b>뾰족한 끝</b>이 위로 (마름모)' : '<b>반듯한 네모</b>로'}</span></li>`;
  const svg = $('ready-svg');
  svg.setAttribute('viewBox', '-120 -100 240 200');
  const A = 50 * Math.SQRT2;
  const stroke = `stroke="${EDGE}" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"`;
  let html;
  if (model.start.diamond) {
    // 마름모, 오른쪽 모서리를 살짝 들어 뒤의 면을 보여 준다
    html =
      `<polygon points="0,${-A} ${A},0 0,${A} ${-A},0" fill="${upFill}" ${stroke}/>` +
      `<polygon points="${A - 20},-20 ${A},0 ${A - 20},20" fill="${upFill}" stroke="none"/>` +
      `<polygon points="${A - 20},-20 ${A - 20},20 ${A - 40},0" fill="${backFill}" ${stroke}/>` +
      `<text x="${A - 4}" y="40" text-anchor="middle" font-size="11" font-weight="800" fill="${EDGE}">뒤는 ${model.start.up === 'white' ? '색깔' : '흰 면'}</text>` +
      `<path d="M0 ${-A - 6} L0 ${-A - 22}" stroke="${GRAB}" stroke-width="4" vector-effect="non-scaling-stroke"/>` +
      `<path d="M-7 ${-A - 16} L0 ${-A - 25} L7 ${-A - 16}" stroke="${GRAB}" stroke-width="4" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` +
      `<text x="14" y="${-A - 14}" font-size="12" font-weight="900" fill="${GRAB}">뾰족한 끝이 위로</text>`;
  } else {
    // 네모, 오른쪽 아래 모서리를 살짝 들어 뒤의 면을 보여 준다
    html =
      `<polygon points="-60,-60 60,-60 60,60 -60,60" fill="${upFill}" ${stroke}/>` +
      `<polygon points="60,32 60,60 32,60" fill="#F6F4EC" stroke="none"/>` +
      `<polygon points="60,32 32,60 32,32" fill="${backFill}" ${stroke}/>` +
      `<text x="78" y="56" text-anchor="middle" font-size="11" font-weight="800" fill="${EDGE}">뒤는</text>` +
      `<text x="78" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${EDGE}">${model.start.up === 'white' ? '색깔' : '흰 면'}</text>`;
  }
  html += `<text x="0" y="8" text-anchor="middle" font-size="20" font-weight="900" fill="${model.start.up === 'white' ? '#8C8B83' : '#fff'}">${words.face}</text>`;
  svg.innerHTML = html;
  $('topbar-right').innerHTML = `<span>${model.name}</span><button class="exit" data-go="home">나가기 Esc</button>`;
  show('ready');
}

// ---------------------------------------------------------------- 3. 따라 접기

function openPlay(i = 0) {
  show('play');
  buildStrip();
  goStep(i);
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(tick);
}

function buildStrip() {
  const ol = $('strip');
  ol.innerHTML = '';
  model.steps.forEach((s, i) => {
    const li = document.createElement('li');
    li.className = 'strip-item';
    li.innerHTML = `<span class="num">${i + 1}</span><svg></svg>`;
    thumb(li.querySelector('svg'), states[i + 1].polys, model.color, { pad: 0.14, sw: 1.2 });
    li.addEventListener('click', () => goStep(i));
    ol.appendChild(li);
  });
}

function stepBox(i) {
  const step = model.steps[i];
  // '잡고'·'여기에' 글자가 무대 밖으로 나가지 않도록 두 점 너머까지 넣는다
  let pts = [];
  if (!step.type) {
    const dx = step.to[0] - step.from[0], dy = step.to[1] - step.from[1];
    const dl = Math.hypot(dx, dy), ux = dx / dl, uy = dy / dl, r = 26;
    pts = [{ pts: [[step.from[0] - ux * r, step.from[1] - uy * r], [step.to[0] + ux * r, step.to[1] + uy * r]] }];
  } else if (step.type === 'flip') {
    // 뒤집기 화살표와 글자가 종이 위에 들어갈 자리
    const b = bbox(states[i].polys);
    pts = [{ pts: [[(b.x0 + b.x1) / 2, b.y0 - (b.y1 - b.y0) * 0.45]] }];
  }
  return union(bbox(states[i].polys), bbox(states[i + 1].polys), pts.length ? bbox(pts) : null);
}

/** top: true → '한 장', 숫자 n → '두 겹'·'세 겹'… */
function layersWord(top) {
  if (typeof top !== 'number' || top === 1) return '한 장';
  return (['', '', '두', '세', '네', '다섯', '여섯'][top] || String(top)) + ' 겹';
}

function goStep(i) {
  idx = Math.max(0, Math.min(model.steps.length - 1, i));
  const step = model.steps[idx];
  const n = model.steps.length;
  $('step-no').textContent = idx + 1;
  $('step-of').textContent = `/ ${n}`;
  $('step-title').textContent = step.title;
  $('step-say').textContent = step.say;
  const chip = $('step-chip');
  const [chipClass, chipText] = step.type === 'flip' ? ['flip', '↔ 뒤집기']
    : step.parts ? ['squash', '벌려 눌러 접기']
    : step.reverse ? ['reverse', '안으로 접어 넣기']
    : step.crease ? ['crease', '접었다 펴기']
    : step.mountain ? ['mountain', step.top ? `맨 뒤 ${layersWord(step.top)}만 뒤로` : '뒤로 접기']
    : step.top ? ['top', `맨 앞 ${layersWord(step.top)}만`] : ['', '접기'];
  chip.className = 'chip' + (chipClass ? ' ' + chipClass : '');
  chip.textContent = step.chip || chipText; // 작품이 칩 글자를 따로 정할 수 있다(비행기 '앞쪽 반만')
  const how = step.parts ? '벌려서 여기에 맞춰 눌러요'
    : step.reverse ? '접힌 사이로 밀어 넣어 여기에 맞춰요'
    : step.crease ? '여기에 맞춰 접었다가 다시 펴요' : step.mountain ? '뒤쪽으로 넘겨 여기에 맞춰요' : '여기에 맞춰 접어요';
  $('stage-hint').innerHTML = step.type === 'flip'
    ? '종이를 옆으로 뒤집어요'
    : `<span class="mark grab"></span> 여기를 잡고 → <span class="mark ring"></span> ${how}`;
  thumb($('check-svg'), states[idx + 1].polys, model.color, { pad: 0.1, sw: 1.4 });
  [...$('strip').children].forEach((li, k) => {
    li.className = 'strip-item' + (k < idx ? ' done' : '') + (k === idx ? ' now' : '');
  });
  $('prev-btn').disabled = idx === 0;
  $('next-btn').textContent = idx === n - 1 ? '완성 ▶' : '다음 ▶';
  $('topbar-right').innerHTML = `<span>${model.name}</span><button class="exit" data-go="home">나가기 Esc</button>`;

  // 화면 맞춤: 지금 단계의 종이가 무대를 꽉 채우도록
  const svg = $('stage-svg');
  const aspect = svg.clientWidth / Math.max(1, svg.clientHeight) || 1.4;
  vbFrom = vb || fit(stepBox(idx), aspect);
  vbTo = fit(stepBox(idx), aspect, 0.16);
  vbStart = performance.now();
  replay();
}

/** 지금 단계의 움직임을 처음부터 — 멈춰 있었으면 다시 움직인다 */
function replay() {
  loopStart = clock;
  setPaused(false);
}
function setPaused(v) {
  paused = v;
  $('pause-btn').setAttribute('aria-pressed', String(paused));
  $('pause-text').textContent = paused ? '계속' : '멈춤';
}
function setSlow(v) {
  slow = v;
  sessionStorage.setItem('fold-slow', slow ? '1' : '0');
  $('slow-btn').setAttribute('aria-pressed', String(slow));
}

function arrowSVG(from, to, center, k, opacity, dashed = false) {
  const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2;
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  let px = -dy / len, py = dx / len;
  // 종이 가운데에서 먼 쪽으로 휘게
  if ((mx + px - center[0]) ** 2 + (my + py - center[1]) ** 2 < (mx - px - center[0]) ** 2 + (my - py - center[1]) ** 2) { px = -px; py = -py; }
  const bend = Math.min(len * 0.32, 60 * k);
  const c = [mx + px * bend, my + py * bend];
  // 화살촉 방향 = 곡선 끝의 접선
  const tx = to[0] - c[0], ty = to[1] - c[1], tl = Math.hypot(tx, ty);
  const ux = tx / tl, uy = ty / tl;
  const gap = 28 * k; // 고리에 닿기 전에 멈춘다
  const end = [to[0] - ux * gap, to[1] - uy * gap];
  const h = 16 * k;
  const head = [
    [end[0], end[1]],
    [end[0] - ux * h - uy * h * 0.6, end[1] - uy * h + ux * h * 0.6],
    [end[0] - ux * h + uy * h * 0.6, end[1] - uy * h - ux * h * 0.6],
  ];
  return `<g opacity="${fmt(opacity)}"><path d="M${fmt(from[0])} ${fmt(from[1])} Q ${fmt(c[0])} ${fmt(c[1])} ${fmt(end[0])} ${fmt(end[1])}" fill="none" stroke="${GRAB}" stroke-width="5" stroke-linecap="round" vector-effect="non-scaling-stroke"${dashed ? ' stroke-dasharray="10 9"' : ''}/>` +
    // 뒤로 접기는 화살촉을 속이 빈 모양으로(종이접기 그림의 약속)
    `<polygon points="${head.map((p) => p.map(fmt).join(',')).join(' ')}" fill="${dashed ? '#fff' : GRAB}" stroke="${GRAB}" stroke-width="${dashed ? 3 : 0}" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></g>`;
}

function label(text, x, y, k, color, anchor = 'middle') {
  return `<text x="${fmt(x)}" y="${fmt(y)}" text-anchor="${anchor}" font-size="${fmt(30 * k)}" font-weight="900" fill="${color}"` +
    ` stroke="#fff" stroke-width="${fmt(6 * k)}" paint-order="stroke" stroke-linejoin="round">${text}</text>`;
}

function tick(now) {
  raf = requestAnimationFrame(tick);
  const dt = lastNow ? Math.min(100, now - lastNow) : 0; // 탭이 숨었다 돌아와도 한꺼번에 건너뛰지 않게
  lastNow = now;
  if (!paused) clock += dt * (slow ? SLOW : 1);
  if ($('play').hidden) return;
  const step = model.steps[idx];
  const svg = $('stage-svg');

  // 화면 맞춤 부드럽게
  const vt = Math.min(1, (now - vbStart) / 450);
  vb = vbFrom.map((v, j) => v + (vbTo[j] - v) * ease(vt));
  svg.setAttribute('viewBox', vb.map(fmt).join(' '));
  const k = vb[2] / Math.max(1, svg.clientWidth); // 화면 1px 에 해당하는 종이 단위

  // 되풀이 시간
  const e = (clock - loopStart) % T_LOOP;
  let t = 0;
  if (e > T_BEFORE) t = e < T_BEFORE + T_FOLD ? ease((e - T_BEFORE) / T_FOLD) : 1;
  const polys = frame(states[idx], step, t);
  let html = polysSVG(polys, model.color, 3);

  // 표시: 접는 동안만 보이고, 접은 뒤에는 사라진다
  const markOpacity = e < T_BEFORE + T_FOLD * 0.75 ? 1 : Math.max(0, 1 - (e - T_BEFORE - T_FOLD * 0.75) / 300);
  if (!step.type && markOpacity > 0) {
    // 벌려 눌러 접기는 장마다 접히는 선이 여럿이라 모두 그린다
    const segs = step.parts ? partSegments(states[idx], step) : [creaseSegment(states[idx], step)].filter(Boolean);
    // 접는 선: 앞으로 접기는 점선(골선), 뒤로 접기·안으로 접어 넣기는 긴 점 짧은 점(산선 — 앞 장이 뒤로 들어간다)
    const dash = step.mountain || step.reverse ? '18 7 3 7' : '14 10';
    for (const seg of segs) {
      html += `<line x1="${fmt(seg[0][0])}" y1="${fmt(seg[0][1])}" x2="${fmt(seg[1][0])}" y2="${fmt(seg[1][1])}" stroke="#2B2B2B" stroke-width="3.5" stroke-dasharray="${dash}" vector-effect="non-scaling-stroke" opacity="${fmt(markOpacity * 0.85)}"/>`;
    }
    const b = bbox(states[idx].polys);
    const center = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
    if (t === 0) html += arrowSVG(step.from, step.to, center, k, markOpacity, step.mountain || step.reverse);
    // 갖다 댈 곳: 깜빡이는 고리
    html += `<g opacity="${fmt(markOpacity)}"><circle class="target-ring" cx="${fmt(step.to[0])}" cy="${fmt(step.to[1])}" r="${fmt(22 * k)}" fill="none" stroke="${TARGET}" stroke-width="6" vector-effect="non-scaling-stroke"/>` +
      `<circle cx="${fmt(step.to[0])}" cy="${fmt(step.to[1])}" r="${fmt(4 * k)}" fill="${TARGET}"/></g>`;
    // 잡을 곳: 접히는 종이와 함께 움직이는 점
    // 접었다 펴기는 끝까지 갔다가 돌아온다
    const u = step.crease ? 1 - Math.abs(1 - 2 * t) : t;
    const c = Math.cos(Math.PI * u);
    const g = [step.from[0] + (step.to[0] - step.from[0]) * (1 - c) / 2, step.from[1] + (step.to[1] - step.from[1]) * (1 - c) / 2];
    // 뒤로 접으면 잡은 점이 종이 뒤로 가므로 반을 넘으면 흐리게
    // 안으로 접어 넣으면 잡은 점이 두 겹 사이로 들어간다 — 마찬가지로 흐리게
    const behind = (step.mountain || step.reverse) && c < 0 ? 0.45 : 1;
    html += `<circle cx="${fmt(g[0])}" cy="${fmt(g[1])}" r="${fmt(15 * k)}" fill="${GRAB}" stroke="#fff" stroke-width="4" vector-effect="non-scaling-stroke" opacity="${fmt(markOpacity * behind)}"/>`;
    if (t === 0) {
      // 글자는 화살표 바깥쪽에: '잡고'는 잡을 점 뒤로, '여기에'는 갖다 댈 점 너머로
      const dx = step.to[0] - step.from[0], dy = step.to[1] - step.from[1];
      const dl = Math.hypot(dx, dy), ux = dx / dl, uy = dy / dl;
      const off = 46 * k, base = 10 * k; // 글자 높이 절반만큼 아래로 내려 가운데를 맞춘다
      html += label('잡고', step.from[0] - ux * off, step.from[1] - uy * off + base, k, GRAB);
      html += label(step.mountain ? '뒤로' : step.reverse ? '안으로' : '여기에', step.to[0] + ux * (off + 14 * k), step.to[1] + uy * off + base, k, TARGET);
    }
  }
  if (step.type === 'flip' && t < 1) {
    const b = bbox(states[idx].polys);
    const cx = (b.x0 + b.x1) / 2, top = b.y0 - 30 * k, w = (b.x1 - b.x0) * 0.4;
    html += `<path d="M${fmt(cx - w)} ${fmt(top + 14 * k)} Q ${fmt(cx)} ${fmt(top - 40 * k)} ${fmt(cx + w)} ${fmt(top + 14 * k)}" fill="none" stroke="${TARGET}" stroke-width="5" vector-effect="non-scaling-stroke" stroke-linecap="round"/>` +
      `<polygon points="${fmt(cx + w + 10 * k)},${fmt(top + 22 * k)} ${fmt(cx + w - 14 * k)},${fmt(top + 14 * k)} ${fmt(cx + w + 4 * k)},${fmt(top - 2 * k)}" fill="${TARGET}"/>` +
      label('뒤집기', cx, top - 26 * k, k, TARGET);
  }
  // 접은 뒤: 초록 확인 표시
  if (e >= T_BEFORE + T_FOLD + 250) {
    const b = bbox(states[idx + 1].polys);
    html += label('✔ 이렇게!', b.x1, b.y0 - 10 * k, k, '#2C6B28', 'end');
  }
  svg.innerHTML = html;
}

// ---------------------------------------------------------------- 4. 완성

function openDone() {
  const last = states[states.length - 1];
  thumb($('done-svg'), last.polys, model.color, { face: model, pad: 0.12, sw: 3 });
  $('done-title').textContent = model.name;
  $('done-say').textContent = model.finish;
  show('done');
}

// ---------------------------------------------------------------- 조작

function next() {
  if (!$('ready').hidden) return openPlay(0);
  if (!$('play').hidden) return idx === model.steps.length - 1 ? openDone() : goStep(idx + 1);
}
function prev() {
  if (!$('play').hidden && idx > 0) goStep(idx - 1);
  else if (!$('done').hidden) openPlay(model.steps.length - 1);
}

$('start-btn').addEventListener('click', () => openPlay(0));
$('next-btn').addEventListener('click', next);
$('prev-btn').addEventListener('click', prev);
$('again-btn').addEventListener('click', () => openPlay(0));
$('other-btn').addEventListener('click', renderHome);
// 움직임 단추: 누른 뒤 초점을 놓아 Space·Enter 가 계속 '다음'으로 가게 한다
const ctl = (id, fn) => $(id).addEventListener('click', (ev) => { fn(); ev.currentTarget.blur(); });
ctl('replay-btn', replay);
ctl('pause-btn', () => setPaused(!paused));
ctl('slow-btn', () => setSlow(!slow));
setSlow(slow);
document.addEventListener('click', (ev) => {
  const go = ev.target.closest('[data-go="home"]');
  if (go) { ev.preventDefault(); renderHome(); }
});
document.addEventListener('keydown', (ev) => {
  const c = ev.code;
  // 보이는 단추·링크에 초점이 있으면 Space·Enter 는 그 단추를 누른다(작품 카드·'다른 작품'·바로가기를 키보드로 고르게).
  // 숨은 화면에 남은 초점(방금 누른 카드 등)은 무시하고 '다음'으로 간다.
  const focused = ev.target.closest?.('button, a');
  if ((c === 'Space' || c === 'Enter') && focused && focused.offsetParent !== null) return;
  if (['Space', 'ArrowRight', 'PageDown', 'Enter'].includes(c)) { ev.preventDefault(); next(); }
  else if (['ArrowLeft', 'PageUp'].includes(c)) { ev.preventDefault(); prev(); }
  else if (c === 'KeyR' && !$('play').hidden) replay();
  else if (c === 'KeyP' && !$('play').hidden) setPaused(!paused);
  else if (c === 'KeyS' && !$('play').hidden) setSlow(!slow);
  else if (c === 'Escape') renderHome();
  else if (c === 'KeyF') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
});
window.addEventListener('resize', () => { if (!$('play').hidden) goStep(idx); });

renderHome();
