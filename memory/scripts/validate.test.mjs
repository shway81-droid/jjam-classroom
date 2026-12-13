// 문장 검증 시험 — 픽스처 하나하나(스펙 8절)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validate, textHash } from './validate-data.mjs';

const ok = { id: 's02-01', stage: 2, text: '오리가 피자를 굽는다' };
const S11 = {
  id: 's11-01', stage: 11,
  text: '교장 선생님의 모자에서 비둘기 일곱 마리가 나왔다. 그중 한 마리는 영어를 할 줄 안다',
  num: ['일곱', '한'],
  alt: [
    '교장 선생님의 모자에서 비둘기 7마리가 나왔다. 그중 1마리는 영어를 할 줄 안다',
    '교장 선생님의 모자에서 비둘기 7마리가 나왔다. 그중 한 마리는 영어를 할 줄 안다',
    '교장 선생님의 모자에서 비둘기 일곱 마리가 나왔다. 그중 1마리는 영어를 할 줄 안다',
  ],
};
const run = (sentences, voice = { version: 1, credit: '', clips: {} }, listened = new Set(), opt = {}) =>
  validate({ version: 1, sentences }, voice, listened, opt);

test('sentences.json 은 오류가 없다', () => {
  const d = JSON.parse(fs.readFileSync(new URL('../data/sentences.json', import.meta.url), 'utf8'));
  assert.deepEqual(validate(d, { clips: {} }, new Set(), {}), []);
});

test('맞는 문장은 오류가 없다', () => assert.deepEqual(run([ok]), []));

test('음절 수가 범위 밖이면 오류', () => {
  assert.ok(run([{ ...ok, text: '오리가 굽는다' }]).length > 0);
});

test('허용 안 된 글자(3·~)는 오류', () => {
  assert.ok(run([{ ...ok, text: '오리가 피자를 3개 굽는다' }]).length > 0);
  assert.ok(run([{ ...ok, text: '오리가 피자를 굽는다~' }]).length > 0);
});

test('id 와 stage 가 맞지 않으면 오류', () => {
  assert.ok(run([{ ...ok, stage: 3 }]).length > 0);
  assert.ok(run([{ ...ok, id: 'x2-01' }]).length > 0);
});

test('num 만 있고 alt 가 없으면 오류, alt 만 있고 num 이 없어도 오류', () => {
  const s = { id: 's08-01', stage: 8, text: '펭귄 세 마리가 수요일마다 수영장에서 라면을 끓여 먹는다' };
  assert.ok(run([{ ...s, num: ['세'] }]).length > 0);
  assert.ok(run([{ ...s, alt: ['펭귄 3마리가 수요일마다 수영장에서 라면을 끓여 먹는다'] }]).length > 0);
});

test('num 항목이 text 에 없거나 alt 에 숫자가 없으면 오류', () => {
  const s = { id: 's08-01', stage: 8, text: '펭귄 세 마리가 수요일마다 수영장에서 라면을 끓여 먹는다' };
  assert.ok(run([{ ...s, num: ['네'], alt: ['펭귄 4마리가 수요일마다 수영장에서 라면을 끓여 먹는다'] }]).length > 0);
  assert.ok(run([{ ...s, num: ['세'], alt: ['펭귄 세 마리가 수요일마다 수영장에서 라면을 끓여 먹는다'] }]).length > 0);
});

test('같은 text 가 두 번이면 오류, id 가 겹쳐도 오류', () => {
  assert.ok(run([ok, { ...ok, id: 's02-02' }]).length > 0);
  assert.ok(run([ok, { ...ok, text: '오리가 피자를 먹는다' }]).length > 0);
});

test('금칙어는 오류', () => {
  assert.ok(run([{ ...ok, text: '오리가 바보를 굽는다' }]).length > 0);
});

test('--publish 에서 소리가 없으면 오류, 평소엔 통과', () => {
  assert.deepEqual(run([ok]), []);
  assert.ok(run([ok], undefined, undefined, { publish: true }).length > 0);
});

test('--publish — 숨기지 않은 문장이 단계마다 20개 이상이어야 한다', () => {
  const e = run([ok], undefined, undefined, { publish: true });
  assert.ok(e.some((m) => /20/.test(m)), e.join('\n'));
});

test('--publish — 글 해시·소리 해시·크레딧까지 맞으면 그 문장의 소리 오류는 없다', () => {
  const h = 'abcdef0123';
  const voice = { credit: 'AI 음성 — 시험', clips: { [ok.id]: { text_hash: textHash(ok), file: `audio/${ok.id}-${h}.mp3` } } };
  const e = run([ok], voice, new Set([h]), { publish: true });
  assert.ok(!e.some((m) => m.startsWith(ok.id)), e.join('\n'));
  // 글이 바뀐 뒤
  const stale = { ...voice, clips: { [ok.id]: { ...voice.clips[ok.id], text_hash: '0000000000' } } };
  assert.ok(run([ok], stale, new Set([h]), { publish: true }).some((m) => m.startsWith(ok.id)));
  // 듣기 점검 안 함
  assert.ok(run([ok], voice, new Set(), { publish: true }).some((m) => m.startsWith(ok.id)));
  // 크레딧
  assert.ok(run([ok], { ...voice, credit: '' }, new Set([h]), { publish: true }).some((m) => /credit|크레딧/.test(m)));
});

test('num 이 앞 어절에도 있어 헷갈리면 오류', () => {
  const s = { id: 's08-01', stage: 8, text: '세상에서 가장 큰 펭귄 세 마리가 수영장에서 라면을 먹는다', num: ['세'], alt: ['세상에서 가장 큰 펭귄 3마리가 수영장에서 라면을 먹는다'] };
  assert.ok(run([s]).some((m) => /헷갈/.test(m)));
});

test('alt 의 금칙어·허용 안 된 글자는 오류', () => {
  const s = { id: 's08-01', stage: 8, text: '펭귄 세 마리가 수요일마다 수영장에서 라면을 끓여 먹는다', num: ['세'] };
  assert.ok(run([{ ...s, alt: ['펭귄 3마리가 수요일마다 바보 수영장에서 라면을 끓여 먹는다'] }]).length > 0);
  assert.ok(run([{ ...s, alt: ['펭귄 3마리가 수요일마다 수영장에서 라면을 끓여 먹는다~'] }]).length > 0);
});

test('띄어쓰기·부호만 다른 같은 문장은 중복 오류', () => {
  assert.ok(run([ok, { ...ok, id: 's02-02', text: '오리가피자를 굽는다.' }]).some((m) => /text/.test(m)));
});

test('s11-01 — 숫자만 쓴 것·섞어 쓴 것 모두 통과', async () => {
  const { judge } = await import('../js/judge.js');
  // 시험용으로 data/sentences.json 에 있던 s11-01 을 여기로 옮겼다(진짜 문장으로 바뀌어도 같은 동작을 시험하도록).
  const d = S11;
  assert.deepEqual(run([d]), []);
  const t = d.text;
  for (const inp of [t, t.replace('일곱 마리가', '7마리가').replace('한 마리는', '1마리는'), t.replace('일곱 마리가', '7마리가'), t.replace('한 마리는', '1마리는')]) {
    assert.equal(judge(d, inp).ok, true, inp);
  }
  assert.equal(judge(d, t.replace('일곱', '여덟')).ok, false);
});

test('num 낱말이 어절 첫머리에 num 에 적은 것보다 많이 나오면 오류', () => {
  const s = { id: 's08-01', stage: 8, text: '세 마리와 세 마리가 수요일마다 수영장에서 라면을 먹는다', num: ['세'], alt: ['3마리와 세 마리가 수요일마다 수영장에서 라면을 먹는다'] };
  assert.ok(run([s]).some((m) => /번만/.test(m)), run([s]).join('\n'));
  assert.ok(!run([{ ...s, num: ['세', '세'] }]).some((m) => /번만/.test(m)));
});
