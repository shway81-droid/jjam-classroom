// sw.js 미리 받기 목록 테스트 — 오프라인에서 앱이 뜨는가
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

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
