import test from 'node:test';
import assert from 'node:assert/strict';
import { checkItem, checkSet, checkOrphans, validate } from './validate-data.mjs';

const MAKER = '제조사 상품 이미지';
const COMMONS = 'https://commons.wikimedia.org/wiki/File:Gyeongbokgung.jpg';
const always = { exists: () => true };

const free = (over = {}) => ({
  id: 'korea-01', topic: '국내 랜드마크', level: 'easy', answer: '독도', also: [],
  hint: 'ㄷㄷ · 동쪽 끝에 있는 섬',
  photo: { file: 'assets/photos/korea-01.webp', author: 'Kim', license: 'CC BY-SA 4.0', source: COMMONS },
  ...over,
});
const snack = (over = {}) => ({
  id: 'snack-01', topic: '과자', level: 'easy', answer: '고래밥', also: [],
  hint: 'ㄱㄹㅂ · 바다 동물 모양 과자',
  photo: { file: 'assets/photos/snack-01.webp', author: '빙그레', license: MAKER, source: 'https://www.bing.co.kr/a.png', modified: '이름을 가림' },
  reveal: { file: 'assets/photos/snack-01-reveal.webp' },
  ...over,
});
const withPhoto = (item, patch) => ({ ...item, photo: { ...item.photo, ...patch } });
const errs = (item, ctx = always) => checkItem(item, ctx);

test('좋은 문항은 오류가 없다', () => {
  assert.deepEqual(errs(free()), []);
  assert.deepEqual(errs(snack()), []);
});

test('hint 초성이 정답과 다르면 오류', () => {
  assert.ok(errs(free({ hint: 'ㅂㅂ · 동쪽 끝에 있는 섬' })).length > 0);
  assert.ok(errs(free({ hint: 'ㄷㄷ' })).length > 0);
});

test('한글이 없는 정답(RM)은 초성 없이 설명만 있으면 된다', () => {
  assert.deepEqual(errs(free({ id: 'korea-02', answer: 'RM', hint: '방탄소년단의 리더' })), []);
  assert.ok(errs(free({ answer: 'RM', hint: '' })).length > 0);
});

test('초성 사이 띄어쓰기는 무시한다', () => {
  assert.ok(errs(free({ answer: "부르즈 할리파", hint: "ㅂㄹㅈ · x" })).length > 0);
  assert.deepEqual(errs(free({ answer: '부르즈 할리파', hint: 'ㅂㄹㅈㅎㄹㅍ · 세계에서 가장 높은 건물' })), []);
  assert.deepEqual(errs(free({ answer: '부르즈 할리파', hint: 'ㅂㄹㅈ ㅎㄹㅍ · 세계에서 가장 높은 건물' })), []);
});

test('제조사 라이선스는 과자·아이스크림에만', () => {
  assert.ok(errs(withPhoto(free(), { license: MAKER })).length > 0);
  assert.deepEqual(errs(snack()), []);
  assert.ok(errs(withPhoto(snack(), { license: 'CC BY 4.0' })).length > 0);
});

test('reveal 은 과자·아이스크림에만, 그리고 반드시', () => {
  const noReveal = snack(); delete noReveal.reveal;
  assert.ok(errs(noReveal).length > 0);
  assert.ok(errs(free({ reveal: { file: 'assets/photos/korea-01-reveal.webp' } })).length > 0);
});

test('출처 주소 규칙', () => {
  assert.ok(errs(withPhoto(free(), { source: 'https://example.com/a.jpg' })).length > 0);
  assert.deepEqual(errs(withPhoto(snack(), { source: 'https://image.nongshim.com/x.png' })), []);
  assert.ok(errs(withPhoto(snack(), { source: 'http://x.com/a' })).length > 0);
});

test('자유 라이선스 정규식', () => {
  for (const ok of ['CC0', 'Public domain', 'CC BY 2.5', 'CC BY-SA 2.5', 'CC BY-SA 3.0', 'CC BY 4.0', 'CC BY-SA 2.0 kr', 'KOGL Type 1']) {
    assert.deepEqual(errs(withPhoto(free(), { license: ok })), [], ok);
  }
  for (const bad of ['CC BY-NC 4.0', 'All rights reserved', '', 'CC BY 5.0']) {
    assert.ok(errs(withPhoto(free(), { license: bad })).length > 0, bad);
  }
});

test('파일이 없으면 오류', () => {
  assert.ok(errs(free(), { exists: () => false }).length > 0);
  const onlyReveal = { exists: (f) => !f.includes('reveal') };
  assert.ok(errs(snack(), onlyReveal).length > 0);
});

test('값 오류: 주제·난이도·id·정답', () => {
  assert.ok(errs(free({ topic: '없는주제' })).length > 0);
  assert.ok(errs(free({ level: 'impossible' })).length > 0);
  assert.ok(errs(free({ id: 'snack-01' })).length > 0);
  assert.ok(errs(free({ answer: '' })).length > 0);
  assert.ok(errs(free({ also: 'x' })).length > 0);
  assert.ok(errs(withPhoto(free(), { author: '' })).length > 0);
  assert.ok(errs(withPhoto(free(), { author: 'A &amp; B' })).length > 0);
});

test('id 중복', () => {
  assert.ok(checkSet([free(), free()], {}).length > 0);
  assert.deepEqual(checkSet([free(), free({ id: 'korea-02' })], {}), []);
});

test('주제별 문항 수가 목표와 다르면 오류', () => {
  const items = [free(), free({ id: 'korea-02' })];
  assert.deepEqual(checkSet(items, { counts: { '국내 랜드마크': 2 } }), []);
  assert.ok(checkSet(items, { counts: { '국내 랜드마크': 3 } }).length > 0);
  assert.ok(checkSet(items, { counts: { '국내 랜드마크': 2, 과자: 20 } }).length > 0);
});

test('아무도 안 쓰는 파일은 오류', () => {
  const items = [snack()];
  const used = ['assets/photos/snack-01.webp', 'assets/photos/snack-01-reveal.webp'];
  assert.deepEqual(checkOrphans(items, used), []);
  assert.ok(checkOrphans(items, [...used, 'assets/photos/stray.webp']).length > 0);
});

test('validate 는 모두 합친다', () => {
  const items = [free()];
  const ctx = { exists: () => true, counts: { '국내 랜드마크': 1 }, files: ['assets/photos/korea-01.webp'] };
  assert.deepEqual(validate(items, ctx), []);
  assert.ok(validate(items, { ...ctx, files: [...ctx.files, 'assets/people/x.webp'] }).length > 0);
});
