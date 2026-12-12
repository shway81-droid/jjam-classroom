/* 짬짬이 한국사 — 오프라인 캐시

   틀(페이지·스타일·문제 자료)은 network-first: 인터넷이 있으면 늘 새 내용을 받아 캐시를 갱신하고,
   끊기면 캐시로 답한다. 문제를 고쳐 배포했을 때 교실에서 옛 문제가 계속 나오는 일이 없어야 한다.
   그림 파일이 없다 — 말판·궤짝·기차는 js/app.js 가 SVG·CSS 로 그린다. */
var CACHE = 'jjam-history-v1';
// 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 쓴다.
// 그래서 activate 는 이 접두어로 시작하는 한국사 자기 옛 캐시만 지운다.
var PREFIX = 'jjam-history-';

var ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './data/topic1.js',
  './data/topic2.js',
  './data/topic3.js',
  './data/topic4.js',
  './data/topic5.js',
  './data/topic6.js',
  './data/topic7.js',
  './shared/jjam-switcher.js',
  './favicon.svg',
  './assets/fonts/PretendardVariable.subset.woff2'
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
  var url = new URL(e.request.url);
  // 다른 출처는 건드리지 않는다. 자매 사이트는 다른 출처가 아니라 같은 주소의 다른 폴더다(위 PREFIX 주석).
  if (url.origin !== self.location.origin) return;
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
