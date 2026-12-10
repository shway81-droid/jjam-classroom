/* —— 선생님 메뉴·전체화면 (DOM) ——
   순위표 제목을 TEACHER_HOLD_MS 동안 누르고 있으면 선생님 메뉴가 열린다 — 아이들이 칠판 앞에 서 있으므로
   실수로 열지 않게 길게 눌러야 한다(누르는 동안 제목 뒤가 차오른다). 비밀번호는 두지 않는다(설계 4.1).
   메뉴에서는 기록을 하나씩 지우거나(놀리는 이름), 확인 창을 거쳐 순위표를 비운다. */

import { TEACHER_HOLD_MS } from './stages.js';
import { removeAt } from './board.js';
import { store } from './store.js';

const $ = (id) => document.getElementById(id);

export function openModal(d) {
  if (d.open) return;
  if (typeof d.showModal === 'function') d.showModal();
  else d.setAttribute('open', '');
}

/**
 * @param {{isHome: () => boolean, onChange: () => void, onOpen: () => void}} opts
 *   onChange — 순위표가 바뀌었다(첫 화면을 다시 그린다). onOpen — 대화상자가 열렸다(자판을 잠근다).
 */
export function bindTeacher({ isHome, onChange, onOpen }) {
  const title = $('board-title');
  let hold = null;
  title.style.setProperty('--hold', `${TEACHER_HOLD_MS}ms`);
  const cancel = () => {
    clearTimeout(hold);
    hold = null;
    title.classList.remove('is-holding');
  };
  const open = (id) => { openModal($(id)); onOpen(); };

  function render() {
    const ol = $('teacher-list');
    ol.replaceChildren();
    const board = store.board();
    if (!board.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = '순위표가 비어 있어요.';
      ol.append(li);
    }
    board.forEach((e, i) => {
      const li = document.createElement('li');
      const cells = [String(i + 1), e.name, `${e.stage}단계`].map((t) => {
        const s = document.createElement('span');
        s.textContent = t;
        return s;
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-ghost btn-sm';
      del.textContent = '지우기';
      del.setAttribute('aria-label', `${i + 1}등 ${e.name} 기록 지우기`);
      del.addEventListener('click', () => {
        store.setBoard(removeAt(store.board(), i));
        render();
        onChange();
      });
      li.append(...cells, del);
      ol.append(li);
    });
    $('btn-clear-board').disabled = !board.length;
  }

  title.addEventListener('pointerdown', (e) => {
    if (!isHome()) return;
    e.preventDefault();
    cancel();
    title.classList.add('is-holding');
    hold = setTimeout(() => {
      cancel();
      if (!isHome()) return; // 누르는 사이 판이 시작됐다
      render();
      open('teacher');
    }, TEACHER_HOLD_MS);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) title.addEventListener(ev, cancel);
  title.addEventListener('contextmenu', (e) => e.preventDefault());

  // 확인 창은 단추의 click 으로 받는다 — dialog 의 close 이벤트를 믿지 않는다(이벤트가 오지 않는 브라우저를 보았다).
  $('btn-clear-board').addEventListener('click', () => open('confirm'));
  $('btn-confirm-no').addEventListener('click', () => $('confirm').close());
  $('btn-confirm-yes').addEventListener('click', () => {
    $('confirm').close();
    store.setBoard([]);
    render();
    onChange();
  });
}

/* 전체화면 — 받아쓰기와 같은 동작. API 가 없는 브라우저(아이폰 사파리 등)에서는 버튼을 숨긴다. */
export function bindFullscreen(btn) {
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
