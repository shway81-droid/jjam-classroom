// word/data/words.json 의 인물(type: 'person') 391개를 photo 로 옮긴다.
//   node scripts/sync-people.mjs          data/photos.json 의 인물 자리를 채우고 사진을 assets/people/ 로 복사
//   node scripts/sync-people.mjs --check  아무것도 쓰지 않고, 다르면 exit 1
// word/ 는 읽기만 한다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOPICS } from '../js/topics.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORD = path.resolve(ROOT, '..', 'word');
const PHOTOS = path.join(ROOT, 'data', 'photos.json');
const check = process.argv.includes('--check');

const peopleLabels = TOPICS.filter((t) => t.group === 'people').map((t) => t.label);

const words = JSON.parse(fs.readFileSync(path.join(WORD, 'data', 'words.json'), 'utf8'));
const persons = words.items.filter((w) => w.type === 'person');
const unknown = persons.filter((w) => !peopleLabels.includes(w.topic));
if (unknown.length) {
  console.error(`✖ 알 수 없는 인물 주제: ${[...new Set(unknown.map((w) => w.topic))].join(', ')}`);
  process.exit(1);
}

const toItem = (w) => ({
  id: w.id, topic: w.topic, level: w.level, answer: w.answer, also: w.also ?? [], hint: w.hint,
  photo: { ...w.photo },
});
// TOPICS 순서, 주제 안에서는 words.json 순서.
const people = peopleLabels.flatMap((label) => persons.filter((w) => w.topic === label).map(toItem));

const current = JSON.parse(fs.readFileSync(PHOTOS, 'utf8'));
const objects = current.items.filter((it) => !peopleLabels.includes(it.topic));
const next = { version: 1, items: [...objects, ...people] };
const nextText = `${JSON.stringify(next, null, 1)}\n`;

const copies = people.map((it) => ({
  from: path.join(WORD, it.photo.file),
  to: path.join(ROOT, it.photo.file),
}));

const diffs = [];
if (!fs.existsSync(PHOTOS) || fs.readFileSync(PHOTOS, 'utf8') !== nextText) diffs.push('data/photos.json');
for (const { from, to } of copies) {
  if (!fs.existsSync(from)) { console.error(`✖ word 쪽에 사진이 없다: ${from}`); process.exit(1); }
  if (!fs.existsSync(to) || !fs.readFileSync(from).equals(fs.readFileSync(to))) diffs.push(path.relative(ROOT, to));
}
const wanted = new Set(copies.map((c) => path.basename(c.to)));
const dir = path.join(ROOT, 'assets', 'people');
const extra = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => !wanted.has(f)) : [];
for (const f of extra) diffs.push(`assets/people/${f} (word 에 없음)`);

if (check) {
  if (diffs.length) {
    console.error(`✖ word 와 다르다 (${diffs.length}건). node scripts/sync-people.mjs 를 실행하라.`);
    for (const d of diffs.slice(0, 10)) console.error(`  - ${d}`);
    process.exit(1);
  }
  console.log(`✔ 인물 ${people.length}명이 word 와 일치`);
} else {
  fs.mkdirSync(dir, { recursive: true });
  for (const { from, to } of copies) fs.copyFileSync(from, to);
  for (const f of extra) fs.rmSync(path.join(dir, f));
  fs.writeFileSync(PHOTOS, nextText);
  console.log(`✔ 인물 ${people.length}명, 사진 ${copies.length}장 동기화 (문항 ${next.items.length}개)`);
}
