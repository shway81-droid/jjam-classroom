import test from 'node:test';
import assert from 'node:assert/strict';
import { creditLine } from '../js/credit.js';

test('출처 줄', () => {
  assert.equal(creditLine({ author: 'Jane', license: 'CC BY-SA 4.0' }), '사진: Jane · CC BY-SA 4.0');
  assert.equal(creditLine({ author: '빙그레', license: '제조사 상품 이미지' }), '사진: 빙그레 상품 이미지(이름을 가림)');
});
