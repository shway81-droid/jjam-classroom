/* shared/course-quiz.js — 교과 퀴즈의 화면. 문제는 각 game.js 가 courseQuiz({...}) 로 넘겨준다.
   인원 선택·소리·혼자 하기 로봇·정답 함께 보기는 engine.js 것을 그대로 쓴다. */
'use strict';

function courseQuiz(def) {
  var TOTAL = 10, WHY_MS = 6000, NEXT_GUARD_MS = 700;
  var SECONDS = Number(document.body.dataset.seconds) || 20;
  var P = [
    { label: 'P1', dot: '#0288D1' }, { label: 'P2', dot: '#D32F2F' },
    { label: 'P3', dot: '#388E3C' }, { label: 'P4', dot: '#E65100' }
  ];
  function $(id) { return document.getElementById(id); }
  /* 연속 정답 — 한 학생이 틀리지 않고 STREAK_FROM 번 이상 맞히면 점수 칸에 호박색 빛이 번지고 부드러운 화음이 한 음씩 올라간다.
     점수는 그대로다(더 주면 앞선 학생이 더 멀리 달아난다). 다른 학생이 맞힌 문제에서는 끊기지 않고, 자기가 틀리면 끊긴다.
     소리 이름이 ding 이 아니라서 engine.js 의 콤보 소리(학생을 가리지 않는다)와 겹치지 않는다. */
  var STREAK_FROM = 3, STREAK_ROOTS = [392, 440, 523.25, 587.33, 659.25, 783.99];   // 솔 라 도 레 미 솔
  function chord(ctx) {
    var root = STREAK_ROOTS[Math.min(chordStep, STREAK_ROOTS.length - 1)];
    [1, 1.25, 1.5, 2].forEach(function (r, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.05;
      o.type = 'sine';
      o.frequency.value = root * r;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(i === 3 ? 0.07 : 0.15, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.9);
    });
  }
  var chordStep = 0, streak = [];
  var sound = createSoundManager({ streak: chord });
  var count = 2, no = 0, scores = [], log = [], list = [], cur = null, out = null, phase = 'idle';
  var tEnd = null, tNext = null, tStart = null, countdown = null;

  // 로봇은 3~7초짜리 퀴즈에 맞춰져 있다 — 생각할 시간이 긴 만큼 느리게 풀게 한다
  Object.keys(JJAM_BOT_LEVELS).forEach(function (k) {
    JJAM_BOT_LEVELS[k].min *= SECONDS / 8;
    JJAM_BOT_LEVELS[k].max *= SECONDS / 8;
  });
  window.jjamBot = { answer: function () { return phase === 'active' ? cur.right : null; } };

  function show(id) {
    ['introScreen', 'countdownScreen', 'gameScreen', 'resultScreen'].forEach(function (s) { $(s).classList.toggle('active', s === id); });
  }
  function clear() {
    clearTimeout(tEnd); clearTimeout(tNext); clearTimeout(tStart); clearInterval(countdown);
    $('timeBar').className = 'cq-time';
  }

  function begin() {
    clear();
    show('countdownScreen');
    countdown = runCountdown($('countdownNumber'), function () {
      list = CK.draw(def, TOTAL, Math.random); scores = []; streak = []; log = []; no = 0;
      for (var i = 0; i < count; i++) { scores.push(0); streak.push(0); }
      show('gameScreen');
      buildZones();
      next();
    });
  }

  function buildZones() {
    var wrap = $('zonesWrap');
    wrap.className = 'zones-wrap p' + count;
    wrap.innerHTML = '';
    for (var i = 0; i < count; i++) (function (i) {
      var z = document.createElement('div');
      z.className = 'zone';
      z.dataset.player = i;
      z.innerHTML = '<div class="zone-header"><span class="zone-label">' + P[i].label + '</span><span class="cq-streak" hidden></span><span class="zone-score-chip">0점</span></div><div class="answer-grid"></div><div class="cq-pop" aria-hidden="true"><b></b><span>연속 정답!</span></div>';
      for (var j = 0; j < 4; j++) (function (j) {
        var b = document.createElement('button');
        b.className = 'answer-btn';
        b.dataset.slot = j;
        onTap(b, function () { tap(i, j, b); });
        z.querySelector('.answer-grid').appendChild(b);
      })(j);
      wrap.appendChild(z);
    })(i);
  }
  function buttons(i) { return $('zonesWrap').children[i].querySelectorAll('.answer-btn'); }
  function each(fn) { for (var i = 0; i < count; i++) Array.prototype.forEach.call(buttons(i), function (b, j) { fn(b, j, i); }); }
  function score(i) { $('zonesWrap').children[i].querySelector('.zone-score-chip').textContent = scores[i] + '점'; }

  function showStreak(i) {
    var z = $('zonesWrap').children[i], n = streak[i], on = n >= STREAK_FROM, tag = z.querySelector('.cq-streak');
    z.classList.remove('cq-hot', 'cq-glow');
    tag.hidden = !on;
    if (!on) return;
    tag.textContent = n + '연속';
    z.querySelector('.cq-pop b').textContent = n;
    z.style.setProperty('--hot', Math.min(1, 0.55 + (n - STREAK_FROM) * 0.15));   // 이어질수록 조금씩 진해진다
    void z.offsetWidth;
    z.classList.add('cq-hot', 'cq-glow');
  }

  function next() {
    clear();
    if (no >= list.length) { result(); return; }
    var q = list[no++], choices = CK.shuffle(Math.random, [q.a].concat(q.o));
    cur = { q: q, right: choices.indexOf(q.a) };
    out = {};
    phase = 'idle';
    $('questionCounter').textContent = no + ' / ' + list.length;
    $('problemFig').innerHTML = q.fig || '';
    $('problemExpr').innerHTML = q.q.replace(/<br>/g, ' <br>');   // 넓은 화면의 그림 문제는 한 줄로 잇는다
    $('problemWhy').innerHTML = '';
    $('nextBtn').hidden = true;
    Array.prototype.forEach.call($('zonesWrap').children, function (z) { z.classList.remove('cq-glow'); });   // 큰 글씨가 새 문제를 가리지 않게
    $('gameScreen').classList.toggle('has-fig', !!q.fig);
    each(function (b) { b.className = 'answer-btn'; b.disabled = false; b.textContent = '?'; });
    tStart = setTimeout(function () {
      // 글자 크기는 네 보기가 늘 같게 — 긴 보기만 작아지면 정답이 티가 난다
      each(function (b, j) { b.innerHTML = choices[j]; });
      var len = 0;
      each(function (b) { len = Math.max(len, b.textContent.length); });
      each(function (b) { b.classList.toggle('long', len > 9); b.classList.toggle('xlong', len > 18); });
      phase = 'active';
      var bar = $('timeBar');
      bar.style.setProperty('--sec', SECONDS + 's');
      void bar.offsetWidth;
      bar.classList.add('run');
      tEnd = setTimeout(function () {
        bar.classList.add('danger');           // engine.js 가 보고 째깍 소리를 낸다
        tEnd = setTimeout(function () { finish(-1); }, 5000);
      }, (SECONDS - 5) * 1000);
    }, 300);
  }

  function tap(i, j, b) {
    if (phase !== 'active' || out[i]) return;
    if (j === cur.right) { b.classList.add('state-correct'); scores[i]++; score(i); streak[i]++; showStreak(i); finish(i); return; }
    out[i] = true;
    sound.play('buzz');
    streak[i] = 0; showStreak(i);
    scores[i] = Math.max(0, scores[i] - 1); score(i);
    Array.prototype.forEach.call(buttons(i), function (x) { x.classList.add(x === b ? 'state-wrong' : 'state-disabled'); x.disabled = true; });
    if (Object.keys(out).length === count) finish(-1);
  }

  function finish(winner) {
    if (phase !== 'active') return;
    clear();
    phase = 'why';
    var hot = winner >= 0 && streak[winner] >= STREAK_FROM;
    if (hot) chordStep = streak[winner] - STREAK_FROM;
    sound.play(hot ? 'streak' : winner >= 0 ? 'ding' : 'timeout');
    each(function (b, j, i) {
      if (j === cur.right && i !== winner) { b.classList.remove('state-disabled'); b.classList.add('state-reveal'); }
    });
    var late = Object.keys(out).length < count;
    var head = winner >= 0 ? '<span>' + P[winner].label + '</span> 정답!' : late ? '시간이 다 됐어요.' : '모두 아쉬워요.';
    $('problemWhy').innerHTML = '<b>' + head + '</b> ' + cur.q.why;
    log.push({ a: cur.q.a, winner: winner, out: out, late: late });
    // 정답 직후 다른 학생이 연타해도 까닭이 넘어가지 않게, [다음] 단추만 듣고 그것도 잠깐 뒤에 켠다
    tStart = setTimeout(function () { $('nextBtn').hidden = false; }, NEXT_GUARD_MS);
    tNext = setTimeout(next, WHY_MS);
  }

  function result() {
    phase = 'idle';
    show('resultScreen');
    sound.play('fanfare');
    var max = Math.max.apply(null, scores), win = P.slice(0, count).filter(function (_, i) { return scores[i] === max; });
    $('resultTitle').textContent = max ? '🏆 게임 종료!' : '😅 게임 종료!';
    $('resultWinner').textContent = !max ? '아무도 점수를 얻지 못했어요.' : win.length === 1 ? win[0].label + ' 최종 우승! 🎉' : '공동 우승: ' + win.map(function (p) { return p.label; }).join(', ') + ' 🎉';
    function heads(fn) { return P.slice(0, count).map(fn).join(''); }
    $('resultTableHead').innerHTML = '<tr><th>#</th><th>정답</th>' + heads(function (p) { return '<th>' + p.label + '</th>'; }) + '</tr>';
    $('resultTableBody').innerHTML = log.map(function (r, n) {
      return '<tr><td>' + (n + 1) + '</td><td class="cq-ans">' + r.a + '</td>' + heads(function (_, i) { return '<td>' + (r.winner === i ? '★' : r.out[i] ? '✕' : '—') + '</td>'; }) + '</tr>';
    }).join('');
    $('totalRow').innerHTML = heads(function (p, i) { return '<div class="total-chip"><span class="chip-dot" style="background:' + p.dot + '"></span><span>' + p.label + '</span><span class="chip-score">' + scores[i] + '점</span></div>'; });
  }

  setupSoundToggle(sound, $('soundToggleIntro'));
  setupPlayerSelect(function (n) { count = n; });
  onTap($('nextBtn'), function () { if (phase === 'why') next(); });
  [['playBtn', begin], ['retryBtn', begin]].forEach(function (x) { onTap($(x[0]), x[1]); });
  ['backBtn', 'closeBtn', 'homeBtn'].forEach(function (id) { onTap($(id), function () { clear(); goHome(); }); });
}
