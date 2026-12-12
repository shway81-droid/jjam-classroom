/* 짬짬이 이야기 — 오프라인 캐시 (FR-11) */
var CACHE = 'jjam-story-v4';   // v4: 웹폰트 자가 호스팅 파일 추가
// 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 쓴다.
// 그래서 activate 는 이 접두어로 시작하는 이야기 자기 캐시만 지운다 — 그림책이 받아 둔 책 같은 다른 사이트의
// 캐시를 지우지 않게. 발행 때 CACHE 는 'jjam-story-<커밋 번호>' 가 되므로 접두어는 늘 같다.
var PREFIX = 'jjam-story-';
var ICONS = [
  'book-1', 'home-1', 'star-medal', 'circle-clock', 'magic-wand-1', 'search-visual',
  'user-feedback-heart', 'justice-scale-2', 'lightbulb', 'shuffle', 'button-play-circle',
  'button-pause-circle', 'tree-1', 'check-thick', 'balloon'
].map(function (n) { return './icons/' + n + '.svg'; });

var ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './shared/jjam-switcher.js',
  './data/stories.json',
  './favicon.svg',
  './manifest.json',
  './assets/fonts/PretendardVariable.subset.woff2'
].concat(ICONS);

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.startsWith(PREFIX) && k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* 네트워크 우선, 실패 시 캐시 (콘텐츠 갱신 반영) */
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // 자기 출처만 다룬다(2026-12-12) — 다른 출처는 캐시해도 쓸 일이 없다(낱말과 같게).
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(function (res) {
      // 정상 응답만 캐시한다(2026-12-12) — 발행 중 잠깐 난 404·503 이 받아 둔 좋은 사본을 덮으면
      // 그 뒤 인터넷이 끊긴 교실에서 오류 화면이 뜬다.
      if (!res.ok) return res;
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () {
      return caches.match(e.request);
    })
  );
});
