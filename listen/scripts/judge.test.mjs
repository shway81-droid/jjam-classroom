// 판정 시험 — 설계 5절 표의 열네 줄을 그대로 박았다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fold, judge, diffMarks } from '../js/judge.js';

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
