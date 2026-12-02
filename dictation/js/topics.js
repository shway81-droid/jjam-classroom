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

// 한 판 문항 수. 이 기기에 기억한다(store.roundSize).
export const ROUND_SIZES = [3, 5, 10];
export const DEFAULT_ROUND = 5;

// 저절로 읽기: 문항이 뜨고 1초 뒤 보통, 문장은 1.5초 쉬고 천천히.
export const AUTO_START_MS = 1000;
export const SLOW_GAP_MS = 1500;

const BY_KEY = new Map(TOPICS.map((t) => [t.key, t]));
export function topicByKey(key) {
  return BY_KEY.get(key);
}
