// 화면 시험 — 칠판의 기본 화면 키보드가 뜨지 않게, 브라우저 기본 음성을 쓰지 않게
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');

// 입력 요소에 포커스가 가면 전자칠판의 OS 화면 키보드가 떠 문제 화면을 가린다. 글자는 div 와 가짜 커서로만 보인다.
test('index.html 에 입력 요소가 없다', () => {
  assert.ok(!/<input/i.test(html), '<input> 이 있습니다');
  assert.ok(!/<textarea/i.test(html), '<textarea> 가 있습니다');
  assert.ok(!/contenteditable/i.test(html), 'contenteditable 이 있습니다');
});

test('js/ 어디에도 speechSynthesis 가 없다', () => {
  for (const f of readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js'))) {
    const src = readFileSync(join(root, 'js', f), 'utf8');
    assert.ok(!src.includes('speechSynthesis'), `js/${f} 에 speechSynthesis 가 있습니다`);
  }
});

test('js/ 가 입력 요소를 만들지 않는다', () => {
  for (const f of readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js'))) {
    const src = readFileSync(join(root, 'js', f), 'utf8');
    assert.ok(!/createElement\(\s*['"](input|textarea)['"]/.test(src), `js/${f} 가 입력 요소를 만듭니다`);
    assert.ok(!/contentEditable|contenteditable/.test(src), `js/${f} 가 contenteditable 을 씁니다`);
  }
});

test('머리띠는 자매 사이트와 같은 틀이다', () => {
  assert.match(html, /<div class="jjam-switch" data-site="listen"><\/div>/);
  assert.match(html, /<script src="shared\/jjam-switcher\.js" defer><\/script>/);
  assert.match(html, /id="btn-fs"/);
});
