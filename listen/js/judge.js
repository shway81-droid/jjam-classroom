/* —— 너그러운 판정 [순수] ——
   맞춤법·띄어쓰기·문장부호·자판 오타(자모 하나)는 봐주고, 낱말·조사·어미·숫자·순서가 다른 것(잘못 들은 것·잊은 것)은 잡는다.
   설계 5절. 받아쓰기의 판정과 별개로 이 사이트 규칙으로 둔다. */
import { decompose, isSyllable } from './hangul.js';

// 겹받침을 [앞에 남는 받침, 뒤 글자로 넘어갈 자음]으로 가른다(ㅎ 은 소리가 없어 null).
const SPLIT = {
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', null], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'],
  ㄼ: ['ㄹ', 'ㅂ'], ㄽ: ['ㄹ', 'ㅅ'], ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', null], ㅄ: ['ㅂ', 'ㅅ'],
};
// 받침 대표음
const REP = {
  ㄱ: 'ㄱ', ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄳ: 'ㄱ', ㄺ: 'ㄱ',
  ㄴ: 'ㄴ', ㄵ: 'ㄴ', ㄶ: 'ㄴ',
  ㄷ: 'ㄷ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ', ㅎ: 'ㄷ',
  ㄹ: 'ㄹ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㅀ: 'ㄹ',
  ㅁ: 'ㅁ', ㄻ: 'ㅁ',
  ㅂ: 'ㅂ', ㅍ: 'ㅂ', ㅄ: 'ㅂ', ㄿ: 'ㅂ',
  ㅇ: 'ㅇ',
};
const VOWEL = { ㅐ: 'ㅔ', ㅒ: 'ㅖ', ㅙ: 'ㅚ', ㅞ: 'ㅚ', ㅢ: 'ㅣ' };

const isCho = (c) => c >= 'ㄱ' && c <= 'ㅎ';
const isJung = (c) => c >= 'ㅏ' && c <= 'ㅣ';
const isDigit = (c) => c >= '0' && c <= '9';

/** 글 → 토큰(+ 원문 글자 자리). 한글 음절·숫자·홀로 쓴 자모만 남긴다. */
function scan(text) {
  const out = [];
  [...String(text ?? '')].forEach((ch, pos) => {
    const d = decompose(ch);
    if (d) out.push({ cho: d.cho, jung: d.jung, jong: d.jong, pos });
    else if (isDigit(ch)) out.push({ cho: ch, jung: '', jong: '', pos });
    else if (isCho(ch)) out.push({ cho: ch, jung: '', jong: '', pos });
    else if (isJung(ch)) out.push({ cho: '', jung: ch, jong: '', pos });
  });
  return out;
}

function foldTokens(toks) {
  // ① 받침 다음 글자 첫소리가 ㅇ 이면 받침을 그 자리로 옮긴다(겹받침은 뒤 자음)
  for (let i = 0; i + 1 < toks.length; i++) {
    const a = toks[i];
    const b = toks[i + 1];
    if (!a.jong || a.jong === 'ㅇ' || !a.jung || b.cho !== 'ㅇ' || !b.jung) continue;
    if (a.jong === 'ㅎ') {
      a.jong = '';
    } else if (SPLIT[a.jong]) {
      const [keep, move] = SPLIT[a.jong];
      a.jong = keep;
      if (move) b.cho = move;
    } else {
      b.cho = a.jong;
      a.jong = '';
    }
  }
  // ②·③ 남은 받침은 대표음으로, 모음은 소리가 같은 것끼리
  for (const t of toks) {
    if (t.jong) t.jong = REP[t.jong] ?? t.jong;
    if (VOWEL[t.jung]) t.jung = VOWEL[t.jung];
  }
  return toks;
}

/** 글을 접은 토큰 열로. 토큰 수 = 한글 음절·숫자·홀로 자모 수(공백·부호는 버림). */
export function fold(text) {
  return foldTokens(scan(text)).map(({ cho, jung, jong }) => ({ cho, jung, jong }));
}

const isNumTok = (t) => isDigit(t.cho);

/** 토큰 둘이 다른 성분 수(0~3). 숫자는 같으면 0, 다르면 3. */
function dist(a, b) {
  if (isNumTok(a) || isNumTok(b)) return isNumTok(a) && isNumTok(b) && a.cho === b.cho ? 0 : 3;
  return (a.cho !== b.cho) + (a.jung !== b.jung) + (a.jong !== b.jong);
}

/** 정답 text 에서 num[k] 를 앞에서부터 차례로 찾아, 차지하는 음절 자리(토큰 번호) 집합. */
function numSlots(text, num) {
  const slots = new Set();
  const chars = [...text];
  let from = 0;
  for (const w of num || []) {
    const wc = [...w];
    let at = -1;
    for (let i = from; i + wc.length <= chars.length; i++) {
      if (wc.every((c, k) => chars[i + k] === c)) { at = i; break; }
    }
    if (at < 0) continue;
    from = at + wc.length;
    const before = chars.slice(0, at).filter((c) => isSyllable(c)).length;
    const n = wc.filter((c) => isSyllable(c)).length;
    for (let k = 0; k < n; k++) slots.add(before + k);
  }
  return slots;
}

function passes(answerText, input, slots) {
  const a = fold(answerText);
  const b = input;
  if (a.length !== b.length) return false;
  const allow = Math.floor(a.length / 10);
  let ones = 0;
  for (let i = 0; i < a.length; i++) {
    const d = dist(a[i], b[i]);
    if (d > 1) return false;
    if (slots.has(i) && d !== 0) return false;
    if (d === 1) ones++;
  }
  return ones <= allow;
}

/** 판정. sentence = {text, alt?, num?}. 소리는 같고 글자만 다른 것·자모 하나 오타는 봐주고, 낱말·조사·어미·숫자·순서는 잡는다. */
export function judge(sentence, input) {
  const got = fold(input);
  if (!got.length) return { ok: false, empty: true };
  if (passes(sentence.text, got, numSlots(sentence.text, sentence.num))) return { ok: true, empty: false };
  for (const alt of sentence.alt || []) {
    if (passes(alt, got, new Set())) return { ok: true, empty: false };
  }
  return { ok: false, empty: false };
}

/** 틀림 화면용 — 두 글의 글자마다(원문 글자 기준, 공백·부호는 false) 다른 곳을 true 로. 접은 토큰의 LCS 에 짝이 없는 음절을 칠한다. */
export function diffMarks(answer, input) {
  const A = foldTokens(scan(answer));
  const B = foldTokens(scan(input));
  const n = A.length;
  const m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i][j] = dist(A[i], B[j]) === 0 ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const mA = new Array(n).fill(true);
  const mB = new Array(m).fill(true);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (dist(A[i], B[j]) === 0) { mA[i] = false; mB[j] = false; i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  const paint = (text, toks, marks) => {
    const flags = new Array([...String(text ?? '')].length).fill(false);
    toks.forEach((t, k) => { if (marks[k]) flags[t.pos] = true; });
    return flags;
  };
  return { answer: paint(answer, A, mA), input: paint(input, B, mB) };
}
