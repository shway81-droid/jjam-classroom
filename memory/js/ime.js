/* —— 두벌식 한글 조합기 [순수] ——
   전자칠판의 화면 자판(과 물리 자판)이 누른 자모를 한 글자씩 조합한다.
   표준 두벌식 오토마타: 받침 자리 겹받침, 겹모음, 모음이 오면 받침(겹받침이면 뒤 자음)이 다음 글자 첫소리로.
   ㄱ+ㄱ 은 ㄲ 이 되지 않는다(ㄲ 은 Shift+ㄱ). ㄸ·ㅃ·ㅉ 은 받침이 못 된다.
   커서: 커서 뒤의 글은 after 에 따로 둔다. 커서를 옮기면 조합 중인 글자를 먼저 끝낸다 — 그래서 중간에 쓴 글자가
   뒤 글자와 섞여 조합되는 일이 없다. 지우기는 커서 앞 글자만 지운다. */

import { compose } from './hangul.js';

const DOUBLE_JONG = {
  ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ',
  ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ',
};
const DOUBLE_VOWEL = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ' };
const NO_JONG = new Set(['ㄸ', 'ㅃ', 'ㅉ']);
const VOWELS = new Set('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ');

// 지우기: 겹자모는 앞 자모로, 홑자모는 비움.
const split = (table, v) => {
  for (const [k, w] of Object.entries(table)) if (w === v) return [k[0], k[1]];
  return null;
};

export function createComposer() {
  let done = ''; // 조합이 끝난 글자(커서 앞)
  let after = ''; // 커서 뒤의 글
  let cho = '';
  let jung = '';
  let jong = '';

  const render = () => (cho && jung ? compose(cho, jung, jong) : cho || jung);
  const commit = () => { done += render(); cho = jung = jong = ''; };

  function press(j) {
    if (VOWELS.has(j)) {
      if (cho && jung && jong) {
        // 받침이 다음 글자 첫소리로 — 겹받침이면 뒤 자음만 넘어간다.
        const parts = split(DOUBLE_JONG, jong);
        const moved = parts ? parts[1] : jong;
        jong = parts ? parts[0] : '';
        commit();
        cho = moved;
        jung = j;
      } else if (jung && DOUBLE_VOWEL[jung + j]) {
        jung = DOUBLE_VOWEL[jung + j];
      } else if (jung) {
        commit();
        jung = j;
      } else {
        jung = j;
      }
      return;
    }
    // 자음
    if (cho && jung && !jong && !NO_JONG.has(j)) { jong = j; return; }
    if (cho && jung && jong && DOUBLE_JONG[jong + j]) { jong = DOUBLE_JONG[jong + j]; return; }
    commit();
    cho = j;
  }

  function backspace() {
    if (jong) {
      const parts = split(DOUBLE_JONG, jong);
      jong = parts ? parts[0] : '';
    } else if (jung) {
      const parts = split(DOUBLE_VOWEL, jung);
      jung = parts ? parts[0] : '';
    } else if (cho) {
      cho = '';
    } else {
      done = [...done].slice(0, -1).join(''); // 조합이 끝난 글자는 통째로
    }
  }

  function space() { commit(); done += ' '; }
  /** 숫자처럼 조합하지 않는 글자 — 조합 중인 글자를 끝내고 그대로 붙인다(지우기는 한 글자씩). */
  function literal(ch) { commit(); done += ch; }
  function text() { return done + render() + after; }
  /** 커서 자리 — 앞에서부터 몇 글자 뒤인가(조합 중인 글자는 커서 앞에 있다). */
  function caret() { return [...done].length + [...render()].length; }
  /** 커서를 n 번째 글자 앞으로(0 = 맨 앞, 글자 수 = 맨 뒤). 넘치면 끝에 붙인다. */
  function moveTo(n) {
    commit();
    const all = [...done + after];
    const at = Math.max(0, Math.min(all.length, Math.trunc(n) || 0));
    done = all.slice(0, at).join('');
    after = all.slice(at).join('');
  }
  function left() { moveTo(caret() - 1); } // 조합 중이면 그 글자를 끝내고 그 앞에 선다
  function right() { moveTo(caret() + 1); }
  function clear() { done = ''; after = ''; cho = jung = jong = ''; }

  return { press, backspace, space, literal, text, caret, moveTo, left, right, clear };
}

// 물리 자판(KeyboardEvent.code) → 자모. 두벌식 표준.
export const KEYMAP = {
  KeyQ: 'ㅂ', KeyW: 'ㅈ', KeyE: 'ㄷ', KeyR: 'ㄱ', KeyT: 'ㅅ', KeyY: 'ㅛ', KeyU: 'ㅕ', KeyI: 'ㅑ', KeyO: 'ㅐ', KeyP: 'ㅔ',
  KeyA: 'ㅁ', KeyS: 'ㄴ', KeyD: 'ㅇ', KeyF: 'ㄹ', KeyG: 'ㅎ', KeyH: 'ㅗ', KeyJ: 'ㅓ', KeyK: 'ㅏ', KeyL: 'ㅣ',
  KeyZ: 'ㅋ', KeyX: 'ㅌ', KeyC: 'ㅊ', KeyV: 'ㅍ', KeyB: 'ㅠ', KeyN: 'ㅜ', KeyM: 'ㅡ',
};

export const SHIFT_KEYMAP = {
  ...KEYMAP,
  KeyQ: 'ㅃ', KeyW: 'ㅉ', KeyE: 'ㄸ', KeyR: 'ㄲ', KeyT: 'ㅆ', KeyO: 'ㅒ', KeyP: 'ㅖ',
};
