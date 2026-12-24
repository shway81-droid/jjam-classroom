/* shared/run-quiz.js — 두 문 가운데 하나로 달려 들어가는 퀴즈 틀 (맞춤법 달리기의 규칙을 옮김)
   게임은 문제만 넘긴다:
     runQuiz({ key, total, unit, make(), pad(말), door(말) })
       make() → [{ q: 문제 글, left: 왼쪽 문의 말, right: 오른쪽 문의 말, side: 답이 있는 쪽(-1 왼쪽 · 1 오른쪽), fix: 틀렸을 때 보여 줄 바른 답, why: 끝난 뒤 다시 보기에 적을 말 }]
       pad(말) → 단추에 넣을 글(HTML), door(말) → 문 색
   화면은 둘이다: 3D(run-view3d.js 가 window.run3D 로 넘김)와, 3D를 못 여는 기기에서 쓰는 2D(이 파일 아래쪽).
   규칙은 여기 한 벌뿐이라 어느 화면에서나 같다. */
'use strict';

const RUN = {
  SEG: 60, LANE: 1.55, BARREL_AT: 20, STAR_AT: [31, 34.5, 38],
  SPEED: { base: 11.5, ok: 18, no: 3.4, hit: 5, star: 0.1 },
  WAIT_LAST: 25,   // 첫 도착 뒤 기다리는 시간(초)
  PLAYERS: [
    { label: 'P1', color: '#0277BD', model: 'knight' },
    { label: 'P2', color: '#D32F2F', model: 'barbarian' },
    { label: 'P3', color: '#2E7D32', model: 'rogue' },
    { label: 'P4', color: '#8E24AA', model: 'mage' },
  ],
};

// 문에 붙는 간판 그림. look: '' 보통 · 'ok' 정답 · 'no' 오답 (2D·3D 함께 씀)
function runSign(c, w, h, text, look, color) {
  const b = Math.round(h * 0.08);
  c.fillStyle = look === 'ok' ? '#2E9E5B' : look === 'no' ? '#6B6F76' : color; c.fillRect(0, 0, w, h);
  c.fillStyle = look === 'ok' ? '#E3FBE5' : look === 'no' ? '#D5D8DC' : '#FFFDF3'; c.fillRect(b, b, w - b * 2, h - b * 2);
  const r = h * 0.27, x = w / 2, y = h / 2;
  if (text === '⭕' || text === '❌') {
    c.lineWidth = h * 0.13; c.lineCap = 'round'; c.strokeStyle = text === '⭕' ? '#1565C0' : '#C62828'; c.beginPath();
    if (text === '⭕') c.arc(x, y, r, 0, 7); else { c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); }
    c.stroke(); return;
  }
  c.fillStyle = '#23382D'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let size = h * 0.62; do { c.font = '900 ' + size + 'px "Pretendard Variable", sans-serif'; size *= 0.94; } while (c.measureText(text).width > w * 0.86);
  c.fillText(text, x, y + h * 0.03);
}

function runQuiz(o) {
  const $ = function (id) { return document.getElementById(id); };
  const SEG = RUN.SEG, LANE = RUN.LANE, SPEED = RUN.SPEED, P = RUN.PLAYERS, TOTAL = o.total, FINISH = TOTAL * SEG + 40;
  const BARRELS = []; for (let i = 1; i < TOTAL; i += 3) BARRELS.push(i);
  const door = o.door || function () { return '#9A6334'; }, pad = o.pad || function (t) { return t; };
  const screens = ['introScreen', 'countdownScreen', 'gameScreen', 'resultScreen'].map($);
  function showScreen(id) { screens.forEach(function (s) { s.classList.toggle('active', s.id === id); }); }

  // ── 소리 ──
  function notes(list, type, vol, gap, len) {
    return function (ctx) {
      list.forEach(function (f, i) {
        const osc = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * gap;
        osc.connect(g); g.connect(ctx.destination); osc.type = type; osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); osc.start(t); osc.stop(t + len);
      });
    };
  }
  const sound = createSoundManager({
    move: notes([520], 'sine', 0.12, 0, 0.08), jump: notes([420, 640], 'sine', 0.18, 0.06, 0.14), star: notes([1320, 1760], 'triangle', 0.12, 0.05, 0.12),
    ok: notes([523, 659, 784, 1047], 'triangle', 0.25, 0.07, 0.22), no: notes([220, 165], 'sawtooth', 0.16, 0.12, 0.25),
    bump: notes([130, 90], 'square', 0.14, 0.07, 0.14), goal: notes([523, 659, 784, 1047, 1319], 'triangle', 0.28, 0.1, 0.35),
  });

  // ── 상태 ──
  let count = 2, runners = [], running = false, clock = 0, firstDone = 0, timer = null, session = 0, world = null, view = null;
  const flatView = runView2D($('view2d'), { FINISH: FINISH, BARRELS: BARRELS, TOTAL: TOTAL, door: door });
  const state = { get clock() { return clock; }, BARRELS: BARRELS, FINISH: FINISH, TOTAL: TOTAL, door: door };
  const lost = function () { world = null; if (view !== flatView) use(flatView); };   // 하다가 3D가 꺼지면 2D로 이어 감
  function use(v) { view = v; $('view').hidden = v === flatView; $('view2d').hidden = v !== flatView; }

  // ── 달리는 사람 ──
  function makeRunner(i, list) {
    const p = P[i], z = document.createElement('div');
    z.className = 'zone'; z.dataset.player = i; z.style.setProperty('--pc', p.color);
    z.innerHTML = '<div class="wr-top"><div class="wr-info"><span>' + p.label + '</span><span class="wr-score">맞힘 0</span><span class="wr-stars">★ 0</span></div><div class="wr-card"></div></div>' +
      '<div class="wr-done" hidden></div>' +
      '<div class="wr-pads"><button class="wr-pad" data-side="-1"></button><button class="wr-pad jump"><i>▲</i>뛰기</button><button class="wr-pad" data-side="1"></button></div>';
    $('zonesWrap').appendChild(z);
    const dot = document.createElement('span'); dot.className = 'wr-dot'; dot.style.background = p.color; dot.textContent = p.label; $('raceTrack').appendChild(dot);
    const r = {
      i: i, zone: z, dot: dot, card: z.querySelector('.wr-card'), pads: z.querySelectorAll('[data-side]'), starsEl: z.querySelector('.wr-stars'), scoreEl: z.querySelector('.wr-score'), doneEl: z.querySelector('.wr-done'),
      qs: list, look: [], n: 0, d: 0, v: 0, lane: Math.random() < 0.5 ? -1 : 1, x: 0, y: 0, vy: 0, stars: 0, right: 0, wrong: [], barrels: 0, got: [], starSeg: 0, starLane: 1, tell: 0, time: 0, hurt: 0,
    };
    r.x = r.lane * LANE;
    r.pads.forEach(function (b) { onTap(b, function () { steer(r, +b.dataset.side); }); });
    onTap(z.querySelector('.jump'), function () { hop(r); });
    layStars(r, 0); ask(r); markPads(r);
    return r;
  }
  function layStars(r, seg) { r.starSeg = seg; r.got = RUN.STAR_AT.map(function () { return seg >= TOTAL; }); r.starLane = Math.random() < 0.5 ? -1 : 1; }
  function arrows(r) { r.pads.forEach(function (b) { b.innerHTML = '<i>' + (b.dataset.side < 0 ? '◀' : '▶') + '</i>'; }); }
  function ask(r) {
    const q = r.qs[r.n]; r.tell = 0; r.card.className = 'wr-card';
    if (!q) { r.card.innerHTML = '<small>결승선까지 힘껏 달려요!</small>'; arrows(r); return; }
    r.card.innerHTML = '<div>' + q.q + '</div>';
    r.pads.forEach(function (b) { const s = +b.dataset.side; b.innerHTML = '<i>' + (s < 0 ? '◀' : '▶') + '</i>' + pad(s < 0 ? q.left : q.right); });
  }
  function markPads(r) { r.pads.forEach(function (b) { b.classList.toggle('on', +b.dataset.side === r.lane); }); }
  function steer(r, side) { if (!running || r.time || r.lane === side) return; r.lane = side; markPads(r); sound.play('move'); }
  function hop(r) { if (!running || r.time || r.y > 0) return; r.vy = 8.4; r.y = 0.01; view.act(r, 'jump'); sound.play('jump'); }

  // 문을 지나는 순간 채점
  function judge(r) {
    const n = r.n, q = r.qs[n], good = r.lane === q.side;
    r.look[n] = good ? 'ok' : 'no'; r.card.className = 'wr-card ' + r.look[n];
    if (good) { r.right++; r.scoreEl.textContent = '맞힘 ' + r.right; r.v = SPEED.ok; r.card.innerHTML = '<div>⭕ 맞혔어요!</div>'; r.tell = 0.7; }
    else { r.wrong.push(q); r.v = SPEED.no; r.hurt = 0.7; r.card.innerHTML = '<small>앗, 다른 문이에요</small><div>' + q.fix + '</div>'; r.tell = 2.6; }
    sound.play(good ? 'ok' : 'no');
    r.n++; layStars(r, r.n); arrows(r); view.act(r, good ? 'ok' : 'no', n);
  }
  function arrive(r) {
    r.time = clock; if (!firstDone) firstDone = clock;
    r.doneEl.textContent = '도착!'; r.doneEl.hidden = false;
    r.card.className = 'wr-card ok'; r.card.innerHTML = '<small>' + TOTAL + '문제 중 ' + r.right + '문제를 맞혔어요!</small>';
    r.y = 0; view.act(r, 'goal'); sound.play('goal');
  }

  // ── 한 걸음 계산 ──
  function step(dt) {
    clock += dt;
    runners.forEach(function (r) {
      if (r.time) { r.v = Math.max(0, r.v - dt * 14); r.d += r.v * dt; return; }
      const before = r.d, top = SPEED.base + r.stars * SPEED.star;
      r.v += (top - r.v) * Math.min(1, dt * (r.v < top ? 1.3 : 0.55));
      r.d += r.v * dt; r.x += (r.lane * LANE - r.x) * Math.min(1, dt * 11);
      if (r.y > 0) { r.vy -= 22 * dt; r.y = Math.max(0, r.y + r.vy * dt); }
      if (r.hurt > 0) r.hurt -= dt; else if (r.y === 0) view.act(r, 'run');
      if (r.tell > 0 && (r.tell -= dt) <= 0) ask(r);
      const next = BARRELS[r.barrels];
      if (next !== undefined && r.d >= next * SEG + RUN.BARREL_AT - 0.5) {
        r.barrels++;
        if (r.y < 0.6) { r.v = SPEED.hit; r.hurt = 0.5; r.y = 0.01; r.vy = 6; view.act(r, 'bump'); sound.play('bump'); }
      }
      RUN.STAR_AT.forEach(function (at, k) {
        const z = r.starSeg * SEG + at;
        if (!r.got[k] && before < z && r.d >= z && Math.abs(r.x - r.starLane * LANE) < 1.1) { r.got[k] = true; r.stars++; r.starsEl.textContent = '★ ' + r.stars; sound.play('star'); }
      });
      if (r.n < TOTAL && r.d >= (r.n + 1) * SEG) judge(r);
      if (r.d >= FINISH) arrive(r);
    });
    if (firstDone && (runners.every(function (r) { return r.time && clock - r.time > 2.2; }) || clock - firstDone > RUN.WAIT_LAST)) finish();
  }

  let last = 0;
  function frame(t) {
    if (!running) return;
    const raw = (t - last) / 1000; last = t;
    const dt = Math.min(0.05, Math.max(0, raw));
    step(dt); if (!running) return;
    runners.forEach(function (r) { r.dot.style.left = Math.min(100, r.d / FINISH * 100) + '%'; });
    view.draw(runners, dt, raw);
    requestAnimationFrame(frame);
  }

  // ── 시작과 끝 ──
  function begin() {
    const me = ++session; clearInterval(timer);
    showScreen('countdownScreen'); $('loadingText').textContent = '';
    timer = runCountdown($('countdownNumber'), async function () {
      if (!world && window.run3D) {   // 3D가 아직 안 왔으면 조금만 더 기다리고, 그래도 없으면 2D로 달림
        $('countdownNumber').textContent = '…'; $('loadingText').textContent = '친구들을 부르고 있어요';
        await Promise.race([ready, new Promise(function (ok) { setTimeout(ok, 6000); })]);
      }
      if (me === session) start();
    });
  }
  function start() {
    use(world || flatView);
    $('zonesWrap').innerHTML = ''; $('raceTrack').innerHTML = ''; $('zonesWrap').className = 'zones-wrap p' + count;
    clock = 0; firstDone = 0; runners = [];
    const list = o.make();   // 모두 같은 문제를 같은 차례로 만남
    for (let i = 0; i < count; i++) runners.push(makeRunner(i, list));
    showScreen('gameScreen'); view.begin(runners);
    running = true; last = performance.now(); requestAnimationFrame(frame);
  }
  function finish() {
    running = false;
    // 많이 맞힌 사람이 이기고, 같으면 먼저 도착한 사람
    const order = runners.slice().sort(function (a, b) { return b.right - a.right || (a.time || 1e9) - (b.time || 1e9) || b.d - a.d; }), first = order[0];
    $('resultTitle').textContent = '경기 끝!';
    if (count === 1) {
      const key = 'jjam-quiz3d-' + o.key + '-best'; let best = 0;
      try { best = +localStorage.getItem(key) || 0; if (first.right > best) localStorage.setItem(key, first.right); } catch (e) {}
      $('resultWinner').textContent = !best ? '첫 기록이에요!' : first.right > best ? '새 기록이에요! 🎉' : '가장 좋은 기록은 ' + best + '문제예요.';
    } else $('resultWinner').textContent = P[first.i].label + ' 승리!';
    $('ranks').innerHTML = order.map(function (r, k) {
      return '<div class="wr-rank" style="--pc:' + P[r.i].color + '">' + (count > 1 ? (k + 1) + '등 ' : '') + P[r.i].label + '<b>' + r.right + '/' + TOTAL + '</b>' + (r.time ? r.time.toFixed(1) + '초' : '조금 남았어요') + ' · ★ ' + r.stars + '</div>';
    }).join('');
    const seen = {}, miss = [];
    runners.forEach(function (r) { r.wrong.forEach(function (q) { if (!seen[q.q]) { seen[q.q] = 1; miss.push(q); } }); });
    $('review').innerHTML = miss.length ? '<h3>다시 볼 문제</h3><ul>' + miss.slice(0, 4).map(function (q) { return '<li><b>' + q.q + '</b> → ' + q.why + '</li>'; }).join('') + '</ul>' : '';
    showScreen('resultScreen');
  }

  // 3D는 뒤에서 준비함. 못 열면 world 가 빈 채로 남아 2D로 달림
  let ready = Promise.resolve();
  addEventListener('DOMContentLoaded', function () {
    if (!window.run3D) return;
    ready = window.run3D.then(function (build) { return build($('view'), state, lost); }).then(function (w) {
      world = w; const img = new Image(); img.alt = '달리기를 준비하는 네 친구'; img.src = w.portrait; $('introIllust').replaceChildren(img);
    }).catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 달려요:', e); });
  });

  setupPlayerSelect(function (n) { count = n; });
  setupSoundToggle(sound, $('soundToggleIntro'));
  onTap($('playBtn'), begin); onTap($('retryBtn'), begin);
  [$('backBtn'), $('homeBtn')].forEach(function (b) { onTap(b, goHome); });
  onTap($('closeBtn'), function () { running = false; session++; goHome(); });
  const KEYS = { KeyA: [0, -1], KeyD: [0, 1], KeyW: [0, 0], Space: [0, 0], ArrowLeft: [1, -1], ArrowRight: [1, 1], ArrowUp: [1, 0] };
  addEventListener('keydown', function (e) {
    const k = KEYS[e.code]; if (!k || !running || e.repeat) return;
    const r = runners[Math.min(k[0], runners.length - 1)]; e.preventDefault();
    if (k[1]) steer(r, k[1]); else hop(r);
  });
  // 자동 검사가 들여다보는 창
  window.runState = { get runners() { return runners; }, get running() { return running; }, get is3D() { return !!view && view !== flatView; }, get clock() { return clock; }, steer: steer, hop: hop };
}

// ── 2D 화면: 3D를 못 여는 기기에서도 같은 규칙으로 끝까지 달림 ──
function runView2D(cv, S) {
  const c = cv.getContext('2d'), signs = {};
  function sign(text, look) {
    const k = text + look;
    if (!signs[k]) { const s = signs[k] = document.createElement('canvas'); s.width = 256; s.height = 128; runSign(s.getContext('2d'), 256, 128, text, look, S.door(text)); }
    return signs[k];
  }
  function lane(r, b, dt) {
    const w = b.w, h = b.h, narrow = w / h < 0.75, sky = h * (narrow ? 0.34 : 0.3), f = h * (narrow ? 0.72 : 0.95), cam = r.x * 0.45;
    // 길 위의 한 점 → 화면 (z 는 사람보다 얼마나 앞인지)
    const at = function (x, y, z) { const k = f / (z + 8.4); return [w / 2 + (x - cam) * k, sky + (4.5 - y) * k, k]; };
    const poly = function (color, pts) { c.fillStyle = color; c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.fill(); };
    c.save(); c.beginPath(); c.rect(b.x, b.y, w, h); c.clip(); c.translate(b.x, b.y);
    c.fillStyle = '#BFE8FF'; c.fillRect(0, 0, w, sky + 1); c.fillStyle = '#9BD65F'; c.fillRect(0, sky, w, h - sky);
    poly('#F0CE93', [at(-3.3, 0, 120), at(3.3, 0, 120), at(3.3, 0, -7), at(-3.3, 0, -7)]);
    for (let z = 4 - r.d % 4; z < 90; z += 4) { if (z > -6) poly('#FFF8E4', [at(-0.08, 0, z), at(0.08, 0, z), at(0.08, 0, z - 1.8), at(-0.08, 0, z - 1.8)]); }
    for (let n = Math.ceil(r.d / 9) + 11; n * 9 - r.d > -6; n--) [-1, 1].forEach(function (s) {   // 길가 나무
      const p = at(s * (5.4 + n * 7 % 4), 0, n * 9 - r.d), k = p[2];
      c.fillStyle = '#8A5A33'; c.fillRect(p[0] - k * 0.15, p[1] - k * 1.2, k * 0.3, k * 1.2);
      c.fillStyle = n % 2 ? '#4F9B3A' : '#66AF46'; c.beginPath(); c.arc(p[0], p[1] - k * 2.2, k * 1.3, 0, 7); c.fill();
    });
    const goal = S.FINISH - r.d;
    if (goal < 110 && goal > -6) { const a = at(-3.6, 0, goal), e = at(3.6, 0, goal), k = a[2]; c.fillStyle = '#E8483B'; c.fillRect(a[0] - k * 0.2, a[1] - k * 6, k * 0.4, k * 6); c.fillRect(e[0] - k * 0.2, e[1] - k * 6, k * 0.4, k * 6); c.fillRect(a[0], a[1] - k * 6, e[0] - a[0], k * 1.4); c.fillStyle = '#fff'; c.font = '900 ' + k * 1.1 + 'px "Pretendard Variable", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('도착', (a[0] + e[0]) / 2, a[1] - k * 5.25); }
    for (let n = Math.min(S.TOTAL - 1, r.n + 1); n >= Math.max(0, r.n - 1); n--) {   // 먼 문부터 그림
      const z = (n + 1) * RUN.SEG - r.d, q = r.qs[n]; if (z < -6 || z > 110) continue;
      [-1, 1].forEach(function (s) {
        const p = at(s * RUN.LANE, 0, z), k = p[2], text = s < 0 ? q.left : q.right, look = !r.look[n] ? '' : s === q.side ? 'ok' : 'no';
        c.fillStyle = S.door(text); c.fillRect(p[0] - k * 1.5, p[1] - k * 3, k * 0.2, k * 3); c.fillRect(p[0] + k * 1.3, p[1] - k * 3, k * 0.2, k * 3);
        c.drawImage(sign(text, look), p[0] - k * 1.5, p[1] - k * 4.5, k * 3, k * 1.5);
      });
    }
    S.BARRELS.forEach(function (n) { const z = n * RUN.SEG + RUN.BARREL_AT - r.d; if (z < -4 || z > 80) return; for (let x = -2.4; x < 2.5; x += 0.96) { const p = at(x, 0, z), k = p[2]; c.fillStyle = '#8B5A2B'; c.fillRect(p[0] - k * 0.42, p[1] - k * 0.95, k * 0.84, k * 0.95); c.fillStyle = '#5E3A18'; c.fillRect(p[0] - k * 0.42, p[1] - k * 0.6, k * 0.84, k * 0.12); } });
    RUN.STAR_AT.forEach(function (a, i) { const z = r.starSeg * RUN.SEG + a - r.d; if (r.got[i] || z < -4 || z > 60) return; const p = at(r.starLane * RUN.LANE, 1.1, z); c.fillStyle = '#F2A900'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 ' + p[2] * 1.2 + 'px sans-serif'; c.fillText('★', p[0], p[1]); });
    // 달리는 사람
    const p = at(r.x, r.y, 0), g = at(r.x, 0, 0), k = p[2], sw = Math.sin(r.d * 0.9) * (r.time ? 0 : 0.4), col = RUN.PLAYERS[r.i].color;
    c.fillStyle = 'rgba(30,58,76,.28)'; c.beginPath(); c.ellipse(g[0], g[1], k * 0.6, k * 0.2, 0, 0, 7); c.fill();
    c.save(); c.translate(p[0], p[1]); if (r.hurt > 0) c.rotate(Math.sin(r.hurt * 25) * 0.18); c.lineCap = 'round'; c.strokeStyle = '#2B3A4A'; c.lineWidth = k * 0.24;
    c.beginPath(); c.moveTo(-k * 0.18, -k * 0.7); c.lineTo(-k * 0.2, -k * (0.12 + Math.max(0, sw))); c.moveTo(k * 0.18, -k * 0.7); c.lineTo(k * 0.2, -k * (0.12 + Math.max(0, -sw))); c.stroke();
    c.strokeStyle = col; c.beginPath(); c.moveTo(-k * 0.42, -k * 1.3); c.lineTo(-k * 0.62, -k * (r.time ? 1.95 : 0.95 + sw * 0.5)); c.moveTo(k * 0.42, -k * 1.3); c.lineTo(k * 0.62, -k * (r.time ? 1.95 : 0.95 - sw * 0.5)); c.stroke();
    c.fillStyle = col; c.beginPath(); c.roundRect(-k * 0.45, -k * 1.5, k * 0.9, k * 0.95, k * 0.25); c.fill();
    c.fillStyle = '#5B3A22'; c.beginPath(); c.arc(0, -k * 1.85, k * 0.42, 0, 7); c.fill(); c.restore();
    c.restore();
  }
  return {
    begin: function () {}, act: function () {},
    draw: function (runners, dt) {
      const box = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(box.width * k), H = Math.round(box.height * k);
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      c.setTransform(k, 0, 0, k, 0, 0);
      runners.forEach(function (r) { const z = r.zone.getBoundingClientRect(); lane(r, { x: z.left - box.left, y: z.top - box.top, w: z.width, h: z.height }, dt); });
    },
  };
}
