/* 짬짬이 글쓰기 — 오프라인 캐시

   틀(페이지·스타일·모듈·주제 목록)은 network-first: 인터넷이 있으면 늘 새 내용을 받아 캐시를 갱신하고,
   끊기면 캐시로 답한다. 주제를 고쳐 배포했을 때 칠판과 학생 기기의 번호가 어긋나는 일이 없어야 한다.
   그림·소리 파일이 없다 — 뽑기 기계는 js/claw.js 가 그리고 효과음은 js/sound.js 가 합성한다.
   쓴 글은 캐시에도 서버에도 가지 않는다(그 기기의 localStorage 에만). */
var CACHE = 'jjam-writing-v1';
// 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 쓴다.
// 그래서 activate 는 이 접두어로 시작하는 글쓰기 자기 옛 캐시만 지운다.
var PREFIX = 'jjam-writing-';

var ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/flow.js',
  './js/cut.js',
  './js/count.js',
  './js/prompts.js',
  './js/claw.js',
  './js/store.js',
  './js/sound.js',
  './data/prompts.json',
  './shared/jjam-switcher.js',
  './favicon.svg',
  './manifest.json',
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
