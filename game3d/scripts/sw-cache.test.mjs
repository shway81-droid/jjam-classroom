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

test('activate 는 게임(3D)의 옛 캐시만 지우고 다른 사이트 캐시는 남긴다', async () => {
  const others = [
    'gyosil-noriplan-c06482e',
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
  const left = await activateWith(['jjam-game3d-v1', 'jjam-game3d-c06482e', 'jjam-game3d-b7273a1', ...others]);
  assert.deepEqual(left, ['jjam-game3d-v1', ...others].sort());
});

// ── 머리띠 바로가기는 인터넷 먼저(2026-12-12) ─────────────────────────
// 캐시로 먼저 답하면 사이트가 늘어난 뒤 첫 방문에 옛 아이콘 줄이 나왔다. 새 파일을 받되, 늦거나 끊기면 받아 둔 것으로.
function switcherHarness({ net, cached, fastTimer = false }) {
  const on = {};
  const put = [];
  const self = { location: new URL('https://x.test/jjam-game3d/sw.js'), addEventListener: (t, fn) => { on[t] = fn; } };
  const caches = {
    match: async () => cached,
    open: async () => ({ put: async (req, res) => { put.push(res.body); } }),
    keys: async () => [],
  };
  vm.runInNewContext(sw, {
    self, caches, URL, console,
    fetch: () => net(),
    setTimeout: (fn, ms) => setTimeout(fn, fastTimer ? 0 : ms),   // 느린 회선 흉내: 대기 시간이 바로 끝나게
  });
  return async () => {
    let answer;
    const waits = [];
    on.fetch({
      request: { method: 'GET', mode: 'no-cors', url: 'https://x.test/jjam-game3d/shared/jjam-switcher.js' },
      respondWith: (p) => { answer = p; },
      waitUntil: (p) => waits.push(p),
    });
    const res = await answer;
    return { res, put, settle: () => Promise.all(waits) };
  };
}
const swResp = (body) => ({ ok: true, body, clone() { return this; } });

test('바로가기: 인터넷이 되면 받아 둔 옛 파일 대신 새 파일로 답하고 받아 둔다', async () => {
  const { res, put } = await switcherHarness({ net: async () => swResp('새'), cached: swResp('옛') })();
  assert.equal(res.body, '새');
  assert.deepEqual(put, ['새']);
});

test('바로가기: 인터넷이 끊기면 받아 둔 것으로 답한다', async () => {
  const { res } = await switcherHarness({ net: async () => { throw new TypeError('offline'); }, cached: swResp('옛') })();
  assert.equal(res.body, '옛');
});

test('바로가기: 늦으면 기다리지 않고 받아 둔 것으로 답하고, 새 파일은 끝까지 받아 둔다', async () => {
  let arrive;
  const slow = new Promise((r) => { arrive = r; });
  const { res, put, settle } = await switcherHarness({ net: () => slow, cached: swResp('옛'), fastTimer: true })();
  assert.equal(res.body, '옛');
  arrive(swResp('새'));
  await settle();
  assert.deepEqual(put, ['새']);
});
