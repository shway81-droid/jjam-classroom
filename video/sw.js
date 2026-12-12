/* ===================================================================
   짬짬이 영상 — 오프라인 지원 서비스 워커
   ===================================================================
   전략
   - 영상 목록(data/*.json) · 런처 HTML → Network-First
     새로 추가한 영상이 곧바로 보여야 하므로 항상 네트워크를 먼저 본다.
     느린 회선에서 첫 화면이 오래 막히지 않도록 NETWORK_TIMEOUT_MS 뒤에는
     캐시로 응답하고, 네트워크 응답은 끝까지 받아 다음 방문용 캐시를 갱신한다.
   - 나머지 정적 자산(css · js · 웹폰트 · 아이콘) → Stale-While-Revalidate
     캐시로 즉시 응답해 빠르게 뜨고, 배경에서 새 파일을 받아 다음 방문에 반영한다.
     배포 파이프라인의 캐시 무효화에 의존하지 않는다.

   유튜브(썸네일 i.ytimg.com · 임베드)는 교차 출처라 가로채지 않는다.
   → 영상 재생 자체는 인터넷이 필요하다. 오프라인에서는 목록·검색·저장함이 동작한다.
   =================================================================== */

const CACHE_NAME = 'jjamvideo-v1';
// 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 쓴다.
// 그래서 activate 는 이 접두어로 시작하는 영상 자기 캐시만 지운다 — 그림책이 받아 둔 책 같은 다른 사이트의
// 캐시를 지우지 않게. 발행 때 CACHE_NAME 는 'jjamvideo-<커밋 번호>' 가 되므로 접두어는 늘 같다.
const PREFIX = 'jjamvideo-';
const NETWORK_TIMEOUT_MS = 3000;

const PRECACHE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './shared/jjam-switcher.js',
  './data/videos.index.json',
  './data/videos.detail.json',
  './favicon.svg',
  './manifest.json',
  './assets/fonts/PretendardVariable.subset.woff2'
];

// HTTP 캐시(Pages 10분)를 건너뛰고 새로 받는다(2026-12-12) — 발행 직후 새로 고친 기기에 옛 파일이 새 캐시로 굳지 않게 (scripts/check-precache.mjs)
self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE_NAME).then(function (cache) { return cache.addAll(PRECACHE.map(function (u) { return new Request(u, { cache: 'no-cache' }); })); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.startsWith(PREFIX) && k !== CACHE_NAME; })
                             .map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

var SCOPE_PATH = new URL('./', self.location).pathname;

// 목록을 결정하는 파일 — 항상 최신을 우선한다.
function isDirectoryFile(url) {
  var p = new URL(url).pathname;
  return p === SCOPE_PATH || p.endsWith('/index.html') ||
         p.endsWith('/data/videos.index.json') || p.endsWith('/data/videos.detail.json') ||
         p.endsWith('/manifest.json');
}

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

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  // 교차 출처(유튜브 등)는 건드리지 않는다.
  if (!event.request.url.startsWith(self.location.origin)) return;
  if (isSwitcher(event.request.url)) { event.respondWith(switcherFirst(event, CACHE_NAME)); return; }

  if (isDirectoryFile(event.request.url)) {
    var networkFetch = fetch(event.request, { cache: 'no-cache' }).then(function (response) {
      if (response.ok) {
        var clone = response.clone();
        return caches.open(CACHE_NAME).then(function (cache) { return cache.put(event.request, clone); })
          .then(function () { return response; });
      }
      return response;
    });
    // 캐시가 먼저 응답해도 네트워크 요청은 끝까지 진행해 다음 방문용 캐시를 갱신한다.
    event.waitUntil(networkFetch.then(null, function () {}));

    event.respondWith(
      Promise.race([
        networkFetch.then(null, function () { return null; }),
        new Promise(function (resolve) { setTimeout(function () { resolve(null); }, NETWORK_TIMEOUT_MS); })
      ]).then(function (response) {
        if (response) return response;
        return caches.match(event.request).then(function (cached) {
          return cached || networkFetch;   // 캐시도 없으면 네트워크를 끝까지 기다린다
        });
      }).catch(function () {
        return new Response('Offline', { status: 503 });
      })
    );
    return;
  }

  // Stale-While-Revalidate: 정적 자산
  var revalidate = fetch(event.request, { cache: 'no-cache' }).then(function (response) {
    if (response.ok) {
      var clone = response.clone();
      caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, clone); });
    }
    return response;
  });
  event.waitUntil(revalidate.then(null, function () {}));

  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return revalidate.catch(function () { return new Response('Offline', { status: 503 }); });
    })
  );
});
