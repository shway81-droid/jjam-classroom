// sw.js 의 activate 가 지우는 캐시, 미리 받는 파일, 오프라인 답을 본다. 짬짬이 사이트들은 모두 같은 주소
// (shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 쓴다 — 자기 접두어가 아닌 캐시를 지우면 다른 사이트의 오프라인 준비가 날아간다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

function boot({ names = [], fetch = async () => { throw new Error('offline'); }, cached = new Map() } = {}) {
  const left = new Set(names);
  const on = {};
  const self = {
    addEventListener: (type, fn) => { on[type] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    location: { origin: 'https://example.test' },
  };
  const caches = {
    keys: async () => [...left],
    delete: async (k) => left.delete(k),
    open: async () => ({ put: async (req, res) => { cached.set(req.url, res); }, addAll: async () => {} }),
    match: async (req) => cached.get(req.url),
  };
  vm.runInNewContext(sw, { self, caches, URL, fetch });
  return { on, left, cached };
}

test('activate 는 글쓰기의 옛 캐시만 지우고 다른 사이트 캐시는 남긴다', async () => {
  const mine = sw.match(/var CACHE = '([^']+)'/)[1];
  const others = [
    'jjam-word-5f44428', 'jjam-photo-5f44428', 'jjam-picturebook-c06482e', 'jjam-picturebook-books', 'jjam-draw-98fabfa', 'jjam-draw-audio',
    'jjam-memory-v1', 'jjam-memory-sounds', 'jjam-fold-v1', 'gyosil-noriplan-c06482e', 'jjamquiz-c06482e', 'jjam-rest-v5',
  ];
  const { on, left } = boot({ names: [mine, 'jjam-writing-oldone', 'jjam-writing-v0', ...others] });
  let job;
  on.activate({ waitUntil: (p) => { job = p; } });
  await job;
  assert.deepEqual([...left].sort(), [mine, ...others].sort());
});

test('접두어 변수는 PREFIX 이고 캐시 이름 줄의 모양을 지킨다(verify-publish·발행 sed 가 읽는다)', () => {
  assert.match(sw, /^var CACHE = 'jjam-writing-[^']+';$/m);
  assert.match(sw, /^var PREFIX = 'jjam-writing-';$/m);
});

test('미리 받는 파일이 모두 있고, js 모듈이 하나도 빠지지 않았다', () => {
  const block = sw.match(/var ASSETS = \[([\s\S]*?)\];/)[1];
  const files = [...block.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of files) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), `${f} 가 없다`);
  for (const f of readdirSync(new URL('../js/', import.meta.url))) assert.ok(files.includes(`js/${f}`), `js/${f} 가 미리 받기 목록에 없다`);
});

async function ask(env, url, method = 'GET') {
  let answer;
  env.on.fetch({ request: { method, url }, respondWith: (p) => { answer = p; } });
  return answer;
}

test('인터넷이 되면 새로 받아 캐시에 넣고, 끊기면 받아 둔 것으로 답한다', async () => {
  const fresh = { ok: true, clone: () => 'copy' };
  const online = boot({ fetch: async () => fresh });
  assert.equal(await ask(online, 'https://example.test/jjam-writing/data/prompts.json'), fresh);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(online.cached.get('https://example.test/jjam-writing/data/prompts.json'), 'copy');

  const offline = boot({ cached: new Map([['https://example.test/jjam-writing/index.html', 'saved']]) });
  assert.equal(await ask(offline, 'https://example.test/jjam-writing/index.html'), 'saved');
});

test('다른 출처와 GET 아닌 요청은 건드리지 않는다', async () => {
  const env = boot();
  assert.equal(await ask(env, 'https://whynmjgkdvdwqhztyojm.supabase.co/rest/v1/events', 'POST'), undefined);
  assert.equal(await ask(env, 'https://other.test/x.js'), undefined);
});
