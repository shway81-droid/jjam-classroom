// 첫 화면 카드 그리기가 부르는 함수가 모두 있는가 — 지운 기능의 함수를 부르면 카드가 하나도 안 나온다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('카드를 그리는 함수가 부르는 것이 모두 첫 화면에 있다', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const body = html.match(/function renderCards\(games\) \{[\s\S]*?\n    \}/)[0];
  for (const [, name] of body.matchAll(/(?<![.\w])([a-z]\w*)\(/g)) {
    if (['function', 'if', 'for', 'return'].includes(name)) continue;
    assert.ok(new RegExp(`function ${name}\\(`).test(html), `${name}() 가 없습니다`);
  }
});

test('게임마다 첫 화면 카드 그림이 있다 (없으면 npm run gen:thumbs)', () => {
  for (const f of JSON.parse(readFileSync(new URL('../games/registry.json', import.meta.url), 'utf8'))) assert.ok(existsSync(new URL(`../assets/thumbs/${f}.jpg`, import.meta.url)), `assets/thumbs/${f}.jpg 가 없습니다`);
});
