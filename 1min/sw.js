/* ===================================================================
   짬짬이 수업영상 — 오프라인 지원 서비스 워커
   ===================================================================
   전략 (짬짬이 영상과 같다)
   - 차시 목록(data/*.json) · 런처 HTML → Network-First
     차시가 추가되면 곧바로 보여야 하므로 네트워크를 먼저 본다. 느린 회선에서
     첫 화면이 막히지 않도록 NETWORK_TIMEOUT_MS 뒤에는 캐시로 응답하고,
     네트워크 응답은 끝까지 받아 다음 방문용 캐시를 갱신한다.
   - 나머지 정적 자산(css · js · 웹폰트 · 아이콘) → Stale-While-Revalidate

   유튜브(썸네일 i.ytimg.com · 임베드)는 교차 출처라 가로채지 않는다.
   → 영상 재생은 인터넷이 필요하다. 오프라인에서는 목록·검색이 동작한다.

   CACHE_NAME 은 발행 저장소(jjam-1min)의 publish.yml 이 상류 커밋 해시로
   바꿔 넣는다. 여기 적힌 값은 로컬에서 띄울 때만 쓰인다.
   =================================================================== */

const CACHE_NAME = 'jjam1min-v1';
// 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 쓴다.
// 그래서 activate 는 이 접두어로 시작하는 수업영상 자기 캐시만 지운다 — 그림책이 받아 둔 책 같은 다른 사이트의
// 캐시를 지우지 않게. 발행 때 CACHE_NAME 는 'jjam1min-<커밋 번호>' 가 되므로 접두어는 늘 같다.
const PREFIX = 'jjam1min-';
const NETWORK_TIMEOUT_MS = 3000;

const PRECACHE = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './shared/jjam-switcher.js',
  './data/lessons.index.json',
  './favicon.svg',
  './manifest.json',
  './assets/fonts/PretendardVariable.subset.woff2'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      // 하나가 404 여도 설치가 실패하지 않게 개별로 넣는다
      // HTTP 캐시(Pages 10분)를 건너뛰고 새로 받는다(2026-12-12) — 발행 직후 새로 고친 기기에 옛 파일이 새 캐시로 굳지 않게 (scripts/check-precache.mjs)
      return Promise.all(PRECACHE.map(function (u) {
        return cache.add(new Request(u, { cache: 'no-cache' })).catch(function () {});
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k.startsWith(PREFIX) && k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

function networkFirst(request) {
  return caches.open(CACHE_NAME).then(function (cache) {
    var fromNet = fetch(request).then(function (res) {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    });

    var timeout = new Promise(function (resolve) {
      setTimeout(function () {
        cache.match(request).then(function (hit) { if (hit) resolve(hit); });
      }, NETWORK_TIMEOUT_MS);
    });

    return Promise.race([fromNet, timeout]).catch(function () {
      return cache.match(request).then(function (hit) {
        return hit || cache.match('./index.html');
      });
    });
  });
}

function staleWhileRevalidate(request) {
  return caches.open(CACHE_NAME).then(function (cache) {
    return cache.match(request).then(function (hit) {
      var fetching = fetch(request).then(function (res) {
        if (res && res.ok) cache.put(request, res.clone());
        return res;
      }).catch(function () { return hit; });
      return hit || fetching;
    });
  });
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
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 유튜브는 건드리지 않는다
  if (isSwitcher(req.url)) { event.respondWith(switcherFirst(event, CACHE_NAME)); return; }

  var isDoc = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  var isData = url.pathname.indexOf('/data/') >= 0;

  event.respondWith((isDoc || isData) ? networkFirst(req) : staleWhileRevalidate(req));
});
