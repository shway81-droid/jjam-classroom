// sw.js 의 activate 가 지우는 캐시를 본다. 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의
// 폴더라 캐시 저장소를 함께 쓴다 — 자기 접두어가 아닌 캐시를 지우면 그림책이 받아 둔 책 같은 다른 사이트의
// 오프라인 준비가 날아간다(2026-12-02, 사진 #118·그림책·그리기 #119 와 같은 테스트).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

async function activateWith(names) {
  const left = new Set(names);
  const on = {};
  const self = {
    addEventListener: (type, fn) => { on[type] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    location: new URL('https://shway81-droid.github.io/site/sw.js'),
  };
  const caches = { keys: async () => [...left], delete: async (k) => left.delete(k) };
  vm.runInNewContext(sw, { self, caches, URL, console });
  let job;
  on.activate({ waitUntil: (p) => { job = p; } });
  await job;
  return [...left].sort();
}

test('activate 는 게임의 옛 캐시만 지우고 다른 사이트 캐시는 남긴다', async () => {
  const others = [
    'jjam-photo-5f44428',
    'jjam-picturebook-1c991cc',
    'jjam-picturebook-books',
    'jjam-draw-1c991cc',
    'jjam-draw-audio',
    'jjamquiz-c06482e',
    'jjamvideo-f932c33',
    'jjam-story-c06482e',
    'jjam-word-c06482e',
    'jjam1min-c06482e',
    'jjam-rest-v5',
    'ttalkkak-bogyul-c37206e9774f'
  ];
  const left = await activateWith(['gyosil-noriplan-v14', 'gyosil-noriplan-c06482e', 'gyosil-noriplan-b7273a1', ...others]);
  assert.deepEqual(left, ['gyosil-noriplan-v14', ...others].sort());
});
