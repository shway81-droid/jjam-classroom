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
  var sound = createSoundManager();
  var count = 2, no = 0, scores = [], log = [], list = [], cur = null, out = null, phase = 'idle';
  var tEnd = null, tNext = null, tStart = null, countdown = null;

  // 로봇은 3~7초짜리 퀴즈에 맞춰져 있다 — 생각할 시간이 긴 만큼 느리게 풀게 한다
  Object.keys(JJAM_BOT_LEVELS).forEach(function (k) {
    JJAM_BOT_LEVELS[k].min *= SECONDS / 8;
    JJAM_BOT_LEVELS[k].max *= SECONDS / 8;
  });
  window.jjamBot = { answer: function () { return phase === 'active' ? cur.right : null; } };

  // 3D 그림(shared/course-view3d.js). 못 여는 기기에서는 아무 일도 하지 않는다
  function view(name) { return window.game3D && window.game3D[name] ? window.game3D[name](cur.q) : 0; }
  // 3D 도형을 손으로 돌려 보는 동안에는 다음 문제로 넘기지 않는다
  window.courseHold = function () { if (phase === 'why') { clearTimeout(tNext); tNext = setTimeout(next, WHY_MS); } };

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
      list = CK.draw(def, TOTAL, Math.random); scores = []; log = []; no = 0;
      for (var i = 0; i < count; i++) scores.push(0);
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
      z.innerHTML = '<div class="zone-header"><span class="zone-label">' + P[i].label + '</span><span class="zone-score-chip">0점</span></div><div class="answer-grid"></div>';
      for (var j = 0; j < 4; j++) (function (j) {
        var b = document.createElement('button');
        b.className = 'answer-btn';
        b.dataset.slot = j;
        onTap(b, function () { tap(i, j, b); });
        z.lastChild.appendChild(b);
      })(j);
      wrap.appendChild(z);
    })(i);
  }
  function buttons(i) { return $('zonesWrap').children[i].querySelectorAll('.answer-btn'); }
  function each(fn) { for (var i = 0; i < count; i++) Array.prototype.forEach.call(buttons(i), function (b, j) { fn(b, j, i); }); }
  function score(i) { $('zonesWrap').children[i].querySelector('.zone-score-chip').textContent = scores[i] + '점'; }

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
    $('gameScreen').classList.toggle('has-fig', !!q.fig || !!(q.m && window.game3D));   // 도형 자료(m)만 있는 문제는 3D 화면에서만 그림 자리를 연다
    view('show');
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
    if (j === cur.right) { b.classList.add('state-correct'); scores[i]++; score(i); finish(i); return; }
    out[i] = true;
    sound.play('buzz');
    scores[i] = Math.max(0, scores[i] - 1); score(i);
    Array.prototype.forEach.call(buttons(i), function (x) { x.classList.add(x === b ? 'state-wrong' : 'state-disabled'); x.disabled = true; });
    if (Object.keys(out).length === count) finish(-1);
  }

  function finish(winner) {
    if (phase !== 'active') return;
    clear();
    phase = 'why';
    sound.play(winner >= 0 ? 'ding' : 'timeout');
    each(function (b, j, i) {
      if (j === cur.right && i !== winner) { b.classList.remove('state-disabled'); b.classList.add('state-reveal'); }
    });
    var late = Object.keys(out).length < count;
    var head = winner >= 0 ? '<span>' + P[winner].label + '</span> 정답!' : late ? '시간이 다 됐어요.' : '모두 아쉬워요.';
    $('problemWhy').innerHTML = '<b>' + head + '</b> ' + cur.q.why;
    log.push({ a: cur.q.a, winner: winner, out: out, late: late });
    // 정답 직후 다른 학생이 연타해도 까닭이 넘어가지 않게, [다음] 단추만 듣고 그것도 잠깐 뒤에 켠다
    tStart = setTimeout(function () { $('nextBtn').hidden = false; }, NEXT_GUARD_MS);
    tNext = setTimeout(next, Math.max(WHY_MS, view('reveal')));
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
