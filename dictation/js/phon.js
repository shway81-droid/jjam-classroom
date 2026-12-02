/* —— 글과 표준 발음 맞대기 [순수] ——
   문항의 글(text)과 표준 발음(pron)을 음절마다 맞대어, 어떤 표기와 소리 바뀜이 어디에 있는지 찾는다.
   validate-data 가 이것으로 '그 주제와 앞 주제의 것만 썼는가'·'주제의 것이 mark 안에 있는가'를 본다(스펙 4절).

   보는 자리는 음절 i 의 받침과 다음 한글 음절 i+1 의 첫소리 — 띄어쓰기를 건너서도 본다(꽃 위에[꼬 뒤에]).
   한 자리의 바뀜을 규칙 하나로 설명하지 못하면 '설명되지 않는 발음 차이' 오류다. pron 을 잘못 적었거나
   이 분석기가 모르는 소리 바뀜이다 — 조용히 통과시키지 않는다. */

import { decompose, syllables } from './hangul.js';

// 특징 → 그 특징을 처음 쓸 수 있는 주제 번호
export const FEATURE_TOPIC = {
  vowel2: 2, batchim: 3, 'double-initial': 4, liaison: 5, tensing: 6,
  cluster1: 7, coda: 8, h: 9, cluster2: 10, palatal: 11,
};
// 1·2학년에서 다루지 않는 소리 — 어느 주제에서도 쓰지 않는다(비음화·유음화·ㄴ 덧남).
export const EXCLUDED = ['nasal', 'lateral', 'n-insert'];

const VOWEL2 = new Set(['ㅐ', 'ㅔ', 'ㅒ', 'ㅖ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅢ']);
const DOUBLE_INITIAL = new Set(['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ']);
const CLUSTER1 = new Set(['ㄲ', 'ㅆ', 'ㄺ', 'ㄼ', 'ㅄ']);
const CLUSTER2 = new Set(['ㄳ', 'ㄵ', 'ㄶ', 'ㄻ', 'ㅀ']);
const BANNED_CLUSTER = new Set(['ㄽ', 'ㄾ', 'ㄿ']);
// 겹받침 → [앞 자음, 뒤 자음]
const SPLIT = {
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', 'ㅎ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'], ㄼ: ['ㄹ', 'ㅂ'],
  ㄽ: ['ㄹ', 'ㅅ'], ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', 'ㅎ'], ㅄ: ['ㅂ', 'ㅅ'],
};
// 받침 자리에서 나는 소리(대표음)
const NEUTRAL = {
  ㄱ: 'ㄱ', ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄴ: 'ㄴ', ㄷ: 'ㄷ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ', ㅎ: 'ㄷ',
  ㄹ: 'ㄹ', ㅁ: 'ㅁ', ㅂ: 'ㅂ', ㅍ: 'ㅂ', ㅇ: 'ㅇ',
};
// '소리가 같은 받침'(8번)으로 세는 홑받침 — 대표음과 다른 글자
const CODA = new Set(['ㅅ', 'ㅈ', 'ㅊ', 'ㅌ', 'ㅋ', 'ㅍ']);
const TENSE = { ㄱ: 'ㄲ', ㄷ: 'ㄸ', ㅂ: 'ㅃ', ㅅ: 'ㅆ', ㅈ: 'ㅉ' };
const ASPIRATE = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅂ: 'ㅍ', ㅈ: 'ㅊ' };
const NASALIZE = { ㄱ: 'ㅇ', ㄷ: 'ㄴ', ㅂ: 'ㅁ', ㄴ: 'ㄴ', ㅁ: 'ㅁ', ㅇ: 'ㅇ' };
// ㅎ 이 든 받침 → ㅎ 이 빠지고 남는 받침
const H_REST = { ㅎ: '', ㄶ: 'ㄴ', ㅀ: 'ㄹ' };
// ㅢ→[ㅣ], ㅖ→[ㅔ] 는 발음으로 허용된다(ㅢ 의 쓰임은 따로 막는다).
const JUNG_OK = new Set(['ㅢ>ㅣ', 'ㅖ>ㅔ']);
// 져·쪄·쳐 는 [저·쩌·처]로 소리 난다(표준 발음법 제5항 다만 1 — 붙여요[부처요], 마쳤어요[마처써요]).
// 글의 첫소리가 ㅇ·ㅎ 이어도 발음에서 ㅈ·ㅊ 이 되면 같다(붙여[부처], 맞혀[마처]).
const JYEO = new Set(['ㅈ', 'ㅉ', 'ㅊ']);
const jungOk = (t, p) => t.jung === p.jung || JUNG_OK.has(`${t.jung}>${p.jung}`) || (t.jung === 'ㅕ' && p.jung === 'ㅓ' && JYEO.has(p.cho));

const isCluster = (j) => j in SPLIT;

/** 받침 j 가 소리 날 수 있는 꼴(제자리·대표음·겹받침의 한쪽). */
function reductions(j) {
  if (!j) return [''];
  if (isCluster(j)) {
    const [a, b] = SPLIT[j];
    return [...new Set([a, b, NEUTRAL[a], NEUTRAL[b]])];
  }
  return [...new Set([j, NEUTRAL[j]])];
}

/**
 * 받침 하나와 다음 첫소리 하나의 바뀜을 설명한다.
 * @returns {{ok: boolean, feats: {type: string, span: 'i'|'both', tensing23?: boolean}[]}}
 */
function explainBoundary(T, P, i, next) {
  const tj = T[i].jong;
  const pj = P[i].jong;
  const tn = next === null ? null : T[next].cho;
  const pn = next === null ? null : P[next].cho;
  const tnJung = next === null ? null : T[next].jung;
  if (tj === pj && tn === pn) return { ok: true, feats: [] };

  const one = (...feats) => ({ ok: true, feats });
  const BOTH = 'both';

  // 1. 받침 ㄷ·ㅌ + 이·히·여·혀 → [지·치] (같이[가치], 굳이[구지], 굳히다[구치다])
  if ((tj === 'ㄷ' || tj === 'ㅌ') && pj === '' && (tnJung === 'ㅣ' || tnJung === 'ㅕ')) {
    if (tn === 'ㅇ' && pn === (tj === 'ㄷ' ? 'ㅈ' : 'ㅊ')) return one({ type: 'palatal', span: BOTH });
    if (tn === 'ㅎ' && pn === 'ㅊ') return one({ type: 'palatal', span: BOTH });
  }

  // 2. 뒤가 모음(첫소리 ㅇ)
  if (tn === 'ㅇ') {
    // ㅎ 이 빠짐(좋아요[조아요], 많아요[마나요], 싫어요[시러요])
    if (tj in H_REST && pj === '' && pn === (H_REST[tj] || 'ㅇ')) return one({ type: 'h', span: BOTH });
    if (pn === 'ㅇ') return { ok: false, feats: [] };
    // ㄴ 덧남(색연필[생년필]) — 받침은 제자리에 남고 뒤 첫소리가 ㄴ 이 된다
    if (pn === 'ㄴ' && pj !== '') {
      const feats = [{ type: 'n-insert', span: BOTH }];
      if (pj === tj) return { ok: true, feats };
      if (reductions(tj).some((r) => NASALIZE[NEUTRAL[r]] === pj)) return one(...feats, { type: 'nasal', span: 'i' });
      return { ok: false, feats: [] };
    }
    // 받침이 넘어감(음악[으막], 깎아[까까])
    if (pj === '' && pn === tj) return one({ type: 'liaison', span: BOTH });
    // 대표음으로 바뀐 뒤 넘어감(꽃 위에[꼬 뒤에])
    if (pj === '' && CODA.has(tj) && pn === NEUTRAL[tj]) {
      return one({ type: 'liaison', span: BOTH }, { type: 'coda', span: BOTH });
    }
    // 겹받침의 뒤 자음이 넘어감(닭을[달글], 값을[갑쓸], 앉아요[안자요])
    if (isCluster(tj)) {
      const [a, b] = SPLIT[tj];
      if (pj === a && (pn === b || pn === TENSE[b])) return one({ type: 'liaison', span: BOTH });
    }
    return { ok: false, feats: [] };
  }

  // 3. ㅎ 받침 + ㄱ·ㄷ·ㅈ → 거센소리(좋고[조코], 많다[만타]), + ㅅ → ㅆ(좋소[조쏘])
  if (tj in H_REST && tn && pj === H_REST[tj] && (pn === ASPIRATE[tn] || (tn === 'ㅅ' && pn === 'ㅆ'))) {
    return one({ type: 'h', span: BOTH });
  }
  // 4. 받침 + ㅎ → 거센소리(축하[추카], 맞히다[마치다], 꽃향기[꼬턍기], 밝히다[발키다])
  if (tn === 'ㅎ' && pn in { ㅋ: 1, ㅌ: 1, ㅍ: 1, ㅊ: 1 }) {
    if (pj === '' && pn === ASPIRATE[tj]) return one({ type: 'h', span: BOTH });
    if (pj === '' && CODA.has(tj) && pn === ASPIRATE[NEUTRAL[tj]]) {
      return one({ type: 'h', span: BOTH }, { type: 'coda', span: 'i' });
    }
    if (isCluster(tj)) {
      const [a, b] = SPLIT[tj];
      if (pj === a && pn === ASPIRATE[b]) return one({ type: 'h', span: BOTH });
    }
    return { ok: false, feats: [] };
  }

  // 5. 받침과 첫소리를 따로 본다
  const feats = [];
  // 받침
  if (tj !== pj) {
    if (reductions(tj).includes(pj)) {
      // 대표음으로(꽃[꼳], 부엌[부억]). 겹받침·쌍받침이 줄어드는 것은 자기 것이라 따로 세지 않는다.
      if (CODA.has(tj)) feats.push({ type: 'coda', span: 'i' });
    } else if ((pn === 'ㄴ' || pn === 'ㅁ') && reductions(tj).some((r) => NASALIZE[NEUTRAL[r]] === pj)) {
      feats.push({ type: 'nasal', span: 'i' }); // 밥 먹어요[밤 머거요], 국물[궁물]
    } else if (tj === 'ㄴ' && pj === 'ㄹ' && pn === 'ㄹ') {
      feats.push({ type: 'lateral', span: BOTH }); // 신라[실라]
    } else {
      return { ok: false, feats: [] };
    }
  }
  // 첫소리
  if (tn !== pn) {
    if (TENSE[tn] === pn) {
      // 받침 ㄱ·ㄷ·ㅂ 소리 뒤의 된소리(표준 발음법 제23항)인가 — 6번 mark 는 이것으로 고른다
      feats.push({ type: 'tensing', span: BOTH, tensing23: pj === 'ㄱ' || pj === 'ㄷ' || pj === 'ㅂ' });
    } else if (tn === 'ㄴ' && pn === 'ㄹ' && pj === 'ㄹ') {
      feats.push({ type: 'lateral', span: BOTH }); // 설날[설랄]
    } else if (tn === 'ㄹ' && pn === 'ㄴ' && pj !== '' && pj !== 'ㄹ') {
      feats.push({ type: 'nasal', span: BOTH }); // 종로[종노], 국립[궁닙]
    } else {
      return { ok: false, feats: [] };
    }
  }
  return { ok: true, feats };
}

/**
 * 글과 표준 발음을 맞댄다.
 * @returns {{features: {type: string, span: [number, number], tensing23?: boolean}[], errors: string[]}}
 *   span 은 text 의 한글 음절 번호(0부터, 양끝 포함).
 */
export function analyze(text, pron) {
  const t = syllables(text);
  const p = syllables(pron);
  const errors = [];
  const features = [];
  if (t.sylls.length !== p.sylls.length) {
    errors.push(`음절 수 다름: 글 ${t.sylls.length}자, 발음 ${p.sylls.length}자`);
    return { features, errors };
  }
  if (t.gaps.join(',') !== p.gaps.join(',')) {
    errors.push(`띄어쓰기 자리 다름: 글과 발음의 어절 나눔이 같아야 합니다(${text} / ${pron})`);
  }
  const T = t.sylls.map(decompose);
  const P = p.sylls.map(decompose);
  const n = T.length;
  const wordStart = (i) => i === 0 || t.gaps.includes(i);

  // 표기 — 글자만으로 본다
  for (let i = 0; i < n; i++) {
    const { cho, jung, jong } = T[i];
    const span = [i, i];
    if (VOWEL2.has(jung)) features.push({ type: 'vowel2', span });
    if (jung === 'ㅢ' && !(cho === 'ㅇ' && wordStart(i))) {
      errors.push(`ㅢ 는 어절 첫 음절의 '의'로만 씁니다: ${t.sylls[i]}`);
    }
    if (DOUBLE_INITIAL.has(cho)) features.push({ type: 'double-initial', span });
    if (BANNED_CLUSTER.has(jong)) errors.push(`쓰지 않는 겹받침(ㄽ·ㄾ·ㄿ): ${t.sylls[i]}`);
    else if (CLUSTER1.has(jong)) features.push({ type: 'cluster1', span });
    else if (CLUSTER2.has(jong)) features.push({ type: 'cluster2', span });
    else if (jong) features.push({ type: 'batchim', span });
  }

  // 소리 — 가운뎃소리, 첫 음절 첫소리, 그리고 받침+다음 첫소리 자리마다
  const unexplained = (a, b) => errors.push(`설명되지 않는 발음 차이: ${a}→${b}`);
  for (let i = 0; i < n; i++) {
    if (!jungOk(T[i], P[i])) unexplained(t.sylls[i], p.sylls[i]);
  }
  if (n > 0 && T[0].cho !== P[0].cho) unexplained(t.sylls[0], p.sylls[0]);
  for (let i = 0; i < n; i++) {
    const next = i + 1 < n ? i + 1 : null;
    const r = explainBoundary(T, P, i, next);
    if (!r.ok) {
      unexplained(t.sylls[i] + (next === null ? '' : t.sylls[next]), p.sylls[i] + (next === null ? '' : p.sylls[next]));
      continue;
    }
    for (const f of r.feats) {
      const span = f.span === 'both' && next !== null ? [i, next] : [i, i];
      const feat = { type: f.type, span };
      if ('tensing23' in f) feat.tensing23 = f.tensing23;
      features.push(feat);
    }
  }
  return { features, errors };
}

/** 특징들이 요구하는 가장 뒤 주제 번호. 특징이 없으면 1(받침 없는 글자). */
export function minTopic(features) {
  let m = 1;
  for (const f of features) if (FEATURE_TOPIC[f.type] > m) m = FEATURE_TOPIC[f.type];
  return m;
}

/** 특징의 span 이 mark 의 어느 문자열(text 안 첫 자리)과 겹치는가. */
export function inMark(feature, text, mark) {
  // text 의 글자 위치 → 한글 음절 번호
  const sylIndex = [];
  let k = 0;
  for (const ch of text) {
    sylIndex.push(decompose(ch) ? k++ : -1);
  }
  const chars = [...text];
  for (const m of mark || []) {
    const at = text.indexOf(m);
    if (at < 0 || !m) continue;
    const start = [...text.slice(0, at)].length;
    const len = [...m].length;
    const idx = sylIndex.slice(start, start + len).filter((x) => x >= 0);
    if (!idx.length || chars.length === 0) continue;
    const a = Math.min(...idx);
    const b = Math.max(...idx);
    if (feature.span[0] <= b && feature.span[1] >= a) return true;
  }
  return false;
}
