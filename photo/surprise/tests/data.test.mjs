import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadItems, playableItems } from '../js/data.js';
import { TOPICS } from '../js/topics.js';
import { TOPICS as PHOTO_TOPICS } from '../../js/topics.js';

// fetch 를 주입해 네트워크 없이 테스트한다(data.js 는 fetch 를 선택적 인자로 받는다).
function fakeFetch(payload, { ok = true, status = 200 } = {}) {
  return async () => ({ ok, status, json: async () => payload });
}

test('loadItems 는 {items:[...]} 를 파싱해 items 배열을 돌려준다', async () => {
  const items = [{ id: 'food-01', topic: '음식' }, { id: 'korea-01', topic: '국내 랜드마크' }];
  const out = await loadItems(fakeFetch({ version: 1, items }));
  assert.deepEqual(out, items);
});

test('loadItems 는 HTTP 실패 시 throw 한다', async () => {
  await assert.rejects(
    () => loadItems(fakeFetch({}, { ok: false, status: 404 })),
    /404/,
  );
});

// 과자·아이스크림은 상품 사진이라 이름을 흐리게 가려 두었다 — 조금씩 공개하는 놀이에는 맞지 않아
// 열려라 사진에서만 뺀다(2026-12-07). 짬짬이 사진에는 그대로 있다.
test('열려라 사진의 주제에는 과자·아이스크림이 없고, 나머지는 사진과 같다', () => {
  const labels = TOPICS.map((t) => t.label);
  assert.ok(!labels.includes('과자') && !labels.includes('아이스크림'), labels.join(','));
  assert.deepEqual(labels, PHOTO_TOPICS.map((t) => t.label).filter((l) => l !== '과자' && l !== '아이스크림'));
});

test('playableItems·loadItems 는 과자·아이스크림 사진을 뺀다', async () => {
  const items = [
    { id: 'snack-01', topic: '과자' }, { id: 'icecream-01', topic: '아이스크림' },
    { id: 'food-01', topic: '음식' }, { id: 'singer-01', topic: '가수' },
  ];
  assert.deepEqual(playableItems(items).map((it) => it.id), ['food-01', 'singer-01']);
  assert.deepEqual((await loadItems(fakeFetch({ items }))).map((it) => it.id), ['food-01', 'singer-01']);
});
