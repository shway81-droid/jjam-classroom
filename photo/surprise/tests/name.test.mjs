// 이 놀이의 이름은 '열려라 사진'이다(2026-12-07, 옛 이름 깜짝사진).
// 주소·폴더(surprise/)·저장 이름·정답 창 채널은 화면에 안 보여 그대로 두고, 화면에 보이는 글자만 바꿨다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const index = read('index.html');
const answer = read('answer.html');

const textOf = (html, re) => (html.match(re) || [, ''])[1];

test('화면에 보이는 쪽에 옛 이름(깜짝사진)이 남지 않았다', () => {
  // js/ 도 본다 — 화면 글자를 써 넣는 모듈이다.
  const js = readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`);
  for (const f of ['index.html', 'answer.html', 'favicon.svg', ...js]) {
    assert.doesNotMatch(read(f), /깜짝\s?사진/, `${f} 에 옛 이름 "깜짝사진"이 남아 있습니다`);
  }
});

test('놀이 화면의 탭 제목·머리글·준비 화면 제목이 열려라 사진이다', () => {
  assert.match(textOf(index, /<title>([^<]*)<\/title>/), /열려라 사진/, '탭 제목');
  assert.match(textOf(index, /class="brand-name">([^<]*)</), /열려라 사진/, '머리글 이름');
  assert.match(textOf(index, /class="setup-title">([^<]*)</), /열려라 사진/, '준비 화면 제목');
  assert.match(textOf(index, /property="og:title" content="([^"]*)"/), /열려라 사진/, '공유 제목');
});

test('정답 창의 탭 제목이 열려라 사진이다', () => {
  assert.match(textOf(answer, /<title>([^<]*)<\/title>/), /열려라 사진/);
});
