// 한글 분석 테스트 — 글(text)과 표준 발음(pron)을 맞대어 소리 바뀜을 찾는가 (계획 Task B2 표)
import test from 'node:test';
import assert from 'node:assert/strict';
import { decompose, syllables } from '../js/hangul.js';
import { analyze, minTopic, inMark, FEATURE_TOPIC, EXCLUDED } from '../js/phon.js';

const types = (r) => [...new Set(r.features.map((f) => f.type))].sort();

// [글, 발음, 특징(순서 없음) — null 이면 보지 않음, 오류 판정]
const TABLE = [
  ['나무', '나무', [], 0],
  ['개미', '개미', ['vowel2'], 0],
  ['의자', '의자', ['vowel2'], 0],
  ['수박', '수박', ['batchim'], 0],
  ['아빠', '아빠', ['double-initial'], 0],
  ['음악', '으막', ['batchim', 'liaison'], 0],
  ['학교', '학꾜', ['batchim', 'tensing'], 0],
  ['물고기', '물꼬기', ['batchim', 'tensing'], 0],
  ['닭', '닥', ['cluster1'], 0],
  ['있다', '읻따', ['cluster1', 'tensing'], 0],
  // 꽃은 첫소리가 ㄲ(쌍자음), 색은 ㅐ — 계획서 표가 빠뜨린 것을 바로잡았다(둘 다 앞 주제의 표기라 주제 판정엔 영향 없음).
  ['꽃', '꼳', ['double-initial', 'batchim', 'coda'], 0],
  ['꽃 위에', '꼬 뒤에', ['double-initial', 'batchim', 'liaison', 'coda', 'vowel2'], 0],
  ['좋아요', '조아요', ['batchim', 'h'], 0],
  ['축하', '추카', ['batchim', 'h'], 0],
  ['많다', '만타', ['cluster2', 'h'], 0],
  ['같이', '가치', ['batchim', 'palatal'], 0],
  ['밥 먹어요', '밤 머거요', ['batchim', 'nasal', 'liaison'], 0],
  ['설날', '설랄', ['batchim', 'lateral'], 0],
  ['색연필', '생년필', ['vowel2', 'batchim', 'nasal', 'n-insert'], 0],
  ['희망', '히망', null, /ㅢ/],
  ['수박', '수방', null, /설명되지 않는 발음 차이/],
  ['나무 아래', '나무아래', null, /띄어쓰기/],
  ['음악 시간이 즐거워요.', '으막 시가니 즐거워요', ['vowel2', 'batchim', 'liaison'], 0],
];

for (const [text, pron, want, err] of TABLE) {
  test(`${text} [${pron}]`, () => {
    const r = analyze(text, pron);
    if (want) assert.deepEqual(types(r), [...want].sort(), JSON.stringify(r.features));
    if (err === 0) assert.deepEqual(r.errors, []);
    else {
      assert.equal(r.errors.length, 1, JSON.stringify(r.errors));
      assert.match(r.errors[0], err);
    }
  });
}

test('된소리: 받침 ㄱ·ㄷ·ㅂ 소리 뒤인지(tensing23)', () => {
  const t = (text, pron) => analyze(text, pron).features.find((f) => f.type === 'tensing');
  assert.equal(t('학교', '학꾜').tensing23, true);
  assert.equal(t('물고기', '물꼬기').tensing23, false);
  assert.equal(t('있다', '읻따').tensing23, true);
});

test('받침이 넘어갈 때 ㅎ·[지·치]가 먼저 설명하면 넘어감으로 세지 않는다', () => {
  assert.ok(!types(analyze('같이', '가치')).includes('liaison'));
  assert.ok(!types(analyze('좋아요', '조아요')).includes('liaison'));
});

test('겹받침은 앞·뒤 어느 자음이 남아도 자기 것으로 설명된다', () => {
  for (const [t, p] of [['닭을', '달글'], ['읽고', '일꼬'], ['값을', '갑쓸'], ['밟고', '밥꼬'], ['앉아요', '안자요'], ['넓다', '널따']]) {
    assert.deepEqual(analyze(t, p).errors, [], `${t}[${p}]`);
  }
});

test('ㄽ·ㄾ·ㄿ 받침과 음절 수 다름은 오류', () => {
  assert.equal(analyze('핥다', '할따').errors.length > 0, true);
  assert.match(analyze('나무', '나무요').errors[0], /음절 수/);
});

test('minTopic', () => {
  assert.equal(minTopic(analyze('음악 시간이 즐거워요.', '으막 시가니 즐거워요').features), 5);
  assert.equal(minTopic(analyze('꽃', '꼳').features), 8);
  assert.equal(minTopic(analyze('나무', '나무').features), 1);
  assert.equal(FEATURE_TOPIC.palatal, 11);
  assert.deepEqual(EXCLUDED, ['nasal', 'lateral', 'n-insert']);
});

test('inMark — 특징이 색칠할 곳 안에 있는가', () => {
  const text = '음악 시간이 즐거워요.';
  const fs = analyze(text, '으막 시가니 즐거워요').features.filter((f) => f.type === 'liaison');
  assert.ok(fs.length >= 1);
  assert.ok(fs.some((f) => inMark(f, text, ['음악'])));
  assert.ok(!fs.some((f) => inMark(f, text, ['즐거워요'])));
});

test('decompose·syllables', () => {
  assert.deepEqual(decompose('닭'), { cho: 'ㄷ', jung: 'ㅏ', jong: 'ㄺ' });
  assert.deepEqual(decompose('나'), { cho: 'ㄴ', jung: 'ㅏ', jong: '' });
  assert.equal(decompose('a'), null);
  assert.deepEqual(syllables('꽃 위에, 나비!'), { sylls: ['꽃', '위', '에', '나', '비'], gaps: [1, 3] });
});

test('져·쳐·쪄 는 [저·처·쩌] — ㅈ·ㅊ·ㅉ 뒤에서만 ㅕ→ㅓ 를 받아들인다', () => {
  assert.deepEqual(analyze('붙여요', '부처요').errors, []);
  assert.deepEqual(analyze('마쳤어요', '마처써요').errors, []);
  assert.deepEqual(analyze('맞혀요', '마처요').errors, []);
  assert.deepEqual(analyze('붙여요', '부쳐요').errors, []); // 글자대로 적어도 된다
  assert.ok(analyze('펴요', '퍼요').errors.length > 0); // ㅍ 뒤는 아니다
  assert.ok(analyze('마셔요', '마서요').errors.length > 0); // ㅅ 뒤도 아니다
});
