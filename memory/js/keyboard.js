/* —— 화면 자판 (DOM) ——
   전자칠판마다 OS 화면 키보드가 제각각이고 문제 화면을 가리므로 사이트가 두벌식 자판을 직접 그린다(설계 8절).
   입력 요소가 없으니 OS 키보드는 뜨지 않는다. 실제 키보드가 꽂혀 있으면 한/영 상태와 상관없이
   키 자리(KeyboardEvent.code)를 두벌식으로 읽는다.

   맨 위 숫자 줄(1~0)은 낮게 — 숫자는 조합하지 않고 한 글자로 붙는다(설계 5절 규칙 4, 숫자로 쓴 답은 alt 로 맞힌다).
   숫자 줄 끝의 ◀ ▶ 는 커서 옮기기(실제 키보드는 ← →). 쓰는 칸을 눌러도 커서가 옮겨 간다(app.js).
   [윗글쇠]는 한 글자만 — 쌍자음·ㅒ·ㅖ 하나를 누르면 풀리고, 다시 누르면 그냥 풀린다.
   잠겨 있으면(소리가 나는 동안·대화상자) 화면 단추도 실제 키보드도 받지 않는다 —
   실제 키보드는 기본 동작도 막지 않아 대화상자의 Enter·Esc·Tab 이 그대로 돈다. */

import { KEYMAP, SHIFT_KEYMAP } from './ime.js';

// 화면 줄 — 실제 두벌식 자판의 키 자리 순서. w 는 너비(자모 단추 = 1).
const ROWS = [
  [...'1234567890'].map((d) => ({ digit: d })).concat([{ gap: 0.3 }, { act: 'left', w: 0.8 }, { act: 'right', w: 0.8 }]),
  [...'QWERTYUIOP'].map((k) => ({ code: `Key${k}` })).concat([{ act: 'back', w: 1.6 }]),
  [{ gap: 0.35 }, ...[...'ASDFGHJKL'].map((k) => ({ code: `Key${k}` })), { gap: 0.45 }, { act: 'submit', w: 1.8 }],
  [{ act: 'shift', w: 1.6 }, ...[...'ZXCVBNM'].map((k) => ({ code: `Key${k}` })), { act: 'space', w: 3 }],
];

const SVG_SHIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 3.5 13H8v6.5h8V13h4.5z"/></svg>';
const SVG_LEFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>';
const SVG_RIGHT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
const SVG_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7z"/><path d="m12 9.5 5 5M17 9.5l-5 5"/></svg>';

const LABEL = {
  back: { html: `${SVG_BACK}<span>지우기</span>`, aria: '지우기' },
  submit: { html: '<span>제출</span>', aria: '제출' },
  shift: { html: SVG_SHIFT, aria: '윗글쇠 — 쌍자음' },
  space: { html: '<span>띄어쓰기</span>', aria: '띄어쓰기' },
  left: { html: SVG_LEFT, aria: '커서를 왼쪽으로' },
  right: { html: SVG_RIGHT, aria: '커서를 오른쪽으로' },
};

/**
 * @param {HTMLElement} el 자판을 그릴 자리
 * @param {{onJamo:(j:string)=>void, onDigit?:(d:string)=>void, onBackspace:()=>void, onSpace:()=>void, onSubmit:()=>void,
 *   onMove?:(dir:'left'|'right')=>void}} h
 */
export function mountKeyboard(el, { onJamo, onDigit = () => {}, onBackspace, onSpace, onSubmit, onMove = () => {} }) {
  let locked = false;
  let shift = false;
  const jamoKeys = []; // [code, button]

  el.classList.add('kb');
  el.replaceChildren();
  for (const row of ROWS) {
    const r = document.createElement('div');
    r.className = row[0].digit ? 'kb-row kb-nums' : 'kb-row';
    for (const k of row) {
      if (k.gap) {
        const s = document.createElement('span');
        s.className = 'kb-gap';
        s.style.flexGrow = String(k.gap);
        r.append(s);
        continue;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1; // 포커스를 받지 않는다 — Enter 가 마지막에 누른 단추를 다시 누르는 일이 없게
      b.style.flexGrow = String(k.w || 1);
      if (k.digit) {
        b.className = 'kb-key kb-digit';
        b.dataset.digit = k.digit;
        b.textContent = k.digit;
      } else if (k.code) {
        b.className = 'kb-key';
        b.dataset.code = k.code;
        jamoKeys.push([k.code, b]);
      } else {
        b.className = `kb-key kb-${k.act}`;
        b.dataset.act = k.act;
        b.innerHTML = LABEL[k.act].html;
        b.setAttribute('aria-label', LABEL[k.act].aria);
      }
      r.append(b);
    }
    el.append(r);
  }

  function paint() {
    const map = shift ? SHIFT_KEYMAP : KEYMAP;
    for (const [code, b] of jamoKeys) {
      b.textContent = map[code];
      b.classList.toggle('is-shifted', shift && SHIFT_KEYMAP[code] !== KEYMAP[code]);
    }
    el.classList.toggle('is-shift', shift);
    el.classList.toggle('is-locked', locked);
    el.setAttribute('aria-disabled', String(locked));
  }

  function jamo(code, withShift) {
    const j = (withShift ? SHIFT_KEYMAP : KEYMAP)[code];
    if (!j) return;
    if (shift) { shift = false; paint(); }
    onJamo(j);
  }

  function digit(d) {
    if (shift) { shift = false; paint(); }
    onDigit(d);
  }

  function act(name) {
    if (name === 'shift') { shift = !shift; paint(); return; }
    if (name === 'back') onBackspace();
    else if (name === 'space') onSpace();
    else if (name === 'submit') onSubmit();
    else if (name === 'left' || name === 'right') onMove(name);
  }

  // 화면 단추 — 누르는 순간(pointerdown) 받는다. 빠르게 치는 손가락을 놓치지 않고, 포커스도 옮기지 않는다.
  function onPointer(e) {
    const b = e.target.closest('.kb-key');
    if (!b || !el.contains(b)) return;
    e.preventDefault();
    if (locked) return;
    if (e.button !== undefined && e.button > 0) return; // 오른쪽 단추
    b.classList.add('is-down');
    setTimeout(() => b.classList.remove('is-down'), 120);
    if (b.dataset.code) jamo(b.dataset.code, shift);
    else if (b.dataset.digit) digit(b.dataset.digit);
    else act(b.dataset.act);
  }

  // 실제 키보드 — 한/영과 상관없이 키 자리로 읽는다.
  function onKey(e) {
    if (locked || e.defaultPrevented) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (KEYMAP[e.code]) {
      e.preventDefault();
      jamo(e.code, e.shiftKey || shift);
    } else if (/^(Digit|Numpad)[0-9]$/.test(e.code)) {
      e.preventDefault();
      if (!(e.shiftKey && e.code.startsWith('Digit'))) digit(e.code.slice(-1)); // Shift+숫자(!@#…)는 숫자가 아니다
    } else if (e.code === 'Backspace') {
      e.preventDefault();
      onBackspace();
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) onSpace();
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
      onMove(e.code === 'ArrowLeft' ? 'left' : 'right');
    } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      if (!e.repeat) onSubmit(); // 누르고 있어도 한 번만 낸다
    }
  }

  const noMenu = (e) => e.preventDefault(); // 길게 누르면 뜨는 메뉴 막기
  el.addEventListener('pointerdown', onPointer);
  el.addEventListener('contextmenu', noMenu);
  document.addEventListener('keydown', onKey);
  paint();

  return {
    isLocked: () => locked,
    setLocked(b) {
      locked = !!b;
      if (locked) shift = false;
      paint();
    },
    destroy() {
      el.removeEventListener('pointerdown', onPointer);
      el.removeEventListener('contextmenu', noMenu);
      document.removeEventListener('keydown', onKey);
      el.replaceChildren();
      el.classList.remove('kb', 'is-shift', 'is-locked');
    },
  };
}
