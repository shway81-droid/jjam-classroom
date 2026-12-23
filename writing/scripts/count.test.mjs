import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chars, classify } from '../js/count.js';

test('글자 수 — 공백 빼고, 같은 글자는 3자까지만', () => {
  assert.equal(chars('가 나\n다다다다다'), 5);
  assert.equal(chars(''), 0);
  assert.equal(chars('ㅋㅋㅋㅋㅋㅋㅋㅋ'), 3);
  assert.equal(chars('안녕하세요. 반가워요!'), 11);
});

test('조합 중인 입력은 compose — 쓰는 중이다', () => {
  assert.equal(classify('안', '안ㄴ', 'insertCompositionText', true), 'compose');
  assert.equal(classify('안ㄴ', '안녀', 'insertCompositionText', true), 'compose');
});

test('글자가 늘면 write, 지워도 write (고치는 것도 쓰기다)', () => {
  assert.equal(classify('abc', 'abcd', 'insertText', false), 'write');
  assert.equal(classify('나는 간다', '나는 간', 'deleteContentBackward', false), 'write');
});

test('띄어쓰기·줄바꿈만 늘면 ignore', () => {
  assert.equal(classify('가', '가 ', 'insertText', false), 'ignore');
  assert.equal(classify('가', '가\n\n', 'insertLineBreak', false), 'ignore');
  assert.equal(classify('가', '가', 'insertText', false), 'ignore');
});

test('같은 글자 넷째부터는 ignore — 조합 중이어도', () => {
  assert.equal(classify('ㅋㅋ', 'ㅋㅋㅋ', 'insertText', false), 'write');
  assert.equal(classify('ㅋㅋㅋ', 'ㅋㅋㅋㅋ', 'insertText', false), 'ignore');
  assert.equal(classify('ㅋㅋㅋ', 'ㅋㅋㅋㅋ', 'insertCompositionText', true), 'ignore');
});

test('붙여넣기·끌어다 놓기는 paste', () => {
  assert.equal(classify('', '남의 글', 'insertFromPaste', false), 'paste');
  assert.equal(classify('', '남의 글', 'insertFromDrop', false), 'paste');
});
