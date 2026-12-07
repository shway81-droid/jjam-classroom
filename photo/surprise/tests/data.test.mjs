import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadItems } from '../js/data.js';

// fetch 를 주입해 네트워크 없이 테스트한다(data.js 는 fetch 를 선택적 인자로 받는다).
function fakeFetch(payload, { ok = true, status = 200 } = {}) {
  return async () => ({ ok, status, json: async () => payload });
}

test('loadItems 는 {items:[...]} 를 파싱해 items 배열을 돌려준다', async () => {
  const items = [{ id: 'snack-01' }, { id: 'snack-02' }];
  const out = await loadItems(fakeFetch({ version: 1, items }));
  assert.deepEqual(out, items);
});

test('loadItems 는 HTTP 실패 시 throw 한다', async () => {
  await assert.rejects(
    () => loadItems(fakeFetch({}, { ok: false, status: 404 })),
    /404/,
  );
});
