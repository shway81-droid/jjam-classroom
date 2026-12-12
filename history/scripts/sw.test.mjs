// sw.js 의 activate 가 지우는 캐시와 미리 받는 파일을 본다. 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의
// 폴더라 캐시 저장소를 함께 쓴다 — 자기 접두어가 아닌 캐시를 지우면 다른 사이트의 오프라인 준비가 날아간다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

async function activateWith(names) {
  const left = new Set(names);
  const on = {};
  const self = {
    addEventListener: (type, fn) => { on[type] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  const caches = { keys: async () => [...left], delete: async (k) => left.delete(k) };
  vm.runInNewContext(sw, { self, caches, URL });
  let job;
  on.activate({ waitUntil: (p) => { job = p; } });
  await job;
  return [...left].sort();
}

test('activate 는 한국사의 옛 캐시만 지우고 다른 사이트 캐시는 남긴다', async () => {
  const mine = sw.match(/var CACHE = '([^']+)'/)[1];
  const others = [
    'jjam-photo-5f44428', 'jjam-picturebook-c06482e', 'jjam-picturebook-books', 'jjam-draw-98fabfa', 'jjam-draw-audio',
    'jjam-listen-v1', 'jjam-listen-sounds', 'jjam-fold-5f44428', 'gyosil-noriplan-c06482e', 'jjamquiz-c06482e', 'jjam-rest-v5',
  ];
  const left = await activateWith([mine, 'jjam-history-oldone', 'jjam-history-v0', ...others]);
  assert.deepEqual(left, [mine, ...others].sort());
});

test('미리 받는 파일이 모두 있다', () => {
  const block = sw.match(/var ASSETS = \[([\s\S]*?)\];/)[1];
  const files = [...block.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of files) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), `${f} 가 없다`);
});
