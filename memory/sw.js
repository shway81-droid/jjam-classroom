/* 짬짬이 기억력 — 오프라인 캐시 (받아쓰기 sw.js 를 복사해 이름만 바꿨다)

   틀(페이지·스타일·모듈·데이터)은 network-first: 인터넷이 있으면 늘 새 내용을 받아 캐시를 갱신하고,
   끊기면 캐시로 답한다. 문장을 고쳐 배포했을 때 선생님이 옛 문장을 계속 보는 일이 없어야 한다.
   소리(audio/)는 cache-first 로 소리 캐시(SOUNDS)에 둔다 — 파일 이름에 소리 해시가 있어
   소리를 다시 만들면 이름이 바뀌므로 옛 소리가 남지 않는다. 소리는 미리 받지 않는다(문장을 낼 때
   app.js 가 그 문장의 소리를 받는다). */
var CACHE = 'jjam-memory-v1';
// 소리 캐시 이름은 CACHE…·VERSION 으로 시작하면 안 된다 — 발행 확인이 첫 'CACHE = …' 를 발행 버전으로 읽는다.
var SOUNDS = 'jjam-memory-sounds';
// 짬짬이 사이트들은 모두 같은 주소(shway81-droid.github.io)의 폴더라 캐시 저장소를 함께 쓴다.
// 그래서 activate 는 이 접두어로 시작하는 기억력 자기 옛 캐시만 지운다(소리 캐시는 남긴다).
var PREFIX = 'jjam-memory-';

var ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/audio.js',
  './js/banned.js',
  './js/board.js',
  './js/fx.js',
  './js/game.js',
  './js/hangul.js',
  './js/ime.js',
  './js/judge.js',
  './js/keyboard.js',
  './js/pick.js',
  './js/sfx.js',
  './js/stages.js',
  './js/store.js',
  './js/teacher.js',
  './js/view.js',
  './shared/jjam-switcher.js',
  './data/sentences.json',
  './data/voice.json',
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
      return Promise.all(keys.filter(function (k) { return k.startsWith(PREFIX) && k !== CACHE && k !== SOUNDS; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  // 다른 출처는 건드리지 않는다. 자매 사이트는 다른 출처가 아니라 같은 주소의 다른 폴더다(위 PREFIX 주석).
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/audio/') !== -1) {
    e.respondWith(
      caches.open(SOUNDS).then(function (c) {
        return c.match(e.request).then(function (hit) {
          return hit || fetch(e.request).then(function (res) {
            if (res.ok) c.put(e.request, res.clone());
            return res;
          });
        });
      })
    );
    return;
  }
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
