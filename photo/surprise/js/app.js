/* —— 짬짬이 열려라 사진 ——
   화면에 닿는 코드는 여기 모은다. 공개 연출(reveal.js)·오버레이(overlay.js)·주제/데이터(topics·data·store)·
   출처(credit)·소리(sound)·점수(score.js)는 모듈로 뺀다. 흐름·키·용어는 사진(photo/js/app.js)과 같게 둔다.

   홈 → 설정(모둠·장수·공개 방식·진행) → 공개 화면(블러/타일 점진 공개·초성 힌트·모둠 판정·정답) → 끝.
   교사 정답창(answer.html)은 Task 7 에서 더한다. */

import {
  TOPICS, GROUPS, REVEAL_MODES, ROUND_SIZES, SET_SIZE, LIVE_CHANNEL, promptOf,
} from './topics.js';
import { loadItems } from './data.js';
import { creditLine } from '../../js/credit.js';
import { candidates, pickNext } from '../../js/pick.js';
import { numberItems } from '../../js/roster.js';
import { coverItem } from '../../js/cover.js';
import { store } from './store.js';
import { sound } from '../../js/sound.js';
import { TOTAL_STEPS, modeFor, blurPxForStep, tileOrder, tilesRemovedAt, coveredRatio } from './reveal.js';
import { TILE_ROWS, TILE_COLS, applyBlur, renderTiles } from './overlay.js';
import { TEAM_SIZES, starsForCover, goalDefault, createScore } from './score.js';

// 사진 파일은 짬짬이 사진 폴더(한 칸 위)에 있다 — photos.json 의 src 앞에 붙여 쓴다.
const PHOTO_BASE = '../';
const TILE_COUNT = TILE_ROWS * TILE_COLS;
const AUTO_MS = 1100;

// 홈 카드 그림. 이모지는 시스템 이모지 폰트가 그린다(웹폰트 서브셋과 무관).
const EMOJI = {
  음식: '🍜',
  '국내 랜드마크': '🏯', '세계 랜드마크': '🗼', 악기: '🎻',
  가수: '🎤', 배우: '🎬', 예능인: '😆', 운동선수: '⚽', '역사 인물': '📜', 예술가: '🎨', 과학자: '🔬',
};

const MODE_LABEL = { blur: '블러 (서서히 또렷)', tile: '타일 (한 칸씩)', mix: '섞어서 (문항마다)' };
const FLOW_LABEL = { manual: '수동 (톡톡 눌러)', auto: '자동 (저절로)' };

const SCREENS = { home: 'screen-home', setup: 'screen-setup', quiz: 'screen-quiz', end: 'screen-end' };

const state = {
  screen: 'home',
  items: [],
  numbers: new Map(),   // id → 정답지 번호(No.)
  count: new Map(),     // 주제 → 장수
  // 설정
  topics: [],
  level: 'all',
  size: SET_SIZE,       // 고른 라운드 장수(ROUND_SIZES). 실제 판 길이는 roundLen.
  revealMode: 'mix',    // blur | tile | mix (REVEAL_MODES)
  teams: 0,             // 0 = 다 같이 외치기(무점수), 그밖엔 모둠 수(TEAM_SIZES)
  autoPlay: false,      // 새 사진마다 자동 공개로 시작할지
  // 한 판
  pool: [],
  history: [],
  at: -1,
  roundLen: 0,          // 이 판의 사진 수 = min(size, pool)
  item: null,
  // 점수(모둠 대항)
  score: null,
  goal: 0,
  celebrated: false,
  wonTeam: -1,          // 이 문항에서 맞힌 모둠(판정바 강조용)
  // 현재 문항 공개 상태
  step: 0,
  mode: 'blur',         // modeFor 로 정해진 이 문항의 실제 방식
  tiles: [],            // tileOrder 결과(이 문항)
  answered: false,
  auto: false,
  autoTimer: null,
  photoFailed: false,
  revealToken: 0,       // 늦게 끝난 사진 받기가 다른 문항에 끼어들지 않게
  skips: 0,             // 사진을 잇달아 못 받은 횟수 — 한 판을 다 못 받으면 멈춘다(무한 반복 방지)
};

const $ = (id) => document.getElementById(id);

function show(screen) {
  if (!SCREENS[screen]) return;
  const wasQuiz = state.screen === 'quiz';
  state.screen = screen;
  for (const [key, id] of Object.entries(SCREENS)) {
    const el = $(id);
    if (el) el.hidden = key !== screen;
  }
  document.body.classList.toggle('on-quiz', screen === 'quiz');
  window.scrollTo(0, 0);
  // 칠판을 떠나거나 들어올 때 정답 창에 알린다(공개 화면 밖이면 '대기'로 비운다).
  if (wasQuiz || screen === 'quiz') liveSend();
}

/* —— 홈 —————————————————————————————————————————————————————— */

/* 짬짬이 사진 홈과 같은 칠판 — 주제마다 폴라로이드 사진 한 장을 핀으로 꽂는다(2026-12-07).
   대표 사진은 사진과 같은 규칙(../../js/cover.js), 못 불러오면 이모지가 남는다. */
function renderHome() {
  const box = $('home-groups');
  box.textContent = '';
  let tilt = 0;
  for (const g of GROUPS) {
    const topics = TOPICS.filter((t) => t.group === g.key && state.count.get(t.label));
    if (topics.length === 0) continue;
    const group = document.createElement('section');
    group.className = 'home-group';
    group.dataset.group = g.key;
    group.style.setProperty('--span', String(topics.length));
    const title = document.createElement('h2');
    title.className = 'group-title';
    title.textContent = g.label;
    const grid = document.createElement('div');
    grid.className = 'type-grid';
    grid.setAttribute('aria-label', `${g.label} 주제`);
    for (const t of topics) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'type-card btn';
      btn.style.setProperty('--tilt', `${[-3, 2, -1.5, 3, -2.5, 1.5, -3.5][tilt++ % 7]}deg`);
      btn.innerHTML =
        '<span class="type-pin" aria-hidden="true"></span>' +
        '<span class="type-photo"><span class="type-emoji" aria-hidden="true"></span></span>' +
        '<span class="type-body"><span class="type-label"></span><span class="type-blurb"></span></span>';
      btn.querySelector('.type-emoji').textContent = EMOJI[t.label] || '📷';
      const cover = coverItem(state.items, t.label);
      if (cover) {
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        // 사진은 오프라인 캐시에 없다 — 못 불러오면 이모지가 그대로 보인다.
        img.onerror = () => img.remove();
        img.src = PHOTO_BASE + cover.photo.file;
        btn.querySelector('.type-photo').appendChild(img);
      }
      btn.querySelector('.type-label').textContent = t.label;
      btn.querySelector('.type-blurb').textContent = `${state.count.get(t.label)}장`;
      btn.addEventListener('click', () => openSetup([t.label]));
      grid.appendChild(btn);
    }
    group.append(title, grid);
    box.appendChild(group);
  }
}

/* —— 설정 ———————————————————————————————————————————————————— */

function optionButton(row, label, checked, onPick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'option-btn';
  btn.setAttribute('role', 'radio');
  btn.setAttribute('aria-checked', checked ? 'true' : 'false');
  btn.textContent = label;
  btn.addEventListener('click', () => {
    for (const sib of row.querySelectorAll('.option-btn')) sib.setAttribute('aria-checked', 'false');
    btn.setAttribute('aria-checked', 'true');
    onPick();
  });
  row.appendChild(btn);
}

function openSetup(topics) {
  const saved = store.loadSetup() || {};
  state.topics = topics.filter((t) => state.count.get(t));
  state.revealMode = REVEAL_MODES.includes(saved.revealMode) ? saved.revealMode : 'mix';
  state.teams = saved.teams === 0 || TEAM_SIZES.includes(saved.teams) ? saved.teams : 0;
  state.size = ROUND_SIZES.includes(saved.size) ? saved.size : SET_SIZE;
  state.autoPlay = saved.autoPlay === true;

  // 모둠 — '다 같이'(0) + 3~8모둠
  const teamRow = $('opt-teams');
  teamRow.textContent = '';
  optionButton(teamRow, '다 같이 외치기', state.teams === 0, () => { state.teams = 0; updateGoal(); });
  for (const n of TEAM_SIZES) {
    optionButton(teamRow, `${n}모둠`, state.teams === n, () => { state.teams = n; updateGoal(); });
  }

  // 사진 장수
  const sizeRow = $('opt-size');
  sizeRow.textContent = '';
  for (const n of ROUND_SIZES) {
    optionButton(sizeRow, `${n}장`, state.size === n, () => { state.size = n; updateCount(); });
  }

  // 공개 방식
  const modeRow = $('opt-mode');
  modeRow.textContent = '';
  for (const m of REVEAL_MODES) {
    optionButton(modeRow, MODE_LABEL[m], m === state.revealMode, () => { state.revealMode = m; });
  }

  // 공개 진행 — 수동/자동
  const flowRow = $('opt-flow');
  flowRow.textContent = '';
  optionButton(flowRow, FLOW_LABEL.manual, !state.autoPlay, () => { state.autoPlay = false; });
  optionButton(flowRow, FLOW_LABEL.auto, state.autoPlay, () => { state.autoPlay = true; });

  $('setup-topics').textContent = state.topics.join(' · ');
  updateCount();
  show('setup');
}

function poolNow() {
  return candidates(state.items, { topics: state.topics, level: state.level });
}

function roundLenNow() {
  return Math.min(state.size, poolNow().length);
}

function updateCount() {
  const n = poolNow().length;
  const el = $('setup-count');
  el.textContent = n === 0 ? '문항이 없어요' : `고른 주제의 사진 ${n}장 · 이 판은 ${roundLenNow()}장`;
  el.classList.toggle('is-empty', n === 0);
  $('btn-start').disabled = n === 0;
  updateGoal();
}

function updateGoal() {
  const el = $('setup-goal');
  if (!el) return;
  if (state.teams === 0) { el.hidden = true; return; }
  el.hidden = false;
  el.textContent = `반 목표 별 ${goalDefault(roundLenNow())}개 — 많이 가려졌을 때 맞힐수록 별이 커져요`;
}

/* —— 출제 ———————————————————————————————————————————————————— */

function start() {
  // 첫 사용자 조작에서 오디오를 깨운다 — 이보다 늦으면 자동재생 정책에 막힌다.
  sound.ensure();
  state.pool = poolNow();
  if (state.pool.length === 0) return;
  store.saveSetup({
    topics: state.topics, revealMode: state.revealMode,
    teams: state.teams, size: state.size, autoPlay: state.autoPlay,
  });
  state.roundLen = Math.min(state.size, state.pool.length);
  state.goal = goalDefault(state.roundLen);
  state.score = state.teams > 0 ? createScore(state.teams, state.goal) : null;
  state.celebrated = false;
  state.history = [];
  state.at = -1;
  state.skips = 0;
  goNext();
}

function goNext() {
  stopAuto();
  if (state.at < state.history.length - 1) {
    state.at += 1;
    present(state.history[state.at]);
    return;
  }
  if (state.history.length >= state.roundLen) { finish(); return; }

  const got = pickNext(state.pool, { recentIds: store.recentIds(), recentTopics: store.recentTopics() });
  if (!got) { show('home'); return; }
  if (got.exhausted) store.clearRecent();
  store.pushRecent(got.item.id, got.item.topic);

  state.history.push(got.item);
  state.at = state.history.length - 1;
  present(got.item, true);
}

function goPrev() {
  if (state.at <= 0) return;
  stopAuto();
  state.at -= 1;
  present(state.history[state.at]);
}

function present(item, fresh = false) {
  stopAuto();
  state.item = item;
  state.mode = modeFor(item.id, state.revealMode);
  state.tiles = tileOrder(TILE_ROWS, TILE_COLS, item.id);
  // 이미 판정한 사진으로 ← 이전 해서 돌아왔으면 정답 공개 상태 그대로 복원한다 —
  // 판정바를 다시 열어 별을 겹쳐 주지 않게(점수 부풀림 방지), 맞힌 모둠도 그대로 보인다.
  const prior = state.score ? state.score.awardOf(item.id) : null;
  if (prior) {
    state.step = TOTAL_STEPS;
    state.answered = true;
    state.wonTeam = prior.team;
  } else {
    state.step = 0;
    state.answered = false;
    state.wonTeam = -1;
  }
  renderItem();
  if (state.answered) {
    $('quiz-answer').hidden = false;
    swapReveal(item);
  }
  if (state.screen !== 'quiz') show('quiz');
  if (fresh && state.autoPlay && !state.answered) toggleAuto();
}

function renderItem() {
  const it = state.item;
  // 지난 안내문('넘어갔어요'·'불러올 수 없어요')이 새 문항 화면에 남지 않게 먼저 지운다.
  clearTimeout(brokenNote);
  $('quiz-step').classList.remove('is-note');
  // 번호(No.)를 함께 띄운다 — 선생님이 정답지에서 바로 찾는다(아이들이 봐도 정답은 아니다).
  $('quiz-topic').textContent = `${it.topic} · No.${state.numbers.get(it.id)}`;
  $('quiz-prompt').textContent = promptOf(it.topic);
  $('quiz-hint').textContent = it.hint;
  $('quiz-hint').hidden = true;
  $('answer-text').textContent = it.answer;
  $('answer-text').dataset.len = [...it.answer].length > 8 ? 'long' : 'short';

  const also = $('answer-also');
  const alsoList = Array.isArray(it.also) ? it.also.filter(Boolean) : [];
  also.hidden = alsoList.length === 0;
  also.textContent = alsoList.length ? `이것도 맞아요 — ${alsoList.join(' · ')}` : '';

  const link = $('answer-credit-link');
  link.href = it.photo.source;
  link.textContent = creditLine(it.photo);

  $('quiz-answer').hidden = true;
  $('quiz-count').textContent = `${state.at + 1} / ${state.roundLen}`;
  $('btn-prev').disabled = state.at <= 0;
  renderPhoto(it);
  renderJudge();
  updateStepUI();
  liveSend();
}

/* 사진을 받아 공개 시작. 못 받으면(열려라 사진은 이미지가 곧 문제다) 멈추지 않고 다음 문항으로. */
function renderPhoto(it) {
  const img = $('quiz-photo');
  const layer = $('tile-layer');
  state.revealToken += 1;
  state.photoFailed = false;
  img.onerror = null;
  img.style.visibility = 'hidden';
  layer.hidden = true;
  $('photo-stage').style.visibility = 'hidden';
  img.onerror = () => {
    if (state.item !== it) return;
    state.photoFailed = true;
    // 사진이 문제이므로 이 문항은 건너뛰고 다음으로 — 앱이 멈추지 않는다.
    skipBroken(it);
  };
  img.src = PHOTO_BASE + it.photo.file;
}

let brokenNote = null;
function skipBroken(it) {
  // 되돌아가 있던 자리라면 히스토리에서 빼고, 새 문항이면 그냥 다음으로 넘어간다.
  const idx = state.history.indexOf(it);
  if (idx !== -1) state.history.splice(idx, 1);
  if (state.at >= state.history.length) state.at = state.history.length - 1;
  state.skips += 1;
  // 한 판의 사진(pool)을 잇달아 다 못 받으면(오프라인에서 안 받아 둔 주제 등) 더 넘기지 않는다 —
  // 넘겨 봐야 또 못 받아 라운드가 끝나지 않고 안내문만 깜빡인다. 선생님이 ← 이전·마치기로 나간다.
  // 사진이 하나라도 뜨면 skips 는 0 으로 돌아간다(load 핸들러) — 연결이 살아 있다는 뜻이므로.
  if (state.skips >= state.pool.length) {
    stopAuto();
    showFail('사진을 불러올 수 없어요 — 인터넷 연결을 확인해 주세요');
    return;
  }
  // 먼저 다음 문항을 그린 뒤(renderItem 이 안내문을 지운다) 그 위에 안내문을 얹는다.
  goNext();
  flashNote('사진을 못 불러와 다음 문항으로 넘어갔어요');
}

function flashNote(text) {
  clearTimeout(brokenNote);
  const el = $('quiz-step');
  if (!el) return;
  el.textContent = text;
  el.classList.add('is-note');
  brokenNote = setTimeout(() => { el.classList.remove('is-note'); updateStepUI(); }, 2200);
}

// 더 넘길 수 없을 때의 안내 — flashNote 와 달리 저절로 사라지지 않고 다음 렌더(새 판)까지 남는다.
function showFail(text) {
  clearTimeout(brokenNote);
  const el = $('quiz-step');
  if (!el) return;
  el.textContent = text;
  el.classList.add('is-note');
}

function fitPhoto() {
  const img = $('quiz-photo');
  const stage = $('photo-stage');
  const box = $('photo-box');
  if (!img.naturalWidth || !img.naturalHeight) return;
  const bw = box.clientWidth;
  const bh = box.clientHeight;
  if (!bw || !bh) return;
  const k = Math.min(bw / img.naturalWidth, bh / img.naturalHeight);
  stage.style.width = `${Math.floor(img.naturalWidth * k)}px`;
  stage.style.height = `${Math.floor(img.naturalHeight * k)}px`;
  stage.style.visibility = '';
  img.style.visibility = '';
}

/* reveal.js 의 계산을 overlay 로 입힌다. */
function applyReveal() {
  const img = $('quiz-photo');
  const layer = $('tile-layer');
  if (state.mode === 'blur') {
    layer.hidden = true;
    applyBlur(img, blurPxForStep(state.step, TOTAL_STEPS));
  } else {
    applyBlur(img, 0);
    layer.hidden = false;
    renderTiles(layer, state.tiles, tilesRemovedAt(state.step, TOTAL_STEPS, TILE_COUNT));
  }
}

function updateStepUI() {
  const el = $('quiz-step');
  if (el && !el.classList.contains('is-note')) {
    el.textContent = state.answered ? '정답 공개됨' : `공개 ${state.step} / ${TOTAL_STEPS}`;
  }
  // 정답 단계에서는 사진이 이름·출처에 자리를 내주고 작게 물러난다(css .quiz.is-answered).
  $('screen-quiz').classList.toggle('is-answered', state.answered);
  const full = state.step >= TOTAL_STEPS;
  $('btn-step').hidden = state.answered || full;
  $('btn-reveal').hidden = state.answered;
  $('btn-next').hidden = !state.answered;
  $('btn-auto').disabled = state.answered;
  updateJudgePreview();
}

/* —— 모둠 판정바 (자유경쟁 + 가변 별) —— */

function renderJudge() {
  const bar = $('judge-bar');
  if (!bar) return;
  if (state.teams === 0 || !state.score) { bar.hidden = true; return; }
  bar.hidden = false;
  const row = $('judge-teams');
  row.textContent = '';
  for (let i = 0; i < state.teams; i += 1) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'team-btn';
    b.dataset.team = String(i);
    b.innerHTML = '<span class="team-name"></span><span class="team-badge"></span>';
    b.querySelector('.team-name').textContent = `${i + 1}모둠`;
    row.appendChild(b);
  }
  updateJudgePreview();
  updateJudgeBoard();
}

// 지금 단계 기준 "맞히면 +N★" 미리보기 — 많이 가려졌을수록 N 이 크다. 정답 공개 뒤엔 못 누른다.
function updateJudgePreview() {
  if (state.teams === 0 || !state.score) return;
  const row = $('judge-teams');
  if (!row) return;
  const stars = starsForCover(coveredRatio(state.step, TOTAL_STEPS));
  for (const b of row.querySelectorAll('.team-btn')) {
    const idx = Number(b.dataset.team);
    b.querySelector('.team-badge').textContent = state.answered ? '' : `+${stars}★`;
    b.disabled = state.answered;
    b.classList.toggle('is-won', state.answered && idx === state.wonTeam);
  }
}

function updateJudgeBoard() {
  if (state.teams === 0 || !state.score) return;
  const board = $('judge-board');
  if (!board) return;
  const stars = state.score.stars();
  const total = state.score.total();
  const reached = state.score.reached();
  board.textContent = '';
  const goalChip = document.createElement('span');
  goalChip.className = 'goal-chip' + (reached ? ' is-reached' : '');
  goalChip.textContent = reached ? `🎉 반 목표 달성! ${total}★ / ${state.goal}★` : `반 목표 ${total}★ / ${state.goal}★`;
  board.appendChild(goalChip);
  stars.forEach((s, i) => {
    const chip = document.createElement('span');
    chip.className = 'team-chip';
    chip.textContent = `${i + 1}모둠 ${s}★`;
    board.appendChild(chip);
  });
  if (reached && !state.celebrated) { state.celebrated = true; sound.sessionEnd(); }
  if (!reached) state.celebrated = false;
}

// 교사가 "먼저 외친 모둠"을 누른다 → 지금 단계 기준 가변 별 부여 + 전체 공개·정답.
function awardTeam(idx) {
  if (state.teams === 0 || !state.score || state.answered || !state.item) return;
  const stars = starsForCover(coveredRatio(state.step, TOTAL_STEPS));
  // 이 문항에 이미 준 적이 있으면(되돌아온 사진) 겹쳐 주지 않는다.
  if (!state.score.award(idx, stars, state.item.id)) return;
  state.wonTeam = idx;
  revealAnswer();
  updateJudgeBoard();
}

function undoAward() {
  if (!state.score) return;
  if (state.score.undo()) updateJudgeBoard();
}

function stepReveal() {
  if (state.answered || state.step >= TOTAL_STEPS) return;
  state.step += 1;
  applyReveal();
  if (state.step >= TOTAL_STEPS) stopAuto();
  updateStepUI();
  liveSend();
}

function toggleAuto() {
  if (state.answered) return;
  if (state.auto) { stopAuto(); return; }
  state.auto = true;
  $('btn-auto').setAttribute('aria-pressed', 'true');
  $('btn-auto').textContent = '자동 멈춤 ⏸';
  state.autoTimer = setInterval(() => {
    if (state.step >= TOTAL_STEPS) { stopAuto(); return; }
    stepReveal();
  }, AUTO_MS);
}

function stopAuto() {
  if (state.autoTimer) { clearInterval(state.autoTimer); state.autoTimer = null; }
  state.auto = false;
  const btn = $('btn-auto');
  if (btn) { btn.setAttribute('aria-pressed', 'false'); btn.textContent = '자동 공개 ▶'; }
}

function openHint() {
  if (state.item) { $('quiz-hint').hidden = false; sound.hint(); }
}

function revealAnswer() {
  if (!state.item) return;
  stopAuto();
  state.answered = true;
  state.step = TOTAL_STEPS;
  applyReveal();
  swapReveal(state.item);
  $('quiz-answer').hidden = false;
  sound.reveal();
  updateStepUI();
  liveSend();
}

/* 과자·아이스크림 — 정답 때 이름을 가린 포장지가 원본으로 바뀐다. 못 받으면 가린 사진을 그대로 둔다. */
function swapReveal(it) {
  if (!it.reveal || state.photoFailed) return;
  const token = state.revealToken;
  const pre = new Image();
  pre.onload = () => {
    if (token !== state.revealToken || state.item !== it || !state.answered) return;
    const img = $('quiz-photo');
    img.onerror = null;
    img.src = PHOTO_BASE + it.reveal.file;
  };
  pre.onerror = () => { /* 가린 사진을 그대로 둔다 */ };
  pre.src = PHOTO_BASE + it.reveal.file;
}

/* Space·→ 한 번의 뜻 — 한 단계 공개, 끝까지 가면 정답, 정답 뒤면 다음 사진. */
function primaryAdvance() {
  if (state.answered) goNext();
  else if (state.step < TOTAL_STEPS) stepReveal();
  else revealAnswer();
}

function finish() {
  if (state.teams > 0 && state.score) {
    const total = state.score.total();
    $('done-text').textContent = state.score.reached()
      ? `반 목표 달성! 모두 ${total}★ 🎉`
      : `다 했어요 — 모두 ${total}★`;
  } else {
    $('done-text').textContent = '다 했어요';
  }
  show('end');
}

/* —— 전체화면 —— (사진과 같은 동작. API 없는 브라우저에서는 버튼을 숨긴다.) */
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

function toggleMute() {
  store.setMuted(!store.isMuted());
  sound.setMuted(store.isMuted());
  $('btn-mute').setAttribute('aria-pressed', store.isMuted() ? 'true' : 'false');
}

/* —— 선생님 정답 창과 연결 ——
   칠판에는 사진만, 선생님 노트북 화면의 정답 창(answer.html)에는 "지금 사진의 정답·공개 단계"가 뜬다.
   같은 브라우저의 두 창끼리 BroadcastChannel 로 알린다 — 서버 없이, 인터넷 없이 된다.
   문항 내용은 보내지 않는다 — 정답 창도 photos.json 을 읽어 id 로 찾는다(소스는 한 곳). */
const live = typeof BroadcastChannel === 'function' ? new BroadcastChannel(LIVE_CHANNEL) : null;

function liveSend() {
  if (!live) return;
  const it = state.item;
  if (state.screen === 'quiz' && it) {
    live.postMessage({
      kind: 'item', id: it.id, no: state.numbers.get(it.id),
      stage: state.answered ? 'answer' : 'question', step: state.step,
    });
  } else {
    live.postMessage({ kind: 'idle' });
  }
}

function bindLive() {
  if (!live) return;
  // 칠판 탭을 닫거나 새로 고치면 정답 창이 옛 정답을 붙들지 않게 비운다.
  window.addEventListener('pagehide', () => live.postMessage({ kind: 'idle' }));
  // 문제 도중에 정답 창을 열면 'hello' 가 온다 — 지금 상태를 다시 보낸다.
  live.onmessage = (e) => { if (e.data && e.data.kind === 'hello') liveSend(); };
}

// 선생님 정답 창(새 창). 창 이름을 고정해 두면 여러 번 눌러도 창이 하나만 뜬다.
function openLiveWindow() {
  window.open('answer.html', 'jjam-surprise-answer');
}

/* —— 부팅 ———————————————————————————————————————————————————— */

function wire() {
  $('brand-home').addEventListener('click', (e) => { e.preventDefault(); show('home'); });
  $('btn-setup-back').addEventListener('click', () => show('home'));
  $('btn-start').addEventListener('click', start);
  $('btn-step').addEventListener('click', stepReveal);
  $('btn-auto').addEventListener('click', toggleAuto);
  $('btn-hint').addEventListener('click', openHint);
  $('btn-reveal').addEventListener('click', revealAnswer);
  $('btn-next').addEventListener('click', goNext);
  $('btn-prev').addEventListener('click', goPrev);
  $('btn-quit').addEventListener('click', () => show('home'));
  $('btn-again').addEventListener('click', start);
  $('btn-change').addEventListener('click', () => openSetup(state.topics));

  $('btn-live-setup').addEventListener('click', openLiveWindow);
  $('btn-live-quiz').addEventListener('click', openLiveWindow);
  bindLive();

  $('btn-undo').addEventListener('click', undoAward);
  $('judge-teams').addEventListener('click', (e) => {
    const b = e.target.closest('.team-btn');
    if (b && !b.disabled) awardTeam(Number(b.dataset.team));
  });

  $('btn-mute').setAttribute('aria-pressed', store.isMuted() ? 'true' : 'false');
  sound.setMuted(store.isMuted());
  $('btn-mute').addEventListener('click', toggleMute);

  bindFullscreen();

  $('quiz-photo').addEventListener('load', () => { state.skips = 0; fitPhoto(); applyReveal(); });
  if (typeof ResizeObserver === 'function') new ResizeObserver(fitPhoto).observe($('photo-box'));
  else window.addEventListener('resize', fitPhoto);

  // 버튼에 포커스가 남으면 Space·Enter 가 두 번 먹는다. 눌린 뒤 포커스를 뗀다.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) b.blur();
  });

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLInputElement) return;

    if (e.key === 'm' || e.key === 'M' || e.key === 'ㅡ') {
      e.preventDefault();
      sound.ensure();
      toggleMute();
      return;
    }
    if (e.key === 'Escape') {
      if (state.screen !== 'home') { e.preventDefault(); show('home'); }
      return;
    }
    if (state.screen !== 'quiz') return;
    if (e.repeat && [' ', 'Enter', 'ArrowRight', 'ArrowLeft', 'h', 'H', 'ㅗ'].includes(e.key)) { e.preventDefault(); return; }

    if (e.key === ' ' || e.code === 'Space' || e.key === 'ArrowRight') {
      e.preventDefault();
      primaryAdvance();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (state.answered) goNext(); else revealAnswer();
    } else if (e.key === 'h' || e.key === 'H' || e.key === 'ㅗ') {
      e.preventDefault();
      openHint();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  });
}

async function boot() {
  wire();
  try {
    state.items = await loadItems();
    if (state.items.length === 0) throw new Error('빈 데이터');
  } catch {
    $('home-error').hidden = false;
    show('home');
    return;
  }
  state.numbers = numberItems(state.items);
  for (const it of state.items) state.count.set(it.topic, (state.count.get(it.topic) || 0) + 1);
  renderHome();
  show('home');
}

boot();

// 오프라인. 사진의 서비스 워커(../sw.js)를 함께 쓴다 — 범위가 사진 폴더 전체라 이 쪽도 덮고,
// 열려라 사진의 파일도 그 미리 받기 목록에 들어 있다. 등록에 실패해도 앱은 그대로 돌아간다.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('../sw.js').catch(() => {});
  });
}
