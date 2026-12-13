// data/sentences.json 정적 검증 — CI 게이트(스펙 8절).
//   node scripts/validate-data.mjs            평소 — 시험용·작성 중 데이터도 통과
//   node scripts/validate-data.mjs --publish  발행 전 — 단계마다 20문장, 소리·듣기 점검까지 모두 있어야 한다
// validate 는 export 해서 validate.test.mjs 가 픽스처로 시험한다.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SYLLABLES, STAGES } from '../js/stages.js';
import { isSyllable } from '../js/hangul.js';
import { findNumSlots } from '../js/judge.js';
import { violations } from '../js/banned.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const CREDIT_PREFIX = 'AI 음성 — ';
export const MIN_PER_STAGE = 20;

const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const countSyllables = (s) => [...s].filter(isSyllable).length;

/** 글 해시 — sha1(text + "\n" + (say ?? "")) 앞 10자(받아쓰기와 같은 정의). */
export function textHash(item) {
  return crypto.createHash('sha1').update(`${item.text}\n${item.say ?? ''}`, 'utf8').digest('hex').slice(0, 10);
}

/** 소리 해시 — 적어 둔 hash, 없으면 파일 이름 끝의 10자. */
function soundHash(clip) {
  if (isStr(clip?.hash)) return clip.hash;
  const m = /-([0-9a-f]{10})\.mp3$/.exec(clip?.file || '');
  return m ? m[1] : null;
}

function toSet(listened) {
  if (listened instanceof Set) return listened;
  if (Array.isArray(listened)) return new Set(listened);
  return new Set(Array.isArray(listened?.passed) ? listened.passed : []);
}

/** 오류 목록(빈 배열이면 통과). data = { sentences: [] }(또는 배열). */
export function validate(data, voice, listened, { publish = false, exists = () => true } = {}) {
  const errors = [];
  const sentences = Array.isArray(data) ? data : data?.sentences;
  if (!Array.isArray(sentences)) return ['sentences.json 은 { version: 1, sentences: [] } 꼴이어야 합니다'];
  const heard = toSet(listened);
  const clips = voice?.clips || {};

  const ids = new Set();
  const texts = new Set();
  const perStage = new Array(STAGES + 1).fill(0);

  for (const s of sentences) {
    const tag = isStr(s?.id) ? s.id : '(id 없음)';
    const bad = (m) => errors.push(`${tag}: ${m}`);

    const idm = isStr(s?.id) ? /^s(\d{2})-(\d{2})$/.exec(s.id) : null;
    if (!idm) bad('id 는 s<두 자리 단계>-<두 자리 번호> 꼴이어야 합니다');
    if (ids.has(s?.id)) bad('id 가 겹칩니다');
    ids.add(s?.id);
    if (!Number.isInteger(s?.stage) || s.stage < 1 || s.stage > STAGES) bad(`stage 는 1~${STAGES} 이어야 합니다`);
    else if (idm && Number(idm[1]) !== s.stage) bad(`id 의 단계(${idm[1]})가 stage(${s.stage})와 다릅니다`);
    if (!isStr(s?.text)) { bad('text 가 비었습니다'); continue; }

    const text = s.text;
    const odd = [...new Set([...text].filter((ch) => !(isSyllable(ch) || ch === ' ' || '.,?!'.includes(ch))))];
    if (odd.length) bad(`text 에 쓸 수 없는 글자: ${odd.join(' ')} (한글·공백·. , ? ! 만 — 숫자는 alt 에)`);
    if (Number.isInteger(s.stage) && s.stage >= 1 && s.stage <= STAGES) {
      const n = countSyllables(text);
      const [lo, hi] = SYLLABLES[s.stage - 1];
      if (n < lo || n > hi) bad(`한글 ${n}자 — ${s.stage}단계는 ${lo}~${hi}자`);
      if (!s.hidden) perStage[s.stage]++;
    }
    const norm = text.replace(/[\s.,?!]/g, '');
    if (texts.has(norm)) bad('같은 text 가 둘 있습니다(띄어쓰기·부호만 다른 것 포함)');
    texts.add(norm);
    for (const why of violations(text)) bad(`금칙어 — ${why}`);

    // 숫자: num(숫자 낱말)·alt(아라비아 숫자 표기)는 짝으로
    const hasNum = Array.isArray(s.num) && s.num.length > 0;
    const hasAlt = Array.isArray(s.alt) && s.alt.length > 0;
    if (s.num !== undefined && !hasNum) bad('num 은 비지 않은 배열이어야 합니다');
    if (s.alt !== undefined && !hasAlt) bad('alt 는 비지 않은 배열이어야 합니다');
    if (hasNum && !hasAlt) bad('num 이 있으면 alt(숫자로 쓴 표기)가 1개 이상 있어야 합니다');
    if (hasAlt && !hasNum) bad('alt 가 있으면 num(숫자 낱말)도 있어야 합니다');
    if (hasNum) {
      const r = findNumSlots(text, s.num);
      for (const w of r.missing) bad(`num "${w}" 이(가) text 의 어절 첫머리에 차례로 나오지 않습니다`);
      const want = {};
      for (const w of s.num) want[w] = (want[w] || 0) + 1;
      const cs = [...text];
      for (const [w, n] of Object.entries(want)) {
        const wc = [...w];
        let found = 0;
        for (let i = 0; wc.length && i + wc.length <= cs.length; i++) {
          if ((i === 0 || cs[i - 1] === ' ') && wc.every((c, k) => cs[i + k] === c)) found++;
        }
        if (found > n) bad(`num "${w}" 이(가) 어절 첫머리에 ${found}번 나오는데 num 에는 ${n}번만 적혀 있습니다 — 뒤의 것은 지켜지지 않습니다`);
      }
      for (const w of r.ambiguous) bad(`num "${w}" 이(가) 앞 어절에도 있어 자리가 헷갈립니다 — 낱말이나 num 을 바꾸세요`);
    }
    if (hasAlt) {
      for (const x of s.alt) {
        if (!isStr(x)) { bad('alt 항목이 비었습니다'); continue; }
        if (!/[0-9]/.test(x)) bad(`alt "${x}" 에 숫자가 없습니다`);
        const oddAlt = [...new Set([...x].filter((ch) => !(isSyllable(ch) || ch === ' ' || '.,?!'.includes(ch) || /[0-9]/.test(ch))))];
        if (oddAlt.length) bad(`alt "${x}" 에 쓸 수 없는 글자: ${oddAlt.join(' ')}`);
        for (const why of violations(x)) bad(`alt 금칙어 — ${why}`);
      }
    }

    // ── 소리 ──
    const clip = clips[s.id];
    if (clip && clip.text_hash !== textHash(s)) bad('소리를 만든 뒤 글이 바뀌었습니다(text_hash 다름) — 소리를 다시 만들어야 합니다');
    if (publish && !s.hidden) {
      if (!isStr(clip?.file)) bad('소리가 아직 없습니다');
      else {
        const h = soundHash(clip);
        if (!h || !heard.has(h)) bad('듣기 점검을 안 한 소리');
        if (!exists(clip.file)) bad(`소리 파일이 없습니다: ${clip.file}`);
      }
    }
  }

  if (publish) {
    for (let st = 1; st <= STAGES; st++) {
      if (perStage[st] < MIN_PER_STAGE) errors.push(`${st}단계: 숨기지 않은 문장이 ${perStage[st]}개 — ${MIN_PER_STAGE}개 이상이어야 합니다`);
    }
    if (!(voice?.credit || '').startsWith(CREDIT_PREFIX)) errors.push(`voice.json: credit 은 '${CREDIT_PREFIX}' 으로 시작해야 합니다`);
  }
  return errors;
}

function readJSON(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function main() {
  const publish = process.argv.includes('--publish');
  let data, voice, listened;
  try {
    data = readJSON('data/sentences.json');
    voice = readJSON('data/voice.json');
    listened = readJSON('data/listened.json');
  } catch (err) {
    console.error(`✖ 데이터를 읽지 못했습니다: ${err.message}`);
    process.exit(1);
  }
  const errors = validate(data, voice, listened, { publish, exists: (rel) => fs.existsSync(path.join(ROOT, rel)) });
  if (errors.length) {
    for (const e of errors) console.error(`✖ ${e}`);
    console.error(`\n오류 ${errors.length}건${publish ? ' (발행 모드)' : ''}`);
    process.exit(1);
  }
  console.log(`✔ 기억력 문장 ${data.sentences.length}개 검증 통과${publish ? ' · 발행 모드' : ''}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
