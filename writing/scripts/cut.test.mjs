import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutRange, pages } from '../js/cut.js';

const cut = (t, m, o) => { const r = cutRange(t, m, o); return r ? t.slice(0, r[0]) : null; };

test('sentence — 마지막 문장만', () => {
  assert.equal(cut('나는 갔다. 비가 왔다.', 'sentence'), '나는 갔다. ');
  assert.equal(cut('정말? 그럼! 가자', 'sentence'), '정말? 그럼! ');
  assert.equal(cut('음… 모르겠다', 'sentence'), '음… ');
  assert.equal(cut('그만... 됐어.', 'sentence'), '그만... ');
});

test('sentence — 닫는 따옴표·괄호는 앞 문장에 붙는다', () => {
  assert.equal(cut('"안녕." 나는 웃었다.', 'sentence'), '"안녕." ');
  assert.equal(cut('그는 말했다(작게.) 나도', 'sentence'), '그는 말했다(작게.) ');
});

test('sentence — 줄바꿈도 경계, 끝의 공백은 건너뛴다', () => {
  assert.equal(cut('첫 줄\n둘째 줄', 'sentence'), '첫 줄\n');
  assert.equal(cut('하나. 둘.  \n ', 'sentence'), '하나. ');
});

test('sentence — 마침표 없는 첫 문장이면 그 문장 전체', () => {
  assert.deepEqual(cutRange('아직 쓰는 중', 'sentence'), [0, 7]);
  assert.deepEqual(cutRange('한 문장뿐이다.', 'sentence'), [0, 8]);
});

test('word — 마지막 낱말과 붙은 부호', () => {
  assert.equal(cut('나는 학교에 갔다.', 'word'), '나는 학교에 ');
  assert.equal(cut('나는 학교에  ', 'word'), '나는 ');
  assert.equal(cut('혼자', 'word'), '');
});

test('all · 빈 글', () => {
  assert.deepEqual(cutRange('가 나. 다', 'all'), [0, 6]);
  assert.equal(cutRange('', 'sentence'), null);
  assert.equal(cutRange('  \n ', 'all'), null);
});

test('protectPrefix — 옮겨 적은 첫 문장은 지우지 않는다', () => {
  const starter = '문을 열었더니 교실에 아무도 없었다.';
  assert.equal(cutRange(starter, 'sentence', { protectPrefix: starter.length }), null);
  assert.equal(cutRange(starter + '  ', 'all', { protectPrefix: starter.length }), null);
  assert.equal(cut(starter + ' 나는 놀랐다. 그래서', 'all', { protectPrefix: starter.length }), starter);
  assert.equal(cut(starter + ' 나는', 'sentence', { protectPrefix: starter.length }), starter + ' ');
  assert.equal(cut(starter + '나는', 'word', { protectPrefix: starter.length }), starter);
});

test('pages — 문단으로 나누고 긴 문단은 문장에서 나눈다', () => {
  assert.deepEqual(pages('하나.\n\n둘.'), ['하나.', '둘.']);
  const long = '가나다라마바사. '.repeat(8).trim();
  const out = pages(long, 30);
  assert.ok(out.length > 1);
  assert.ok(out.every((p) => p.length <= 30));
  assert.equal(out.join(' '), long);
  assert.deepEqual(pages(''), []);
});
