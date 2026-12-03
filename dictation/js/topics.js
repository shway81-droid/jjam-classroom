/* —— 맞춤법 주제 12개 ——
   스펙 4절 표 그대로다. 1·2학년 국어 교과서에 처음 나오는 순서 = 쉬운 것부터.
   화면에는 학년·학기를 적지 않는다(사용자 결정). 이름은 문법 용어 없이 아이들 말로.
   키는 문항 id(`<key>-w-01`)와 소리 파일 이름에 들어가므로 바꾸지 않는다. */

const BOTH = ['word', 'sentence'];

export const TOPICS = [
  { key: 'no-batchim',         n: 1,  name: '받침 없는 글자',             example: '나무',   kinds: BOTH },
  { key: 'vowels',             n: 2,  name: '여러 가지 모음',             example: '개미',   kinds: BOTH },
  { key: 'batchim',            n: 3,  name: '받침 있는 글자',             example: '사랑',   kinds: BOTH },
  { key: 'double-initial',     n: 4,  name: '쌍자음',                     example: '딸기',   kinds: BOTH },
  { key: 'liaison',            n: 5,  name: '넘어가서 소리 나는 말',      example: '음악',   kinds: BOTH },
  { key: 'tensing',            n: 6,  name: '쌍자음처럼 소리 나는 말',    example: '학교',   kinds: BOTH },
  { key: 'double-batchim-1',   n: 7,  name: '받침이 두 개인 글자 ①',      example: '닭',     kinds: BOTH },
  { key: 'same-sound-batchim', n: 8,  name: '소리가 같은 받침',           example: '꽃',     kinds: BOTH },
  { key: 'h-sound',            n: 9,  name: 'ㅎ이 숨거나 합쳐지는 말',    example: '좋아요', kinds: BOTH },
  { key: 'double-batchim-2',   n: 10, name: '받침이 두 개인 글자 ②',      example: '많다',   kinds: BOTH },
  { key: 'palatal',            n: 11, name: '같이·굳이처럼 소리 나는 말', example: '해돋이', kinds: BOTH },
  // 소리로는 가릴 수 없고 문장 속 뜻으로만 가린다 — 그래서 문장만.
  { key: 'homophone',          n: 12, name: '소리가 같아 헷갈리는 말',    example: '반드시', kinds: ['sentence'] },
];

export const KIND_NAME = { word: '낱말', sentence: '문장' };

/* —— 단계 5개 (2026-12-03 받아쓰기 시험 놀이, 설계 docs/superpowers/specs/2026-12-03-dictation-test-mode-design.md) ——
   화면에는 주제 이름을 띄우지 않고 단계만 보인다. 주제는 문항 id·소리 이름에 묶여 있어 없애지 않고 단계로 묶는다.
   words: 쉬운 단계(1·2)는 한 판의 절반을 낱말로 — 1학년 초에 문장 10개는 버겁다(설계 5절 (나)). */
export const LEVELS = [
  { n: 1, tag: '쉬워요',       topics: ['no-batchim', 'vowels'],                              words: true },
  { n: 2, tag: '할 만해요',    topics: ['batchim', 'double-initial'],                         words: true },
  { n: 3, tag: '보통이에요',   topics: ['liaison', 'tensing'],                                words: false },
  { n: 4, tag: '조금 어려워요', topics: ['double-batchim-1', 'same-sound-batchim', 'h-sound'], words: false },
  { n: 5, tag: '어려워요',     topics: ['double-batchim-2', 'palatal', 'homophone'],          words: false },
];

export function levelByN(n) {
  return LEVELS.find((l) => l.n === n);
}

// 한 판 문항 수. 이 기기에 기억한다(store.roundSize).
export const ROUND_SIZES = [5, 10];
export const DEFAULT_ROUND = 10;

// 정답 공개 방식 — 한꺼번에(all) · 하나씩(one). 이 기기에 기억한다(store.revealMode).
export const REVEAL_MODES = ['all', 'one'];
export const DEFAULT_REVEAL = 'all';

// 저절로 읽기: 문항이 뜨고 1초 뒤 보통, 문장은 1.5초 쉬고 천천히.
export const AUTO_START_MS = 1000;
export const SLOW_GAP_MS = 1500;

const BY_KEY = new Map(TOPICS.map((t) => [t.key, t]));
export function topicByKey(key) {
  return BY_KEY.get(key);
}
