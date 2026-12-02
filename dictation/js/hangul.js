/* —— 한글 음절 나누기 [순수] ——
   음절 하나를 첫소리·가운뎃소리·받침(호환 자모 글자)으로 나누고,
   글에서 한글 음절만 뽑아 띄어쓰기 자리를 함께 돌려준다. phon.js 가 쓴다. */

const BASE = 0xac00;
const LAST = 0xd7a3;

export const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
export const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

export function isSyllable(ch) {
  const c = ch.codePointAt(0);
  return c >= BASE && c <= LAST;
}

/** 한글 음절이면 {cho, jung, jong}(받침 없으면 jong ''), 아니면 null. */
export function decompose(ch) {
  if (typeof ch !== 'string' || !ch || !isSyllable(ch)) return null;
  const i = ch.codePointAt(0) - BASE;
  return { cho: CHO[Math.floor(i / 588)], jung: JUNG[Math.floor((i % 588) / 28)], jong: JONG[i % 28] };
}

/** 한글 음절만 남긴다(문장 부호 버림). gaps 는 띄어쓰기가 있던 자리 — 그 뒤 음절의 번호(= 앞 음절 수). */
export function syllables(s) {
  const sylls = [];
  const gaps = [];
  let space = false;
  for (const ch of s) {
    if (/\s/.test(ch)) {
      space = true;
    } else if (isSyllable(ch)) {
      if (space && sylls.length > 0) gaps.push(sylls.length);
      space = false;
      sylls.push(ch);
    }
  }
  return { sylls, gaps };
}
