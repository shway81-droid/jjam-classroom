/* shared/pick-quiz.js — 모두 고르면 한꺼번에 답을 여는 퀴즈 틀 (맞나 틀리나 · 구구단)
   게임은 문제와 그림만 넘긴다:
     pickQuiz({ key, total, limit, pause, unit, tag, make(), face(말), gain(문제), keys, flat })
       make() → [{ q: 문제 글, options: [단추 말…], a: 답의 차례, fix: 답이 열릴 때 보여 줄 바른 답, tip: 그 아래 한 줄, why: 끝난 뒤 다시 보기에 적을 말 }]
       face(말) → 단추에 넣을 글(HTML), gain(문제) → 맞히면 얻는 만큼, tag·unit → '맞힘 3개' 의 앞말과 뒷말
       flat → 3D를 못 여는 기기에서 쓰는 2D 그림. 3D(window.game3D)와 똑같이 begin · show · reveal · end 를 가짐
   답을 고른 사람은 '골랐어요!'만 보인다 — 무엇을 골랐는지는 답이 열릴 때까지 옆 사람에게도 보이지 않는다. */
'use strict';

const FRIENDS = [
  { label: 'P1', color: '#0277BD', model: 'knight' },
  { label: 'P2', color: '#D32F2F', model: 'barbarian' },
  { label: 'P3', color: '#2E7D32', model: 'rogue' },
  { label: 'P4', color: '#8E24AA', model: 'mage' },
];

function pickQuiz(o) {
  const $ = function (id) { return document.getElementById(id); };
  const screens = ['introScreen', 'countdownScreen', 'gameScreen', 'resultScreen'].map($);
  function showScreen(id) { screens.forEach(function (s) { s.classList.toggle('active', s.id === id); }); }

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
    pick: notes([620], 'sine', 0.14, 0, 0.09), ok: notes([523, 659, 784, 1047], 'triangle', 0.25, 0.07, 0.22),
    no: notes([220, 165], 'triangle', 0.22, 0.12, 0.25), end: notes([523, 659, 784, 1047, 1319], 'triangle', 0.28, 0.1, 0.35),
  });

  let count = 2, people = [], list = [], n = -1, phase = 'idle', openedAt = 0, timers = [], countdown = null, view = o.flat;
  const later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
  function stop() { timers.forEach(clearTimeout); timers = []; clearInterval(countdown); phase = 'idle'; }

  function makePerson(i) {
    const p = FRIENDS[i], z = document.createElement('div');
    z.className = 'zone pq-zone'; z.dataset.player = i; z.style.setProperty('--pc', p.color);
    z.innerHTML = '<div class="pq-info"><span>' + p.label + '</span><span class="pq-score"></span></div>' + (o.each ? '<div class="k3-area pq-area"></div>' : '') +
      '<div class="pq-answers n' + list[0].options.length + '">' + list[0].options.map(function () { return '<button class="answer-btn pq-btn"></button>'; }).join('') + '</div><div class="pq-wait" hidden>골랐어요!</div>';
    $('zonesWrap').appendChild(z);
    const r = { i: i, zone: z, area: z.querySelector('.pq-area'), scoreEl: z.querySelector('.pq-score'), wait: z.querySelector('.pq-wait'), btns: Array.from(z.querySelectorAll('.pq-btn')), pick: -1, score: 0, right: 0, time: 0 };
    r.btns.forEach(function (b, k) { onTap(b, function () { choose(r, k); }); });
    writeScore(r); return r;
  }
  function writeScore(r) { r.scoreEl.textContent = o.tag + ' ' + r.score + o.unit; }

  function next() {
    n++;
    if (n >= o.total) { finish(); return; }
    const q = list[n];
    $('counter').textContent = (n + 1) + ' / ' + o.total;
    $('card').className = 'pq-card'; $('card').innerHTML = '<div>' + q.q + '</div>';
    people.forEach(function (r) {
      r.pick = -1; r.wait.hidden = true; r.zone.classList.remove('picked');
      r.btns.forEach(function (b, k) { b.className = 'answer-btn pq-btn'; b.disabled = false; b.innerHTML = o.face(q.options[k]); });
    });
    const bar = $('timeBar'); bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)'; void bar.offsetWidth;
    bar.style.transition = 'transform ' + o.limit + 'ms linear'; bar.style.transform = 'scaleX(0)';
    view.show(q, n);
    phase = 'pick'; openedAt = performance.now(); later(open, o.limit);
  }

  function choose(r, k) {
    if (phase !== 'pick' || r.pick >= 0) return;
    r.pick = k; r.time += performance.now() - openedAt;
    r.btns.forEach(function (b) { b.disabled = true; }); r.zone.classList.add('picked'); r.wait.hidden = false;
    sound.play('pick');
    if (people.every(function (p) { return p.pick >= 0; })) open();
  }

  // 답 열기: 모두 골랐거나 시간이 다 됐을 때 한 번
  function open() {
    if (phase !== 'pick') return;
    timers.forEach(clearTimeout); timers = []; phase = 'open';
    const q = list[n], bar = $('timeBar');
    bar.style.transform = getComputedStyle(bar).transform; bar.style.transition = 'none';
    people.forEach(function (r) {
      const ok = r.pick === q.a;
      if (r.pick < 0) r.time += o.limit;
      r.gain = ok ? o.gain(q) : 0; if (ok) r.right++; else q.missed = true; r.score += r.gain; r.ok = ok;
      r.wait.hidden = true; r.zone.classList.remove('picked'); writeScore(r);
      r.btns.forEach(function (b, k) { b.disabled = true; if (k === q.a) b.classList.add(ok ? 'good' : 'answer'); else if (k === r.pick) b.classList.add('bad'); else b.classList.add('rest'); });
    });
    $('card').className = 'pq-card open'; $('card').innerHTML = '<div>' + q.fix + '</div><small>' + q.tip + '</small>';
    sound.play(people.some(function (r) { return r.ok; }) ? 'ok' : 'no');
    view.reveal(q, people); later(next, o.pause);
  }

  function begin() {
    stop(); showScreen('countdownScreen');
    countdown = runCountdown($('countdownNumber'), start);
  }
  function start() {
    view = window.game3D || o.flat;   // 판 가운데에서 2D와 3D가 바뀌지 않게 시작할 때 정함
    $('zonesWrap').innerHTML = ''; $('zonesWrap').className = 'zones-wrap p' + count;
    list = o.make(); n = -1; people = [];
    for (let i = 0; i < count; i++) people.push(makePerson(i));
    showScreen('gameScreen'); view.begin(people); next();
  }

  function finish() {
    phase = 'idle'; if (view.end) view.end(people); sound.play('end');
    // 점수가 높은 사람이 이기고, 같으면 고르는 데 걸린 시간이 짧은 사람
    const order = people.slice().sort(function (a, b) { return b.score - a.score || a.time - b.time; }), first = order[0];
    $('resultTitle').textContent = '게임 끝!';
    if (count === 1) {
      const key = 'jjam-quiz3d-' + o.key + '-best'; let best = 0;
      try { best = +localStorage.getItem(key) || 0; if (first.score > best) localStorage.setItem(key, first.score); } catch (e) {}
      $('resultWinner').textContent = !best ? '첫 기록이에요!' : first.score > best ? '새 기록이에요! 🎉' : '가장 좋은 기록은 ' + best + o.unit + '예요.';
    } else $('resultWinner').textContent = first.score ? FRIENDS[first.i].label + ' 승리!' : '다시 한번 해 볼까요?';
    $('ranks').innerHTML = order.map(function (r, k) {
      return '<div class="pq-rank" style="--pc:' + FRIENDS[r.i].color + '">' + (count > 1 ? (k + 1) + '등 ' : '') + FRIENDS[r.i].label + '<b>' + r.score + o.unit + '</b>' + o.total + '문제 중 ' + r.right + '문제 · ' + (r.time / 1000).toFixed(1) + '초</div>';
    }).join('');
    const miss = list.filter(function (q) { return q.missed; });
    $('review').innerHTML = miss.length ? '<h3>다시 볼 문제</h3><ul>' + miss.slice(0, 4).map(function (q) { return '<li><b>' + q.q + '</b> → ' + q.why + '</li>'; }).join('') + '</ul>' : '';
    showScreen('resultScreen');
  }

  setupPlayerSelect(function (c) { count = c; });
  setupSoundToggle(sound, $('soundToggleIntro'));
  onTap($('playBtn'), begin); onTap($('retryBtn'), begin);
  [$('backBtn'), $('homeBtn'), $('closeBtn')].forEach(function (b) { onTap(b, function () { stop(); goHome(); }); });
  addEventListener('keydown', function (e) {
    const k = (o.keys || {})[e.code]; if (!k || phase !== 'pick' || e.repeat || !people[k[0]]) return;
    e.preventDefault(); choose(people[k[0]], k[1]);
  });
  // 자동 검사가 들여다보는 창
  window.pickState = { get people() { return people; }, get phase() { return phase; }, get question() { return list[n]; }, get n() { return n; }, get is3D() { return view !== o.flat; } };
}
