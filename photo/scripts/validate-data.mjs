// data/photos.json 정적 검증 — CI 게이트. 사진 이름은 낱말이 아니므로 금칙어 검사는 하지 않는다.
// 검사 함수는 export 해서 validate.test.mjs 가 픽스처로 시험한다. 직접 실행하면 실제 데이터를 본다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TOPICS, LEVELS, REVEAL_TOPICS } from '../js/topics.js';
import { choseongOf } from '../js/choseong.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const MAKER_LICENSE = '제조사 상품 이미지';
export const FREE_LICENSE = /^(CC0|Public domain|CC BY(-SA)? [1-4]\.[05]( [a-z]{2})?|KOGL Type 1)$/;
export const COMMONS_PREFIX = 'https://commons.wikimedia.org/wiki/File:';
export const NEW_TOPIC_COUNTS = {
  '과자': 40, '아이스크림': 40, '음식': 40, '국내 랜드마크': 38, '세계 랜드마크': 40, '악기': 40,
};
const CHECKED_DIRS = ['assets/photos/', 'assets/people/'];

const isStr = (v) => typeof v === 'string' && v.trim() !== '';

/** 문항 하나의 값·사진·파일 검사. ctx.exists(상대경로) → boolean. 오류 문장 배열을 돌려준다. */
export function checkItem(item, ctx) {
  const e = [];
  const tag = `${item?.id ?? '(id 없음)'}`;
  const bad = (msg) => e.push(`${tag}: ${msg}`);

  const topic = TOPICS.find((t) => t.label === item.topic);
  if (!isStr(item.id)) bad('id 가 없다');
  if (!topic) bad(`알 수 없는 주제 "${item.topic}"`);
  else if (isStr(item.id) && !new RegExp(`^${topic.prefix}-[0-9]+$`).test(item.id)) {
    bad(`id 는 ${topic.prefix}-숫자 꼴이어야 한다`);
  }
  if (!LEVELS.includes(item.level)) bad(`알 수 없는 난이도 "${item.level}"`);
  if (!isStr(item.answer)) bad('answer 가 비었다');
  if (!Array.isArray(item.also) || item.also.some((a) => !isStr(a))) bad('also 는 문자열 배열이어야 한다');

  if (isStr(item.answer) && !/[가-힣]/.test(item.answer)) {
    // 한글이 없는 정답(예: RM)은 뽑을 초성이 없다 — 힌트가 비어 있지만 않으면 된다.
    if (!isStr(item.hint)) bad('hint 가 비었다');
  } else if (isStr(item.answer)) {
    // 낱말(word)의 인물 힌트는 띄어쓰기 없이 초성을 붙여 쓴다(ㅁㅎㅁㄷㅇㄹ) — 공백은 무시하고 견준다.
    const want = choseongOf(item.answer).replace(/\s+/g, '');
    const sep = ' · ';
    const at = isStr(item.hint) ? item.hint.indexOf(sep) : -1;
    const got = at < 0 ? null : item.hint.slice(0, at).replace(/\s+/g, '');
    if (got !== want || item.hint.slice(at + sep.length).trim() === '') {
      bad(`hint 는 "${want} · 설명" 꼴이어야 한다 (받은 값: ${JSON.stringify(item.hint)})`);
    }
  }

  const reveals = REVEAL_TOPICS.includes(item.topic);
  const p = item.photo;
  if (!p || typeof p !== 'object') {
    bad('photo 가 없다');
  } else {
    if (!isStr(p.file)) bad('photo.file 이 없다');
    else if (!ctx.exists(p.file)) bad(`photo.file 이 없는 파일: ${p.file}`);
    if (!isStr(p.author)) bad('photo.author 가 비었다');
    else if (/<[^>]*>/.test(p.author)) bad('photo.author 에 HTML 태그가 있다');
    else if (/&[a-z#0-9]+;/i.test(p.author)) bad('photo.author 에 HTML 엔티티가 있다');
    if (reveals) {
      if (p.license !== MAKER_LICENSE) bad(`포장지 문항의 license 는 "${MAKER_LICENSE}" 여야 한다`);
      if (!isStr(p.source) || !p.source.startsWith('https://')) bad('photo.source 는 https:// 주소여야 한다');
    } else {
      if (p.license === MAKER_LICENSE) bad('자유 사진에 제조사 라이선스를 쓸 수 없다');
      else if (!FREE_LICENSE.test(String(p.license))) bad(`자유 라이선스가 아니다: ${JSON.stringify(p.license)}`);
      if (!isStr(p.source) || !p.source.startsWith(COMMONS_PREFIX)) bad(`photo.source 는 ${COMMONS_PREFIX} 로 시작해야 한다`);
    }
  }

  if (reveals) {
    if (!item.reveal || !isStr(item.reveal.file)) bad('과자·아이스크림은 reveal.file 이 있어야 한다');
    else if (!ctx.exists(item.reveal.file)) bad(`reveal.file 이 없는 파일: ${item.reveal.file}`);
  } else if (item.reveal !== undefined) {
    bad('reveal 은 과자·아이스크림에만 둔다');
  }
  return e;
}

/** 전체 집합 검사: id 중복, 주제별 문항 수. ctx.counts = { 주제: 개수 } (없으면 수는 보지 않는다). */
export function checkSet(items, ctx = {}) {
  const e = [];
  const seen = new Set();
  for (const it of items) {
    if (seen.has(it.id)) e.push(`${it.id}: id 가 겹친다`);
    seen.add(it.id);
  }
  if (ctx.counts) {
    for (const [topic, want] of Object.entries(ctx.counts)) {
      const got = items.filter((it) => it.topic === topic).length;
      if (got !== want) e.push(`주제 "${topic}": ${got}개, 목표는 ${want}개`);
    }
  }
  return e;
}

/** assets/photos·assets/people 아래 파일 중 아무 문항도 쓰지 않는 것. files 는 assets 상대경로("assets/…") 목록. */
export function checkOrphans(items, files) {
  const used = new Set();
  for (const it of items) {
    if (it.photo?.file) used.add(it.photo.file);
    if (it.reveal?.file) used.add(it.reveal.file);
  }
  return files.filter((f) => !used.has(f)).map((f) => `쓰이지 않는 파일: ${f}`);
}

export function validate(items, ctx) {
  return [
    ...items.flatMap((it) => checkItem(it, ctx)),
    ...checkSet(items, ctx),
    ...(ctx.files ? checkOrphans(items, ctx.files) : []),
  ];
}

/** 사물 6주제는 NEW_TOPIC_COUNTS 대로, 인물 주제는 낱말 words.json 의 person 수와 같게. */
export function expectedCounts(words) {
  const counts = {};
  for (const t of TOPICS) if (t.group !== 'people') counts[t.label] = NEW_TOPIC_COUNTS[t.label];
  const people = words.items.filter((w) => w.type === 'person');
  for (const t of TOPICS) if (t.group === 'people') counts[t.label] = people.filter((w) => w.topic === t.label).length;
  return counts;
}

function listFiles(dir) {
  const out = [];
  const walk = (abs, rel) => {
    if (!fs.existsSync(abs)) return;
    for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
      if (ent.isDirectory()) walk(path.join(abs, ent.name), `${rel}${ent.name}/`);
      else out.push(`${rel}${ent.name}`);
    }
  };
  walk(path.join(ROOT, dir), dir);
  return out;
}

function main() {
  const file = path.join(ROOT, 'data', 'photos.json');
  const wordsFile = path.resolve(ROOT, '..', 'word', 'data', 'words.json');
  const errors = [];
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.error(`✖ data/photos.json 을 읽지 못했다: ${err.message}`);
    process.exit(1);
  }
  if (data.version !== 1 || !Array.isArray(data.items)) {
    console.error('✖ data/photos.json 은 { version: 1, items: [] } 꼴이어야 한다');
    process.exit(1);
  }
  const words = JSON.parse(fs.readFileSync(wordsFile, 'utf8'));
  const ctx = {
    exists: (rel) => fs.existsSync(path.join(ROOT, rel)),
    counts: expectedCounts(words),
    files: CHECKED_DIRS.flatMap((d) => listFiles(d.slice(0, -1) + '/')),
  };
  errors.push(...validate(data.items, ctx));

  // 배열 순서는 TOPICS 순서여야 한다 (No. 순서).
  const order = data.items.map((it) => TOPICS.findIndex((t) => t.label === it.topic));
  if (order.some((v, i) => i > 0 && v < order[i - 1])) errors.push('items 순서가 TOPICS 순서가 아니다');

  if (errors.length) {
    for (const m of errors) console.error(`✖ ${m}`);
    console.error(`\n오류 ${errors.length}건`);
    process.exit(1);
  }
  console.log(`✔ data/photos.json ${data.items.length}문항 · 파일 ${ctx.files.length}개 검증 통과`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
