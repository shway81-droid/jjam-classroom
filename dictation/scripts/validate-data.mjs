// data/items.json 정적 검증 — CI 게이트(스펙 7·8절).
// 받아쓰기에서 가장 치명적인 것은 '정답이 틀렸다'와 '주제에 맞지 않는 문항'이다. 사람 검토에만 맡기지 않고 여기서 막는다.
// 검사 함수는 export 해서 validate.test.mjs 가 픽스처로 시험한다. 직접 실행하면 실제 data/ 를 본다.
//   node scripts/validate-data.mjs            평소 — 소리 없음·듣기 점검 안 함은 경고
//   node scripts/validate-data.mjs --publish  발행 전 — 위 둘과 소리 파일 없음도 오류
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TOPICS, topicByKey } from '../js/topics.js';
import { analyze, minTopic, inMark, EXCLUDED, FEATURE_TOPIC } from '../js/phon.js';
import { syllables } from '../js/hangul.js';
import { violations } from './banned.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const CREDIT_PREFIX = 'AI 음성 — ';
const MAX_SENTENCE_SYLLABLES = 24; // 한글 20자 안팎
const QUESTION_WORD = /어디|뭐|무엇|왜|누구|언제|어떻게|몇/;
const EXCLAIM_OPENERS = ['와,', '우와,', '야,', '아,'];
// 소리로 가릴 수 없는 어미·준말(-예요/-이에요·아니에요, -대요/-데요, 되/돼), 그리고 '-습니다'(비음화가 생긴다)
const BANNED_ENDING = /습니다|에요|예요|[대데]요[.?!]?$|돼요|됐|되요/;
// 순서 수 + 단위 — 붙여 쓰기도 허용되어(삼학년) 바르게 쓴 아이가 틀린 것처럼 보인다
const ORDINAL = /(?:^|\s)(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|몇|일|이|삼|사|오|육|칠|팔|구|십)\s?(?:학년|층|번째|시(?=에|부터|까지|[.?!]|\s|$))/;
// 띄어쓰기 함정 — 쓰려면 표준국어대사전으로 하나하나 확인한다(경고)
const SPACING_TRAP = / (수|것|데|줄) |우리 집|한번|한 번|잘 |못 /;

const isStr = (v) => typeof v === 'string' && v.trim() !== '';

/** 글 해시 — sha1(text + "\n" + (say ?? "")) 앞 10자. 파이썬 소리 장치(scripts/voice)와 같은 정의다. */
export function textHash(item) {
  return crypto.createHash('sha1').update(`${item.text}\n${item.say ?? ''}`, 'utf8').digest('hex').slice(0, 10);
}

/** 웹폰트 서브셋에 든 글자 집합(assets/fonts/coverage.txt). */
export function loadCoverage(root = ROOT) {
  const raw = fs.readFileSync(path.join(root, 'assets', 'fonts', 'coverage.txt'), 'utf8');
  const set = new Set();
  for (const line of raw.split('\n')) {
    if (line.startsWith('#') || line.startsWith('!')) continue;
    for (const tok of line.split(',')) {
      const s = tok.trim();
      if (s) set.add(String.fromCodePoint(parseInt(s.replace(/^U\+/i, ''), 16)));
    }
  }
  return set;
}

/** 소리 파일 하나의 소리 해시 — 적어 둔 hash, 없으면 파일 이름 끝의 10자. */
function soundHash(clip) {
  if (isStr(clip.hash)) return clip.hash;
  const m = /-([0-9a-f]{10})\.mp3$/.exec(clip.file || '');
  return m ? m[1] : null;
}

const firstSyllable = (s) => [...s][0];

/** 문항 하나. ctx = { pairs, coverage, voice, listened, publish, exists(rel) } */
export function checkItem(item, ctx) {
  const errors = [];
  const warnings = [];
  const tag = isStr(item?.id) ? item.id : '(id 없음)';
  const bad = (m) => errors.push(`${tag}: ${m}`);
  const warn = (m) => warnings.push(`${tag}: ${m}`);

  // ── 모양 ──
  const topic = topicByKey(item.topic);
  if (!topic) bad(`알 수 없는 주제 "${item.topic}"`);
  if (item.kind !== 'word' && item.kind !== 'sentence') bad(`kind 는 word·sentence 중 하나여야 합니다 ("${item.kind}")`);
  else if (topic && !topic.kinds.includes(item.kind)) bad(`${topic.n}번 주제에는 ${item.kind} 문항이 없습니다`);
  const idm = isStr(item.id) ? /^(.+)-(w|s)-(\d{2})$/.exec(item.id) : null;
  if (!idm) bad('id 는 <주제>-<w|s>-<두 자리 번호> 꼴이어야 합니다');
  else {
    if (idm[1] !== item.topic) bad(`id 의 주제(${idm[1]})가 topic(${item.topic})과 다릅니다`);
    if ((idm[2] === 'w') !== (item.kind === 'word')) bad(`id 의 ${idm[2]} 가 kind(${item.kind})와 맞지 않습니다`);
  }
  if (!isStr(item.text)) bad('text 가 비었습니다');
  if (!isStr(item.pron)) bad('pron(표준 발음)이 비었습니다');
  if (!Array.isArray(item.mark) || !item.mark.length || item.mark.some((m) => !isStr(m))) bad('mark 는 비지 않은 문자열 배열이어야 합니다');
  if (errors.length) return { errors, warnings };

  const text = item.text;
  const words = text.trim().split(/\s+/);

  // ── 글자·문장 부호 ──
  if (/[0-9A-Za-z]/.test(text)) bad('아라비아 숫자·로마자는 쓰지 않습니다');
  const odd = [...new Set([...text].filter((ch) => !/[가-힣\s.,?!0-9A-Za-z]/.test(ch)))];
  if (odd.length) bad(`쓸 수 없는 글자·문장 부호: ${odd.join(' ')}`);
  const missingGlyph = [...new Set([...text].filter((ch) => !/\s/.test(ch) && !ctx.coverage.has(ch)))];
  if (missingGlyph.length) bad(`웹폰트에 없는 글자: ${missingGlyph.join(' ')} — 낱말을 바꿉니다(서브셋 다시 만들기는 모든 사이트 재발행)`);

  if (item.kind === 'word') {
    if (/[\s.,?!]/.test(text)) bad('낱말에는 띄어쓰기·문장 부호를 쓰지 않습니다');
    if (item.gloss !== undefined) bad('gloss 는 12번 문장에만 씁니다');
  } else {
    if (words.length < 2 || words.length > 5) bad(`문장은 2~5어절이어야 합니다(${words.length}어절)`);
    const n = syllables(text).sylls.length;
    if (n > MAX_SENTENCE_SYLLABLES) bad(`문장이 깁니다(한글 ${n}자 — ${MAX_SENTENCE_SYLLABLES}자 이하)`);
    const end = text.slice(-1);
    if (!'.?!'.includes(end)) bad('문장은 . ? ! 중 하나로 끝나야 합니다');
    if (/[.?!]/.test(text.slice(0, -1))) bad('문장 부호 . ? ! 는 문장 끝에 하나만 씁니다');
    const commas = (text.match(/,/g) || []).length;
    if (topic.n <= 5) {
      if (end !== '.' || commas) bad('1~5번 주제 문장은 마침표만 씁니다(문장 부호는 1학년 1학기 끝에 배운다)');
    } else {
      if (end === '?' && !(QUESTION_WORD.test(text) || /(까요|니)\?$/.test(text))) {
        bad('물음표는 의문사(어디·뭐·왜·누구…)가 있거나 -ㄹ까요·-니 로 물을 때만 — 억양으로만 묻는 문장은 마침표와 헷갈립니다');
      }
      if (end === '!' && !(EXCLAIM_OPENERS.includes(words[0]) || /구나!$/.test(text))) {
        bad('느낌표는 감탄사(와,·우와,…)로 시작하거나 -구나! 로 끝날 때만');
      }
      if (commas && !(commas === 1 && words[0].endsWith(',') && words.length > 1)) {
        bad('쉼표는 첫 어절(감탄사·부름말) 바로 뒤에만 씁니다 — 나열·있어도 없어도 되는 쉼표는 쓰지 않습니다');
      }
    }
  }

  // ── 쓰지 않는 표현 ──
  if (BANNED_ENDING.test(text)) bad('소리로 가릴 수 없는 어미·준말이나 -습니다 를 썼습니다(-예요/-이에요, -대요/-데요, 돼/되, -습니다)');
  if (ORDINAL.test(text)) bad('순서를 나타내는 수 + 학년·층·시·번째 는 쓰지 않습니다(붙여 쓰기도 허용되어 바르게 쓴 아이가 틀려 보입니다)');
  for (const why of violations(text)) bad(`금칙어 — ${why}`);
  if (SPACING_TRAP.test(text)) warn('띄어쓰기 함정 자리(의존 명사·한번·잘/못…) — 표준국어대사전으로 확인하세요');

  // ── 글과 발음, 주제 ──
  const { features, errors: phonErrors } = analyze(text, item.pron);
  for (const e of phonErrors) bad(e);
  const excluded = [...new Set(features.filter((f) => EXCLUDED.includes(f.type)).map((f) => f.type))];
  if (excluded.length) bad(`1·2학년에서 다루지 않는 뺀 소리(비음화·유음화·ㄴ 덧남): ${excluded.join(', ')}`);
  const need = minTopic(features);
  if (topic && need > topic.n) {
    const late = [...new Set(features.filter((f) => FEATURE_TOPIC[f.type] > topic.n).map((f) => `${f.type}(${FEATURE_TOPIC[f.type]}번)`))];
    bad(`${topic.n}번 주제에 뒤 주제의 소리·표기가 있습니다: ${late.join(', ')}`);
  }
  for (const m of item.mark) if (!text.includes(m)) bad(`mark "${m}" 가 text 안에 없습니다`);

  if (topic && topic.n === 1) {
    // 1번은 특징이 하나도 없어야 한다 — 위 minTopic 검사가 이미 막는다.
  } else if (topic && topic.key === 'homophone') {
    const pair = (ctx.pairs.pairs || []).find((p) => item.mark.some((m) => p.words.some((w) => firstSyllable(m) === firstSyllable(w) && text.includes(m))));
    if (!pair) bad('12번은 짝 목록(data/pairs.json)의 낱말 하나가 mark 에 있어야 합니다');
    else if (!item.gloss || glossMissing(pair, item.gloss)) bad(`gloss 에 짝 두 낱말(${pair.words.join('·')})의 이 문장 속 뜻을 모두 적어야 합니다`);
  } else if (topic) {
    const own = features.filter((f) => FEATURE_TOPIC[f.type] === topic.n && (topic.key !== 'tensing' || f.tensing23));
    if (!own.length) bad(topic.key === 'tensing' ? '6번은 받침 ㄱ·ㄷ·ㅂ 소리 뒤의 된소리(학교[학꾜])가 있어야 합니다 — 물고기[물꼬기] 같은 된소리는 6번 mark 로 쓰지 않습니다' : `${topic.n}번 주제의 소리·표기가 글에 없습니다`);
    else if (!own.some((f) => inMark(f, text, item.mark))) bad(`${topic.n}번 주제의 소리·표기가 mark 안에 없습니다`);
  }
  if (topic && topic.key !== 'homophone' && item.gloss !== undefined && item.kind === 'sentence') bad('gloss 는 12번 문장에만 씁니다');

  // 낱말 문항 — 소리가 같은 다른 낱말이 있으면 바르게 쓴 아이가 틀려 보인다
  if (item.kind === 'word') {
    const groups = [...(ctx.pairs.pairs || []).map((p) => p.words), ...(ctx.pairs.sameSound || [])];
    if (groups.some((g) => g.includes(text))) warn('같은 소리의 다른 낱말이 있는 말 — 낱말 문항에서는 피하고 문장에서만 씁니다');
  }

  // ── 소리 ──
  const clip = ctx.voice?.clips?.[item.id];
  if (clip && clip.text_hash !== textHash(item)) bad('소리를 만든 뒤 글이 바뀌었습니다(text_hash 다름) — 맥에서 소리를 다시 만들어야 합니다');
  if (!item.hidden) {
    const variants = item.kind === 'sentence' ? ['normal', 'slow'] : ['normal'];
    const missing = variants.filter((v) => !isStr(clip?.[v]?.file));
    if (missing.length) (ctx.publish ? bad : warn)(`소리가 아직 없습니다(${missing.join('·')})`);
    for (const v of variants) {
      const c = clip?.[v];
      if (!c || !isStr(c.file)) continue;
      const h = soundHash(c);
      if (!h || !ctx.listened.has(h)) (ctx.publish ? bad : warn)(`듣기 점검을 안 한 소리(${v})`);
      if (ctx.publish && !ctx.exists(c.file)) bad(`소리 파일이 없습니다: ${c.file}`);
    }
  }
  return { errors, warnings };
}

function glossMissing(pair, gloss) {
  return pair.words.some((w) => !isStr(gloss[w]));
}

/** 전체. data = { items, pairs, voice, listened } — 없는 칸은 ctx 의 것을 쓴다. */
export function checkAll(data, ctx) {
  const c = {
    ...ctx,
    pairs: data.pairs ?? ctx.pairs,
    voice: data.voice ?? ctx.voice,
    listened: data.listened ?? ctx.listened,
  };
  const errors = [];
  const warnings = [];
  const seen = new Set();
  for (const item of data.items) {
    if (seen.has(item.id)) errors.push(`${item.id}: id 중복`);
    seen.add(item.id);
    const r = checkItem(item, c);
    errors.push(...r.errors);
    warnings.push(...r.warnings);
  }

  // 짝 목록 — 두 낱말 모두 짝의 발음으로 설명되어야 한다(소리가 같아야 짝이다)
  for (const p of c.pairs.pairs || []) {
    if (!Array.isArray(p.words) || p.words.length !== 2 || p.words.some((w) => !isStr(w)) || !isStr(p.pron)) {
      errors.push(`pairs.json: 짝은 { words: [두 낱말], pron } 꼴이어야 합니다 (${JSON.stringify(p)})`);
      continue;
    }
    for (const w of p.words) {
      const r = analyze(w, p.pron);
      if (r.errors.length) errors.push(`pairs.json: ${w} 이(가) 짝의 발음 [${p.pron}] 으로 설명되지 않습니다 — 소리가 다르면 짝이 아닙니다`);
    }
  }
  for (const g of c.pairs.sameSound || []) {
    if (!Array.isArray(g) || g.length < 2 || g.some((w) => !isStr(w))) errors.push(`pairs.json: sameSound 묶음은 낱말 둘 이상의 배열이어야 합니다 (${JSON.stringify(g)})`);
  }

  const clips = c.voice?.clips || {};
  if (Object.keys(clips).length && !(c.voice.credit || '').startsWith(CREDIT_PREFIX)) {
    errors.push(`voice.json: credit 은 '${CREDIT_PREFIX}' 으로 시작해야 합니다`);
  }
  for (const id of Object.keys(clips)) {
    if (!seen.has(id)) warnings.push(`${id}: voice.json 에만 남은 문항(내린 문항이면 소리를 지워도 됩니다)`);
  }
  return { errors, warnings };
}

function readJSON(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function main() {
  const publish = process.argv.includes('--publish');
  let data;
  try {
    const items = readJSON('data/items.json');
    if (items.version !== 1 || !Array.isArray(items.items)) throw new Error('data/items.json 은 { version: 1, items: [] } 꼴이어야 합니다');
    const listened = readJSON('data/listened.json');
    data = {
      items: items.items,
      pairs: readJSON('data/pairs.json'),
      voice: readJSON('data/voice.json'),
      listened: new Set(Array.isArray(listened.passed) ? listened.passed : []),
    };
  } catch (err) {
    console.error(`✖ 데이터를 읽지 못했습니다: ${err.message}`);
    process.exit(1);
  }
  const ctx = {
    coverage: loadCoverage(),
    publish,
    exists: (rel) => fs.existsSync(path.join(ROOT, rel)),
  };
  const { errors, warnings } = checkAll(data, ctx);
  for (const w of warnings) console.warn(`⚠ ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`✖ ${e}`);
    console.error(`\n오류 ${errors.length}건${publish ? ' (발행 모드)' : ''}`);
    process.exit(1);
  }
  const words = data.items.filter((i) => i.kind === 'word').length;
  const topics = new Set(data.items.map((i) => i.topic)).size;
  console.log(`✔ 받아쓰기 문항 ${data.items.length}개(낱말 ${words}·문장 ${data.items.length - words}, 주제 ${topics}/${TOPICS.length}) 검증 통과` +
    (warnings.length ? ` · 경고 ${warnings.length}건` : '') + (publish ? ' · 발행 모드' : ''));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
