/* —— 너그러운 판정 [순수] ——
   맞춤법·띄어쓰기·문장부호·자판 오타(자모 하나)는 봐주고, 낱말·조사·어미·숫자·순서가 다른 것(잘못 들은 것·잊은 것)은 잡는다.
   설계 5절. 받아쓰기의 판정과 별개로 이 사이트 규칙으로 둔다.
   2026-12-10 최종 검토: 자판을 두 번 눌러 생긴 홀로 자모는 건너뛰되 오타 하나로 세고, 준말(봤·됐·줬·뒀)은 양쪽을 펴서 본다. */
import { decompose, isSyllable } from './hangul.js';

// 겹받침을 [앞에 남는 받침, 뒤 글자로 넘어갈(또는 거센소리가 될) 끝 자음]으로 가른다.
const SPLIT = {
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', 'ㅎ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'],
  ㄼ: ['ㄹ', 'ㅂ'], ㄽ: ['ㄹ', 'ㅅ'], ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', 'ㅎ'], ㅄ: ['ㅂ', 'ㅅ'],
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

const ASP_H = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅈ: 'ㅊ' }; // ㅎ 받침 + ㄱ·ㄷ·ㅈ
const ASP_T = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅅ: 'ㅌ', ㅆ: 'ㅌ', ㅌ: 'ㅌ', ㅂ: 'ㅍ', ㅈ: 'ㅊ', ㅊ: 'ㅊ' }; // ㄱ·ㄷ·ㅅ·ㅆ·ㅌ·ㅂ·ㅈ·ㅊ 받침 + ㅎ
const tailOf = (j) => SPLIT[j] ?? ['', j]; // [남는 받침, 끝 자음]

function foldTokens(toks) {
  // ① 받침과 다음 글자 사이의 소리 바뀜 — 연음, 거센소리, 구개음화(토큰 수는 그대로)
  for (let i = 0; i + 1 < toks.length; i++) {
    const a = toks[i];
    const b = toks[i + 1];
    if (!a.jong || !a.jung || !b.jung) continue;
    const [keep, tail] = tailOf(a.jong);
    if (b.cho === 'ㅇ') {
      if (a.jong === 'ㅇ') continue;
      if (tail === 'ㅎ') {
        // 좋아[조아] · 많이[마니] · 싫어[시러]: ㅎ 은 사라지고, ㄶ·ㅀ 의 ㄴ·ㄹ 은 뒤로 넘어간다
        if (keep) b.cho = keep;
        a.jong = '';
      } else {
        a.jong = keep;
        b.cho = tail; // 먹어[머거] · 읽어[일거]
        if (b.jung === 'ㅣ' && (tail === 'ㄷ' || tail === 'ㅌ')) b.cho = tail === 'ㄷ' ? 'ㅈ' : 'ㅊ'; // 굳이[구지] · 같이[가치]
      }
    } else if (tail === 'ㅎ' && ASP_H[b.cho]) {
      // 좋다[조타] · 많다[만타] · 싫지[실치]
      a.jong = keep;
      b.cho = ASP_H[b.cho];
    } else if (b.cho === 'ㅎ' && ASP_T[tail]) {
      // 축하[추카] · 입학[이팍] · 맏형[마텽] · 못해[모태] · 닫히다[다치다] · 맞히다[마치다]
      a.jong = keep;
      b.cho = ASP_T[tail];
      if ((tail === 'ㄷ' || tail === 'ㅌ') && b.jung === 'ㅣ') b.cho = 'ㅊ';
    }
  }
  // ② 남은 받침은 대표음으로, ③ 모음은 소리가 같은 것끼리
  for (const t of toks) {
    if (t.jong) t.jong = REP[t.jong] ?? t.jong;
    if (VOWEL[t.jung]) t.jung = VOWEL[t.jung];
  }
  return toks;
}

const isNumTok = (t) => isDigit(t.cho);
/** 홀로 쓴 자모(ㄱ·ㅏ 따위) 토큰 — 정답에는 없고, 아이 입력에서 자판을 두 번 누르면 생긴다. */
const isLone = (t) => !isNumTok(t) && !(t.cho && t.jung);

// 준말을 본딧말로 편다 — 봤/보았, 됐/되었, 줬/주었, 뒀/두었. 양쪽을 다 펴므로 어느 쪽으로 써도 같다.
// 받침 ㅅ 도 편다: 아이들이 왔다를 왓다로 흔히 쓰는데(소리 같음), ㅆ 만 펴면 둘의 음절 수가 갈라진다.
// ㅚ+ㅆ(됬다)은 표준이 아니지만 됐다를 그렇게 쓰는 아이가 많아 ㅙ 와 같이 편다(ㅙ·ㅚ 는 원래 같은 소리로 접는다).
const CONTRACT = { ㅘ: ['ㅗ', 'ㅏ'], ㅝ: ['ㅜ', 'ㅓ'], ㅙ: ['ㅚ', 'ㅓ'], ㅚ: ['ㅚ', 'ㅓ'] };
function expand(toks) {
  const out = [];
  for (const t of toks) {
    const c = t.cho && CONTRACT[t.jung];
    if (c && (t.jong === 'ㅆ' || t.jong === 'ㅅ')) {
      out.push({ ...t, jung: c[0], jong: '' }, { ...t, cho: 'ㅇ', jung: c[1] });
    } else out.push(t);
  }
  return out;
}

/** 글 → 접은 토큰 열. src = 펴기 전 토큰 번호(숫자 낱말 자리와 맞대는 번호), count = 펴기 전 토큰 수.
    open: 준말을 편다. skip: 홀로 쓴 자모를 자리에 두되, 소리 바뀜(연음 따위)은 그것을 건너뛰고 앞뒤 음절끼리 본다
    (먹ㅇ어 = 먹어). skip 이 아니면 홀로 자모가 소리 바뀜을 막는다(모음을 빠뜨린 감ㄱ에 는 감기에 와 자모 하나 차이). */
function prepare(text, { open = true, skip = true } = {}) {
  const raw = scan(text);
  raw.forEach((t, i) => { t.src = i; });
  const toks = open ? expand(raw) : raw;
  foldTokens(skip ? toks.filter((t) => !isLone(t)) : toks);
  return { toks, count: raw.length };
}

// 판정은 아래 읽기 방식 가운데 하나라도 통과하면 통과다. 마지막 것이 준말 펴기·홀로 자모 건너뛰기를 더하기 전의 판정이라,
// 그때 통과하던 입력은 지금도 통과한다(나았다 ← 나왔다 의 자모 하나 오타처럼 펴면 음절 수가 갈라지는 것).
const READINGS = [
  { open: true, skip: true },
  { open: true, skip: false },
  { open: false, skip: true },
  { open: false, skip: false },
];

/** 글을 접은 토큰 열로. 토큰 수 = 한글 음절·숫자·홀로 자모 수(공백·부호는 버림), 준말(봤·됐·줬·뒀)은 두 토큰. */
export function fold(text) {
  return prepare(text).toks.map(({ cho, jung, jong }) => ({ cho, jung, jong }));
}

/** 토큰 둘이 다른 성분 수(0~3). 숫자는 같으면 0, 다르면 3. */
function dist(a, b) {
  if (isNumTok(a) || isNumTok(b)) return isNumTok(a) && isNumTok(b) && a.cho === b.cho ? 0 : 3;
  return (a.cho !== b.cho) + (a.jung !== b.jung) + (a.jong !== b.jong);
}

const PUNCT = '.,?!';

/** 정답 text 에서 num 낱말이 차지하는 음절 자리를 찾는다(판정과 검증이 같은 규칙을 쓴다).
    낱말은 어절 첫머리(글 맨 앞이나 공백 다음)에서만, 앞에서부터 차례로 하나씩 찾는다.
    어절 전체가 그 낱말인 곳(세 마리의 '세')을 먼저 잡고, 없으면 어절이 그 낱말로 시작하는 첫 곳(세마리).
    ambiguous: 고른 곳보다 앞 어절에도 그 낱말로 시작하는 곳이 있는 낱말. missing: 못 찾은 낱말. */
export function findNumSlots(text, num) {
  const slots = new Set();
  const ambiguous = [];
  const missing = [];
  const chars = [...text];
  let from = 0;
  for (const w of num || []) {
    const wc = [...(typeof w === 'string' ? w : '')];
    const starts = [];
    for (let i = from; wc.length && i + wc.length <= chars.length; i++) {
      if (i > 0 && chars[i - 1] !== ' ') continue;
      if (wc.every((c, k) => chars[i + k] === c)) starts.push(i);
    }
    const whole = starts.find((i) => {
      const e = chars[i + wc.length];
      return e === undefined || e === ' ' || PUNCT.includes(e);
    });
    const at = whole ?? starts[0];
    if (at === undefined) { missing.push(w); continue; }
    if (starts.some((i) => i < at)) ambiguous.push(w);
    from = at + wc.length;
    const before = chars.slice(0, at).filter((c) => isSyllable(c) || isDigit(c)).length; // 토큰 자리(alt 의 숫자도 한 토큰)
    for (let k = 0; k < wc.filter(isSyllable).length; k++) slots.add(before + k);
  }
  return { slots, ambiguous, missing };
}

/* 정답 토큰마다 입력 토큰 하나가 차례로 짝을 짓는다(자모 하나까지 다를 수 있다, 숫자 낱말 자리는 똑같이).
   입력에 홀로 쓴 자모가 끼어 있으면(굽는다ㅏ · 합ㅂ창 — 자판을 두 번 누른 것) 짝 없이 건너뛸 수 있고,
   그 하나도 자모 하나 오타로 센다. 정답 토큰은 건너뛸 수 없다 — 음절이 빠지면 탈락.
   오타 수의 가장 작은 값이 여유(펴기 전 정답 음절 10개마다 1) 안이면 통과. */
function passes(answerText, b, slots, reading) {
  const { toks: a, count } = prepare(answerText, reading);
  const allow = Math.floor(count / 10);
  const n = a.length;
  const m = b.length;
  const f = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity));
  f[0][0] = 0;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const v = f[i][j];
      if (v > allow) continue;
      if (j < m && isLone(b[j]) && v + 1 < f[i][j + 1]) f[i][j + 1] = v + 1;
      if (i < n && j < m && !(reading.skip && isLone(b[j]))) {
        const d = dist(a[i], b[j]);
        if (d > 1 || (d !== 0 && slots.has(a[i].src))) continue;
        if (v + d < f[i + 1][j + 1]) f[i + 1][j + 1] = v + d;
      }
    }
  }
  return f[n][m] <= allow;
}

/** 판정. sentence = {text, alt?, num?}. 소리는 같고 글자만 다른 것·자모 하나 오타는 봐주고, 낱말·조사·어미·숫자·순서는 잡는다. */
export function judge(sentence, input) {
  if (!scan(input).length) return { ok: false, empty: true };
  const answers = [{ text: sentence.text, slots: findNumSlots(sentence.text, sentence.num).slots }];
  for (const alt of sentence.alt || []) {
    // alt 에 숫자로 바뀌지 않고 남은 num 낱말은 그 자리를 그대로 지킨다(섞어 쓴 표기)
    const kept = (sentence.num || []).filter((w) => findNumSlots(alt, [w]).missing.length === 0);
    answers.push({ text: alt, slots: findNumSlots(alt, kept).slots });
  }
  for (const reading of READINGS) {
    const got = prepare(input, reading).toks;
    if (answers.some((a) => passes(a.text, got, a.slots, reading))) return { ok: true, empty: false };
  }
  return { ok: false, empty: false };
}

/** 틀림 화면용 — 두 글의 글자마다(원문 글자 기준, 공백·부호는 false) 다른 곳을 true 로. 접은 토큰의 LCS 에 짝이 없는 음절을 칠한다. */
export function diffMarks(answer, input) {
  const A = prepare(answer).toks;
  const B = prepare(input).toks;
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
