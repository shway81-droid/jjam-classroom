// 데이터 검증 테스트 — 문항 하나하나를 픽스처로 (계획 Task B3)
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkItem, checkAll, textHash, loadCoverage } from './validate-data.mjs';

const coverage = loadCoverage();

function ctx(over = {}) {
  return {
    pairs: { pairs: [], sameSound: [] },
    coverage,
    voice: { version: 1, credit: '', clips: {} },
    listened: new Set(),
    publish: false,
    exists: () => true,
    ...over,
  };
}

const S5 = { id: 'liaison-s-03', topic: 'liaison', kind: 'sentence', text: '음악 시간이 즐거워요.', pron: '으막 시가니 즐거워요', mark: ['음악', '시간이'] };

// 소리가 있는 voice — 경고(소리 없음)를 빼고 보고 싶을 때
function withSound(item, hash = 'abcdef0123') {
  const v = { normal: { file: `audio/${item.id}-normal-${hash}.mp3`, hash } };
  if (item.kind === 'sentence') v.slow = { file: `audio/${item.id}-slow-${hash}.mp3`, hash };
  return { version: 1, credit: 'AI 음성 — 시험', clips: { [item.id]: { text_hash: textHash(item), ...v } } };
}

test('맞는 5번 문장은 오류가 없다', () => {
  assert.deepEqual(checkItem(S5, ctx()).errors, []);
});

test('같은 글을 3번 주제로 → 뒤 주제의 소리라 오류', () => {
  const r = checkItem({ ...S5, id: 'batchim-s-01', topic: 'batchim' }, ctx());
  assert.ok(r.errors.some((e) => /주제/.test(e)), r.errors.join('\n'));
});

test('1번 낱말 해요 → ㅐ 가 2번 것이라 오류', () => {
  const r = checkItem({ id: 'no-batchim-w-01', topic: 'no-batchim', kind: 'word', text: '해요', pron: '해요', mark: ['해요'] }, ctx());
  assert.ok(r.errors.length > 0);
});

test('5번 문장 끝 느낌표 → 오류', () => {
  const r = checkItem({ ...S5, text: '음악 시간이 즐거워요!' }, ctx());
  assert.ok(r.errors.some((e) => /문장 부호|느낌표|마침표/.test(e)), r.errors.join('\n'));
});

test('억양으로만 묻는 학교 가요? → 물음표 오류', () => {
  const r = checkItem({ id: 'tensing-s-01', topic: 'tensing', kind: 'sentence', text: '학교 가요?', pron: '학꾜 가요', mark: ['학교'] }, ctx());
  assert.equal(r.errors.length, 1, r.errors.join('\n'));
  assert.match(r.errors[0], /물음표/);
});

test('물음표는 의문사가 있으면 된다', () => {
  const r = checkItem({ id: 'tensing-s-02', topic: 'tensing', kind: 'sentence', text: '학교에 언제 가요?', pron: '학꾜에 언제 가요', mark: ['학교에'] }, ctx());
  assert.deepEqual(r.errors, []);
});

test('고양이예요. → 금지 어미', () => {
  const r = checkItem({ id: 'vowels-s-01', topic: 'vowels', kind: 'sentence', text: '고양이예요.', pron: '고양이예요', mark: ['고양이예요'] }, ctx());
  assert.ok(r.errors.some((e) => /소리로 가릴 수 없는/.test(e)), r.errors.join('\n'));
});

test('2번 낱말 돼지 → 오류 없음(돼요 금지에 걸리지 않음)', () => {
  const r = checkItem({ id: 'vowels-w-01', topic: 'vowels', kind: 'word', text: '돼지', pron: '돼지', mark: ['돼지'] }, ctx());
  assert.deepEqual(r.errors, []);
});

test('아라비아 숫자 → 오류', () => {
  const r = checkItem({ id: 'batchim-s-02', topic: 'batchim', kind: 'sentence', text: '고양이 2마리.', pron: '고양이 2마리', mark: ['고양이'] }, ctx());
  assert.ok(r.errors.some((e) => /숫자/.test(e)), r.errors.join('\n'));
});

test('삼 학년이에요. → 오류 두 개 이상(순서 수 단위·금지 어미)', () => {
  const r = checkItem({ id: 'batchim-s-03', topic: 'batchim', kind: 'sentence', text: '삼 학년이에요.', pron: '삼 항녀니에요', mark: ['학년이에요'] }, ctx());
  assert.ok(r.errors.length >= 2, r.errors.join('\n'));
});

test('밥 먹어요. → 비음화(뺀 소리) 오류', () => {
  const r = checkItem({ id: 'liaison-s-04', topic: 'liaison', kind: 'sentence', text: '밥 먹어요.', pron: '밤 머거요', mark: ['먹어요'] }, ctx());
  assert.ok(r.errors.some((e) => /nasal|뺀 소리/.test(e)), r.errors.join('\n'));
});

test('낱말 앉다가 같은 소리 묶음에 있으면 경고 하나', () => {
  const item = { id: 'double-batchim-2-w-01', topic: 'double-batchim-2', kind: 'word', text: '앉다', pron: '안따', mark: ['앉다'] };
  const r = checkItem(item, ctx({ pairs: { pairs: [], sameSound: [['앉다', '안다']] }, voice: withSound(item) }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.warnings.filter((w) => /같은 소리/.test(w)).length, 1, r.warnings.join('\n'));
});

test('숨긴 문항은 소리가 없어도 발행 모드에서 오류가 아니다', () => {
  const r = checkItem({ ...S5, hidden: true }, ctx({ publish: true }));
  assert.deepEqual(r.errors, []);
});

test('소리 없음 + 발행 모드 → 오류, 평소에는 경고', () => {
  assert.ok(checkItem(S5, ctx({ publish: true })).errors.some((e) => /소리/.test(e)));
  const r = checkItem(S5, ctx());
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => /소리/.test(w)));
});

test('듣기 점검을 안 한 소리 → 발행 모드 오류, 점검하면 통과', () => {
  const voice = withSound(S5, '1234567890');
  assert.ok(checkItem(S5, ctx({ voice, publish: true })).errors.some((e) => /듣기 점검/.test(e)));
  assert.deepEqual(checkItem(S5, ctx({ voice, publish: true, listened: new Set(['1234567890']) })).errors, []);
});

test('발행 모드에서 소리 파일이 없으면 오류', () => {
  const voice = withSound(S5, '1234567890');
  const r = checkItem(S5, ctx({ voice, publish: true, listened: new Set(['1234567890']), exists: () => false }));
  assert.ok(r.errors.some((e) => /파일/.test(e)), r.errors.join('\n'));
});

test('글을 고친 뒤 소리를 다시 만들지 않았으면(text_hash 다름) 오류', () => {
  const voice = withSound(S5);
  voice.clips[S5.id].text_hash = '0000000000';
  assert.ok(checkItem(S5, ctx({ voice })).errors.some((e) => /text_hash|다시 만들/.test(e)));
});

test('글 해시는 고정값이다 — 파이썬(scripts/voice) 쪽과 같은 값을 써야 한다', () => {
  assert.equal(textHash({ text: '음악 시간이 즐거워요.' }), 'd9444f974e');
  assert.notEqual(textHash({ text: '음악 시간이 즐거워요.', say: '으막' }), 'd9444f974e');
});

test('6번은 받침 ㄱ·ㄷ·ㅂ 소리 뒤 된소리가 mark 안에 있어야 한다', () => {
  const ok = checkItem({ id: 'tensing-w-01', topic: 'tensing', kind: 'word', text: '학교', pron: '학꾜', mark: ['학교'] }, ctx());
  assert.deepEqual(ok.errors, []);
  const bad = checkItem({ id: 'tensing-w-02', topic: 'tensing', kind: 'word', text: '물고기', pron: '물꼬기', mark: ['물고기'] }, ctx());
  assert.ok(bad.errors.some((e) => /ㄱ·ㄷ·ㅂ/.test(e)), bad.errors.join('\n'));
});

test('12번은 짝 낱말 하나가 mark 에, 두 낱말 뜻이 gloss 에', () => {
  const pairs = { pairs: [{ words: ['반드시', '반듯이'], pron: '반드시' }], sameSound: [] };
  const item = {
    id: 'homophone-s-01', topic: 'homophone', kind: 'sentence', text: '책상 앞에 반듯이 앉아요.',
    pron: '책쌍 아페 반드시 안자요', mark: ['반듯이'], gloss: { 반듯이: '바르게', 반드시: '꼭' },
  };
  assert.deepEqual(checkItem(item, ctx({ pairs })).errors, []);
  const noGloss = checkItem({ ...item, gloss: { 반듯이: '바르게' } }, ctx({ pairs }));
  assert.ok(noGloss.errors.some((e) => /gloss/.test(e)), noGloss.errors.join('\n'));
});

test('checkAll — id 중복, 크레딧, voice.json 에만 남은 문항', () => {
  const voice = withSound(S5);
  voice.credit = '';
  voice.clips['old-s-01'] = { text_hash: 'x' };
  const r = checkAll({ items: [S5, S5], pairs: { pairs: [], sameSound: [] }, voice, listened: new Set() }, ctx());
  assert.ok(r.errors.some((e) => /중복/.test(e)), r.errors.join('\n'));
  assert.ok(r.errors.some((e) => /AI 음성/.test(e)), r.errors.join('\n'));
  assert.ok(r.warnings.some((w) => /old-s-01/.test(w)), r.warnings.join('\n'));
});

test('짝 목록 — 두 낱말이 짝의 발음으로 설명되어야 한다', () => {
  const r = checkAll({ items: [], pairs: { pairs: [{ words: ['가르치다', '가리키다'], pron: '가르치다' }], sameSound: [] },
    voice: { version: 1, credit: '', clips: {} }, listened: new Set() }, ctx());
  assert.ok(r.errors.some((e) => /가리키다/.test(e)), r.errors.join('\n'));
});
