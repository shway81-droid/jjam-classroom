/* —— 짬짬이 사진 ——
   화면에 닿는 코드는 전부 여기 있다. 주제(topics.js)·출제 규칙(pick.js·roster.js)·
   출처 줄(credit.js)·저장(store.js)은 DOM을 모르는 모듈로 빼 두었다.
   흐름과 키는 낱말(word/js/app.js)과 같게 둔다 — 두 사이트를 오가는 선생님의 손이 헷갈리지 않게. */

import {
  TOPICS, GROUPS, LEVEL_LABEL, REVEAL_TOPICS, LIVE_CHANNEL, ROUND_SIZES, promptOf,
} from './topics.js';
import { creditLine } from './credit.js';
import { candidates, levelsWith, pickNext } from './pick.js';
import { numberItems, setsOf, nextInOrder } from './roster.js';
import { store } from './store.js';
import { sound } from './sound.js';
import { TEAM_SIZES, goalDefault, clampGoal, createGame } from './team.js';

// 홈 카드 그림. 이모지는 시스템 이모지 폰트가 그린다(웹폰트 서브셋과 무관).
const EMOJI = {
  과자: '🍪', 아이스크림: '🍦', 음식: '🍜',
  '국내 랜드마크': '🏯', '세계 랜드마크': '🗼', 악기: '🎻',
  가수: '🎤', 배우: '🎬', 예능인: '😆', 운동선수: '⚽', '역사 인물': '📜', 예술가: '🎨', 과학자: '🔬',
};

const STAGES = ['question', 'hint', 'answer'];

const SCREENS = { home: 'screen-home', setup: 'screen-setup', quiz: 'screen-quiz', end: 'screen-end' };

const state = {
  screen: 'home',
  items: [],
  numbers: new Map(),   // id → 정답지 번호(No.)
  count: new Map(),     // 주제 → 장수
  // 설정 — 시작할 때 store 에 남긴다.
  topics: [],
  level: 'all',
  size: ROUND_SIZES[0],
  order: 'random',      // 'random' | 'sheet'
  setStart: 0,          // 정답지 순서 — 고른 세트의 첫 자리(후보 안에서)
  teams: 0,             // 모둠 대항 모둠 수(0 = 끄기, 다 같이 외치기)
  goal: goalDefault(ROUND_SIZES[0]),  // 반 목표 별
  // 한 판
  pool: [],
  seqPos: -1,           // 정답지 순서 출제에서 지금 자리
  history: [],          // 이번 판에 낸 문항(← 이전으로 되돌아간다)
  at: -1,               // history 안의 지금 자리
  item: null,
  stage: 'question',
  game: null,           // 모둠 대항 별·차례(team.js) — 끄면 null
  celebrated: false,    // 반 목표 축하를 이미 했다
  photoFailed: false,   // 문제 사진을 못 불러왔다 — 사진 자리를 숨긴다
  revealToken: 0,       // 늦게 끝난 원본 사진 받기가 다른 문항에 끼어들지 않게
};

const $ = (id) => document.getElementById(id);

function show(screen) {
  if (!SCREENS[screen]) return;
  const wasQuiz = state.screen === 'quiz';
  state.screen = screen;
  for (const [key, id] of Object.entries(SCREENS)) $(id).hidden = key !== screen;
  // 출제 화면은 창 높이에 딱 맞춘다(css body.on-quiz) — 사진이 남은 높이를 다 쓴다.
  document.body.classList.toggle('on-quiz', screen === 'quiz');
  if (wasQuiz || screen === 'quiz') liveSend();
  window.scrollTo(0, 0);
}

/* —— 홈 —————————————————————————————————————————————————————— */

// 홈 폴라로이드의 대표 사진. 없는 주제는 그 주제의 첫 사진을 쓴다.
const COVER = {
  과자: 'snack-08', 아이스크림: 'icecream-05', 음식: 'food-01',
  '국내 랜드마크': 'korea-03', '세계 랜드마크': 'world-03', 악기: 'instrument-02',
};

function coverFile(topic) {
  const item = state.items.find((it) => it.id === COVER[topic]) ||
    state.items.find((it) => it.topic === topic);
  if (!item) return '';
  // 과자·아이스크림은 이름을 가리지 않은 원본 — 홈에서는 무엇인지 보여 주는 게 목적이다.
  return (item.reveal || item.photo).file;
}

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
      const file = coverFile(t.label);
      if (file) {
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        // 사진은 오프라인 캐시에 없다 — 못 불러오면 이모지가 그대로 보인다.
        img.onerror = () => img.remove();
        img.src = file;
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
  box.appendChild(surpriseCard());
}

/* 깜짝사진 들어가는 곳 — 같은 사진을 흐리게·조각으로 가렸다가 조금씩 공개하며 먼저 맞히는 놀이.
   따로 된 사이트가 아니라 이 사이트 안의 한 쪽(surprise/)이라, 주제 카드처럼 칠판에 한 장 꽂아 둔다.
   맨 끝에 붙이지만 넓은 화면에서는 첫 줄의 빈 칸(물건 옆)으로 당겨 앉는다(#home-groups 의 grid dense). */
function surpriseCard() {
  const group = document.createElement('section');
  group.className = 'home-group';
  group.dataset.group = 'more';
  const title = document.createElement('h2');
  title.className = 'group-title';
  title.textContent = '다른 놀이';
  const grid = document.createElement('div');
  grid.className = 'type-grid';
  const card = document.createElement('a');
  card.className = 'type-card btn';
  card.href = 'surprise/';
  card.style.setProperty('--tilt', '2.5deg');
  card.innerHTML =
    '<span class="type-pin" aria-hidden="true"></span>' +
    '<span class="type-photo"><img src="surprise/favicon.svg" alt=""></span>' +
    '<span class="type-body"><span class="type-label">깜짝사진</span><span class="type-blurb">조금씩 공개해요</span></span>';
  grid.appendChild(card);
  group.append(title, grid);
  return group;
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

function toggleButton(row, label, pressed, onToggle, extra = '') {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `option-btn${extra}`;
  btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  btn.textContent = label;
  btn.addEventListener('click', onToggle);
  row.appendChild(btn);
  return btn;
}

/** 홈 카드·[주제 바꾸기] 에서 온다. 주제 밖의 설정(난이도·문항 수·순서)은 지난번 것을 쓴다. */
function openSetup(topics) {
  const saved = store.loadSetup() || {};
  state.topics = topics.filter((t) => state.count.get(t));
  state.level = typeof saved.level === 'string' ? saved.level : 'all';
  state.size = ROUND_SIZES.includes(saved.size) ? saved.size : ROUND_SIZES[0];
  state.order = saved.order === 'sheet' ? 'sheet' : 'random';
  state.setStart = 0;
  state.teams = TEAM_SIZES.includes(saved.teams) ? saved.teams : 0;
  state.goal = clampGoal(saved.goal, state.size);

  const sizeRow = $('opt-size');
  sizeRow.textContent = '';
  for (const n of ROUND_SIZES) {
    // 문항 수를 바꾸면 목표도 그 70% 로 다시 잡는다 — 10문항 목표 7 이 20문항에 남으면 너무 쉽다.
    optionButton(sizeRow, `${n}문항`, n === state.size, () => { state.size = n; state.goal = goalDefault(n); renderGoal(); });
  }
  const teamRow = $('opt-team');
  teamRow.textContent = '';
  optionButton(teamRow, '끄기(다 같이 외치기)', state.teams === 0, () => { state.teams = 0; renderGoal(); });
  for (const n of TEAM_SIZES) {
    optionButton(teamRow, `${n}모둠`, state.teams === n, () => { state.teams = n; renderGoal(); });
  }
  renderGoal();
  const orderRow = $('opt-order');
  orderRow.textContent = '';
  optionButton(orderRow, '무작위', state.order === 'random', () => { state.order = 'random'; updateCount(); });
  optionButton(orderRow, '정답지 순서대로', state.order === 'sheet', () => { state.order = 'sheet'; updateCount(); });

  renderSetup();
  show('setup');
}

function renderGoal() {
  $('group-goal').hidden = state.teams === 0;
  $('goal-value').textContent = `★ ${state.goal}개`;
  $('btn-goal-down').disabled = state.goal <= 1;
  $('btn-goal-up').disabled = state.goal >= state.size;
}

function stepGoal(d) {
  state.goal = clampGoal(state.goal + d, state.size);
  renderGoal();
}

/* 주제·난이도는 서로 걸려 있다 — 주제를 바꾸면 고를 수 있는 난이도가 바뀐다. 그래서 둘을 함께 다시 그린다. */
function renderSetup() {
  renderTopics();
  renderLevels();
  updateCount();
}

function setTopics(next) {
  const want = new Set(next);
  // 데이터 순서(TOPICS 순서)로 들고 있는다 — 정답지 순서와 같은 차례가 된다.
  state.topics = TOPICS.map((t) => t.label).filter((l) => want.has(l));
  renderSetup();
}

function renderTopics() {
  const box = $('opt-topics');
  box.textContent = '';
  const chosen = new Set(state.topics);
  for (const g of GROUPS) {
    const labels = TOPICS.filter((t) => t.group === g.key && state.count.get(t.label)).map((t) => t.label);
    if (labels.length === 0) continue;
    const line = document.createElement('div');
    line.className = 'topic-row';
    const name = document.createElement('span');
    name.className = 'topic-group-name';
    name.textContent = g.label;
    const row = document.createElement('div');
    row.className = 'option-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', g.label);
    line.append(name, row);
    // 묶음 '모두' — 다 골라져 있으면 그 묶음을 다 뺀다.
    const all = labels.every((l) => chosen.has(l));
    toggleButton(row, '모두', all, () => {
      setTopics(all ? state.topics.filter((l) => !labels.includes(l)) : [...state.topics, ...labels]);
    }, ' is-all');
    for (const l of labels) {
      toggleButton(row, `${l} ${state.count.get(l)}`, chosen.has(l), () => {
        setTopics(chosen.has(l) ? state.topics.filter((x) => x !== l) : [...state.topics, l]);
      });
    }
    box.appendChild(line);
  }
}

function renderLevels() {
  const row = $('opt-level');
  row.textContent = '';
  // 문항이 없는 난이도는 감춘다 — 고르고 나서 "0개"가 되면 이유를 알 수 없다.
  const present = levelsWith(state.items, state.topics);
  if (state.level !== 'all' && !present.includes(state.level)) state.level = 'all';
  for (const lv of ['all', ...present]) {
    optionButton(row, lv === 'all' ? '전체' : LEVEL_LABEL[lv], lv === state.level, () => {
      state.level = lv;
      updateCount();
    });
  }
}

function poolNow() {
  return candidates(state.items, { topics: state.topics, level: state.level });
}

function updateCount() {
  const n = poolNow().length;
  const el = $('setup-count');
  el.textContent = n === 0 ? '문항이 없어요' : `고른 조건에 맞는 사진 ${n}장`;
  el.classList.toggle('is-empty', n === 0);
  $('btn-start').disabled = n === 0;
  renderSets();
}

/* '정답지 순서대로' — 고른 조건의 사진을 번호 순서대로 10장씩 끊어 세트로 고르게 한다.
   선생님은 인쇄한 명단을 들고 번호를 따라가기만 하면 된다. 조건을 바꾸면 세트도 다시 짠다. */
function renderSets() {
  const group = $('group-set');
  const pool = poolNow();
  const sheet = state.order === 'sheet' && pool.length > 0;
  group.hidden = !sheet;
  if (!sheet) return;
  const sets = setsOf(pool, state.numbers);
  if (!sets.some((x) => x.start === state.setStart)) state.setStart = 0;
  const row = $('opt-set');
  row.textContent = '';
  sets.forEach((x, i) => {
    const label = x.from === x.to ? `${i + 1}세트 · No.${x.from}` : `${i + 1}세트 · No.${x.from}~${x.to}`;
    optionButton(row, label, x.start === state.setStart, () => { state.setStart = x.start; });
  });
}

/* —— 출제 ———————————————————————————————————————————————————— */

function start() {
  // 첫 사용자 조작에서 오디오를 깨운다 — 이보다 늦으면 자동재생 정책에 막힌다.
  sound.ensure();
  state.pool = poolNow();
  if (state.pool.length === 0) return;
  store.saveSetup({
    topics: state.topics, level: state.level, size: state.size, order: state.order,
    teams: state.teams, goal: state.goal,
  });
  // 라운드 길이를 실제 후보 수로 깎는다 — 후보(예: 20장)보다 많이 고르면 같은 사진이 다시 나온다.
  // 고른 값은 위에서 이미 저장했으니 다음 판에는 그대로 뜬다. 목표도 깎인 길이에 맞춘다.
  state.size = Math.min(state.size, state.pool.length);
  state.goal = clampGoal(state.goal, state.size);
  state.game = state.teams ? createGame(state.teams, state.goal) : null;
  state.celebrated = false;
  state.seqPos = state.setStart - 1;
  state.history = [];
  state.at = -1;
  goNext();
}

/** → · [다음 사진]. 이전으로 돌아가 있었으면 이미 낸 문항으로 앞으로 간다. 문항 수를 다 채웠으면 끝. */
function goNext() {
  if (state.at < state.history.length - 1) {
    state.at += 1;
    present(state.history[state.at]);
    return;
  }
  if (state.history.length >= state.size) { finish(); return; }

  const sheet = state.order === 'sheet';
  const got = sheet
    ? nextInOrder(state.pool, state.seqPos)
    : pickNext(state.pool, { recentIds: store.recentIds(), recentTopics: store.recentTopics() });
  if (!got) { show('home'); return; }
  if (sheet) state.seqPos = got.pos;
  // 후보를 다 돌았으면 기록을 접는다. 접지 않으면 다음 문항부터 계속 exhausted 다.
  if (got.exhausted) store.clearRecent();
  store.pushRecent(got.item.id, got.item.topic);

  state.history.push(got.item);
  state.at = state.history.length - 1;
  present(got.item);
}

/** ← · [이전]. 지난 문항을 문제 단계부터 다시 보여 준다. */
function goPrev() {
  if (state.at <= 0) return;
  state.at -= 1;
  present(state.history[state.at]);
}

function present(item) {
  state.item = item;
  state.stage = 'question';
  if (state.game) state.game.enter(state.at);
  renderItem();
  setStage('question');
  if (state.screen !== 'quiz') show('quiz');
}

function renderItem() {
  const it = state.item;
  // 번호(No.)를 함께 띄운다 — 선생님이 정답지에서 바로 찾는다(아이들이 봐도 정답은 아니다).
  $('quiz-topic').textContent = `${it.topic} · No.${state.numbers.get(it.id)}`;
  $('quiz-prompt').textContent = promptOf(it.topic);
  $('quiz-hint').textContent = it.hint;
  $('answer-text').textContent = it.answer;
  $('answer-text').dataset.len = [...it.answer].length > 8 ? 'long' : 'short';

  const also = $('answer-also');
  const alsoList = Array.isArray(it.also) ? it.also.filter(Boolean) : [];
  also.hidden = alsoList.length === 0;
  also.textContent = alsoList.length ? `이것도 맞아요 — ${alsoList.join(' · ')}` : '';

  const link = $('answer-credit-link');
  link.href = it.photo.source;
  link.textContent = creditLine(it.photo);

  $('quiz-count').textContent = `${state.at + 1} / ${state.size}`;
  $('btn-prev').disabled = state.at <= 0;
  renderPhoto(it);
}

/* 사진은 미리 받지 않는다(서비스워커도 담지 않는다) — 못 불러오는 때가 있다.
   그때는 빈 사진틀을 두지 않고 힌트를 바로 연다 — 초성과 설명만으로도 맞힐 수 있다. */
function renderPhoto(it) {
  const img = $('quiz-photo');
  state.revealToken += 1;
  state.photoFailed = false;
  img.onerror = null;
  $('photo-box').hidden = false;
  // 다 받을 때까지 지난 사진을 띄우지 않는다. 크기는 받은 뒤에 맞춘다(fitPhoto).
  img.style.visibility = 'hidden';
  img.onerror = () => {
    if (state.item !== it) return;
    state.photoFailed = true;
    $('photo-box').hidden = true;
    if (state.stage === 'question') setStage('hint');
  };
  img.src = it.photo.file;
}

/* 사진은 남은 자리(.photo-box)를 다 쓴다 — 가로로 긴 사진은 폭에, 세로로 긴 사진(에펠탑)은
   높이에 맞춘다. CSS 만으로는 작은 원본을 키우면서 비율·둥근 모서리를 함께 지킬 수 없어
   자리 크기와 원본 비율로 직접 잰다. 자리가 바뀔 때(단계·창 크기)마다 다시 잰다. */
function fitPhoto() {
  const img = $('quiz-photo');
  const box = $('photo-box');
  if (box.hidden || !img.naturalWidth || !img.naturalHeight) return;
  const bw = box.clientWidth;
  const bh = box.clientHeight;
  if (!bw || !bh) return;
  const k = Math.min(bw / img.naturalWidth, bh / img.naturalHeight);
  img.style.width = `${Math.floor(img.naturalWidth * k)}px`;
  img.style.height = `${Math.floor(img.naturalHeight * k)}px`;
  img.style.visibility = '';
}

/* 과자·아이스크림 — 정답 때 이름을 가린 포장지가 원본으로 바뀐다.
   원본을 따로 받아 다 받은 뒤에 바꾼다. 못 받으면 가린 사진을 그대로 둔다(빈 틀보다 낫다). */
function swapReveal(it) {
  if (!it.reveal || !REVEAL_TOPICS.includes(it.topic) || state.photoFailed) return;
  const token = state.revealToken;
  const pre = new Image();
  pre.onload = () => {
    if (token !== state.revealToken || state.item !== it || state.stage !== 'answer') return;
    const img = $('quiz-photo');
    // 바꾼 뒤의 오류로 가린 사진까지 숨기지 않게 — 원본은 이미 다 받아 둔 것이다.
    img.onerror = null;
    img.src = it.reveal.file;
  };
  pre.onerror = () => { /* 가린 사진을 그대로 둔다 */ };
  pre.src = it.reveal.file;
}

function setStage(stage) {
  if (!STAGES.includes(stage)) return;
  const entering = state.stage !== stage;
  state.stage = stage;
  const quiz = $('screen-quiz');
  // 단계에 따라 사진 높이가 바뀐다(css .quiz[data-stage]) — 힌트·정답이 쌓여도 한 화면에 든다.
  quiz.dataset.stage = stage;
  const answer = stage === 'answer';

  // 건너뛴 힌트는 정답과 함께 나타나지 않는다 — 힌트를 연 적이 있을 때만 남긴다.
  if (stage === 'question') $('quiz-hint').hidden = true;
  if (stage === 'hint') $('quiz-hint').hidden = false;
  $('quiz-answer').hidden = !answer;
  $('btn-hint').hidden = stage !== 'question';
  $('btn-reveal').hidden = answer;
  $('btn-next').hidden = !answer;

  if (entering && stage === 'hint') sound.hint();
  if (entering && answer) sound.reveal();
  if (answer) swapReveal(state.item);

  renderTeams();
  fitPhoto();
  if (state.screen === 'quiz') liveSend();
}

/* —— 모둠 대항 ——
   차례 모둠만 답한다. [맞혔어요] 는 차례 모둠에 별 하나를 주고 정답을 연다.
   [다음 모둠에게] 는 기회만 넘긴다 — 모든 모둠이 한 번씩 받으면 정답 보기만 남는다.
   별은 반 전체 합계를 목표로 모은다. 모둠 순위는 보여 주지 않는다. */
function renderTeams() {
  const g = state.game;
  $('team-goal').hidden = !g;
  $('team-list').hidden = !g;
  $('btn-award').hidden = !g || !g.canAward();
  $('btn-pass').hidden = !g || !g.canPass() || state.stage === 'answer';
  $('btn-undo').hidden = !g || g.total() === 0;
  if (!g) return;
  const total = g.total();
  $('team-total').textContent = `우리 반 ★ ${total} / ${g.goal}`;
  $('goal-fill').style.width = `${Math.min(100, (total / g.goal) * 100)}%`;
  $('team-goal').classList.toggle('is-reached', g.reached());
  const list = $('team-list');
  list.textContent = '';
  const turn = g.turn();
  const scored = g.awardedAt(state.at);
  g.stars().forEach((n, i) => {
    const li = document.createElement('li');
    li.className = 'team-chip';
    // 별을 받기 전에는 차례 모둠을, 받은 뒤에는 받은 모둠을 밝힌다.
    if (scored === null && i === turn) li.classList.add('is-turn');
    if (scored === i) li.classList.add('is-scored');
    const name = document.createElement('span');
    name.className = 'team-name';
    name.textContent = `${i + 1}모둠`;
    const st = document.createElement('span');
    st.className = 'team-stars';
    st.textContent = `★ ${n}`;
    li.append(name, st);
    list.appendChild(li);
  });
}

function award() {
  const g = state.game;
  if (!g || !g.award()) return;
  if (state.stage !== 'answer') setStage('answer');
  else renderTeams();
  if (g.reached() && !state.celebrated) {
    state.celebrated = true;
    celebrate();
  }
}

function passTurn() {
  const g = state.game;
  if (!g || state.stage === 'answer' || !g.pass()) return;
  sound.tick();
  renderTeams();
}

function undoStar() {
  const g = state.game;
  if (!g || g.undo() === null) return;
  // 목표 아래로 내려가면 다시 닿을 때 또 축하한다.
  if (!g.reached()) state.celebrated = false;
  renderTeams();
}

/* 반 목표에 닿은 순간 — 막대 둘레로 별이 터지고 끝 소리가 난다. 움직임 줄이기 설정이면 소리만. */
function celebrate() {
  sound.sessionEnd();
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const burst = document.createElement('span');
  burst.className = 'star-burst';
  burst.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 14; i += 1) {
    const s = document.createElement('span');
    s.textContent = '★';
    const a = (i / 14) * Math.PI * 2;
    s.style.setProperty('--dx', `${Math.round(Math.cos(a) * 150)}px`);
    s.style.setProperty('--dy', `${Math.round(Math.sin(a) * 70)}px`);
    burst.appendChild(s);
  }
  $('team-goal').appendChild(burst);
  setTimeout(() => burst.remove(), 1400);
}

function openHint() {
  if (state.item && state.stage === 'question') setStage('hint');
}

/* Space·Enter 한 번의 뜻 — 정답을 열고, 이미 열려 있으면 다음 사진.
   모둠 대항에서는 Enter 가 [맞혔어요] 다(이미 별을 준 사진이면 Space 와 같다). */
function advanceStage() {
  if (state.stage === 'answer') goNext();
  else setStage('answer');
}

function finish() {
  const g = state.game;
  const goalLine = $('done-goal');
  if (g) {
    $('done-text').textContent = `오늘 우리 반 별 ${g.total()}개!`;
    const left = g.goal - g.total();
    goalLine.textContent = left <= 0 ? `목표 ${g.goal}개 달성!` : `목표까지 ${left}개 남았어요. 다음엔 꼭!`;
    goalLine.classList.toggle('is-reached', left <= 0);
  } else {
    $('done-text').textContent = '다 했어요';
  }
  goalLine.hidden = !g;
  show('end');
}

/* —— 전체화면 ——————————————————————————————————————————————————
   전자칠판에서 주소창·탭 높이만큼 사진을 더 크게 쓴다. 낱말의 헤더 버튼과 같은 동작이다.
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

/* —— 부팅 ———————————————————————————————————————————————————— */

// 선생님 정답 창(새 창). 창 이름을 고정해 두면 여러 번 눌러도 창이 하나만 뜬다.
function openLiveWindow() {
  window.open('answer.html', 'jjam-photo-answer');
}

function toggleMute() {
  store.setMuted(!store.isMuted());
  sound.setMuted(store.isMuted());
  $('btn-mute').setAttribute('aria-pressed', store.isMuted() ? 'true' : 'false');
}

function wire() {
  $('brand-home').addEventListener('click', (e) => { e.preventDefault(); show('home'); });
  $('btn-setup-back').addEventListener('click', () => show('home'));
  $('btn-start').addEventListener('click', start);
  $('btn-live-setup').addEventListener('click', openLiveWindow);
  $('btn-live-quiz').addEventListener('click', openLiveWindow);
  $('btn-hint').addEventListener('click', openHint);
  $('btn-reveal').addEventListener('click', () => setStage('answer'));
  $('btn-next').addEventListener('click', goNext);
  $('btn-prev').addEventListener('click', goPrev);
  // 모둠 대항 중에 마치면 모은 별을 보여 주고 끝낸다 — 그냥 홈으로 가면 반이 모은 별이 사라진다.
  $('btn-quit').addEventListener('click', () => (state.game ? finish() : show('home')));
  $('btn-award').addEventListener('click', award);
  $('btn-pass').addEventListener('click', passTurn);
  $('btn-undo').addEventListener('click', undoStar);
  $('btn-goal-down').addEventListener('click', () => stepGoal(-1));
  $('btn-goal-up').addEventListener('click', () => stepGoal(1));
  $('btn-again').addEventListener('click', start);
  $('btn-change').addEventListener('click', () => openSetup(state.topics));

  $('btn-mute').setAttribute('aria-pressed', store.isMuted() ? 'true' : 'false');
  sound.setMuted(store.isMuted());
  $('btn-mute').addEventListener('click', toggleMute);

  bindFullscreen();

  $('quiz-photo').addEventListener('load', fitPhoto);
  if (typeof ResizeObserver === 'function') new ResizeObserver(fitPhoto).observe($('photo-box'));
  else window.addEventListener('resize', fitPhoto);

  // 버튼에 포커스가 남으면 Space·Enter 가 두 번 먹는다(클릭 + 키보드). 눌린 뒤 포커스를 뗀다.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) b.blur();
  });

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLInputElement) return;

    // 한글 자판이 켜져 있으면 M 자리에서 'ㅡ', H 자리에서 'ㅗ' 가 온다 — 교실에서 흔한 상황이다.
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
    // 키를 누르고 있으면 반복 입력이 온다 — 한 번 누름이 여러 문항을 넘기지 않게 막는다.
    if (e.repeat && [' ', 'Enter', 'ArrowRight', 'ArrowLeft', 'h', 'H', 'ㅗ', 'n', 'N', 'ㅜ', 'z', 'Z', 'ㅋ'].includes(e.key)) { e.preventDefault(); return; }

    // 한글 자판이면 N 자리에서 'ㅜ', Z 자리에서 'ㅋ' 가 온다.
    if (e.key === 'Enter' && state.game && state.game.canAward()) {
      e.preventDefault();
      award();
    } else if (e.key === ' ' || e.code === 'Space' || e.key === 'Enter') {
      e.preventDefault();       // 스크롤·버튼 클릭 방지
      advanceStage();
    } else if (state.game && (e.key === 'n' || e.key === 'N' || e.key === 'ㅜ')) {
      e.preventDefault();
      passTurn();
    } else if (state.game && (e.key === 'z' || e.key === 'Z' || e.key === 'ㅋ')) {
      e.preventDefault();
      undoStar();
    } else if (e.key === 'h' || e.key === 'H' || e.key === 'ㅗ') {
      e.preventDefault();
      openHint();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  });
}

/* —— 선생님 정답 창과 연결 ——
   칠판에는 사진만, 선생님 노트북 화면의 정답 창에는 "지금 사진의 정답"이 뜬다.
   같은 브라우저의 두 창끼리 BroadcastChannel 로 알린다 — 서버 없이, 인터넷 없이 된다.
   문항 내용은 보내지 않는다 — 정답 창도 photos.json 을 읽어 id 로 찾는다(소스는 한 곳).
   지원하지 않는 브라우저에서는 조용히 빠진다. */
const live = typeof BroadcastChannel === 'function' ? new BroadcastChannel(LIVE_CHANNEL) : null;

function liveSend() {
  if (!live) return;
  const it = state.item;
  if (state.screen === 'quiz' && it) {
    live.postMessage({ kind: 'item', id: it.id, no: state.numbers.get(it.id), stage: state.stage });
  } else {
    live.postMessage({ kind: 'idle' });
  }
}

if (live) {
  // 칠판 탭을 닫거나 새로 고치면 정답 창이 옛 정답을 붙들지 않게 비운다.
  window.addEventListener('pagehide', () => live.postMessage({ kind: 'idle' }));
  // 선생님 창을 문제 도중에 열면 "지금 무엇이 나와 있나"를 물어 온다.
  live.onmessage = (e) => { if (e.data && e.data.kind === 'hello') liveSend(); };
}

async function boot() {
  wire();
  try {
    const res = await fetch('data/photos.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.items = Array.isArray(data.items) ? data.items : [];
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

// 오프라인. 등록에 실패해도 앱은 그대로 돌아간다 — 오프라인만 안 될 뿐이다.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
