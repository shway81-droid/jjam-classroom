/* ===================================================================
   data/videos.json → 런처가 받는 파생 데이터 생성
   ===================================================================
   사람이 고치는 단일 소스는 계속 data/videos.json 하나다(README 그대로).
   이 스크립트가 거기서 두 개의 파생 파일을 만든다.

     data/videos.index.json   목록·필터·검색에 필요한 필드만, 공백 없이
     data/videos.detail.json  모달을 열 때만 쓰는 필드(ideas), 공백 없이

   왜 나누나:
   - videos.json 은 사람이 읽기 좋게 들여쓰기가 들어가 있어 절반 이상이 공백이다.
   - `ideas`(활용 아이디어 3가지)는 카드 그리드에서 전혀 쓰지 않는데도
     첫 화면에서 425편치를 전부 내려받고 있었다.
   - `description` 은 검색 대상이라(app.js: title+description+topic) 목록에 남긴다.

   index.html 에 적힌 영상 수(공유 미리보기 og/twitter:description 과 안내 문구)도
   여기서 맞춘다(2026-12-18). 화면의 숫자는 app.js 가 데이터 길이로 바꿔 주지만,
   카카오톡·슬랙은 스크립트를 돌리지 않고 HTML 에 적힌 글자를 그대로 가져간다.
   손으로 적어 둔 '504편'이 데이터가 561편이 된 뒤에도 공유 카드에 남아 있었다.

   실행:
     node scripts/gen-data.mjs           파생 파일 생성 + index.html 영상 수 맞춤
     node scripts/gen-data.mjs --check   생성물이 최신인지 확인 (CI 게이트)
   =================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');

const SOURCE = path.join(ROOT, 'data', 'videos.json');
const INDEX = path.join(ROOT, 'data', 'videos.index.json');
const DETAIL = path.join(ROOT, 'data', 'videos.detail.json');
const HTML = path.join(ROOT, 'index.html');

// index.html 에서 영상 수가 적힌 자리 — 모두 정확히 이만큼 있어야 한다.
// 문구를 고쳐 자리가 사라지면 조용히 넘어가지 않고 멈춘다(빠진 자리를 "맞다"로 보지 않게).
const COUNT_SPOTS = [
  { name: '공유 미리보기 문구(og·twitter)', re: /(아카이브 )\d+(편)/g, expect: 2 },
  { name: '안내 문구 기본값(#ctaCount)', re: /(<b id="ctaCount">)\d+(<\/b>)/g, expect: 1 },
];

// 목록에서 쓰지 않는 필드 — 모달 전용
const DETAIL_FIELDS = ['ideas'];

// 런처가 아예 쓰지 않는 필드 — 사람이 영상을 검토할 때만 보는 기록이다.
// `channel`(업로드한 유튜브 채널)은 승인 목록 대조·출처 검증에만 쓰이므로
// 파생 파일 어느 쪽에도 넣지 않는다. 넣어 봐야 첫 화면 내려받는 양만 는다.
const SOURCE_ONLY_FIELDS = ['channel'];

const videos = JSON.parse(fs.readFileSync(SOURCE, 'utf-8'));

// '보고 바로 겨루기' — 내용이 맞는 짬짬이 퀴즈가 있는 영상에만 단추를 단다.
// 사람이 고치는 곳은 data/quiz-links.json(퀴즈 폴더 → 유튜브 ID 목록) 하나다.
// 없어진 퀴즈·영상을 가리키면 단추가 빈 쪽으로 가므로 여기서 멈춘다.
const quizLinks = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'quiz-links.json'), 'utf-8'));
const quizNames = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'quiz', 'games', 'meta.json'), 'utf-8'))
  .map((g) => [g.folder, g.name]));
const quizOf = new Map();
const badLinks = [];
for (const [folder, ids] of Object.entries(quizLinks)) {
  if (!quizNames.has(folder)) badLinks.push(`퀴즈 '${folder}' 가 quiz/games/meta.json 에 없습니다`);
  for (const id of ids) {
    if (!videos.some((v) => v.youtubeId === id)) badLinks.push(`영상 '${id}'(${folder}) 이 videos.json 에 없습니다`);
    if (quizOf.has(id)) badLinks.push(`영상 '${id}' 가 두 퀴즈에 걸려 있습니다`);
    quizOf.set(id, { folder, name: quizNames.get(folder) });
  }
}
if (badLinks.length) {
  console.error('❌ data/quiz-links.json 을 고쳐 주세요.\n  ' + badLinks.join('\n  '));
  process.exit(1);
}

const index = videos.map((v) => {
  const out = {};
  for (const [k, val] of Object.entries(v)) {
    if (!DETAIL_FIELDS.includes(k) && !SOURCE_ONLY_FIELDS.includes(k)) out[k] = val;
  }
  if (quizOf.has(v.youtubeId)) out.quiz = quizOf.get(v.youtubeId);
  return out;
});

const detail = {};
for (const v of videos) {
  const d = {};
  for (const k of DETAIL_FIELDS) if (v[k] !== undefined) d[k] = v[k];
  if (Object.keys(d).length) detail[v.id] = d;
}

// 영상 수 — 런처가 세는 것(app.js: VIDEOS.length)과 같은 기준, 목록 파일의 길이
let html = fs.readFileSync(HTML, 'utf-8');
for (const spot of COUNT_SPOTS) {
  const found = (html.match(spot.re) || []).length;
  if (found !== spot.expect) {
    console.error(`❌ index.html 에서 ${spot.name} 자리를 ${spot.expect}곳 찾아야 하는데 ${found}곳입니다.\n` +
      '   문구를 고쳤다면 scripts/gen-data.mjs 의 COUNT_SPOTS 도 함께 고쳐 주세요.');
    process.exit(1);
  }
  html = html.replace(spot.re, `$1${index.length}$2`);
}

const outputs = [
  { file: INDEX, name: 'data/videos.index.json', json: JSON.stringify(index) },
  { file: DETAIL, name: 'data/videos.detail.json', json: JSON.stringify(detail) },
  { file: HTML, name: 'index.html 의 영상 수', json: html },
];

let drift = false;
for (const o of outputs) {
  const before = fs.existsSync(o.file) ? fs.readFileSync(o.file, 'utf-8') : null;
  if (before === o.json) {
    console.log(`  = ${o.name} 최신 상태`);
  } else if (CHECK) {
    drift = true;
    console.log(`  ✗ ${o.name} 가 videos.json 과 불일치 — \`node scripts/gen-data.mjs\` 실행 필요`);
  } else {
    fs.writeFileSync(o.file, o.json);
    console.log(`  ↻ ${o.name} 생성 (${(o.json.length / 1024).toFixed(1)} KB)`);
  }
}

if (drift) {
  console.error('\n❌ 파생 데이터가 최신이 아닙니다.');
  process.exit(1);
}

const srcKB = (fs.statSync(SOURCE).size / 1024).toFixed(1);
const idxKB = (outputs[0].json.length / 1024).toFixed(1);
console.log(`  · 영상 ${index.length}편 — index.html 의 공유 문구·안내 문구에 같은 수`);
const detKB = (outputs[1].json.length / 1024).toFixed(1);
console.log(`\n✅ 파생 데이터 ${CHECK ? '동기화 확인' : '생성 완료'} — ` +
  `원본 ${srcKB} KB → 첫 화면 ${idxKB} KB (+ 모달용 ${detKB} KB는 나중에 따로 받음)`);
