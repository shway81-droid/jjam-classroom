/* 짬짬이 사진 — 오프라인 캐시 (FR-09)

   network-first 전략: 인터넷이 있으면 항상 새 내용을 받아 캐시를 갱신하고,
   끊기면 캐시로 답한다. 사진을 추가해 배포했을 때 선생님이 옛 사진을 계속
   보는 일이 없어야 하므로 cache-first 를 쓰지 않는다.
   사진(assets/photos/·assets/people/)은 미리 받지 않는다 — 너무 크다. 본 것만 아래 fetch 핸들러가 캐시한다.
   열려라 사진(surprise/)은 이 사이트 안의 한 쪽이라 서비스 워커를 따로 두지 않는다 — 이 워커의 범위(사진 폴더
   전체)가 surprise/ 도 덮으므로, 열려라 사진의 쪽·모듈·스타일도 아래 목록에서 함께 미리 받는다. */
var CACHE = 'jjam-photo-v1';
// 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 쓴다.
// 그래서 activate 는 이 접두어로 시작하는 사진 자기 캐시만 지운다 — 그림책이 미리 받은 책 같은
// 다른 사이트의 캐시를 지우지 않게. 발행 때 CACHE 는 'jjam-photo-<커밋 번호>' 가 되므로 접두어는 늘 같다.
var PREFIX = 'jjam-photo-';

var ASSETS = [
  './',
  './index.html',
  './answer.html',
  './css/style.css',
  './css/answer.css',
  './js/app.js',
  './js/answer.js',
  './js/topics.js',
  './js/choseong.js',
  './js/credit.js',
  './js/cover.js',
  './js/pick.js',
  './js/roster.js',
  './js/store.js',
  './js/sound.js',
  './js/team.js',
  './shared/jjam-switcher.js',
  './data/photos.json',
  './favicon.svg',
  './manifest.json',
  './assets/fonts/PretendardVariable.subset.woff2',
  // 열려라 사진 — 사진의 js/·data/·폰트·바로가기는 위에 이미 있다.
  './surprise/',
  './surprise/index.html',
  './surprise/answer.html',
  './surprise/css/app.css',
  './surprise/css/answer.css',
  './surprise/js/app.js',
  './surprise/js/answer.js',
  './surprise/js/data.js',
  './surprise/js/overlay.js',
  './surprise/js/reveal.js',
  './surprise/js/score.js',
  './surprise/js/store.js',
  './surprise/js/topics.js',
  './surprise/favicon.svg'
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
  // 다른 출처는 건드리지 않는다. 자매 사이트는 다른 출처가 아니라 같은 주소의 다른 폴더다(위 PREFIX 주석).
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
