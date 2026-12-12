// 오프라인에서 전 기능이 동작해야 합니다(PRD 3.6 · 10장).
// 학교 인터넷을 신뢰하지 않으므로, 첫 방문에서 필요한 것을 전부 캐시합니다.
// 그림 데이터는 통합본 하나라 파일 수가 늘지 않습니다(PRD 11장).
const VERSION = 'jjam-draw-v7'; // 상단바를 짬짬이 가족 디자인으로 바꾸고 그림 45개로 캐시를 바꿉니다
// 음성 파일은 따로 둡니다 — 앱을 고쳐 VERSION 이 바뀌어도 수 MB 를 다시 받지 않게 합니다.
// 파일 이름에 문장 해시가 있어 문장이 바뀐 그림만 새 파일이 됩니다.
const AUDIO = 'jjam-draw-audio';
// 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 씁니다.
// 그래서 activate 는 이 접두어로 시작하는 그리기 자기 캐시만 지웁니다 — 그림책이 받아 둔 책 같은
// 다른 사이트의 캐시를 지우지 않게. 발행 때 VERSION 은 'jjam-draw-<커밋 번호>' 가 되므로 접두어는 늘 같습니다.
const PREFIX = 'jjam-draw-';
const ASSETS = [
  './',
  'index.html',
  'css/app.css',
  'js/app.js',
  'data/drawings.json',
  'data/voice.json',
  'favicon.svg',
  'shared/jjam-switcher.js',
  'icons/home-1.svg',
  'assets/fonts/PretendardVariable.subset.woff2',
  'manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // 브라우저 HTTP 캐시(GitHub Pages 는 10분)를 건너뛰고 새로 받습니다(2026-12-12). 그냥 받으면 발행 직후 새로 고친
    // 기기에 10분 전 옛 파일이 새 이름의 캐시로 굳고, 캐시 우선이라 이 폴더가 다음에 바뀔 때까지 남습니다.
    // (게임 sw.js 의 fresh() 와 같은 까닭 — scripts/check-precache.mjs 가 봅니다)
    await cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'no-cache' })));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((k) => k.startsWith(PREFIX) && k !== VERSION && k !== AUDIO).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// 캐시 우선. 교실에서 인터넷이 끊겨도 같은 속도로 열립니다.
// ── 머리띠 바로가기(shared/jjam-switcher.js)만 인터넷 먼저(2026-12-12) ──────────────
// 짬짬이 사이트가 하나 늘면 이 파일만 바뀌는데, 캐시로 먼저 답하면 업데이트 뒤 첫 방문에 옛 아이콘 줄이 한 번 나왔다.
// 이 파일은 화면 시작보다 앞서 실행되므로 오래 기다리지 않는다 — SWITCHER_TIMEOUT_MS 안에 못 받으면
// 받아 둔 것으로 답하고, 받던 새 파일은 끝까지 받아 다음 방문에 쓴다. 인터넷이 끊기면 받아 둔 것으로 바로 답한다.
var SWITCHER_TIMEOUT_MS = 1500;
function isSwitcher(url) { return new URL(url).pathname.endsWith('/shared/jjam-switcher.js'); }
function switcherFirst(event, cacheName) {
  var req = event.request;
  var net = fetch(req, { cache: 'no-cache' }).then(function (res) {
    if (!res.ok) return res;
    var copy = res.clone();
    return caches.open(cacheName).then(function (c) { return c.put(req, copy); }).then(function () { return res; });
  });
  event.waitUntil(net.then(null, function () {}));
  return Promise.race([
    net.then(null, function () { return null; }),
    new Promise(function (resolve) { setTimeout(function () { resolve(null); }, SWITCHER_TIMEOUT_MS); })
  ]).then(function (quick) {
    if (quick && quick.ok) return quick;
    return caches.match(req, { ignoreSearch: true }).then(function (cached) { return cached || quick || net; });
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (isSwitcher(req.url)) { e.respondWith(switcherFirst(e, VERSION)); return; }
  e.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res.ok) {
        const isAudio = new URL(req.url).pathname.includes('/audio/');
        const cache = await caches.open(isAudio ? AUDIO : VERSION);
        cache.put(req, res.clone());
      }
      return res;
    } catch {
      const shell = await caches.match('index.html');
      if (shell && req.mode === 'navigate') return shell;
      throw new Error('오프라인이고 캐시에도 없습니다: ' + req.url);
    }
  })());
});

// 고른 목소리의 음성을 뒤에서 하나씩 받아 둡니다. keep 에 없는 옛 파일은 지웁니다.
async function precache(source, want, keep) {
  const cache = await caches.open(AUDIO);
  const base = new URL('./', self.location).href;
  const keepUrls = new Set(keep.map((p) => new URL(p, base).href));
  for (const req of await cache.keys()) {
    if (!keepUrls.has(req.url)) await cache.delete(req);
  }
  let done = 0;
  for (const p of want) {
    const url = new URL(p, base).href;
    if (!(await cache.match(url))) {
      try {
        const res = await fetch(url);
        if (res.ok) await cache.put(url, res);
      } catch { /* 오프라인이면 다음에 다시 받습니다 */ }
    }
    if (await cache.match(url)) done += 1;
  }
  source?.postMessage({ audio: { done, total: want.length } });
}

// 캐시가 준비되었는지 홈에서 물어봅니다(PRD 3.6의 캐시 완료 표시).
self.addEventListener('message', async (e) => {
  if (e.data?.precache) { e.waitUntil(precache(e.source, e.data.precache, e.data.keep || [])); return; }
  if (e.data !== 'ready?') return;
  const cache = await caches.open(VERSION);
  const keys = await cache.keys();
  e.source?.postMessage({ ready: keys.length >= ASSETS.length });
});
