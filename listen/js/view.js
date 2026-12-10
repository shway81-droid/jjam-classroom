/* —— 화면 그리기 (DOM) ——
   app.js 가 흐름을 잇고, 여기서는 받은 값을 그대로 그리기만 한다(상태를 들고 있지 않다).
   글자는 모두 textContent 로 넣는다 — 이름은 아이가 쓴 글이다. */

import { STAGES, MAX_LIVES, BOARD_SIZE } from './stages.js';

const HEART = 'M12 21s-7.5-4.6-9.6-9.4C.9 8.2 3 4.5 6.6 4.5c2.2 0 3.6 1.2 5.4 3.2 1.8-2 3.2-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.1C19.5 16.4 12 21 12 21z';
const SVGNS = 'http://www.w3.org/2000/svg';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

/** 'YYYY-MM-DD…' → '12월 10일'(그 기기의 날짜로). */
export function shortDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 목숨 하트. breaking 이면 방금 잃은 하트가 깨지는 연출. */
export function renderHearts(box, lives, breaking = false) {
  box.replaceChildren();
  for (let i = 0; i < MAX_LIVES; i++) {
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', HEART);
    svg.append(p);
    if (i >= lives) svg.classList.add('is-lost');
    if (breaking && i === lives) svg.classList.add('is-breaking');
    box.append(svg);
  }
  box.setAttribute('aria-label', `목숨 ${lives}개`);
}

/** 15칸 단계 막대 — cleared 칸이 차고, now 칸이 반짝인다. fill 이면 방금 찬 칸이 튀어 오른다. */
export function renderStageBar(ol, cleared, now, fill = false) {
  if (ol.children.length !== STAGES) {
    ol.replaceChildren();
    for (let i = 0; i < STAGES; i++) ol.append(el('li'));
  }
  [...ol.children].forEach((li, i) => {
    li.classList.toggle('is-done', i < cleared);
    li.classList.toggle('is-now', now !== null && i === now - 1 && i >= cleared);
    li.classList.toggle('is-fill', fill && i === cleared - 1);
  });
}

/** 순위표 10줄 — 빈 줄도 자리를 보여 준다. highlight 는 방금 오른 줄의 번호(0부터). */
export function renderBoard(ol, best, board, highlight = -1) {
  ol.replaceChildren();
  for (let i = 0; i < BOARD_SIZE; i++) {
    const e = board[i];
    const li = el('li', 'board-row');
    li.append(el('span', 'board-rank', String(i + 1)));
    if (!e) {
      li.classList.add('is-empty');
      li.append(el('span', 'board-name', '—'), el('span', 'board-stage'), el('span', 'board-date'));
    } else {
      const stage = el('span', 'board-stage', `${e.stage}단계`);
      if (e.stage === STAGES) stage.append(el('span', 'done-tag', '완주'));
      li.append(el('span', 'board-name', e.name), stage, el('span', 'board-date', shortDate(e.at)));
      if (i === 0) li.classList.add('is-first');
      if (i === highlight) li.classList.add('is-new');
    }
    ol.append(li);
  }
  best.textContent = board[0]
    ? `1등 ${board[0].name} · ${board[0].stage}단계 — 이 기록을 깨 보세요!`
    : '첫 기록의 주인공이 되어 보세요!';
}

/** 틀림 화면 — flags[i] 가 true 인 글자만 .diff 로 감싼다(이어진 글자는 한 덩어리로). */
export function renderDiff(p, text, flags) {
  p.replaceChildren();
  const chars = [...String(text ?? '')];
  let i = 0;
  while (i < chars.length) {
    const on = !!flags[i];
    let j = i;
    while (j < chars.length && !!flags[j] === on) j++;
    const piece = chars.slice(i, j).join('');
    p.append(on ? el('span', 'diff', piece) : document.createTextNode(piece));
    i = j;
  }
  p.classList.toggle('is-long', chars.length > 26);
}

const CONFETTI = ['#B5179E', '#E8A317', '#2B7BB9', '#2B8A3E', '#E03151', '#6145B5'];

/** 신기록 색종이. */
export function confetti(box, n = 70) {
  box.replaceChildren();
  for (let i = 0; i < n; i++) {
    const c = el('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = CONFETTI[i % CONFETTI.length];
    c.style.setProperty('--t', `${2.2 + Math.random() * 1.8}s`);
    c.style.setProperty('--d', `${Math.random() * 1.2}s`);
    c.style.setProperty('--y', `${Math.random() * 22}%`); // 움직임 줄이기 설정일 때 놓일 자리(제목 둘레 — 자판을 덮지 않게)
    c.style.setProperty('--r', `${(Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 540)}deg`);
    box.append(c);
  }
}
