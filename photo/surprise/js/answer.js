/* 선생님 정답 창 (answer.html).
   맨 위 칸은 "지금 칠판 문제의 정답" — 칠판 창이 BroadcastChannel 로 알려 주는 id 를
   photos.json 에서 찾아 띄우고, 지금 공개 단계(step/total)도 보여 준다. 아래는 전체 명단(주제 필터·CSV·인쇄).
   사진·photos.json 은 짬짬이 사진 폴더(한 칸 위, ../)에 있고, 번호(No.)는 칠판과 같은 규칙(roster.numberItems)이다. */
import { TOPICS, LEVEL_LABEL, LIVE_CHANNEL, REVEAL_TOPICS } from './topics.js';
import { TOTAL_STEPS } from './reveal.js';
import { numberItems } from '../../js/roster.js';
import { creditLine } from '../../js/credit.js';
import { playableItems } from './data.js';

const PHOTO_BASE = '../';
const STAGE_LABEL = { question: '공개 중', answer: '정답 공개' };
const ANSWER_LONG = 8;
const HINT_SEP = ' · ';

const $ = (id) => document.getElementById(id);
const state = { items: [], byId: new Map(), numbers: new Map(), topic: 'all', liveId: null };

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

/** 포장지(과자·아이스크림)는 이름을 가린 사진이 문제이므로, 이 창에서는 원본을 보여 준다. */
function photoFile(it) {
  return it.reveal && REVEAL_TOPICS.includes(it.topic) ? it.reveal.file : it.photo.file;
}

/** 힌트 '초성 · 설명' 에서 설명만. */
function hintText(it) {
  const at = it.hint.indexOf(HINT_SEP);
  return at >= 0 ? it.hint.slice(at + HINT_SEP.length) : it.hint;
}

const also = (it) => (it.also || []).filter(Boolean);

/* —— 실시간 칸 —— */

function renderLive(msg) {
  const box = $('live');
  const it = msg && msg.kind === 'item' ? state.byId.get(msg.id) : null;
  state.liveId = it ? it.id : null;
  for (const row of document.querySelectorAll('#roster-body tr.is-live')) row.classList.remove('is-live');
  const photo = $('live-photo');
  const answer = $('live-answer');
  const step = $('live-step');
  if (!it) {
    box.dataset.state = 'idle';
    answer.textContent = '문제를 기다리는 중';
    delete answer.dataset.len;
    $('live-also').textContent = '';
    step.textContent = '';
    $('live-meta').textContent = '칠판 창에서 놀이를 시작하면 여기에 정답이 떠요.';
    photo.hidden = true;
    photo.removeAttribute('src');
    return;
  }
  box.dataset.state = 'item';
  photo.src = PHOTO_BASE + photoFile(it);
  photo.alt = it.answer;
  photo.hidden = false;
  answer.textContent = it.answer;
  answer.dataset.len = [...it.answer].length > ANSWER_LONG ? 'long' : 'short';
  const al = also(it);
  $('live-also').textContent = al.length ? `이것도 정답: ${al.join(HINT_SEP)}` : '';
  // 공개 단계 — 칠판이 얼마나 공개했는지. 정답 공개 뒤엔 그렇게 적는다.
  step.textContent = msg.stage === 'answer' ? '정답 공개됨' : `공개 ${msg.step ?? 0} / ${TOTAL_STEPS}`;
  const no = msg.no || state.numbers.get(it.id);
  $('live-meta').textContent = [
    it.topic, no ? `No.${no}` : null, STAGE_LABEL[msg.stage] ? `칠판: ${STAGE_LABEL[msg.stage]}` : null,
  ].filter(Boolean).join(HINT_SEP);
  const row = document.querySelector(`#roster-body tr[data-id="${it.id}"]`);
  if (row) row.classList.add('is-live');
}

function listenLive() {
  if (typeof BroadcastChannel !== 'function') {
    $('live-meta').textContent = '이 브라우저에서는 실시간 정답이 뜨지 않아요. 크롬이나 엣지에서 열어 주세요. 아래 명단을 인쇄해 써도 돼요.';
    return;
  }
  const ch = new BroadcastChannel(LIVE_CHANNEL);
  ch.onmessage = (e) => { if (e.data && e.data.kind !== 'hello') renderLive(e.data); };
  // 문제 도중에 이 창을 열었을 수 있다 — 지금 무엇이 나와 있는지 물어본다.
  ch.postMessage({ kind: 'hello' });
}

/* —— 명단 —— */

function shown() {
  return state.topic === 'all' ? state.items : state.items.filter((it) => it.topic === state.topic);
}

function renderFilter() {
  const nav = $('answer-filter');
  nav.textContent = '';
  const make = (key, label, n) => {
    const b = el('button', 'option-btn', `${label} ${n}`);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(state.topic === key));
    b.addEventListener('click', () => {
      state.topic = key;
      renderFilter();
      renderList();
    });
    nav.append(b);
  };
  make('all', '전체', state.items.length);
  for (const t of TOPICS) make(t.label, t.label, state.items.filter((it) => it.topic === t.label).length);
}

function renderList() {
  const body = $('roster-body');
  body.textContent = '';
  for (const it of shown()) {
    const tr = el('tr');
    tr.dataset.id = it.id;
    if (it.id === state.liveId) tr.classList.add('is-live');
    tr.append(el('td', 'col-no', `No.${state.numbers.get(it.id)}`));
    const tdPhoto = el('td', 'col-photo');
    const img = el('img');
    img.src = PHOTO_BASE + photoFile(it);
    img.alt = it.answer;
    img.loading = 'lazy';
    img.decoding = 'async';
    tdPhoto.append(img);
    tr.append(tdPhoto);
    tr.append(el('td', 'col-name', it.answer));
    tr.append(el('td', 'col-also', also(it).join(HINT_SEP)));
    tr.append(el('td', 'col-hint', hintText(it)));
    tr.append(el('td', 'col-level', LEVEL_LABEL[it.level] || it.level));
    body.append(tr);
  }
}

/** 엑셀이 한글을 깨뜨리지 않도록 BOM 을 붙인 CSV. 지금 고른 주제만 담는다. */
function downloadCsv() {
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['No.', '주제', '정답', '이것도 정답', '힌트', '난이도', '사진 출처']];
  for (const it of shown()) {
    rows.push([
      state.numbers.get(it.id), it.topic, it.answer, also(it).join(' / '), hintText(it),
      LEVEL_LABEL[it.level] || it.level, creditLine(it.photo),
    ]);
  }
  const csv = '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = el('a');
  a.href = url;
  // 영문 이름 — 한글 이름은 브라우저에 따라 확장자 없이 저장될 수 있다.
  a.download = 'jjam-surprise-list.csv';
  document.body.append(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
}

/* 인쇄 — 사진은 lazy 라 그대로 인쇄하면 아래쪽이 빈칸이다. 전부 불러온 뒤(최대 8초) 인쇄한다. */
async function printRoster() {
  const imgs = [...document.querySelectorAll('#roster-body img')];
  for (const img of imgs) img.loading = 'eager';
  const loaded = Promise.all(imgs.map((img) => (img.complete ? null : img.decode().catch(() => null))));
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 8000))]);
  window.print();
}

async function boot() {
  $('btn-print').addEventListener('click', printRoster);
  $('btn-csv').addEventListener('click', downloadCsv);
  renderLive(null);
  try {
    const res = await fetch(`${PHOTO_BASE}data/photos.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // 칠판(app.js 의 loadItems)과 같은 목록이어야 번호(No.)가 맞는다 — 과자·아이스크림을 뺀다.
    state.items = playableItems(Array.isArray(data.items) ? data.items : []);
    if (state.items.length === 0) throw new Error('빈 데이터');
  } catch {
    $('answer-sub').textContent = '명단을 불러오지 못했어요. 인터넷 연결을 확인하고 새로 고쳐 주세요.';
    $('live-meta').textContent = '문제를 불러오지 못해 정답을 띄울 수 없어요. 새로 고쳐 주세요.';
    return;
  }
  for (const it of state.items) state.byId.set(it.id, it);
  state.numbers = numberItems(state.items);
  $('answer-sub').textContent = `모두 ${state.items.length}장 · 주제 ${TOPICS.length}개 — 번호(No.)는 칠판 위쪽 띠의 번호와 같아요.`;
  $('btn-csv').disabled = false;
  $('btn-print').disabled = false;
  renderFilter();
  renderList();
  listenLive();
}

boot();
