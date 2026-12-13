import test from 'node:test';
import assert from 'node:assert/strict';
import { createComposer, KEYMAP, SHIFT_KEYMAP } from '../js/ime.js';
import { compose, decompose } from '../js/hangul.js';

/** 낱자 문자열을 눌러 text() 를 돌려준다. '⌫' 는 지우기, '_' 는 띄어쓰기, 숫자는 literal. */
function type(keys) {
  const c = createComposer();
  for (const k of keys) {
    if (k === '⌫') c.backspace();
    else if (k === '_') c.space();
    else if (k >= '0' && k <= '9') c.literal(k);
    else c.press(k);
  }
  return c.text();
}

test('compose', () => {
  assert.equal(compose('ㄱ', 'ㅏ'), '가');
  assert.equal(compose('ㄷ', 'ㅏ', 'ㄺ'), '닭');
  assert.equal(compose('ㄲ', 'ㅗ', 'ㅊ'), '꽃');
  assert.deepEqual(decompose('닭'), { cho: 'ㄷ', jung: 'ㅏ', jong: 'ㄺ' });
});

const CASES = [
  ['ㄱㅏ', '가'],
  ['ㄱㅏㄴ', '간'],
  ['ㄱㅏㄴㅏ', '가나'],
  ['ㄷㅏㄹㄱ', '닭'],
  ['ㄷㅏㄹㄱㅣ', '달기'],
  ['ㅇㅗㅏ', '와'],
  ['ㅇㅜㅓㄴ', '원'],
  ['ㄲㅗㅊ', '꽃'],
  ['ㄱㄱ', 'ㄱㄱ'],
  ['ㅏ', 'ㅏ'],
  ['ㄸㅏㄸ', '따ㄸ'],
  ['ㄷㅏㄹㄱ⌫', '달'],
  ['ㅇㅗㅏ⌫', '오'],
  ['ㄱㅏ⌫⌫', ''],
  ['ㄱㅏㄴㅏ⌫', '가ㄴ'],
  ['ㄱㅏㄴㅏ⌫⌫', '가'],
  ['ㄱㅏㄴㅏ⌫⌫⌫', ''],
  ['ㄱㅏ_ㄴㅏ', '가 나'],
  // 겹받침·겹모음 더
  ['ㅇㅏㄴㅈ', '앉'],
  ['ㅇㅏㄴㅈㅏ', '안자'],
  ['ㅇㅣㄹㄱㅡㄴ', '일근'],
  ['ㅇㅡㅣ', '의'],
  ['ㅇㅜㅣ', '위'],
  ['ㅇㅗㅐ', '왜'],
  ['ㅇㅓㅂㅅ', '없'],
  ['ㅇㅓㅂㅅㅓ', '업서'],
  ['ㅇㅏㄴㅏ⌫', '아ㄴ'],
  ['ㄱㅏ_⌫', '가'],
  ['ㅎㅏㄴㄱㅡㄹ', '한글'],
];
for (const [keys, want] of CASES) {
  test(`누르기 ${keys} → ${want}`, () => assert.equal(type(keys), want));
}

test('clear', () => {
  const c = createComposer();
  c.press('ㄱ'); c.press('ㅏ');
  c.clear();
  assert.equal(c.text(), '');
});

test('KEYMAP', () => {
  assert.equal(KEYMAP.KeyR, 'ㄱ');
  assert.equal(KEYMAP.KeyQ, 'ㅂ');
  assert.equal(KEYMAP.KeyM, 'ㅡ');
  assert.equal(Object.keys(KEYMAP).length, 26);
  assert.equal(SHIFT_KEYMAP.KeyR, 'ㄲ');
  assert.equal(SHIFT_KEYMAP.KeyQ, 'ㅃ');
  assert.equal(SHIFT_KEYMAP.KeyW, 'ㅉ');
  assert.equal(SHIFT_KEYMAP.KeyE, 'ㄸ');
  assert.equal(SHIFT_KEYMAP.KeyT, 'ㅆ');
  assert.equal(SHIFT_KEYMAP.KeyO, 'ㅒ');
  assert.equal(SHIFT_KEYMAP.KeyP, 'ㅖ');
  assert.equal(SHIFT_KEYMAP.KeyK, 'ㅏ');
  assert.equal(Object.keys(SHIFT_KEYMAP).length, 26);
});

// 숫자 — 설계 5절 규칙 4(아라비아 숫자는 alt 로 맞힌다). 숫자는 조합 중인 글자를 끝내고 한 글자로 붙는다.
test('숫자는 조합을 끝내고 한 글자로 붙는다', () => {
  assert.equal(type('ㄱㅏ3ㄴㅏ'), '가3나');
  assert.equal(type('3⌫'), '');
  assert.equal(type('ㄱㅏㄴ3'), '간3');
  assert.equal(type('ㄱㅏㄴ3ㅏ'), '간3ㅏ'); // 받침이 숫자 뒤로 넘어가지 않는다
  assert.equal(type('ㅍㅔㅇㄱㅟㄴ_3ㅁㅏㄹㅣ'), '펭귄 3마리');
  assert.equal(type('ㄱㅏ12⌫'), '가1');
});

// 커서 — 중간을 고칠 때 뒤를 다 지우지 않아도 되게. '<' '>' 는 커서 옮기기, '|' 는 결과에서 커서 자리.
function typeWithCaret(keys) {
  const c = createComposer();
  for (const k of keys) {
    if (k === '<') c.left();
    else if (k === '>') c.right();
    else if (k === '⌫') c.backspace();
    else if (k === '_') c.space();
    else c.press(k);
  }
  const t = [...c.text()];
  return t.slice(0, c.caret()).join('') + '|' + t.slice(c.caret()).join('');
}

const CARET_CASES = [
  ['ㄱㅏㄴㅏ', '가나|'],
  ['ㄱㅏㄴㅏ<', '가|나'], // 조합 중인 '나'를 끝내고 그 앞으로
  ['ㄱㅏㄴㅏ<<', '|가나'],
  ['ㄱㅏㄴㅏ<<<', '|가나'], // 맨 앞에서 더 가지 않는다
  ['ㄱㅏㄴㅏ<<>>>', '가나|'], // 맨 뒤에서 더 가지 않는다
  ['ㄱㅏㄴㅏ<⌫', '|나'], // 커서 앞 글자만 지운다
  ['ㄱㅏㄴㅏ<ㄷㅏ', '가다|나'], // 중간에 넣는다
  ['ㄱㅏㄴㅏ<ㄷ', '가ㄷ|나'], // 넣은 자음이 뒤 글자 '나'와 섞이지 않는다
  ['ㄱㅏㄴㅏ<ㄴ', '가ㄴ|나'],
  ['ㄱㅏㄴㅏ<ㄷㅏㄹ⌫⌫', '가ㄷ|나'],
  ['ㄱㅏㄴㅏ<_', '가 |나'],
  ['ㄱㅏ<ㄷ>ㅏ', 'ㄷ가ㅏ|'], // 옮기면 조합이 끝난다
];
for (const [keys, want] of CARET_CASES) {
  test(`커서 ${keys} → ${want}`, () => assert.equal(typeWithCaret(keys), want));
}

test('커서 — 양파가 울어요 → 양파가 웃어요 (뒤를 지우지 않고 가운데만)', () => {
  const c = createComposer();
  for (const k of 'ㅇㅑㅇㅍㅏㄱㅏ_ㅇㅜㄹㅇㅓㅇㅛ') k === '_' ? c.space() : c.press(k);
  c.moveTo(5); // '울' 뒤
  c.backspace();
  for (const k of 'ㅇㅜㅅ') c.press(k);
  assert.equal(c.text(), '양파가 웃어요');
  assert.equal(c.caret(), 5);
  c.moveTo(99);
  assert.equal(c.caret(), 7);
  c.moveTo(-3);
  assert.equal(c.caret(), 0);
});

test('clear 는 커서 뒤 글도 지운다', () => {
  const c = createComposer();
  c.press('ㄱ'); c.press('ㅏ'); c.left();
  c.clear();
  assert.equal(c.text(), '');
  assert.equal(c.caret(), 0);
});
