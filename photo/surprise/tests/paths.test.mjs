// 열려라 사진은 짬짬이 사진 폴더 안의 한 쪽(photo/surprise/)이다. 사진의 모듈·데이터를 복제하지 않고
// 상대 주소로 그대로 불러 쓰므로, 주소가 하나라도 어긋나면 브라우저에서 import 가 실패해 화면 전체가 안 뜬다.
// 앱(app.js)·정답 창(answer.js)은 DOM 에 닿아 node 에서 불러 볼 수 없으니, 주소가 가리키는 파일이 있는지를 본다.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadItems } from '../js/data.js';

const JS = new URL('../js/', import.meta.url);

test('surprise/js 의 import 주소가 모두 실제 파일을 가리킨다', () => {
  for (const f of readdirSync(JS).filter((f) => f.endsWith('.js'))) {
    const src = readFileSync(new URL(f, JS), 'utf8');
    for (const [, spec] of src.matchAll(/\bfrom\s+'([^']+)'/g)) {
      const at = new URL(spec, new URL(f, JS));
      assert.ok(existsSync(at), `${f}: '${spec}' 가 가리키는 ${fileURLToPath(at)} 가 없습니다`);
    }
  }
});

test('loadItems 의 기본 주소는 사진 폴더의 data/photos.json 이다', async () => {
  let asked;
  await loadItems(async (u) => {
    asked = u;
    return { ok: true, status: 200, json: async () => ({ items: [] }) };
  });
  // 주소는 쪽(surprise/index.html·answer.html)을 기준으로 풀린다.
  const at = new URL(asked, new URL('../index.html', import.meta.url));
  assert.equal(fileURLToPath(at), fileURLToPath(new URL('../../data/photos.json', import.meta.url)));
});

test('사진 파일 앞에 붙이는 PHOTO_BASE 는 사진 폴더(한 칸 위)다', () => {
  for (const f of ['app.js', 'answer.js']) {
    const src = readFileSync(new URL(f, JS), 'utf8');
    assert.match(src, /const PHOTO_BASE = '\.\.\/';/, `${f} 의 PHOTO_BASE 가 '../' 가 아닙니다`);
  }
});
