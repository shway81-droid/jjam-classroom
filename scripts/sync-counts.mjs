/* ===================================================================
   모아보기 카드의 개수를 데이터에서 뽑는다 — 손으로 적지 않는다
   ===================================================================
   `home/index.html` 의 카드마다 "미니게임 105", "차시 영상 192" 같은 개수가
   붙는다. 이걸 손으로 적어 두면 낡는다. 실제로 낡았다 —

     · 1분사회 "187" : 모아보기를 만든 10/02 00:17 에는 맞았는데, 같은 날
       아침에 192 가 되면서 열 시간 만에 틀린 수가 됐다.
     · 낱말 "1,564" : 이력을 훑어보면 1465 → 1779 → 1837 → 1944 로 갔고,
       1,564 는 **어느 시점에도 맞은 적이 없다.** 처음부터 틀린 수였다.

   gen-og.mjs 가 같은 이유로 그림에 숫자를 넣지 않는다. 그 머리말의 결론을
   여기서도 쓴다 — 개수는 **데이터가 말하게 하고, 안 따라오면 `--check` 가 잡는다.**

     node scripts/sync-counts.mjs            home/index.html 의 개수를 데이터에 맞춘다
     node scripts/sync-counts.mjs --check    어긋났는지만 본다 (고치지 않는다)
     node scripts/sync-counts.mjs --target <파일>   그 파일을 대신 고친다

   `--target` 은 발행 워크플로(home.yml)가 쓴다. 발행 직전에 site/index.html 로
   한 번 더 밀어 넣어서, 저장소의 index.html 이 낡아 있어도 **올라가는 화면은
   언제나 맞게** 한다. 그래서 1분사회에 차시를 더하는 날마다 CI 가 사람을
   부르지 않는다 — home.yml 이 데이터 폴더까지 보고 있다가 알아서 다시 발행한다.

   ── 키를 추측하지 않는 이유 ─────────────────────────────────────────
   여덟 데이터가 최상위 구조가 전부 다르다. 배열인 것(video·1min), `items`
   인 것(word), `stories`·`drawings`·`books` 인 것, 폴더를 세는 것(game·quiz).
   "아무 키나 있으면 그걸 쓴다" 식으로 짜면 키를 잘못 짚었을 때 **0 을 돌려주고
   조용히 지나간다.** 그래서 사이트마다 키를 명시하고, 모양이 다르면 멈춘다.
   =================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const tIdx = process.argv.indexOf('--target');
const TARGET = tIdx !== -1 && process.argv[tIdx + 1]
  ? path.resolve(process.argv[tIdx + 1])
  : path.join(ROOT, 'home', 'index.html');

/* 배열을 꺼낸다. key 가 null 이면 파일 자체가 배열이어야 한다.
   모양이 다르면 0 을 돌려주지 말고 멈춘다 — 조용한 0 이 가장 위험하다. */
function rows(rel, key) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) throw new Error(`${rel} 이 없습니다.`);
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  const v = key === null ? d : d[key];
  if (!Array.isArray(v)) {
    const got = key === null ? `최상위가 ${typeof d}` : `'${key}' 가 ${typeof d[key]}`;
    throw new Error(`${rel}: 배열을 찾지 못했습니다 (${got}). 데이터 구조가 바뀌었으면 이 파일의 SITES 도 고쳐야 합니다.`);
  }
  return v.length;
}

/* 배열에서 숨긴 것(hidden: true)을 빼고 센다 — 받아쓰기는 틀린 정답 제보가 오면 문항을 지우지 않고
   먼저 숨긴다(dictation/CLAUDE.md). 숨긴 문항은 화면에 나오지 않으니 개수에도 넣지 않는다. */
function shown(rel, key) {
  rows(rel, key); // 모양 확인 — 배열이 아니면 여기서 멈춘다
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
  return d[key].filter((it) => !it.hidden).length;
}

/* 폴더 하나가 게임 하나다. game.json 이 있는 것만 센다. */
function folders(rel) {
  const dir = path.join(ROOT, rel);
  if (!fs.existsSync(dir)) throw new Error(`${rel} 이 없습니다.`);
  const n = fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'game.json')))
    .length;
  if (n === 0) throw new Error(`${rel}: game.json 을 가진 폴더가 하나도 없습니다.`);
  return n;
}

// data-count 값 → 붙일 말과 세는 법. index.html 의 span 과 짝이 맞아야 한다.
const SITES = [
  { key: 'game',  label: '미니게임',  count: () => folders('game/games') },
  { key: 'quiz',  label: '문답 게임', count: () => folders('quiz/games') },
  { key: 'word',  label: '문항',      count: () => rows('word/data/words.json', 'items') },
  { key: 'story', label: '이야기',    count: () => rows('story/data/stories.json', 'stories') },
  { key: 'video', label: '영상',      count: () => rows('video/data/videos.json', null) },
  // 수업영상(1min)은 2026-11-24 모아보기 카드에서 뺐다(사이트 자체는 계속 발행). 카드를 되살리면 이 줄도 되살린다.
  //   { key: '1min',  label: '차시 영상', count: () => rows('1min/data/lessons.json', null) },
  { key: 'draw',  label: '그림',      count: () => rows('draw/data/drawings.json', 'drawings') },
  // 그림책은 2026-11-14 발행. books.json 은 books/*/book.json 에서 나온 생성물이다(gen-books.mjs).
  { key: 'picturebook', label: '그림책', count: () => rows('picturebook/data/books.json', 'books') },
  // 사진은 2026-12-01 모아보기에 들어왔다. photos.json 의 items 한 줄이 사진 한 장이다.
  { key: 'photo', label: '사진', count: () => rows('photo/data/photos.json', 'items') },
  // 받아쓰기는 2026-12-07 모아보기에 들어왔다. items.json 의 items 한 줄이 낱말 또는 문장 하나다(숨긴 것은 빼고).
  { key: 'dictation', label: '낱말·문장', count: () => shown('dictation/data/items.json', 'items') },
  // 종이접기는 2026-12-12 모아보기에 들어왔다. 작품은 JSON 이 아니라 js/models.js 의 MODELS 배열이다(import 없는 순수 모듈).
  { key: 'fold', label: '작품', count: () => FOLD_MODELS.length },
  // 한국사는 2026-12-12 모아보기에 들어왔다. 문제는 history/data/topic1~7.js 가 TOPICS 에 넣는 주제마다의 quiz 다(JSON 이 아닌 스크립트).
  { key: 'history', label: '문제', count: () => HISTORY_TOPICS.reduce((n, t) => n + t.quiz.length, 0) },
  // 기억력은 2026-12-13 모아보기에 들어왔다. sentences.json 의 sentences 한 줄이 문장 하나다(숨긴 것은 빼고).
  { key: 'memory', label: '문장', count: () => shown('memory/data/sentences.json', 'sentences') },
  // 글쓰기는 2026-12-23 모아보기에 들어왔다. prompts.json 의 prompts 한 줄이 주제 하나다.
  { key: 'writing', label: '주제', count: () => shown('writing/data/prompts.json', 'prompts') },
  // 게임(3D)는 2026-12-24 모아보기에 들어왔다. game/ 과 같이 폴더 하나가 게임 하나다.
  { key: 'game3d', label: '미니게임', count: () => folders('game3d/games') },
  // 퀴즈(3D)는 2026-12-25 모아보기에 들어왔다. 폴더 하나가 퀴즈 하나다.
  { key: 'quiz3d', label: '3D 퀴즈', count: () => folders('quiz3d/games') },
];

// 종이접기 작품 목록 — 모양이 다르면(배열이 아니거나 비면) 0 을 돌려주지 않고 멈춘다(머리말 '키를 추측하지 않는 이유').
const { MODELS: FOLD_MODELS } = await import(pathToFileURL(path.join(ROOT, 'fold/js/models.js')).href);
if (!Array.isArray(FOLD_MODELS) || !FOLD_MODELS.length) {
  console.error('✗ fold/js/models.js 의 MODELS 가 비었거나 배열이 아닙니다.');
  process.exit(1);
}

// 한국사 문제 — 주제 파일 일곱을 차례로 돌린다. 주제가 일곱이 아니거나 문제가 없으면 멈춘다.
const HISTORY_TOPICS = [];
for (let n = 1; n <= 7; n++) {
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, `history/data/topic${n}.js`), 'utf8'), { TOPICS: HISTORY_TOPICS });
}
if (HISTORY_TOPICS.length !== 7 || HISTORY_TOPICS.some((t) => !Array.isArray(t.quiz) || !t.quiz.length)) {
  console.error('✗ history/data/topic1~7.js 에서 주제 일곱과 문제를 읽지 못했습니다.');
  process.exit(1);
}

const fmt = (n) => n.toLocaleString('ko-KR'); // 1944 → 1,944

if (!fs.existsSync(TARGET)) {
  console.error(`✗ 대상 파일이 없습니다: ${TARGET}`);
  process.exit(1);
}

let html = fs.readFileSync(TARGET, 'utf8');
const changed = [];
let missing = 0;

for (const site of SITES) {
  const want = `${site.label} ${fmt(site.count())}`;
  // <span class="amt" data-count="게임">…</span> 의 속만 바꾼다.
  const re = new RegExp(`(<span class="amt" data-count="${site.key}">)([^<]*)(</span>)`);
  const m = html.match(re);
  if (!m) {
    console.error(`✗ data-count="${site.key}" 인 .amt span 을 찾지 못했습니다.`);
    missing++;
    continue;
  }
  if (m[2] !== want) changed.push({ key: site.key, from: m[2], to: want });
  html = html.replace(re, `$1${want}$3`);
}

if (missing) {
  console.error(`\n✗ ${missing}개를 찾지 못했습니다. ${path.relative(ROOT, TARGET)} 의 span 과 이 파일의 SITES 가 어긋났습니다.`);
  process.exit(1);
}

if (CHECK) {
  if (changed.length) {
    console.log(`✗ 개수가 데이터와 어긋납니다 (${changed.length}곳):`);
    for (const c of changed) console.log(`    ${c.key}: "${c.from}" → "${c.to}"`);
    console.log('  → node scripts/sync-counts.mjs 로 맞춥니다.');
    process.exit(1);
  }
  console.log(`✅ 개수가 데이터와 같습니다 (${SITES.length}곳)`);
  process.exit(0);
}

fs.writeFileSync(TARGET, html);
const where = path.relative(ROOT, TARGET) || TARGET;
if (changed.length) {
  console.log(`✅ ${where} 의 개수 ${changed.length}곳을 맞췄습니다:`);
  for (const c of changed) console.log(`    ${c.key}: "${c.from}" → "${c.to}"`);
} else {
  console.log(`✅ ${where} — 이미 데이터와 같습니다 (${SITES.length}곳)`);
}
