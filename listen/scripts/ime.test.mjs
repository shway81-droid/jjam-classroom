import test from 'node:test';
import assert from 'node:assert/strict';
import { createComposer, KEYMAP, SHIFT_KEYMAP } from '../js/ime.js';
import { compose, decompose } from '../js/hangul.js';

/** 낱자 문자열을 눌러 text() 를 돌려준다. '⌫' 는 지우기, '_' 는 띄어쓰기. */
function type(keys) {
  const c = createComposer();
  for (const k of keys) {
    if (k === '⌫') c.backspace();
    else if (k === '_') c.space();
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
