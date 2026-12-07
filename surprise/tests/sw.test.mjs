// sw.js — 오프라인 앱 쉘 목록과 activate 캐시 정리 테스트.
// 깜짝사진은 자기 모듈 + 짬짬이 사진(../photo/)의 모듈·데이터에도 기대므로, 그 둘을 모두 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
// './...' 와 '../...'(사진 폴더) 둘 다 뽑는다.
const assets = [...sw.matchAll(/'(\.\.?\/[^']*)'/g)].map((m) => m[1]);

// 모듈 하나라도 빠지면 import 가 실패해 앱 전체가 안 뜬다.
test('surprise/js 의 모듈이 모두 미리 받기 목록에 있다', () => {
  for (const f of readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js'))) {
    assert.ok(assets.includes(`./js/${f}`), `sw.js ASSETS 에 ./js/${f} 가 없습니다`);
  }
});

// 깜짝사진이 기대는 짬짬이 사진 모듈·데이터(오프라인에 반드시 캐시돼야 import 가 산다).
test('깜짝사진이 쓰는 ../photo 모듈·데이터가 목록에 있다', () => {
  for (const a of [
    '../photo/js/topics.js', '../photo/js/credit.js', '../photo/js/pick.js',
    '../photo/js/roster.js', '../photo/js/sound.js', '../photo/data/photos.json',
  ]) {
    assert.ok(assets.includes(a), `sw.js ASSETS 에 ${a} 가 없습니다`);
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

test('폰트·데이터는 있고, 큰 사진 폴더는 미리 받지 않는다', () => {
  assert.ok(assets.includes('./assets/fonts/PretendardVariable.subset.woff2'), '폰트가 목록에 없습니다');
  for (const a of assets) {
    assert.ok(
      !a.startsWith('../photo/assets/photos/') && !a.startsWith('../photo/assets/people/'),
      `${a} 는 너무 커서 미리 받지 않습니다`,
    );
  }
});

test('캐시 이름은 jjam-surprise-v1', () => {
  assert.match(sw, /var CACHE = 'jjam-surprise-v1';/);
});

// sw.js 를 가짜 서비스 워커 환경에서 돌려 activate 가 남기는 캐시 이름을 돌려준다.
async function activateWith(names) {
  const left = new Set(names);
  const on = {};
  const self = {
    addEventListener: (type, fn) => { on[type] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    location: { origin: 'https://shway81-droid.github.io' },
  };
  const caches = { keys: async () => [...left], delete: async (k) => left.delete(k) };
  vm.runInNewContext(sw, { self, caches });
  let job;
  on.activate({ waitUntil: (p) => { job = p; } });
  await job;
  return [...left].sort();
}

// 짬짬이 사이트들은 모두 shway81-droid.github.io 의 폴더라 캐시 저장소를 함께 쓴다.
// 깜짝사진이 켜질 때 그림책이 받아 둔 책이나 사진이 본 사진 캐시를 지우면 안 된다.
test('activate 는 깜짝사진 자기 옛 캐시만 지우고 다른 사이트 캐시는 남긴다', async () => {
  const others = [
    'jjam-photo-c06482e', 'jjam-photo-b7273a1',           // 짬짬이 사진(이름이 가장 비슷해 위험)
    'jjam-picturebook-c06482e', 'jjam-picturebook-books', // 그림책 틀·미리 받은 책
    'jjam-draw-98fabfa', 'jjam-draw-audio',               // 그리기 틀·음성
    'gyosil-noriplan-c06482e', 'jjamquiz-c06482e', 'jjamvideo-f932c33', 'jjam-story-c06482e',
    'jjam-word-c06482e', 'jjam1min-c06482e', 'jjam-dictation-c06482e',
  ];
  const left = await activateWith(['jjam-surprise-v1', 'jjam-surprise-c06482e', 'jjam-surprise-b7273a1', ...others]);
  assert.deepEqual(left, ['jjam-surprise-v1', ...others].sort());
});
