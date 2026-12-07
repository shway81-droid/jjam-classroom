/* 짬짬이 깜짝사진 — 오프라인 캐시

   network-first: 인터넷이 있으면 늘 새 내용을 받아 캐시를 갱신하고, 끊기면 캐시로 답한다.
   앱 쉘(자기 모듈 + 짬짬이 사진 ../photo 의 모듈·데이터)은 미리 받고, 사진(../photo/assets/...)은
   너무 커서 미리 받지 않는다 — 본 것만 아래 fetch 핸들러가 캐시한다. */
var CACHE = 'jjam-surprise-v1';
// 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 쓴다.
// 그래서 activate 는 이 접두어로 시작하는 깜짝사진 자기 캐시만 지운다 — 그림책이 미리 받은 책,
// 사진이 본 사진 같은 다른 사이트 캐시를 지우지 않게. 발행 때 CACHE 는 'jjam-surprise-<커밋 번호>' 가
// 되므로 접두어는 늘 같다. 접두어는 다른 사이트의 앞부분이 되지 않게 골랐다.
var PREFIX = 'jjam-surprise-';

var ASSETS = [
  './',
  './index.html',
  './answer.html',
  './css/app.css',
  './css/answer.css',
  './js/app.js',
  './js/answer.js',
  './js/topics.js',
  './js/data.js',
  './js/store.js',
  './js/reveal.js',
  './js/overlay.js',
  './js/score.js',
  './shared/jjam-switcher.js',
  './favicon.svg',
  './manifest.json',
  './assets/fonts/PretendardVariable.subset.woff2',
  // 짬짬이 사진 폴더의 공용 모듈·데이터 — 깜짝사진이 import/fetch 로 기댄다.
  '../photo/js/topics.js',
  '../photo/js/credit.js',
  '../photo/js/pick.js',
  '../photo/js/roster.js',
  '../photo/js/sound.js',
  '../photo/data/photos.json'
];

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

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // 다른 출처는 건드리지 않는다. 자매 사이트·사진 폴더는 다른 출처가 아니라 같은 주소의 다른 폴더다.
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(e.request);
    })
  );
});
