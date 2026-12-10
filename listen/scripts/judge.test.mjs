// 판정 시험 — 설계 5절 표의 13개 행을 그대로 박았다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fold, judge, diffMarks, findNumSlots } from '../js/judge.js';

const ORI = { text: '오리가 피자를 굽는다' };
const REF = { text: '우리 집 냉장고가 밤마다 노래를 부른다' };
const PENG = {
  text: '펭귄 세 마리가 수요일마다 수영장에서 라면을 끓여 먹는다',
  num: ['세'],
  alt: ['펭귄 3마리가 수요일마다 수영장에서 라면을 끓여 먹는다'],
};
const DOG = { text: '강아지가 꽃도 먹었다' };

const ROWS = [
  [ORI, '오리가피자를굽는다', true],
  [ORI, '오리가 피자를 굽는다.', true],
  [REF, '우리 집 냉장고가 밤마다 노레를 부른다', true],
  [DOG, '강아지가 꼿도 먹었다', true],
  [PENG, '펭귄 3마리가 수요일마다 수영장에서 라면을 끓여 먹는다', true],
  [ORI, '오리가 피아노를 굽는다', false],
  [PENG, '펭귄 네 마리가 수요일마다 수영장에서 라면을 끓여 먹는다', false],
  [REF, '우리 집 냉장고가 노래를 부른다', false],
  [ORI, '피자를 오리가 굽는다', false],
  [ORI, '오리는 피자를 굽는다', false],
  [ORI, '오리가 피자를 구웠다', false],
  [REF, '우리 집 냉장구가 밤마다 노래를 부른다', true],
  [ORI, '오리가 피지를 굽는다', false],
];

ROWS.forEach(([s, input, ok], i) => {
  test(`설계 5절 예시 ${i + 1}: ${input} → ${ok ? '통과' : '탈락'}`, () => {
    assert.equal(judge(s, input).ok, ok);
  });
});

test('설계 5절 예시 — 정답 그대로, 원문 그대로 쓴 숫자 낱말', () => {
  assert.equal(judge(PENG, PENG.text).ok, true);
});

test('빈 입력과 부호만 있는 입력은 empty', () => {
  assert.deepEqual(judge(ORI, ''), { ok: false, empty: true });
  assert.deepEqual(judge(ORI, '  . '), { ok: false, empty: true });
});

test('받침이 뒤 글자로 넘어가는 소리 — 먹어요/머거요, 좋아요/조아요, 읽어요/일거요', () => {
  const t = (a, b) => judge({ text: a }, b).ok;
  assert.equal(t('먹어요', '머거요'), true);
  assert.equal(t('좋아요', '조아요'), true);
  assert.equal(t('읽어요', '일거요'), true);
});

test('꽃을/꼿을 은 소리가 다르다([꼬츨]/[꼬슬]) — 9음절이면 탈락', () => {
  assert.equal(judge({ text: '오리가 꽃을 굽는다' }, '오리가 꼿을 굽는다').ok, false);
});

test('fold 는 음절·숫자만 남기고 토큰 수는 음절 수와 같다', () => {
  assert.equal(fold('가 나.').length, 2);
  assert.equal(fold('먹어요').length, 3);
  assert.deepEqual(fold('3')[0], { cho: '3', jung: '', jong: '' });
  assert.deepEqual(fold('ㄱ')[0], { cho: 'ㄱ', jung: '', jong: '' });
  assert.deepEqual(fold('ㅏ')[0], { cho: '', jung: 'ㅏ', jong: '' });
});

test('fold 모음·받침 접기', () => {
  assert.deepEqual(fold('개')[0], fold('게')[0]);
  assert.deepEqual(fold('꽃')[0], fold('꼳')[0]);
  assert.deepEqual(fold('의')[0], fold('이')[0]);
});

test('diffMarks — 오리가 피자를 / 오리가 피아노를: 정답에서 자만 칠한다', () => {
  const m = diffMarks('오리가 피자를', '오리가 피아노를');
  const chars = [...'오리가 피자를'];
  assert.deepEqual(chars.filter((_, i) => m.answer[i]), ['자']);
  assert.equal(m.answer.length, chars.length);
  assert.equal(m.input.length, [...'오리가 피아노를'].length);
  assert.deepEqual([...'오리가 피아노를'].filter((_, i) => m.input[i]), ['아', '노']);
});

// ── 보강 1차: 소리 바뀜(연음·거센소리·구개음화) — 맞춤법대로 쓴 것과 소리대로 쓴 것이 같게 접힌다 ──
const SAME = [
  ['많이', '마니'], ['싫어', '시러'], ['끓여', '끄려'], ['괜찮아', '괜차나'],
  ['좋다', '조타'], ['많다', '만타'], ['싫지', '실치'],
  ['축하', '추카'], ['입학', '이팍'], ['맏형', '마텽'],
  ['같이', '가치'], ['굳이', '구지'], ['닫히다', '다치다'],
];
for (const [spell, sound] of SAME) {
  for (const [x, y] of [[spell, sound], [sound, spell]]) {
    test(`fold: ${x} = ${y}`, () => {
      assert.deepEqual(fold(x), fold(y));
      assert.equal(fold(x).length, [...x].length);
    });
  }
}

test('judge: 많이/마니 — 소리대로 쓴 것도 통과', () => {
  const s = { text: '친구가 간식을 많이 먹었다' };
  assert.equal(judge(s, '친구가 간식을 마니 먹었다').ok, true);
});

// ── 숫자 낱말 자리: 어절 첫머리에서만, 어절 전체가 그 낱말인 곳을 먼저 ──
test('num: 앞 어절의 세상에서 가 아니라 세 마리의 세 가 자리다', () => {
  const s = { text: '세상에서 가장 큰 펭귄 세 마리가 운다', num: ['세'], alt: ['세상에서 가장 큰 펭귄 3마리가 운다'] };
  assert.equal(judge(s, '세상에서 가장 큰 펭귄 네 마리가 운다').ok, false);
  assert.equal(judge(s, s.text).ok, true);
  assert.deepEqual([...findNumSlots(s.text, s.num).slots], [9]);
  assert.deepEqual(findNumSlots(s.text, s.num).ambiguous, ['세']);
});

test('num: 낱말 가운데 글자는 자리가 아니다', () => {
  const r = findNumSlots('오세요 세 마리', ['세']);
  assert.deepEqual([...r.slots], [3]);
  assert.deepEqual(r.ambiguous, []);
  assert.deepEqual(findNumSlots('오세요', ['세']).missing, ['세']);
});

// ── 보강 2차 ──
for (const [x, y] of [['못해', '모태'], ['맞히다', '마치다']]) {
  for (const [p, q] of [[x, y], [y, x]]) {
    test(`fold: ${p} = ${q}`, () => {
      assert.deepEqual(fold(p), fold(q));
      assert.equal(fold(p).length, [...p].length);
    });
  }
}

test('섞어 쓴 alt 는 남은 숫자 낱말의 자리를 지킨다', () => {
  const s = {
    text: '세 마리와 네 마리가 왔다',
    num: ['세', '네'],
    alt: ['3마리와 4마리가 왔다', '3마리와 네 마리가 왔다', '세 마리와 4마리가 왔다'],
  };
  assert.equal(judge(s, '3마리와 세 마리가 왔다').ok, false); // 기억 틀림
  assert.equal(judge(s, '3마리와 네 마리가 왔다').ok, true);
  assert.equal(judge(s, '세 마리와 4마리가 왔다').ok, true);
  assert.equal(judge(s, '3마리와 4마리가 왔다').ok, true);
  assert.equal(judge(s, '세 마리와 네 마리가 왔다').ok, true);
});
