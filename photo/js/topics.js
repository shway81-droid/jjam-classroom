// 주제 목록과 상수. DOM 에 닿지 않는 순수 모듈.
const person = (label) => ({ key: label, label, group: 'people', prefix: 'person' });

export const TOPICS = [
  { key: 'snack', label: '과자', group: 'food', prefix: 'snack' },
  { key: 'icecream', label: '아이스크림', group: 'food', prefix: 'icecream' },
  { key: 'food', label: '음식', group: 'food', prefix: 'food' },
  { key: 'korea', label: '국내 랜드마크', group: 'place', prefix: 'korea' },
  { key: 'world', label: '세계 랜드마크', group: 'place', prefix: 'world' },
  { key: 'instrument', label: '악기', group: 'thing', prefix: 'instrument' },
  person('가수'),
  person('배우'),
  person('예능인'),
  person('운동선수'),
  person('역사 인물'),
  person('예술가'),
  person('과학자'),
];

export const GROUPS = [
  { key: 'food', label: '먹을거리' },
  { key: 'place', label: '장소' },
  { key: 'thing', label: '물건' },
  { key: 'people', label: '사람' },
];

export const PROMPTS = { food: '무엇일까요?', thing: '무엇일까요?', place: '어디일까요?', people: '누구일까요?' };

export const LEVELS = ['easy', 'normal', 'hard'];
export const LEVEL_LABEL = { easy: '쉬움', normal: '보통', hard: '어려움' };

export const REVEAL_TOPICS = ['과자', '아이스크림'];
export const LIVE_CHANNEL = 'jjam-photo:live';
export const SET_SIZE = 10;
export const ROUND_SIZES = [10, 20, 30, 40];

export function topicOf(label) {
  return TOPICS.find((t) => t.label === label);
}

export function promptOf(label) {
  const t = topicOf(label);
  return t ? PROMPTS[t.group] : PROMPTS.thing;
}
