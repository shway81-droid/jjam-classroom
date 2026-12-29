/* —— 짬짬이 기억력 화면 —— (설계 docs/superpowers/specs/2026-12-10-jjam-memory-design.md 4·8·9절)
   첫 화면(순위표) → [시작] → 3, 2, 1 → 문장 듣기 → 자판으로 쓰기 → 맞음/틀림 → … → 결과(이름 쓰기) → 첫 화면.
   한 판의 규칙은 game.js(상태 기계)가 쥐고, 여기서는 소리·화면·자판을 그 상태에 맞춰 잇기만 한다.

   지키는 것
   - 소리는 미리 녹음한 MP3 뿐. 못 받으면 "소리를 불러오지 못했어요"와 [다시 시도] — 목숨은 그대로.
   - 소리가 나는 동안(다시 듣기 포함) 자판이 잠긴다. 대화상자가 열려 있어도 잠긴다.
   - 한 번에 소리 하나. 멈췄거나 다른 소리로 바뀐 소리의 끝은 무시한다(playToken).
   - 판을 버리면(처음으로) session 이 늘어, 그 판의 늦게 온 결과(소리 받기·타이머)는 버린다.
   - ?dev=1 이면(localhost·127.0.0.1·[::1] 에서만) 소리 없는 문장도 내고(삐 소리로 대신), 문제 화면 아래에 정답을 작게 보인다(시험용). */

import { STAGES, BOARD_SIZE, NAME_MAX, REPLAYS, CORRECT_SHOW_MS, SPECIALS, titleFor, rate } from './stages.js';
import { createComposer } from './ime.js';
import { diffMarks } from './judge.js';
import { qualifies, insertEntry, checkName } from './board.js';
import { store } from './store.js';
import { pickSentence } from './pick.js';
import { createGame } from './game.js';
import { LOAD_ERROR, clipUrl, loadClip, createPlayer, warmUp } from './audio.js';
import { sfx, devTone, getCtx } from './sfx.js';
import { applyFx, TAIL_MS } from './fx.js';
import { mountKeyboard } from './keyboard.js';
import { renderHearts, renderStageBar, renderBoard, renderDiff, confetti } from './view.js';
import { bindTeacher, bindFullscreen, openModal } from './teacher.js';

const $ = (id) => document.getElementById(id);
// 개발 모드는 이 컴퓨터에서 띄운 사이트에서만 — 발행된 사이트에서 ?dev=1 로 정답을 보거나 순위표를 채우지 못하게.
const DEV = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && new URLSearchParams(location.search).get('dev') === '1';
const TYPED_MAX = 100; // 입력 칸이 넘치지 않게 — 가장 긴 문장(45음절 + 띄어쓰기)보다 넉넉히
const COUNT_MS = 800;
// 다시 듣기는 아이가 한참 쓰고 난 뒤라 소리 출력 장치가 다시 잠들어 있다. 첫 소리는 바로 앞의
// 카운트다운 삐 소리가 깨워 두지만, 다시 듣기에는 깨울 소리가 없어 문장 앞머리가 잘리거나 뭉개졌다(2026-12-21).
// 그래서 문장을 틀 때마다 깨우는 무음(warmUp)을 먼저 틀고 이만큼 기다렸다가 튼다(받아쓰기는 깨운 뒤 1초에 1번이 울린다).
const WAKE_MS = 600;
const SPECIAL_MS = 1800; // 특별 문장은 '로봇 목소리로 들려요'를 읽고 나서 튼다
const SPECIAL_SHOW_MS = 3500; // 칭호를 읽을 틈
const RESULT_HOME_MS = 9000; // 순위표에 못 든 결과는 잠깐 보여 주고 첫 화면으로
const HOME_ENTER_MS = 800; // 첫 화면으로 돌아온 직후의 Enter 는 새 판을 열지 않는다(이름 [제출]의 Enter 가 이어 눌리는 일)

const data = { sentences: [], voice: { clips: {} }, failed: false };
let game = null;
let session = 0;
let screen = 'home';
let panel = null;
let kbTarget = null; // 'game' | 'name' | null — 자판이 누구에게 쓰나
let loadJob = null; // { id, done: Promise<boolean> } — 지금 문장의 소리 받기
let playToken = 0;
let timers = [];
let homeAt = 0;
let practice = false; // 연습 한 문장 — 목숨·단계·순위표에 들어가지 않는다
const player = createPlayer();

/* —— 쓰는 글 — 두벌식 조합기 + 글자 수 제한 ——
   조합기에는 되돌리기가 없어서, 누른 것을 모두 적어 두고 넘치면 마지막 것을 빼고 다시 친다.
   커서 옮기기도 누른 것으로 적는다 — '←' '→', 또는 { to: n }(칸을 눌러 그 자리로). */
function createTyper(max) {
  let ops = [];
  let comp = createComposer();
  const run = (c, op) => (
    typeof op === 'object' ? c.moveTo(op.to)
      : op === '←' ? c.left() : op === '→' ? c.right()
        : op === '\b' ? c.backspace() : op === ' ' ? c.space() : op >= '0' && op <= '9' ? c.literal(op) : c.press(op));
  return {
    apply(op) {
      ops.push(op);
      run(comp, op);
      if ([...comp.text()].length > max) {
        ops.pop();
        comp = createComposer();
        ops.forEach((o) => run(comp, o));
        return false;
      }
      if (!comp.text()) ops = [];
      return true;
    },
    text: () => comp.text(),
    caret: () => comp.caret(),
    clear() { ops = []; comp = createComposer(); },
  };
}
const typer = createTyper(TYPED_MAX);
const nameTyper = createTyper(NAME_MAX);

/* —— 타이머·화면 —— */

function later(fn, ms) {
  const my = session;
  timers.push(setTimeout(() => { if (my === session) fn(); }, ms));
}

function show(name) {
  for (const s of ['home', 'play', 'result']) $(`screen-${s}`).hidden = s !== name;
  screen = name;
  window.scrollTo(0, 0);
}

function showPanel(name) {
  for (const p of ['count', 'type', 'correct', 'wrong', 'error']) $(`panel-${p}`).hidden = p !== name;
  panel = name;
}

const anyDialog = () => ['info', 'teacher', 'confirm'].some((id) => $(id).open);

function syncLock() {
  const open = kbTarget === 'name' || (kbTarget === 'game' && game && game.state === 'typing');
  kb.setLocked(anyDialog() || !open);
  $('btn-replay').disabled = !(game && game.state === 'typing' && game.replaysLeft > 0);
  if (game) $('replay-n').textContent = String(game.replaysLeft);
}

function moveKeyboard(slot) {
  $(slot).append($('kb'));
}

/* —— 첫 화면 —— */

function playable(s) {
  return DEV || !!clipUrl(data.voice, s.id);
}
const canStart = () => data.sentences.some((s) => !s.hidden && playable(s) && (DEV || s.stage === 1));

function renderHome(highlight = -1) {
  renderBoard($('board'), $('board-best'), store.board(), highlight);
  const ok = canStart();
  $('btn-start').disabled = !ok;
  $('btn-practice').disabled = !ok;
  $('home-error').hidden = ok;
  $('home-error').textContent = data.failed
    ? '문장을 불러오지 못했어요. 인터넷에 연결한 뒤 새로고침해 주세요.'
    : '아직 들려줄 소리가 없어요.';
}

function goHome(highlight = -1) {
  session++;
  timers.forEach(clearTimeout);
  timers = [];
  stopSound();
  game = null;
  practice = false;
  loadJob = null;
  kbTarget = null;
  syncLock();
  $('confetti').replaceChildren();
  renderHome(highlight);
  show('home');
  homeAt = Date.now();
}

/* —— 문장 고르기 —— 최근에 낸 문장을 피하고, 한 바퀴 다 돌았으면 기록을 접는다. */
function pickFor(stage, used) {
  const recent = store.recent(stage);
  const left = data.sentences.filter((x) => x.stage === stage && !x.hidden && playable(x) && !used.has(x.id));
  // 한 바퀴 다 돌았으면(남은 것이 모두 최근에 낸 것) 기록을 접되, 바로 앞에 낸 문장만은 다른 것이 있는 한 피한다.
  const cycle = left.length > 0 && left.every((x) => recent.includes(x.id));
  let s = pickSentence(data.sentences, stage, { recent: cycle ? recent.slice(0, 1) : recent, usedThisGame: used, playable });
  if (s) {
    if (cycle) store.clearRecent(stage);
    store.pushRecent(stage, s.id);
  } else if (DEV) {
    // 시험 문장이 몇 개뿐이라 단계가 비어 있으면 다른 단계 문장이라도 낸다(개발 모드만).
    s = data.sentences.find((x) => !x.hidden && !used.has(x.id)) || null;
  }
  return s;
}

/* —— 소리 —— */

const urlOf = (s) => clipUrl(data.voice, s.id);

function stopSound() {
  playToken++;
  player.stop();
}

function prepare() {
  const s = game && game.sentence;
  if (!s) return;
  const url = urlOf(s);
  loadJob = { id: s.id, done: url ? loadClip(url).then(() => true, () => false) : Promise.resolve(true) };
}

// 개발 모드의 소리 없는 문장 — 글 길이만큼 삐 소리
function devPlay(s) {
  const sec = Math.min(3, 0.8 + [...s.text].length * 0.04);
  devTone(sec);
  return new Promise((r) => setTimeout(r, sec * 1000));
}

function setListening(text) {
  const box = $('answer-box');
  box.classList.toggle('is-listening', !!text);
  box.classList.toggle('is-typing', !text);
  if (text) $('listening-text').textContent = text;
}

const specialNow = () => (game && !practice && SPECIALS[game.stage]) || null;

// 특별 문장의 목소리 — 효과를 못 입히는 기기에서는 원래 소리로 들린다
function dress(a, name) {
  const stop = applyFx(getCtx(), a, name);
  return stop && { stop, tail: TAIL_MS[name] || 0 };
}

// 늘 장치를 먼저 깨우고 WAKE_MS 뒤에 튼다 — 다시 듣기만이 아니라 틀린 뒤 [계속]·[다시 시도]도 한참 조용하던 뒤다.
function playNow() {
  const s = game.sentence;
  syncLock();
  const special = specialNow();
  setListening(special ? `특별 문장! ${special.voice}로 들려요…` : '잘 들어 보세요…');
  const t = ++playToken;
  const url = urlOf(s);
  if (url) warmUp();
  // 특별 문장을 처음 들려줄 때는 어떤 목소리인지 읽을 틈을 더 준다
  const wait = special && game.replaysLeft === REPLAYS ? SPECIAL_MS : WAKE_MS;
  const ready = url ? new Promise((r) => setTimeout(r, wait)) : Promise.resolve();
  ready.then(() => {
    if (t !== playToken || !game) return null; // 기다리는 동안 멈췄다(처음으로 등)
    return (url ? player.play(url, rate(game.stage), special ? (a) => dress(a, special.fx) : null) : devPlay(s)).then(() => true);
  }).then((played) => {
    if (!played) return;
    if (t !== playToken || !game) return; // 멈췄거나 다른 소리로 바뀌었다
    game.soundEnded(); // 재생 오류로 끝나도 쓰기로 넘어간다 — 다시 듣기가 남아 있다
    setListening('');
    syncLock();
  });
}

/* —— 한 판 —— */

function startPractice() {
  start(true);
}

function start(asPractice = false) {
  if (!canStart() || screen !== 'home' || anyDialog()) return;
  warmUp(); // 소리 출력 장치를 미리 깨워 첫 소리 앞이 잘리지 않게
  goHome();
  practice = asPractice === true;
  $('screen-play').classList.toggle('is-practice', practice);
  game = createGame({ pick: pickFor });
  if (game.state === 'over') { game = null; return; }
  prepare(); // 카운트다운 동안 첫 소리를 받는다
  kbTarget = 'game';
  moveKeyboard('kb-slot-play');
  renderHead();
  show('play');
  showPanel('count');
  syncLock();
  [3, 2, 1].forEach((n, i) => later(() => {
    const c = $('count-n');
    c.textContent = String(n);
    c.classList.remove('is-new');
    void c.offsetWidth;
    c.classList.add('is-new');
    sfx.countdown();
  }, i * COUNT_MS));
  later(begin, 3 * COUNT_MS);
}

/* 연습이 끝났다 — 바로 진짜 게임으로 가거나 처음으로 돌아간다. 연습한 문장은 '최근에 낸 문장'이라 곧바로 또 나오지 않는다. */
function startReal() {
  if (!practice) return;
  goHome();
  start();
}

function renderHead(breaking = false) {
  renderHearts($('hearts'), game.lives, breaking);
  $('play-stage').textContent = String(game.stage);
  renderStageBar($('stage-bar'), game.cleared, game.state === 'over' ? null : game.stage);
}

/* 쓴 글을 커서 앞·뒤로 나눠 그린다. 글자마다 span(.ch) 이라 칸을 누른 자리의 글자를 찾을 수 있다. */
function renderTypedInto(beforeEl, afterEl, t) {
  const chars = [...t.text()];
  const at = t.caret();
  const spans = (list) => list.map((c) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.textContent = c;
    return s;
  });
  beforeEl.replaceChildren(...spans(chars.slice(0, at)));
  afterEl.replaceChildren(...spans(chars.slice(at)));
  return chars.length;
}

/* 칸을 누른 자리 → 커서를 둘 자리(몇 번째 글자 앞). 누른 줄의 글자 가운데 가장 가까운 틈을 고른다. */
function caretFromPoint(box, x, y) {
  const chars = [...box.querySelectorAll('.ch')];
  if (!chars.length) return 0;
  const rects = chars.map((c) => c.getBoundingClientRect());
  // 누른 높이에 있는 줄 — 없으면 가장 가까운 줄
  let lineTop = rects[0].top;
  let best = Infinity;
  for (const r of rects) {
    const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
    if (d < best) { best = d; lineTop = r.top; }
  }
  let pos = null;
  let lastOnLine = -1;
  rects.forEach((r, i) => {
    if (Math.abs(r.top - lineTop) > 2) return;
    lastOnLine = i;
    if (pos === null && x < r.left + r.width / 2) pos = i;
  });
  return pos ?? lastOnLine + 1;
}

function renderTyped() {
  const n = renderTypedInto($('typed-text'), $('typed-after'), typer);
  $('typed-hint').hidden = n > 0;
  $('typed').classList.toggle('is-long', n > 30);
}

// 새 문장 — 소리를 받고(맞음·틀림 화면 동안 미리 받기 시작했다) 들려준다.
async function begin() {
  if (!game || game.state !== 'loading') return;
  const my = session;
  showPanel('type');
  typer.clear();
  renderTyped();
  renderHead();
  setListening('소리를 받고 있어요…');
  syncLock();
  $('dev-answer').hidden = !DEV;
  if (DEV) $('dev-answer').textContent = `시험용 정답 (${game.sentence.id}): ${game.sentence.text}`;
  if (!loadJob || loadJob.id !== game.sentence.id) prepare();
  const ok = await loadJob.done;
  if (my !== session || !game || game.state !== 'loading') return;
  if (!ok) {
    game.soundFailed();
    $('error-text').textContent = LOAD_ERROR;
    showPanel('error');
    syncLock();
    return;
  }
  if (game.soundReady()) playNow();
}

function retry() {
  if (panel !== 'error' || !game || !game.retry()) return;
  prepare();
  begin();
}

function replay() {
  if (!game || !game.replay()) return;
  playNow();
}

function submit() {
  if (!game || game.state !== 'typing') return;
  const input = typer.text();
  const judged = { sentence: game.sentence, input, stage: game.stage };
  if (!game.submit(input)) { // 빈 칸 — 판정하지 않는다
    const box = $('answer-box');
    box.classList.remove('is-shake');
    void box.offsetWidth;
    box.classList.add('is-shake');
    return;
  }
  stopSound();
  if (game.state === 'correct') showCorrect(judged);
  else showWrong(judged);
}

function showCorrect({ sentence, stage }) {
  sfx.correct();
  $('practice-next').hidden = !practice;
  const special = !practice && SPECIALS[stage];
  $('title-got').hidden = !special;
  if (special) $('title-got').textContent = `칭호 획득 · ${special.title}`;
  if (practice) {
    $('pass-text').textContent = '맞았어요!';
    $('correct-text').textContent = sentence.text;
    $('correct-text').classList.remove('is-long');
    showPanel('correct');
    syncLock();
    return;
  }
  renderStageBar($('stage-bar'), game.cleared, null, true);
  $('pass-text').textContent = stage >= STAGES ? '15단계 완주!' : `${stage}단계 돌파!`;
  $('correct-text').textContent = sentence.text;
  $('correct-text').classList.toggle('is-long', [...sentence.text].length > 26);
  showPanel('correct');
  game.next();
  syncLock();
  if (game.state === 'loading') prepare(); // 바른 문장을 보여 주는 동안 다음 소리를 받는다
  later(() => (game.state === 'over' ? showResult() : begin()), special ? SPECIAL_SHOW_MS : CORRECT_SHOW_MS);
}

function showWrong({ sentence, input }) {
  sfx.wrong();
  renderHearts($('hearts'), game.lives, true);
  const marks = diffMarks(sentence.text, input);
  renderDiff($('wrong-answer'), sentence.text, marks.answer);
  renderDiff($('wrong-input'), input, marks.input);
  $('btn-practice-home').hidden = !practice;
  if (practice) {
    $('wrong-title').textContent = '괜찮아요, 연습이에요! 색이 다른 곳만 달랐어요';
    $('btn-continue').textContent = '진짜 시작';
    showPanel('wrong');
    syncLock();
    return;
  }
  game.next(); // 다음 문장을 고르거나 판을 끝낸다 — 제목·단추는 그 결과로 정한다
  const over = game.state === 'over';
  $('wrong-title').textContent = !over ? '아쉬워요! 같은 단계의 다른 문장으로 다시 해 봐요'
    : game.lives === 0 ? '목숨을 모두 썼어요' : '이 단계의 문장을 모두 냈어요';
  $('btn-continue').textContent = over ? '결과 보기' : '계속';
  showPanel('wrong');
  syncLock();
  if (game.state === 'loading') prepare(); // [계속]을 누르기 전에 다음 소리를 받아 둔다
}

function continueAfterWrong() {
  if (panel !== 'wrong' || !game) return;
  if (practice) { startReal(); return; }
  if (game.state === 'over') showResult();
  else begin();
}

/* —— 결과 —— */

function showResult() {
  stopSound();
  const cleared = game.cleared;
  const board = store.board();
  const rank = cleared > 0 ? qualifies(board, game.entry('')) : null; // 0단계는 순위표에 올리지 않는다
  const result = $('screen-result');
  const badge = $('result-badge');
  badge.hidden = true;
  badge.classList.remove('is-record');
  $('confetti').replaceChildren();
  $('result-title').textContent = game.finished
    ? '15단계를 모두 통과했어요!'
    : cleared > 0 ? `${cleared}단계까지 올라갔어요!` : '아쉬워요! 다음엔 1단계를 넘어 봐요';

  const title = titleFor(cleared);
  $('result-got').hidden = !title;
  $('result-got').textContent = title && `칭호 · ${title}`;

  if (rank === 1) {
    badge.textContent = game.finished ? '완주 · 신기록!' : '신기록!';
    badge.classList.add('is-record');
    badge.hidden = false;
    confetti($('confetti'));
    sfx.record();
  } else if (game.finished) {
    badge.textContent = '완주!';
    badge.hidden = false;
    sfx.record();
  } else {
    sfx.over();
  }

  const msg = $('result-msg');
  msg.replaceChildren();
  if (rank) {
    msg.append('순위표 ');
    const b = document.createElement('b');
    b.textContent = `${rank}등`;
    msg.append(b, `! 이름을 써 주세요 (${NAME_MAX}글자까지)`);
    nameTyper.clear();
    renderName();
    $('name-why').textContent = '';
    $('name-entry').hidden = false;
    $('btn-result-home').hidden = true;
    result.classList.add('has-name');
    kbTarget = 'name';
    moveKeyboard('kb-slot-name');
  } else {
    msg.textContent = missMessage(board, cleared);
    $('name-entry').hidden = true;
    $('btn-result-home').hidden = false;
    result.classList.remove('has-name');
    kbTarget = null;
    later(() => goHome(), RESULT_HOME_MS);
  }
  show('result');
  syncLock();
}

// 순위표에 못 들었을 때 — 10등 기록까지 얼마나 남았나
function missMessage(board, cleared) {
  if (board.length < BOARD_SIZE) return '1단계를 넘으면 순위표에 이름을 올릴 수 있어요.';
  const gap = board[BOARD_SIZE - 1].stage - cleared;
  return gap > 0
    ? `${BOARD_SIZE}등 기록까지 ${gap}단계 남았어요. 다시 도전해 봐요!`
    : `${BOARD_SIZE}등 기록과 같은 단계예요. 다시 듣기를 덜 쓰면 들 수 있어요!`;
}

function renderName() {
  const n = renderTypedInto($('name-text'), $('name-after'), nameTyper);
  $('name-hint').hidden = n > 0;
}

function saveName() {
  if (screen !== 'result' || kbTarget !== 'name' || !game) return;
  const r = checkName(nameTyper.text());
  if (!r.ok) {
    $('name-why').textContent = r.why;
    return;
  }
  const entry = game.entry(r.name);
  const board = insertEntry(store.board(), entry);
  store.setBoard(board);
  goHome(store.board().findIndex((e) => e.at === entry.at && e.name === entry.name));
}

function openDialog(id) {
  openModal($(id));
  syncLock();
}

/* —— 연결 —— */

// 자판은 하나 — 문제 화면과 이름 쓰기 사이를 옮겨 다닌다. 누른 것은 kbTarget 에게 간다.
const kb = mountKeyboard($('kb'), {
  onJamo(j) {
    if (kbTarget === 'game') { typer.apply(j); renderTyped(); }
    else if (kbTarget === 'name') { nameTyper.apply(j); renderName(); $('name-why').textContent = ''; }
  },
  // 숫자는 문제 답에만 — 이름에는 받지 않는다("1등" 같은 이름이 순위표를 헷갈리게 하지 않게).
  onDigit(d) {
    if (kbTarget === 'game') { typer.apply(d); renderTyped(); }
  },
  onBackspace() {
    if (kbTarget === 'game') { typer.apply('\b'); renderTyped(); }
    else if (kbTarget === 'name') { nameTyper.apply('\b'); renderName(); $('name-why').textContent = ''; }
  },
  onSpace() {
    if (kbTarget === 'game') { typer.apply(' '); renderTyped(); }
    else if (kbTarget === 'name') { nameTyper.apply(' '); renderName(); }
  },
  onSubmit() {
    if (kbTarget === 'game') submit();
    else if (kbTarget === 'name') saveName();
  },
  onMove(dir) { moveCaret(dir === 'left' ? '←' : '→'); },
});

// 커서 옮기기 — 화면 자판의 ◀ ▶, 실제 키보드의 ←→, 쓰는 칸을 누르기.
function moveCaret(op) {
  if (kb.isLocked()) return;
  if (kbTarget === 'game' && game && game.state === 'typing') { typer.apply(op); renderTyped(); }
  else if (kbTarget === 'name') { nameTyper.apply(op); renderName(); }
}

function bindCaretTap(boxId, target) {
  const box = $(boxId);
  box.addEventListener('pointerdown', (e) => {
    if (kbTarget !== target || (e.button !== undefined && e.button > 0)) return;
    e.preventDefault(); // 포커스·글자 고르기를 막는다
    moveCaret({ to: caretFromPoint(box, e.clientX, e.clientY) });
  });
}
bindCaretTap('answer-box', 'game');
bindCaretTap('name-box', 'name');

function wire() {
  bindFullscreen($('btn-fs'));
  bindTeacher({ isHome: () => screen === 'home', onChange: () => renderHome(), onOpen: syncLock });
  $('brand-home').addEventListener('click', (e) => { e.preventDefault(); goHome(); });
  $('btn-start').addEventListener('click', () => start());
  $('btn-practice').addEventListener('click', startPractice);
  $('btn-real').addEventListener('click', startReal);
  for (const id of ['btn-practice-back', 'btn-practice-home']) $(id).addEventListener('click', () => goHome());
  $('btn-replay').addEventListener('click', replay);
  $('btn-continue').addEventListener('click', continueAfterWrong);
  $('btn-retry').addEventListener('click', retry);
  $('btn-skip-name').addEventListener('click', () => goHome());
  $('btn-result-home').addEventListener('click', () => goHome());
  $('btn-info').addEventListener('click', () => openDialog('info'));
  // 대화상자는 첫 화면에서만 열린다(그때 자판은 늘 잠겨 있다). 닫힌 뒤 다시 맞추는 것은 덤이다.
  for (const id of ['info', 'teacher', 'confirm']) $(id).addEventListener('close', syncLock);

  // 버튼에 포커스가 남으면 Enter 가 두 번 먹는다(클릭 + 키보드). 눌린 뒤 포커스를 뗀다.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && !b.closest('dialog')) b.blur();
  });

  // 자판이 받지 않는 Enter — 시작·계속·다시 시도·처음으로. (자판이 받은 키는 defaultPrevented 다.)
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || anyDialog()) return;
    if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
    const act = screen === 'home' ? (canStart() && Date.now() - homeAt >= HOME_ENTER_MS ? start : null)
      : screen === 'play' && panel === 'wrong' && !practice ? continueAfterWrong
      : screen === 'play' && panel === 'error' ? retry
      : screen === 'result' && kbTarget !== 'name' ? () => goHome()
      : null;
    if (!act) return;
    e.preventDefault();
    act();
  });
}

async function boot() {
  wire();
  $('dev-note').hidden = !DEV;
  try {
    const res = await fetch('data/sentences.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    data.sentences = Array.isArray(d.sentences) ? d.sentences : [];
  } catch {
    data.failed = true;
  }
  try {
    const res = await fetch('data/voice.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const v = await res.json();
    data.voice = v && v.clips ? v : { clips: {} };
  } catch {
    data.voice = { clips: {} }; // 소리 목록이 없으면 시작할 수 없다(개발 모드 빼고)
  }
  $('info-credit').textContent = data.voice.credit || 'AI 음성 — 미리 녹음한 AI 목소리가 문장을 읽어 줘요.';
  goHome();
}

boot();

// 오프라인. 내 컴퓨터(localhost)에서는 ?sw=1 일 때만 — 고친 파일이 캐시에 막혀 안 보이는 일이 없게(받아쓰기와 같다).
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if ('serviceWorker' in navigator && (!LOCAL || new URLSearchParams(location.search).has('sw'))) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
