/* 짬짬이 글쓰기 — 화면 전환과 이벤트 묶기 (DOM 은 여기와 claw.js 의 그리기 쪽에서만 만진다)

   빠른 길: 처음 → [1분 맛보기] → 쓰기(목표 1분) → 지켜 낸 글
   흐름: 처음 → 뽑기 또는 주제 고르기 → 주제 카드 → 다 같이 쓰기(칠판) 또는 쓰기(사라지는 글) → 지켜 낸 글
   판정은 모두 순수 모듈이 한다 — flow.js(멈춤·흐려짐·사라짐), cut.js(지울 범위), count.js(쓰는 중·글자 수),
   prompts.js(주제 고르기), claw.js(뽑기 장면). 여기서는 그 결과를 화면에 옮길 뿐이다.

   쓰는 칸 안에서는 모든 키가 글쓰기다 — 단축키를 하나도 걸지 않는다. */

import * as flow from './flow.js';
import { cutRange, pages } from './cut.js';
import { chars, classify } from './count.js';
import * as prompts from './prompts.js';
import * as claw from './claw.js';
import * as store from './store.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id);
const now = () => performance.now();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let storage = null;
try { storage = window.localStorage; } catch (e) { storage = null; }
const st = store.open(storage);

let data = null;
let settings = null;
let screen = 'home';
let current = null;        // 지금 주제
let cameFrom = 'claw';     // 주제 카드에 어디로 왔는가 — 'claw'(뽑기) · 'list'(주제 고르기)
let listDrawer = null;     // 주제 고르기에서 펼친 서랍

const SCREENS = ['home', 'claw', 'list', 'card', 'class', 'write', 'done', 'mine'];
const GRADE_NAME = { low: '1·2학년', mid: '3·4학년', high: '5·6학년' };
const CUT_SAY = {
  word: '멈추면 마지막 낱말이 흐려지다 사라져요.',
  sentence: '멈추면 마지막 문장이 흐려지다 사라져요.',
  all: '멈추면 글이 모두 흐려지다 사라져요.',
};

function show(name) {
  screen = name;
  for (const id of SCREENS) $(id).hidden = id !== name;
  document.body.dataset.screen = name;
  $('exit-btn').hidden = name === 'home';
  fitKeyboard();
}

const drawerOf = (id) => prompts.drawerOf(data, id) || { id, name: id, color: '#999999', tip: null };

function setTag(el, p) {
  const d = drawerOf(p.drawer);
  el.style.setProperty('--dot', d.color);
  el.textContent = `${d.name} · ${p.no}`;
}

/* ------------------------------------------------------------------ 알림·묻기 */

let toastTimer = 0;
function toast(msg, ms = 1800) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}

let askDone = null;
function ask(msg, yes = '네', no = '아니요') {
  return new Promise((resolve) => {
    $('ask-msg').textContent = msg;
    $('ask-yes').textContent = yes;
    $('ask-no').textContent = no;
    $('ask').hidden = false;
    $('ask-no').focus();
    askDone = (v) => { $('ask').hidden = true; askDone = null; resolve(v); };
  });
}
$('ask-yes').addEventListener('click', () => askDone && askDone(true));
$('ask-no').addEventListener('click', () => askDone && askDone(false));

/* ------------------------------------------------------------------ 1. 처음 */

function chip(label, pressed, onTap, cls = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `chip ${cls}`.trim();
  b.setAttribute('aria-pressed', String(pressed));
  b.innerHTML = label;
  b.addEventListener('click', onTap);
  return b;
}

function row(label, items) {
  const r = document.createElement('div');
  r.className = 'opt';
  const l = document.createElement('span');
  l.className = 'opt-label';
  l.textContent = label;
  const box = document.createElement('div');
  box.className = 'opt-items';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  for (const it of items) box.appendChild(it);
  r.append(l, box);
  return r;
}

function gap() { const s = document.createElement('span'); s.className = 'opt-gap'; return s; }

function saveSettings(patch) {
  settings = { ...settings, ...patch };
  st.saveSettings(settings);
  renderHome();
}

function renderHome() {
  const opts = $('opts');
  opts.textContent = '';
  const one = (key, list) => list.map(([v, name]) => chip(esc(name), settings[key] === v, () => saveSettings({ [key]: v })));
  opts.appendChild(row('학년', one('grade', [['low', '1·2학년'], ['mid', '3·4학년'], ['high', '5·6학년']])));
  opts.appendChild(row('주제 서랍', data.drawers.map((d) => {
    const on = settings.drawers.includes(d.id);
    const b = chip(`<span class="dot"></span>${esc(d.name)}`, on, () => {
      const next = on ? settings.drawers.filter((x) => x !== d.id) : data.drawers.map((x) => x.id).filter((x) => x === d.id || settings.drawers.includes(x));
      if (!next.length) { toast('서랍은 하나 이상 켜 두어야 해요'); return; }   // 마지막 하나는 끌 수 없다
      saveSettings({ drawers: next });
    }, 'drawer');
    b.style.setProperty('--dot', d.color);
    return b;
  })));
  const goal = (kind, value, name) => chip(name, settings.goal.kind === kind && settings.goal.value === value, () => saveSettings({ goal: { kind, value } }));
  opts.appendChild(row('목표', [
    ...store.GOALS.time.map((v) => goal('time', v, `${v}분`)), gap(),
    ...store.GOALS.chars.map((v) => goal('chars', v, `${v}자`)),
  ]));
  opts.appendChild(row('멈춰도 되는 시간', [
    ...one('level', [['sprout', '새싹 8초'], ['normal', '보통 5초'], ['challenge', '도전 3초']]), gap(),
    chip('편하게 쓰기 (사라짐 끄기)', settings.gentle, () => saveSettings({ gentle: !settings.gentle })),
  ]));
  opts.appendChild(row('사라지는 양', one('cut', [['word', '낱말 하나'], ['sentence', '마지막 문장'], ['all', '모두']])));
  $('sound-btn').setAttribute('aria-pressed', String(settings.sound));
  $('sound-btn').textContent = settings.sound ? '소리 켬' : '소리 끔';
  sound.setOn(settings.sound);
}

function goHome() {
  stopClaw();
  stopClass();
  stopWrite();
  closeBig();
  renderHome();
  show('home');
}

async function exit() {
  if (!data) return;   // 아직 주제를 불러오는 중이다
  if (screen === 'write' && pad.value.trim() && !(fl && fl.phase === 'SAFE' && saved)) {
    const msg = fl && fl.phase === 'SAFE' ? '지킨 글을 서랍에 넣지 않고 나갈까요?' : '쓰던 글이 사라져요. 그만할까요?';
    if (!(await ask(msg, '나가기', '계속 쓰기'))) { pad.focus(); return; }
  }
  goHome();
}

$('brand').addEventListener('click', (e) => { e.preventDefault(); exit(); });
$('exit-btn').addEventListener('click', exit);
$('sound-btn').addEventListener('click', () => { sound.unlock(); saveSettings({ sound: !settings.sound }); });
$('go-taste').addEventListener('click', () => { sound.unlock(); enterTaste(); });
$('go-claw').addEventListener('click', () => { sound.unlock(); enterClaw(); });
$('go-list').addEventListener('click', () => { sound.unlock(); $('no-input').value = ''; noSay(); showList(); });
$('open-mine').addEventListener('click', () => showMine());

/* 번호 칸 — 주제 고르기 화면 위쪽. 잘못 넣으면 '번호로 찾기' 자리에 알려 준다(화상 키보드에 가리지 않게 칸 옆에). */
function noSay(msg = '') {
  $('no-msg').textContent = msg || '번호로 찾기';
  $('no-msg').classList.toggle('bad', !!msg);
}

$('no-input').addEventListener('input', () => {
  $('no-input').value = $('no-input').value.replace(/\D/g, '').slice(0, 3);
  noSay();
});
$('no-form').addEventListener('submit', (e) => {
  e.preventDefault();
  sound.unlock();
  const v = $('no-input').value.trim();
  if (!v) { noSay('번호를 넣어요'); $('no-input').focus(); return; }
  const p = prompts.byNo(data, v);
  if (!p) { noSay('그런 번호가 없어요'); $('no-input').select(); return; }
  st.saveRecent(prompts.remember(st.recent(), p.no));
  $('no-input').value = '';
  current = p;
  enterWrite(p);
});

/* ------------------------------------------------------------------ 2. 뽑기 */

let machine = null;
let capsules = [];
let seed = 1;
let clawX = claw.HOME_X;
let aimed = null;       // ← → 로 고른 캡슐 (없으면 무작위)
let clawRaf = 0;
let drawing = false;

function enterClaw() {
  stopClaw();
  seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  capsules = claw.layout(seed, settings.drawers);
  machine = claw.mount($('claw-svg'), capsules, (id) => drawerOf(id).color);
  clawX = claw.HOME_X;
  aimed = null;
  drawing = false;
  $('claw-grade').textContent = GRADE_NAME[settings.grade];
  $('aim-say').textContent = '집게를 옮겨 색을 골라도 돼요';
  const legend = $('legend');
  legend.textContent = '';
  for (const d of data.drawers.filter((x) => settings.drawers.includes(x.id))) {
    const li = document.createElement('li');
    li.style.setProperty('--dot', d.color);
    li.textContent = d.name;
    legend.appendChild(li);
  }
  setClawButtons(false);
  show('claw');
  $('draw-btn').focus();
}

function setClawButtons(busy) {
  $('draw-btn').disabled = busy;
  $('aim-left').disabled = busy;
  $('aim-right').disabled = busy;
}

function stopClaw() {
  cancelAnimationFrame(clawRaf);
  drawing = false;
}

function aim(dir) {
  if (drawing || !machine) return;
  const i = claw.COLS.indexOf(clawX);
  const next = Math.max(0, Math.min(claw.COLS.length - 1, (i < 0 ? 3 : i) + dir));
  clawX = claw.COLS[next];
  aimed = claw.under(capsules, clawX);
  machine.aim(clawX, aimed);
  $('aim-say').textContent = aimed ? `${drawerOf(aimed.drawer).name} 서랍에서 뽑아요` : '집게를 옮겨 색을 골라도 돼요';
}

function draw() {
  if (drawing || !machine) return;
  sound.unlock();
  const month = new Date().getMonth() + 1;
  const recent = st.recent();
  // 어느 주제가 나올지 먼저 정한다. 장면은 그 색 캡슐을 집으러 가는 연출이다.
  let p = prompts.pick(data, { grade: settings.grade, drawers: aimed ? [aimed.drawer] : settings.drawers, recent, month });
  if (!p) p = prompts.pick(data, { drawers: aimed ? [aimed.drawer] : settings.drawers, recent, month });
  if (!p) { toast('이 서랍에는 아직 주제가 없어요'); return; }
  const pl = claw.plan(seed, capsules, {
    drawer: p.drawer,
    capsuleId: aimed && aimed.drawer === p.drawer ? aimed.id : null,
    fromX: clawX,
    reduced: reduced(),
  });
  if (!pl) { showCard(p, 'claw'); return; }
  st.saveRecent(prompts.remember(recent, p.no));
  drawing = true;
  setClawButtons(true);
  $('aim-say').textContent = '두근두근…';
  const t0 = now();
  let last = '';
  const frame = () => {
    const pose = claw.pose(pl, now() - t0);
    machine.draw(pl, pose);
    if (pose.step !== last) {
      last = pose.step;
      const s = pl.steps.find((x) => x.name === last);
      if (last === 'move' || last === 'down' || last === 'up' || last === 'carry') sound.play.motor(s.ms / 1000);
      else if (last === 'grab') sound.play.grab();
      else if (last === 'drop') sound.play.drop();
      else if (last === 'open' || last === 'pop') sound.play.open();
    }
    if (pose.done) {
      clawRaf = setTimeout(() => { if (drawing) { drawing = false; showCard(p, 'claw'); } }, 450);
      return;
    }
    clawRaf = requestAnimationFrame(frame);
  };
  clawRaf = requestAnimationFrame(frame);
}

$('draw-btn').addEventListener('click', draw);
$('aim-left').addEventListener('click', () => aim(-1));
$('aim-right').addEventListener('click', () => aim(1));

/* ------------------------------------------------------------------ 주제 고르기 */

/* 서랍 하나씩 펼친다 — 한 칸이 8개라 1280×720 에서 스크롤 없이 들어간다.
   처음 화면에서 꺼 둔 서랍도 보여 준다(끄기는 뽑기에만 쓰는 설정이다). 학년은 처음 화면의 학년과 같은 값이다. */
function showList() {
  if (!listDrawer) listDrawer = data.drawers[0].id;
  // 다시 그리면 누른 단추가 사라지므로 키보드로 고르던 자리를 되돌려 준다.
  const redraw = (box, i) => { showList(); $(box).children[i].focus(); };
  $('list-grades').replaceChildren(...Object.entries(GRADE_NAME).map(([g, name], i) => chip(esc(name), settings.grade === g, () => {
    saveSettings({ grade: g });
    redraw('list-grades', i);
  })));
  $('list-drawers').replaceChildren(...data.drawers.map((d, i) => {
    const b = chip(`<span class="dot"></span>${esc(d.name)}`, d.id === listDrawer, () => { listDrawer = d.id; redraw('list-drawers', i); });
    b.style.setProperty('--dot', d.color);
    return b;
  }));
  $('topics').replaceChildren(...prompts.list(data, { grade: settings.grade, drawer: listDrawer }).map((p) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'topic-btn';
    b.style.setProperty('--dot', drawerOf(p.drawer).color);
    b.innerHTML = `<b>${esc(p.no)}</b><span>${esc(p.text)}</span>`;
    b.addEventListener('click', () => {
      st.saveRecent(prompts.remember(st.recent(), p.no));
      showCard(p, 'list');
    });
    li.appendChild(b);
    return li;
  }));
  show('list');
  $('topics').scrollTop = 0;
}

/* ------------------------------------------------------------------ 3. 주제 카드 */

const classMinutes = () => (settings.goal.kind === 'time' ? settings.goal.value : 5);

function extraHtml(p) {
  if (p.starter) return `<b>첫 문장</b>${esc(p.starter)}`;
  if (p.words) return `<b>꼭 넣을 낱말</b>${p.words.map((w) => `<span class="word">${esc(w)}</span>`).join('')}`;
  const tip = drawerOf(p.drawer).tip;
  return tip ? esc(tip) : '';
}

function showCard(p, from) {
  stopClaw();
  clearTimeout(clawRaf);
  current = p;
  cameFrom = from;
  setTag($('card-tag'), p);
  $('card-tag').textContent = drawerOf(p.drawer).name;
  $('card-no').textContent = p.no;
  $('card-text').textContent = p.text;
  $('card-asks').innerHTML = p.ask.map((q) => `<li>${esc(q)}</li>`).join('');
  const extra = extraHtml(p);
  $('card-extra').innerHTML = extra;
  $('card-extra').hidden = !extra;
  // 뽑기로 왔으면 칠판(다 같이 쓰기)이 으뜸 단추다. 골라서 왔으면 혼자 쓰는 길이라 다 같이 쓰기를 아예 숨긴다(2026-12-23 사용자 결정).
  // Enter 도 으뜸 단추를 따른다.
  const alone = from === 'list';
  const enter = ' <kbd>Enter</kbd>';
  $('class-btn').hidden = alone;
  $('class-btn').innerHTML = `다 같이 쓰기 (${classMinutes()}분)${enter}`;
  $('write-btn').innerHTML = `이 화면에서 쓰기${alone ? enter : ''}`;
  $('write-btn').classList.toggle('ghost', !alone);
  $('redraw-btn').innerHTML = `${alone ? '다른 주제 고르기' : '다시 뽑기'} <kbd>R</kbd>`;
  show('card');
  $(alone ? 'write-btn' : 'class-btn').focus();
}

$('class-btn').addEventListener('click', () => { sound.unlock(); enterClass(current); });
$('write-btn').addEventListener('click', () => { sound.unlock(); enterWrite(current); });
const another = () => (cameFrom === 'list' ? showList() : enterClaw());
$('redraw-btn').addEventListener('click', another);

/* ------------------------------------------------------------------ 4. 다 같이 쓰기 */

const CHEERS = [
  '멈추지 말고 한 줄 더!',
  '틀려도 괜찮아요. 계속 써요!',
  '생각나는 대로 적어 봐요.',
  '고치는 건 나중에, 지금은 쓰기!',
  '방금 쓴 문장 뒤에 무슨 일이 생겼나요?',
  '누가, 언제, 어디서를 넣어 볼까요?',
  '연필을 멈추지 않는 것이 오늘의 목표!',
  '한 문장만 더 써 볼까요?',
  '그때 어떤 마음이었는지도 적어요.',
  '잘하고 있어요. 조금만 더!',
];
const CHEER_EVERY = 30000;
const CHEER_SHOW = 3000;     // 8~9m 뒤에서 한 줄을 읽을 만큼

let cls = null;   // { total, left, at, paused, timer, nextCheer, cheerNo, warned60, warned10 }

function clockText(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function enterClass(p) {
  stopClass();
  const total = classMinutes() * 60000;
  cls = { total, left: total, at: now(), paused: false, nextCheer: total - CHEER_EVERY, cheerNo: Math.floor(Math.random() * CHEERS.length), warned60: total <= 60000, warned10: false, cheerOff: 0 };
  setTag($('class-tag'), p);
  $('class-text').textContent = p.text;
  $('class-run').hidden = false;
  $('class-end').hidden = true;
  $('class-pause').hidden = false;
  $('class-stop').hidden = false;
  $('class-next').hidden = true;
  $('class-pause').innerHTML = '멈춤 <kbd>P</kbd>';
  $('class-cheer').classList.remove('on');
  $('class-cheer').textContent = '공책을 펴고, 연필을 들고, 시작!';
  $('class-cheer').classList.add('on');
  cls.cheerOff = now() + CHEER_SHOW;
  show('class');
  tickClass();
  cls.timer = setInterval(tickClass, 200);
}

function tickClass() {
  if (!cls) return;
  const t = now();
  if (!cls.paused) { cls.left -= t - cls.at; }
  cls.at = t;
  const left = Math.max(0, cls.left);
  const clock = $('class-clock');
  clock.textContent = clockText(left);
  clock.classList.toggle('soon', left <= 10000);
  clock.classList.toggle('paused', cls.paused);
  $('class-bar').style.width = `${(left / cls.total) * 100}%`;
  if (cls.cheerOff && t >= cls.cheerOff) { $('class-cheer').classList.remove('on'); cls.cheerOff = 0; }
  if (!cls.paused && left <= cls.nextCheer && left > 12000) {
    cls.nextCheer -= CHEER_EVERY;
    cls.cheerNo = (cls.cheerNo + 1) % CHEERS.length;
    $('class-cheer').textContent = CHEERS[cls.cheerNo];
    $('class-cheer').classList.add('on');
    cls.cheerOff = t + CHEER_SHOW;
  }
  if (!cls.warned60 && left <= 60000) { cls.warned60 = true; sound.play.soon(); $('class-cheer').textContent = '1분 남았어요. 마무리 문장을 써요.'; $('class-cheer').classList.add('on'); cls.cheerOff = t + CHEER_SHOW; }
  if (!cls.warned10 && left <= 10000) { cls.warned10 = true; sound.play.soon(); }
  if (left <= 0) endClass();
}

function endClass() {
  if (!cls) return;
  clearInterval(cls.timer);
  cls = null;
  sound.play.bell();
  $('class-run').hidden = true;
  $('class-end').hidden = false;
  $('class-pause').hidden = true;
  $('class-stop').hidden = true;
  $('class-next').hidden = false;
  $('class-next').focus();
}

function stopClass() {
  if (cls) clearInterval(cls.timer);
  cls = null;
}

function toggleClassPause() {
  if (!cls) return;
  cls.paused = !cls.paused;
  cls.at = now();
  $('class-pause').innerHTML = cls.paused ? '다시 시작 <kbd>P</kbd>' : '멈춤 <kbd>P</kbd>';
  tickClass();
}

$('class-pause').addEventListener('click', toggleClassPause);
$('class-stop').addEventListener('click', async () => {
  if (await ask('쓰기 시간을 끝낼까요?', '끝내기', '계속')) { stopClass(); showCard(current, cameFrom); }
});
$('class-next').addEventListener('click', enterClaw);

/* ------------------------------------------------------------------ 5. 쓰기 */

const pad = $('pad');
const mirror = $('mirror');
let fl = null;          // flow 상태
let prev = '';          // 바로 앞 글 (classify 가 견준다)
let composing = false;
let writeRaf = 0;
let lost = 0;           // 실제로 사라진 횟수
let saved = false;      // 서랍에 넣었는가
let goalNow = null;     // 이번 글의 목표 — 보통은 설정값, 1분 맛보기면 TASTE_GOAL
const TASTE_GOAL = { kind: 'time', value: 1 };
const tasting = () => goalNow === TASTE_GOAL;
let lastTick = 0;
let painted = { text: null, from: -1 };

function goalText(t) {
  if (goalNow.kind === 'time') return `${clockText(Math.max(0, goalNow.value * 60000 - flow.elapsed(fl, t)))} 남음`;
  return `${Math.min(chars(pad.value), goalNow.value)}자 / ${goalNow.value}자`;
}

/* 1분 맛보기 — 처음 화면의 학년·서랍에서 주제를 하나 뽑아 바로 쓴다. 번호·카드·설정을 거치지 않는다. */
function enterTaste() {
  const month = new Date().getMonth() + 1;
  const recent = st.recent();
  const p = prompts.pick(data, { grade: settings.grade, drawers: settings.drawers, recent, month })
    || prompts.pick(data, { drawers: settings.drawers, recent, month });
  if (!p) { toast('이 서랍에는 아직 주제가 없어요'); return; }
  st.saveRecent(prompts.remember(recent, p.no));
  enterWrite(p, TASTE_GOAL);
}

function enterWrite(p, goal = settings.goal) {
  goalNow = goal;
  stopClass();
  stopWrite();
  current = p;
  fl = flow.create({ level: settings.level, gentle: settings.gentle });
  prev = '';
  composing = false;
  lost = 0;
  saved = false;
  pad.value = '';
  pad.readOnly = false;
  painted = { text: null, from: -1 };
  setTag($('write-tag'), p);
  $('write-text').textContent = p.text;
  const extra = extraHtml(p);
  $('write-extra').innerHTML = extra;
  $('write-extra').hidden = !extra;
  $('write-strip').classList.remove('safe');
  $('finish-btn').hidden = true;
  $('gauge').hidden = false;
  say(settings.gentle ? '편하게 쓰기 — 멈춰도 글이 사라지지 않아요.' : CUT_SAY[settings.cut], '');
  show('write');
  paint(null, 0);
  pad.focus();
  writeRaf = requestAnimationFrame(writeFrame);
}

function stopWrite() {
  cancelAnimationFrame(writeRaf);
  fl = null;
}

function say(msg, cls2) {
  const el = $('write-say');
  if (el.textContent !== msg) el.textContent = msg;
  el.className = `write-say ${cls2}`.trim();
}

/* 거울 층에 글을 그린다. range 가 있으면 그 부분만 흐리게 감싼다. 글이나 범위가 바뀔 때만 다시 만든다. */
function paint(range, f) {
  const text = pad.value;
  const from = range ? range[0] : -1;
  if (painted.text !== text || painted.from !== from) {
    painted = { text, from };
    // 끝의 줄바꿈까지 높이가 맞도록 폭 없는 글자를 하나 붙인다.
    mirror.innerHTML = from < 0
      ? `${esc(text)}​`
      : `${esc(text.slice(0, from))}<span class="fading">${esc(text.slice(from))}</span>​`;
  }
  mirror.style.setProperty('--f', String(f));
  mirror.scrollTop = pad.scrollTop;
}

const protect = () => (current && current.starter && pad.value.startsWith(current.starter) ? current.starter.length : 0);

function makeSafe() {
  flow.reachGoal(fl);
  sound.play.safe();
  $('write-strip').classList.add('safe');
  $('finish-btn').hidden = false;
  $('gauge').hidden = true;
  say(tasting() ? '1분을 채웠어요! 더 써도 되고, 여기서 마쳐도 돼요.' : '글을 지켰어요! 이제 천천히 고쳐도 돼요.', 'safe');
}

function writeFrame() {
  if (!fl || screen !== 'write') return;
  const t = now();
  const r = flow.step(fl, t);
  const n = chars(pad.value);
  const editor = $('editor');
  const gauge = $('gauge');

  if (r.phase !== 'SAFE') {
    const reached = goalNow.kind === 'time'
      ? n > 0 && flow.elapsed(fl, t) >= goalNow.value * 60000
      : n >= goalNow.value;
    if (reached) makeSafe();
  }

  if (fl.phase === 'SAFE') {
    editor.className = 'editor safe';
    paint(null, 0);
    $('write-goal').textContent = '지켰어요';
  } else {
    $('write-goal').textContent = goalText(t);
    const warn = r.gauge >= flow.WARN_AT;
    const fading = r.phase === 'FADING';
    editor.className = `editor${fading ? ' fade' : warn ? ' warn' : ''}`;
    gauge.className = `gauge${fading ? ' fade' : warn ? ' warn' : ''}`;
    $('gauge-fill').style.width = `${Math.round(r.gauge * 100)}%`;
    const range = fading ? cutRange(pad.value, settings.cut, { protectPrefix: protect() }) : null;
    if (r.cut && range) {
      // 끝까지 흐려졌다 — 그 부분을 지운다. 조합 중이던 글자가 남지 않게 칸에서 잠깐 손을 떼었다 다시 잡는다.
      pad.blur();
      pad.value = pad.value.slice(0, range[0]);
      prev = pad.value;
      composing = false;
      lost += 1;
      sound.play.gone();
      if (!pad.value.trim()) flow.reset(fl);
      pad.focus();
      pad.setSelectionRange(pad.value.length, pad.value.length);
      paint(null, 0);
      say(pad.value.trim() ? '사라졌어요. 괜찮아요, 다시 이어 써요!' : '다시 시작해요. 첫 글자를 치면 시계가 돌아요.', '');
    } else if (fading) {
      paint(range, r.fade);
      if (t - lastTick >= 500) { lastTick = t; sound.play.tick(); }
      say(fl.gentle ? '멈췄어요. 이어서 써 볼까요?' : '흐려지고 있어요! 한 글자라도 쓰면 살아나요.', 'fade');
    } else {
      paint(null, 0);
      if (r.phase === 'READY') { if (!$('write-say').textContent) say('첫 글자를 치면 시작해요.', ''); }
      else if (warn) say('계속 써요!', '');
      else say('좋아요, 그대로 계속!', '');
    }
  }
  $('write-count').textContent = `${n}자`;
  writeRaf = requestAnimationFrame(writeFrame);
}

function blockPaste(e) {
  e.preventDefault();
  toast('붙여 넣지 말고 직접 써요');
}
pad.addEventListener('paste', blockPaste);
pad.addEventListener('drop', blockPaste);
pad.addEventListener('beforeinput', (e) => {
  if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') blockPaste(e);
});
pad.addEventListener('compositionstart', () => { composing = true; });
pad.addEventListener('compositionend', () => { composing = false; });
pad.addEventListener('input', (e) => {
  if (!fl) return;
  const next = pad.value;
  const kind = classify(prev, next, e.inputType, e.isComposing || composing);
  if (kind === 'paste') { pad.value = prev; toast('붙여 넣지 말고 직접 써요'); return; }
  prev = next;
  flow.touch(fl, now(), kind);
  if (!next.trim()) flow.reset(fl);
  paint(null, 0);
});
pad.addEventListener('scroll', () => { mirror.scrollTop = pad.scrollTop; });

document.addEventListener('visibilitychange', () => {
  if (!fl) return;
  if (document.visibilityState === 'hidden') flow.pause(fl, now());
  else flow.resume(fl, now());
});
addEventListener('beforeunload', (e) => {
  if (screen === 'write' && pad.value.trim() && !saved) { e.preventDefault(); e.returnValue = ''; }
});

$('finish-btn').addEventListener('click', () => {
  if (!fl || fl.phase !== 'SAFE') return;
  const piece = {
    no: current.no,
    drawer: current.drawer,
    text: current.text,
    body: pad.value.trim(),
    chars: chars(pad.value),
    ms: Math.round(flow.elapsed(fl, now())),
    cuts: lost,
    at: Date.now(),
  };
  const kept = st.keep(piece);
  saved = true;
  stopWrite();
  showDone(piece, tasting());
  if (!kept) toast('이 기기에 저장하지 못했어요. [파일로 받기]로 남겨 두세요', 7000);
});

/* 화상 키보드가 올라오면 보이는 높이에 맞춰 쓰는 칸을 줄인다 — 쓰는 줄이 가려지지 않게. */
function fitKeyboard() {
  const vv = window.visualViewport;
  if (!vv || screen !== 'write') { document.body.style.height = ''; return; }
  const zoom = parseFloat(document.documentElement.style.zoom) || 1;
  const short = vv.height < window.innerHeight - 80;
  document.body.style.height = short ? `${Math.floor(vv.height / zoom)}px` : '';
  if (short) window.scrollTo(0, 0);
}
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', fitKeyboard);
  window.visualViewport.addEventListener('scroll', fitKeyboard);
}

/* ------------------------------------------------------------------ 6. 지켜 낸 글 */

let piece = null;

function minutes(ms) {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ''}`;
}

let again = false;   // 1분 맛보기로 막 쓴 글이면 [새 주제]가 한 번 더 맛보기로 이어진다

function showDone(p, taste = false) {
  piece = p;
  again = taste;
  $('new-btn').textContent = taste ? '1분 더 쓰기' : '새 주제';
  const d = drawerOf(p.drawer);
  $('done-tag').style.setProperty('--dot', d.color);
  $('done-tag').textContent = `${d.name} · ${p.no}`;
  $('done-text').textContent = p.text;
  $('done-body').textContent = p.body;
  $('done-stats').textContent = [`${p.chars}자`, minutes(p.ms), p.cuts ? `다시 쓴 곳 ${p.cuts}군데` : '한 번도 사라지지 않았어요'].join(' · ');
  show('done');
  $('done-body').scrollTop = 0;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove();
    return ok;
  }
}

$('copy-btn').addEventListener('click', async () => {
  toast((await copyText(piece.body)) ? '복사했어요' : '복사하지 못했어요');
});
$('file-btn').addEventListener('click', () => {
  const d = new Date(piece.at);
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const blob = new Blob([`${piece.text}\n\n${piece.body}\n`], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `글쓰기-${piece.no}-${ymd}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
$('big-btn').addEventListener('click', () => openBig(piece));
$('mine-btn').addEventListener('click', () => showMine());
$('new-btn').addEventListener('click', () => { if (again) { sound.unlock(); enterTaste(); } else goHome(); });

/* ------------------------------------------------------------------ 내 글 서랍 */

function showMine() {
  const list = $('mine-list');
  const items = st.drawer();
  list.textContent = '';
  if (!items.length) {
    const li = document.createElement('li');
    li.className = 'mine-empty';
    li.textContent = '아직 지켜 낸 글이 없어요.';
    list.appendChild(li);
  }
  for (const p of items) {
    const li = document.createElement('li');
    const d = new Date(p.at);
    const what = document.createElement('div');
    what.className = 'mine-what';
    what.innerHTML = `<b>${esc(p.no)} · ${esc(p.text)}</b><span>${esc(p.chars)}자 · ${d.getFullYear() === new Date().getFullYear() ? '' : `${d.getFullYear()}년 `}${d.getMonth() + 1}월 ${d.getDate()}일</span>`;
    const see = document.createElement('button');
    see.type = 'button';
    see.className = 'big-btn ghost';
    see.textContent = '보기';
    see.addEventListener('click', () => showDone(p));
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'big-btn ghost';
    del.textContent = '지우기';
    del.addEventListener('click', async () => {
      if (await ask('이 글을 지울까요? 되돌릴 수 없어요.', '지우기', '그대로 두기')) { st.drop(p.at); showMine(); }
    });
    li.append(what, see, del);
    list.appendChild(li);
  }
  $('mine-clear').hidden = !items.length;
  show('mine');
}

$('mine-clear').addEventListener('click', async () => {
  if (await ask('이 기기에 남은 글을 모두 지울까요? 되돌릴 수 없어요.', '모두 지우기', '그대로 두기')) { st.clearDrawer(); showMine(); }
});
$('mine-back').addEventListener('click', goHome);

/* ------------------------------------------------------------------ 크게 보기 (발표) */

let big = null;   // { list, i }

function openBig(p) {
  big = { list: pages(p.body), i: 0 };
  if (!big.list.length) big.list = [p.body];
  $('big-topic').textContent = `${p.no} · ${p.text}`;
  $('big').hidden = false;
  turnBig(0);
  $('big-next').focus();
}

function turnBig(d) {
  if (!big) return;
  big.i = Math.max(0, Math.min(big.list.length - 1, big.i + d));
  $('big-page').textContent = big.list[big.i];
  $('big-page').scrollTop = 0;
  $('big-count').textContent = `${big.i + 1} / ${big.list.length}`;
  $('big-prev').disabled = big.i === 0;
  $('big-next').disabled = big.i === big.list.length - 1;
}

function closeBig() {
  big = null;
  $('big').hidden = true;
}

$('big-prev').addEventListener('click', () => turnBig(-1));
$('big-next').addEventListener('click', () => turnBig(1));
$('big-close').addEventListener('click', closeBig);

/* ------------------------------------------------------------------ 키보드 */

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target && e.target.tagName;
  if (!$('ask').hidden) {
    if (e.key === 'Escape') { e.preventDefault(); askDone && askDone(false); }
    return;
  }
  if (tag === 'TEXTAREA' || tag === 'INPUT') return;      // 쓰는 칸 안에서는 모든 키가 글쓰기다
  const k = e.key;
  if (big) {
    if (k === 'ArrowRight' || k === ' ' || k === 'PageDown') { e.preventDefault(); turnBig(1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); turnBig(-1); }
    else if (k === 'Escape') { e.preventDefault(); closeBig(); }
    return;
  }
  if (k === 'Escape') { if (screen !== 'home') { e.preventDefault(); exit(); } return; }
  if (k === 'f' || k === 'F' || k === 'ㄹ') {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    return;
  }
  if (screen === 'claw') {
    if (k === ' ' || k === 'Enter') { e.preventDefault(); draw(); }
    else if (k === 'ArrowLeft') { e.preventDefault(); aim(-1); }
    else if (k === 'ArrowRight') { e.preventDefault(); aim(1); }
  } else if (screen === 'card') {
    if (k === 'r' || k === 'R' || k === 'ㄱ') { e.preventDefault(); another(); }
    else if (k === 'Enter' && tag !== 'BUTTON') { e.preventDefault(); $(cameFrom === 'list' ? 'write-btn' : 'class-btn').click(); }
  } else if (screen === 'class') {
    if (k === 'p' || k === 'P' || k === 'ㅔ') { e.preventDefault(); toggleClassPause(); }
  }
});

/* ------------------------------------------------------------------ 시작 */

async function start() {
  try {
    data = await prompts.load();
  } catch (e) {
    $('opts').innerHTML = '<p class="opts-wait">주제를 불러오지 못했어요. 인터넷을 확인하고 새로 고쳐 주세요.</p>';
    return;
  }
  settings = st.settings(data.drawers.map((d) => d.id));
  renderHome();
  $('opts').removeAttribute('aria-live');   // 설정을 누를 때마다 읽지 않게
  $('sound-btn').disabled = false;
  $('home').removeAttribute('inert');
  show('home');
}

start();
