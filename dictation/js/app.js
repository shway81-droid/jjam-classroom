/* —— 짬짬이 받아쓰기 화면 —— "받아쓰기 시험 놀이" (2026-12-03, 설계 docs/superpowers/specs/2026-12-03-dictation-test-mode-design.md)
   첫 화면(단계 5) → 소리 받기 → 문제(번호만) → 다 썼나요? → 정답 공개(한꺼번에 / 하나씩).
   화면은 구역을 켜고 끈다(낱말·사진과 같다, 해시 라우팅 없음).

   지키는 것
   - 공부가 아니라 놀이 — 화면에 맞춤법 주제 이름을 띄우지 않는다. 점수를 남기지 않는다.
   - 소리는 미리 녹음한 MP3 뿐. 못 받으면 "소리를 불러오지 못했어요"와 [다시 시도]. 기기 음성으로 대신 읽지 않는다.
   - 문제 화면에 글자를 띄우지 않는다. 정답은 바른 표기만, mark 부분만 색. pron 은 어디에도 안 띄운다.
   - 한 번에 소리 하나 — 저절로 읽기 도중에 무엇을 누르든 나던 소리가 멈추고 예약된 '천천히'가 취소된다(audio.js).
   - ?dev=1 이면 소리 없는 문항도 내고, 소리 대신 "(소리 없음)" 만 보인다. */

import { LEVELS, ROUND_SIZES, levelByN } from './topics.js';
import { levelCandidates, pickLevelRound } from './pick.js';
import { store } from './store.js';
import { clipUrls, loadRound, createReader, playAudio, warmUp } from './audio.js';

const $ = (id) => document.getElementById(id);
const DEV = new URLSearchParams(location.search).get('dev') === '1';
const NOSOUND = 'nosound:';

const state = {
  items: [],
  voice: { clips: {} },
  screen: 'home',
  level: null,     // 단계 번호
  round: [],
  idx: 0,
  urls: {},
  shown: 0,        // 정답 공개 — 하나씩일 때 지금까지 연 줄 수
  loadToken: 0,
};

/* —— 소리 —————————————————————————————————————————————————— */

let active = null; // 지금 나는 소리 — 스피커 표시를 끄고 켜는 데만 쓴다

function setListen(playing, text) {
  $('speaker').classList.toggle('is-playing', playing);
  $('listen-state').textContent = text;
}

// 재생기 — 스피커가 숨 쉬고 '읽어요'가 뜬다. 개발 모드의 소리 없는 문항은 잠깐 표시만 한다.
function play(url) {
  const slow = url === state.urls.slow;
  let h;
  if (url.startsWith(NOSOUND)) {
    let finish;
    const done = new Promise((r) => { finish = r; });
    const t = setTimeout(() => finish(), 900);
    h = { done, stop: () => { clearTimeout(t); finish(); } };
    setListen(true, slow ? '(소리 없음 · 천천히)' : '(소리 없음)');
  } else {
    h = playAudio(url);
    setListen(true, slow ? '🐢 천천히 읽어요' : '🔊 읽어요');
  }
  active = h;
  h.done.then(() => {
    if (active === h) {
      active = null;
      setListen(false, '');
    }
  });
  return h;
}

const reader = createReader({ play });

function urlsFor(item) {
  const u = clipUrls(state.voice, item);
  if (DEV) {
    if (!u.normal) u.normal = NOSOUND + 'normal';
    if (item.kind === 'sentence' && !u.slow) u.slow = NOSOUND + 'slow';
  }
  if (item.kind !== 'sentence') delete u.slow; // 낱말에는 천천히가 없다
  return u;
}

/* —— 화면 전환 ———————————————————————————————————————————————— */

const SCREENS = ['home', 'wait', 'ready', 'quiz', 'check', 'reveal'];

function show(name) {
  for (const s of SCREENS) $(`screen-${s}`).hidden = s !== name;
  state.screen = name;
  window.scrollTo(0, 0);
}

function goHome() {
  state.loadToken++; // 받는 중이던 판은 버린다
  reader.stop();
  renderHome();
  show('home');
}

const levelName = (lv) => `${lv.n}단계 · ${lv.tag}`;
const stars = (n) => '★'.repeat(n) + '☆'.repeat(LEVELS.length - n);

/* —— 첫 화면 ——————————————————————————————————————————————————— */

function optionRow(row, values, current, label, onPick) {
  row.replaceChildren();
  for (const v of values) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'option-btn';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(current === v));
    b.textContent = label(v);
    b.addEventListener('click', () => { onPick(v); renderHome(); });
    row.append(b);
  }
}

function renderHome() {
  const grid = $('level-grid');
  grid.replaceChildren();
  for (const lv of LEVELS) {
    const pools = levelCandidates(state.items, state.voice, lv, { dev: DEV });
    const n = pools.word.length + pools.sentence.length;
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'level-card';
    b.style.setProperty('--lv', lv.n);
    b.innerHTML = '<span class="level-n"></span><span class="level-tag"></span><span class="level-stars" aria-hidden="true"></span>';
    b.querySelector('.level-n').textContent = `${lv.n}단계`;
    b.querySelector('.level-tag').textContent = lv.tag;
    b.querySelector('.level-stars').textContent = stars(lv.n);
    b.disabled = n === 0;
    b.title = n ? `${levelName(lv)} — 문제 ${n}개에서 골라요` : '아직 문제가 없어요';
    b.addEventListener('click', () => startRound(lv.n));
    li.append(b);
    grid.append(li);
  }
  optionRow($('opt-size'), ROUND_SIZES, store.roundSize(), (n) => `${n}문제`, (n) => store.setRoundSize(n));
  optionRow($('opt-reveal'), ['all', 'one'], store.revealMode(), (m) => (m === 'all' ? '한꺼번에' : '하나씩'), (m) => store.setRevealMode(m));
}

/* —— 한 판 ————————————————————————————————————————————————— */

function startRound(n) {
  const lv = levelByN(n);
  if (!lv) return;
  const pools = levelCandidates(state.items, state.voice, lv, { dev: DEV });
  const r = pickLevelRound(lv, pools, store.roundSize(), store.recentIds(n));
  if (!r.items.length) return;
  if (r.exhausted) store.clearRecent(n); // 단계 안에서 다 썼다 — 기록을 접고 다시 섞는다
  store.pushRecent(n, r.items.map((i) => i.id));
  state.level = n;
  state.round = r.items;
  loadAndStart();
}

// 판의 소리를 모두 받은 뒤에 1번. 다른 사이트가 캐시를 지웠을 수 있어 받아 둔 소리를 믿지 않는다.
async function loadAndStart() {
  const token = ++state.loadToken;
  reader.stop();
  $('wait-loading').hidden = false;
  $('wait-error').hidden = true;
  show('wait');
  const urls = state.round.flatMap((it) => Object.values(urlsFor(it))).filter((u) => !u.startsWith(NOSOUND));
  try {
    await loadRound(urls);
  } catch {
    if (token !== state.loadToken) return;
    $('wait-loading').hidden = true;
    $('wait-error').hidden = false;
    return;
  }
  if (token !== state.loadToken) return; // 받는 사이 [처음으로]를 눌렀다
  showReady();
}

function renderDots() {
  const ol = $('dots');
  ol.replaceChildren();
  for (let i = 0; i < state.round.length; i++) ol.append(document.createElement('li'));
}

// 준비 — 종이·연필을 꺼낼 틈을 주고, [시작하기]에서 소리 장치를 깨운 뒤 1번으로.
function showReady() {
  $('ready-level').textContent = levelName(levelByN(state.level));
  show('ready');
}

function startQuiz() {
  warmUp();     // 소리 출력 장치를 미리 깨워 첫 소리 앞이 잘리지 않게(audio.js)
  renderDots();
  showItem(0);
}

function showItem(i) {
  reader.stop();
  const item = state.round[i];
  const total = state.round.length;
  state.idx = i;
  state.urls = urlsFor(item);
  $('quiz-level').textContent = levelName(levelByN(state.level));
  $('quiz-no').textContent = `${i + 1}번`;
  $('quiz-of').textContent = `${total}문제 중`;
  $('quiz-no').parentElement.setAttribute('aria-label', `${total}문제 중 ${i + 1}번`);
  [...$('dots').children].forEach((d, k) => {
    d.classList.toggle('is-done', k < i);
    d.classList.toggle('is-now', k === i);
  });
  $('btn-slow').hidden = !state.urls.slow;
  $('btn-prev').disabled = i === 0;
  $('btn-next').innerHTML = i + 1 < total ? '다음 → <kbd>Enter</kbd>' : '다 썼어요 → <kbd>Enter</kbd>';
  setListen(false, '');
  show('quiz');
  // 번호가 바뀐 것을 눈으로 알게 — 번호가 살짝 튀어 오른다
  const no = $('quiz-no').parentElement;
  no.classList.remove('is-new');
  void no.offsetWidth;
  no.classList.add('is-new');
  reader.auto(state.urls);
}

function next() {
  reader.stop();
  if (state.screen === 'quiz') {
    if (state.idx + 1 < state.round.length) showItem(state.idx + 1);
    else show('check');
  } else if (state.screen === 'check') {
    openAnswers();
  } else if (state.screen === 'reveal') {
    nextAnswer();
  }
}

function prev() {
  if (state.screen === 'quiz' && state.idx > 0) showItem(state.idx - 1);
  else if (state.screen === 'check') showItem(state.round.length - 1);
}

function replay() {
  if (state.screen === 'quiz' && state.urls.normal) reader.once(state.urls.normal);
}

function slow() {
  if (state.screen === 'quiz' && state.urls.slow) reader.once(state.urls.slow);
}

// mark 부분만 <mark> 로 감싼다. 겹치는 mark 는 합친다. 글자는 textContent 로만 넣는다.
function renderMarked(el, text, marks) {
  const ranges = [];
  for (const m of marks || []) {
    const at = text.indexOf(m);
    if (m && at >= 0) ranges.push([at, at + m.length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  el.replaceChildren();
  let pos = 0;
  for (const [a, b] of merged) {
    if (a > pos) el.append(text.slice(pos, a));
    const mk = document.createElement('mark');
    mk.className = 'hl';
    mk.textContent = text.slice(a, b);
    el.append(mk);
    pos = b;
  }
  if (pos < text.length) el.append(text.slice(pos));
}

// 12번 — 짝 낱말과 이 문장에서의 뜻(정답 낱말 먼저)
function glossEntries(item) {
  if (!item.gloss) return [];
  const entries = Object.entries(item.gloss);
  const inMark = (w) => (item.mark || []).some((m) => m.includes(w) || w.includes(m));
  return [...entries.filter(([w]) => inMark(w)), ...entries.filter(([w]) => !inMark(w))];
}

/* —— 정답 공개 ——————————————————————————————————————————————————
   한꺼번에: 1~10번이 한 화면에(왼쪽 1~5, 오른쪽 6~10 — 종이에 쓴 차례대로 내려 읽는다).
   하나씩: [다음 정답]마다 한 줄씩 뒤집힌다. 줄마다 🔊 — 그 문제를 다시 들려준다. */

function openAnswers() {
  reader.stop();
  const list = $('reveal-list');
  list.replaceChildren();
  const n = state.round.length;
  list.style.setProperty('--rows', Math.min(n, 5));
  list.classList.toggle('is-two', n > 5);
  state.round.forEach((item, k) => {
    const li = document.createElement('li');
    li.className = 'reveal-row';
    const no = document.createElement('span');
    no.className = 'reveal-no';
    no.textContent = k + 1;
    const box = document.createElement('div');
    box.className = 'reveal-box';
    const t = document.createElement('p');
    t.className = 'reveal-text';
    renderMarked(t, item.text, item.mark);
    box.append(t);
    const gl = glossEntries(item);
    if (gl.length) {
      const g = document.createElement('p');
      g.className = 'reveal-gloss';
      g.textContent = gl.map(([w, m]) => `${w} — ${m}`).join(' · ');
      box.append(g);
    }
    const cover = document.createElement('span');
    cover.className = 'reveal-cover';
    cover.textContent = '?';
    cover.setAttribute('aria-hidden', 'true');
    const say = document.createElement('button');
    say.type = 'button';
    say.className = 'reveal-say';
    say.textContent = '🔊';
    say.setAttribute('aria-label', `${k + 1}번 다시 듣기`);
    const u = urlsFor(item);
    say.disabled = !u.normal;
    say.addEventListener('click', () => { if (u.normal) reader.once(u.normal); });
    li.append(no, box, cover, say);
    list.append(li);
  });
  state.shown = store.revealMode() === 'one' ? 0 : n;
  paintReveal(false);
  show('reveal');
}

function paintReveal(animate) {
  const rows = [...$('reveal-list').children];
  rows.forEach((li, k) => {
    const open = k < state.shown;
    const was = !li.classList.contains('is-closed');
    li.classList.toggle('is-closed', !open);
    if (animate && open && !was) li.classList.add('is-flip');
  });
  const all = state.shown >= rows.length;
  $('reveal-step').hidden = all;
  $('reveal-done').hidden = !all;
}

function nextAnswer() {
  if (state.screen !== 'reveal' || state.shown >= state.round.length) return;
  state.shown++;
  paintReveal(true);
}

function showAll() {
  if (state.screen !== 'reveal') return;
  state.shown = state.round.length;
  paintReveal(true);
}

/* —— 전체화면 ——————————————————————————————————————————————————
   전자칠판에서 주소창·탭 높이를 돌려받는다. 낱말·사진의 헤더 버튼과 같은 동작이다.
   API 가 없는 브라우저(아이폰 사파리 등)에서는 버튼을 숨긴다. */
function bindFullscreen() {
  const btn = $('btn-fs');
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  if (!request || !exit) { btn.hidden = true; return; }
  const current = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const paint = () => {
    const on = !!current();
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? '전체화면 끄기' : '전체화면');
    btn.title = on ? '전체화면 끄기' : '전체화면';
  };
  btn.addEventListener('click', () => {
    try {
      const p = current() ? exit.call(document) : request.call(root);
      if (p && p.catch) p.catch(() => {});
    } catch { /* 막힌 환경에서는 조용히 넘어간다 */ }
  });
  document.addEventListener('fullscreenchange', paint);
  document.addEventListener('webkitfullscreenchange', paint);
  paint();
}

/* —— 연결 ———————————————————————————————————————————————————— */

function wire() {
  bindFullscreen();
  $('brand-home').addEventListener('click', (e) => { e.preventDefault(); goHome(); });
  $('btn-replay').addEventListener('click', replay);
  $('btn-slow').addEventListener('click', slow);
  $('btn-prev').addEventListener('click', prev);
  $('btn-next').addEventListener('click', next);
  $('btn-quit').addEventListener('click', goHome);
  $('btn-retry').addEventListener('click', loadAndStart);
  $('btn-wait-home').addEventListener('click', goHome);
  $('btn-start').addEventListener('click', startQuiz);
  $('btn-ready-home').addEventListener('click', goHome);
  $('btn-check-back').addEventListener('click', prev);
  $('btn-open').addEventListener('click', openAnswers);
  $('btn-next-answer').addEventListener('click', nextAnswer);
  $('btn-show-all').addEventListener('click', showAll);
  $('btn-again').addEventListener('click', () => startRound(state.level));
  $('btn-home').addEventListener('click', goHome);
  $('btn-info').addEventListener('click', () => {
    const d = $('info');
    if (typeof d.showModal === 'function') d.showModal();
    else d.setAttribute('open', '');
  });

  // 버튼에 포커스가 남으면 Enter 가 두 번 먹는다(클릭 + 키보드). 눌린 뒤 포커스를 뗀다.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) b.blur();
  });

  // 한글 자판이면 R 자리에서 'ㄱ', S 자리에서 'ㄴ' 이 온다 — 교실에서 흔하다.
  const KEYS = { r: replay, R: replay, ㄱ: replay, s: slow, S: slow, ㄴ: slow, Enter: next, ArrowRight: next, ArrowLeft: prev };
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ($('info').open) return;
    if (e.key === 'Escape') {
      if (state.screen !== 'home') { e.preventDefault(); goHome(); }
      return;
    }
    if (state.screen === 'ready') {
      if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) startQuiz(); }
      return;
    }
    if (!['quiz', 'check', 'reveal'].includes(state.screen)) return;
    const fn = KEYS[e.key];
    if (!fn) return;
    e.preventDefault();
    if (e.repeat) return; // 누르고 있어도 한 번호씩만 넘어간다
    fn();
  });
}

async function boot() {
  wire();
  $('dev-note').hidden = !DEV;
  try {
    const res = await fetch('data/items.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.items = Array.isArray(data.items) ? data.items : [];
  } catch {
    $('home-error').hidden = false;
  }
  try {
    const res = await fetch('data/voice.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const v = await res.json();
    state.voice = v && v.clips ? v : { clips: {} };
  } catch {
    state.voice = { clips: {} }; // 소리 목록이 없으면 모든 단추가 꺼진다(개발 모드 빼고)
  }
  $('info-credit').textContent = state.voice.credit
    ? `읽어 주는 목소리: ${state.voice.credit}`
    : '읽어 주는 목소리는 AI로 만든 녹음이에요.';
  renderHome();
  show('home');
}

boot();

// 오프라인. 내 컴퓨터(localhost)에서는 ?sw=1 일 때만 — 고친 파일이 캐시에 막혀 안 보이는 일이 없게(그림책과 같다).
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if ('serviceWorker' in navigator && (!LOCAL || new URLSearchParams(location.search).has('sw'))) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
