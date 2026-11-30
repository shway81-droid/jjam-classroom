import test from 'node:test';
import assert from 'node:assert/strict';
import { choseongOf } from '../js/choseong.js';

test('초성 뽑기', () => {
  assert.equal(choseongOf('토끼'), 'ㅌㄲ');
  assert.equal(choseongOf('꿀꽈배기'), 'ㄲㄲㅂㄱ');
  assert.equal(choseongOf('63빌딩'), '63ㅂㄷ');
  assert.equal(choseongOf('세종대왕 동상'), 'ㅅㅈㄷㅇ ㄷㅅ');
  assert.equal(choseongOf('KTX'), 'KTX');
  assert.equal(choseongOf(''), '');
});
