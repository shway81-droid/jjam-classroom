// sw.js 테스트 — 오프라인에서 앱이 뜨는가, 발행 확인이 버전을 읽는가, 남의 캐시를 지우지 않는가
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const assets = [...sw.matchAll(/'(\.\/[^']*)'/g)].map((m) => m[1]);

// 모듈 하나라도 빠지면 import 가 실패해 앱 전체가 안 뜬다.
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

test('index.html 이 부르는 로컬 스크립트·스타일이 목록에 있다', () => {
  assert.ok(assets.includes('./index.html'));
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const refs = [
    ...[...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1]),
  ].filter((r) => !/^(https?:)?\/\//.test(r));
  assert.ok(refs.length > 0, 'index.html 에서 참조를 하나도 못 찾았습니다');
  for (const r of refs) assert.ok(assets.includes(`./${r}`), `sw.js ASSETS 에 ./${r} 가 없습니다`);
});

test('데이터·폰트는 있고, 소리와 선생님용 파일은 미리 받지 않는다', () => {
  for (const a of ['./data/sentences.json', './data/voice.json', './assets/fonts/PretendardVariable.subset.woff2']) {
    assert.ok(assets.includes(a), `sw.js ASSETS 에 ${a} 가 없습니다`);
  }
  for (const a of assets) {
    assert.ok(!a.startsWith('./audio/'), `${a} — 소리는 미리 받지 않습니다`);
    assert.ok(!/voice-picks|listened/.test(a), `${a} — 듣기 점검용 파일은 화면에 쓰지 않습니다`);
  }
});

test('캐시 이름은 jjam-memory-v1 이고, 발행 확인 정규식에 정확히 한 번 걸린다', () => {
  assert.match(sw, /var CACHE = 'jjam-memory-v1';/);
  assert.equal([...sw.matchAll(/(CACHE(_NAME)?|VERSION) = '[^']*'/g)].length, 1);
  assert.match(sw, /var SOUNDS = 'jjam-memory-sounds';/);
});

test('activate 는 자기 접두어로 거르고, 남의 캐시까지 지우는 옛 꼴이 없다', () => {
  assert.ok(sw.includes("'jjam-memory-'"));
  assert.ok(!sw.includes('filter(function (k) { return k !== CACHE; })'));
});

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
test('activate 는 기억력의 옛 틀 캐시만 지우고 소리 캐시·다른 사이트 캐시는 남긴다', async () => {
  const others = [
    'jjam-picturebook-c06482e', 'jjam-picturebook-books', 'jjam-draw-98fabfa', 'jjam-draw-audio',
    'jjam-photo-c06482e', 'jjam-dictation-c06482e', 'jjam-dictation-sounds', 'gyosil-noriplan-c06482e', 'jjamquiz-c06482e', 'jjam-word-c06482e', 'jjam-rest-v5',
  ];
  const left = await activateWith(['jjam-memory-v1', 'jjam-memory-sounds', 'jjam-memory-c06482e', 'jjam-memory-b7273a1', ...others]);
  assert.deepEqual(left, ['jjam-memory-v1', 'jjam-memory-sounds', ...others].sort());
});
