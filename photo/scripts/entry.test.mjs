// 열려라 사진(surprise/) 들어가는 곳 — 칠판 밖, 안내 띠 줄 오른쪽의 카드 한 장.
// 칠판(#home-groups)은 사진 놀이의 주제만 꽂는 자리다. 입구를 주제 카드처럼 꽂아 두었더니 다른 놀이로 보이지 않았다(2026-12-07).
// 입구는 index.html 에 그대로 적는다 — photos.json 을 못 불러와 칠판이 비어도 입구는 보여야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const app = readFileSync(join(root, 'js', 'app.js'), 'utf8');

// <section id="screen-home"> … </section> 만 잘라 본다.
const home = html.slice(html.indexOf('id="screen-home"'), html.indexOf('</section>', html.indexOf('id="screen-home"')));

test('홈 화면에 열려라 사진으로 가는 링크가 있다', () => {
  const m = home.match(/<a\b[^>]*href="surprise\/"[^>]*>([\s\S]*?)<\/a>/);
  assert.ok(m, '홈(#screen-home) 안에 href="surprise/" 링크가 없습니다');
  assert.match(m[1], /열려라 사진/, '입구 글자에 "열려라 사진"이 없습니다');
});

test('입구는 칠판(#home-groups) 밖, 칠판보다 위에 있다', () => {
  const link = home.indexOf('href="surprise/"');
  const board = home.indexOf('id="home-groups"');
  assert.ok(board > 0, '#home-groups 가 없습니다');
  assert.ok(link >= 0 && link < board, '입구가 칠판보다 위(안내 띠 줄)에 있어야 1280×720 화면에서 스크롤 없이 보입니다');
});

test('칠판을 그리는 app.js 는 입구를 더하지 않는다', () => {
  assert.doesNotMatch(app, /surpriseCard/, 'app.js 에 칠판 카드(surpriseCard)가 남아 있습니다');
  assert.doesNotMatch(app, /['"]surprise\//, 'app.js 가 surprise/ 링크를 만듭니다 — 입구는 index.html 에만 둡니다');
});
