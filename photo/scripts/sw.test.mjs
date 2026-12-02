// sw.js 미리 받기 목록 테스트 — 오프라인에서 앱이 뜨는가
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const assets = [...sw.matchAll(/'(\.\/[^']*)'/g)].map((m) => m[1]);

// 모듈 하나라도 빠지면 import 가 실패해 앱 전체가 안 뜬다. 온라인으로 한 번만
// 열고 교실에서 오프라인이 되면 바로 그 상황이다.
test('js/ 의 모듈이 모두 미리 받기 목록에 있다', () => {
  for (const f of readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js'))) {
    assert.ok(assets.includes(`./js/${f}`), `sw.js ASSETS 에 ./js/${f} 가 없습니다`);
  }
});

test('미리 받기 목록의 파일이 모두 실제로 있다', () => {
  for (const a of assets) {
    if (a === './') continue;
    assert.ok(existsSync(join(root, a)), `${a} 파일이 없습니다 — 설치가 통째로 실패합니다`);
  }
});

test('index.html·answer.html 이 부르는 로컬 스크립트·스타일이 목록에 있다', () => {
  for (const page of ['index.html', 'answer.html']) {
    assert.ok(assets.includes(`./${page}`), `sw.js ASSETS 에 ./${page} 가 없습니다`);
    const html = readFileSync(join(root, page), 'utf8');
    const refs = [
      ...[...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]),
      ...[...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1]),
    ].filter((r) => !/^(https?:)?\/\//.test(r));
    assert.ok(refs.length > 0, `${page} 에서 참조를 하나도 못 찾았습니다`);
    for (const r of refs) {
      assert.ok(assets.includes(`./${r}`), `sw.js ASSETS 에 ./${r} 가 없습니다 (${page})`);
    }
  }
});

test('데이터·폰트는 있고 사진·인물 이미지 폴더는 미리 받지 않는다', () => {
  for (const a of ['./data/photos.json', './assets/fonts/PretendardVariable.subset.woff2']) {
    assert.ok(assets.includes(a), `sw.js ASSETS 에 ${a} 가 없습니다`);
  }
  for (const a of assets) {
    assert.ok(!a.startsWith('./assets/photos/') && !a.startsWith('./assets/people/'), `${a} 는 너무 커서 미리 받지 않습니다`);
  }
});

test('캐시 이름은 jjam-photo-v1', () => {
  assert.match(sw, /var CACHE = 'jjam-photo-v1';/);
});

// sw.js 를 가짜 서비스 워커 환경에서 돌려 activate 가 남기는 캐시 이름을 돌려준다.
async function activateWith(names) {
  const left = new Set(names);
  const on = {};
  const self = {
    addEventListener: (type, fn) => { on[type] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  const caches = { keys: async () => [...left], delete: async (k) => left.delete(k) };
  vm.runInNewContext(sw, { self, caches });
  let job;
  on.activate({ waitUntil: (p) => { job = p; } });
  await job;
  return [...left].sort();
}

// 짬짬이 사이트들은 모두 shway81-droid.github.io 의 폴더라 캐시 저장소를 함께 쓴다.
// 사진을 처음 열거나 다시 발행된 사진을 열 때 다른 사이트가 받아 둔 것이 지워지면 안 된다.
test('activate 는 사진의 옛 캐시만 지우고 다른 사이트 캐시는 남긴다', async () => {
  const others = [
    'jjam-picturebook-c06482e', 'jjam-picturebook-books', // 그림책 틀·미리 받은 책
    'jjam-draw-98fabfa', 'jjam-draw-audio',               // 그리기 틀·음성
    'gyosil-noriplan-c06482e', 'jjamquiz-c06482e', 'jjamvideo-f932c33', 'jjam-story-c06482e',
    'jjam-word-c06482e', 'jjam1min-c06482e', 'jjam-rest-v5', 'ttalkkak-bogyul-c37206e9774f',
  ];
  const left = await activateWith(['jjam-photo-v1', 'jjam-photo-c06482e', 'jjam-photo-b7273a1', ...others]);
  assert.deepEqual(left, ['jjam-photo-v1', ...others].sort());
});
