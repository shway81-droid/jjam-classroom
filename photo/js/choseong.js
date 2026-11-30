// 한글 음절의 초성 19개 (유니코드 순서 그대로).
const LEAD = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
              'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const SYLLABLE_START = 0xac00;
const SYLLABLE_COUNT = 11172;

/** '토끼' → 'ㅌㄲ'. 겹자음은 그대로, 한글이 아닌 글자(공백·숫자·영문)는 그대로 둔다. */
export function choseongOf(word) {
  return [...String(word)]
    .map((ch) => {
      const at = ch.codePointAt(0) - SYLLABLE_START;
      return at >= 0 && at < SYLLABLE_COUNT ? LEAD[Math.floor(at / 588)] : ch;
    })
    .join('');
}
