/* ===================================================================
   사이트 목록 대조 — 명부(scripts/sites.mjs)와 흩어진 목록이 같은지 본다
   ===================================================================
     node scripts/check-sites.mjs

   새 사이트를 더할 때 손댈 곳이 열 몇 군데다. 하나를 빠뜨려도 대개 조용히 지나간다 —
   발행 신호가 안 가거나, 깨워 두기에서 빠져 60일 뒤 발행이 꺼지거나, 공유 카드만
   옛 그림으로 남는다. 이 검사는 그 자리들을 명부와 하나씩 맞대어 **빠진 곳을 이름으로**
   알려 준다. 고치지는 않는다(목록마다 모양이 달라 손으로 고치는 편이 안전하다).

   보는 것
     · 사이트처럼 생긴 폴더(index.html·sw.js)가 명부에 있는가
     · 사이트마다 있어야 할 파일·CI 워크플로가 있는가
     · 서비스 워커가 명부의 접두어를 쓰고 자기 접두어 캐시만 지우는가, 접두어끼리 겹치지 않는가
     · 발행 신호·발행 확인·깨워 두기 워크플로, verify-publish·sync-shared·gen-og·sync-counts,
       바로가기, 모아보기 카드, CLAUDE.md 확인 명령의 목록이 명부와 같은가

   CI: .github/workflows/shared.yml (공통 파일 일치 확인). 1초 안에 끝난다.
   =================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITES, HOME, OUTSIDE_CACHES, NOT_SITES, UPCOMING } from './sites.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const errors = [];
let checks = 0;
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

/* 두 목록이 같은지 본다. 순서는 보지 않는다. */
function sameSet(where, what, got, want) {
  checks++;
  const g = new Set(got);
  const w = new Set(want);
  const missing = [...w].filter((x) => !g.has(x));
  const extra = [...g].filter((x) => !w.has(x));
  if (missing.length) fail(where, `${what}에 ${missing.join(', ')} 이(가) 빠졌습니다`);
  if (extra.length) fail(where, `${what}에 명부에 없는 ${extra.join(', ')} 이(가) 있습니다`);
  if (!got.length) fail(where, `${what}을(를) 찾지 못했습니다 — 파일 모양이 바뀌었으면 check-sites.mjs 도 고쳐야 합니다`);
}

function must(where, cond, msg) {
  checks++;
  if (!cond) fail(where, msg);
}

const folders = SITES.map((s) => s.folder);
const repos = SITES.map((s) => s.repo);
const listed = SITES.filter((s) => s.listed);

/* ── 1. 사이트처럼 생긴 폴더가 모두 명부에 있는가 ───────────────── */
{
  const known = new Set([...folders, HOME.folder, ...UPCOMING.map((s) => s.folder), ...NOT_SITES]);
  const found = fs.readdirSync(ROOT, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .filter((d) => exists(`${d}/index.html`) || exists(`${d}/sw.js`));
  for (const d of found) {
    must(`${d}/`, known.has(d), 'index.html·sw.js 가 있는데 scripts/sites.mjs 명부에 없습니다(사이트가 아니면 NOT_SITES 에 적습니다)');
  }
}

/* ── 2. 사이트마다 있어야 할 파일 ─────────────────────────────── */
const OWN_FILES = ['index.html', 'sw.js', 'favicon.svg', 'og-image.svg', 'og-image.png', 'shared/jjam-switcher.js'];
for (const s of [...SITES, HOME]) {
  for (const f of OWN_FILES) {
    if (s.og === false && f.startsWith('og-image')) continue; // 공유 카드는 발행 2단계에서(명부의 og 칸)
    must(`${s.folder}/${f}`, exists(`${s.folder}/${f}`), '파일이 없습니다');
  }
}
for (const s of SITES) {
  const wf = `.github/workflows/${s.folder}.yml`;
  must(wf, exists(wf), '사이트 검증 CI 워크플로가 없습니다');
  if (exists(wf)) must(wf, read(wf).includes(`'${s.folder}/**'`), `경로 필터에 '${s.folder}/**' 가 없습니다`);
}

/* ── 3. 서비스 워커 캐시 이름 ──────────────────────────────────── */
// verify-publish.mjs 와 CLAUDE.md 확인 명령이 읽는 모양과 같은 정규식으로 캐시 이름을 찾는다.
const CACHE_RE = /(?:CACHE(?:_NAME)?|VERSION) = '([^']*)'/;
for (const s of [...SITES, HOME, ...UPCOMING]) {
  const rel = `${s.folder}/sw.js`;
  if (!exists(rel)) continue;
  const sw = read(rel);
  const m = sw.match(CACHE_RE);
  must(rel, !!m, "캐시 이름(CACHE·CACHE_NAME·VERSION = '…')을 찾지 못했습니다 — 발행 확인이 판정하지 못합니다");
  if (m) must(rel, m[1].startsWith(s.cache), `캐시 이름 '${m[1]}' 이(가) 명부의 접두어 '${s.cache}' 로 시작하지 않습니다`);
  if (s === HOME) continue; // 모아보기는 짬짬이.com 을 혼자 쓴다
  must(rel, sw.includes(`PREFIX = '${s.cache}'`), `PREFIX = '${s.cache}' 가 없습니다`);
  must(rel, /startsWith\(PREFIX\)/.test(sw),
    'activate 가 자기 접두어 캐시만 지우지 않습니다 — 같은 주소의 다른 짬짬이 사이트 캐시(받아 둔 그림책 등)를 지우게 됩니다');
}
{
  const all = [...SITES.map((s) => s.cache), HOME.cache, ...UPCOMING.map((s) => s.cache), ...OUTSIDE_CACHES];
  for (const a of all) for (const b of all) {
    if (a !== b) must('scripts/sites.mjs', !b.startsWith(a), `캐시 접두어 '${a}' 가 '${b}' 의 앞부분입니다 — '${a}' 사이트가 '${b}' 캐시를 지웁니다`);
  }
}

/* ── 4. 발행 워크플로 ──────────────────────────────────────────── */
/* case 문의 `폴더) echo "저장소"` 짝을 모두 꺼낸다. */
function caseMap(text) {
  return [...text.matchAll(/^\s*([\w-]+)\)\s*echo "([\w-]+)"\s*;;/gm)].map((m) => `${m[1]}→${m[2]}`);
}
const pairs = SITES.map((s) => `${s.folder}→${s.repo}`);
{
  const rel = '.github/workflows/publish-dispatch.yml';
  const t = read(rel);
  sameSet(rel, 'push.paths', [...t.matchAll(/^\s*- '([\w-]+)\/\*\*'/gm)].map((m) => m[1]), folders);
  sameSet(rel, "손으로 실행할 때의 folders=", (t.match(/folders=([\w ]+)"/) || [, ''])[1].trim().split(/\s+/).filter(Boolean), folders);
  sameSet(rel, '바뀐 폴더를 고르는 grep', (t.match(/\^\(([\w|]+)\)\//) || [, ''])[1].split('|').filter(Boolean), folders);
  sameSet(rel, 'repo_of', caseMap(t), pairs);
}
{
  const rel = '.github/workflows/publish-verify.yml';
  const t = read(rel);
  sameSet(rel, 'push.paths', [...t.matchAll(/^\s*- '([\w-]+)\/\*\*'/gm)].map((m) => m[1]), [...folders, HOME.folder]);
  sameSet(rel, 'repo_of', caseMap(t), pairs);
}
{
  const rel = '.github/workflows/publish-keepalive.yml';
  const t = read(rel);
  const lists = [
    ...[...t.matchAll(/for REPO in ([\w -]+); do/g)].map((m) => m[1]),
    ...[...t.matchAll(/REPOS="([\w -]+)"/g)].map((m) => m[1]),
  ];
  must(rel, lists.length >= 2, '저장소 목록(for REPO in … / REPOS="…") 두 벌을 찾지 못했습니다');
  // 깨워 두기에 아직 넣지 않은 사이트(명부의 keepalive: false)는 빼고 맞댄다.
  const want = SITES.filter((s) => s.keepalive !== false).map((s) => s.repo);
  lists.forEach((l, i) => sameSet(rel, `저장소 목록 ${i + 1}`, l.trim().split(/\s+/), want));
}

/* ── 5. 루트 스크립트 ──────────────────────────────────────────── */
{
  const rel = 'scripts/verify-publish.mjs';
  const t = read(rel);
  const got = [...t.matchAll(/folder: '([\w-]+)', name: '[^']*', repo: '([\w-]+)'/g)].map((m) => `${m[1]}→${m[2]}`);
  sameSet(rel, 'SITES', got, [...pairs, `${HOME.folder}→${HOME.repo}`]);
}
{
  const rel = 'scripts/sync-shared.mjs';
  const t = read(rel);
  const src = (t.match(/const SOURCE = '([\w-]+)'/) || [, ''])[1];
  const targets = [...((t.match(/const TARGETS = \[([^\]]*)\]/) || [, ''])[1].matchAll(/'([\w-]+)'/g))].map((m) => m[1]);
  // 발행 전 사이트(UPCOMING)도 공통 파일은 미리 받는다.
  sameSet(rel, 'SOURCE + TARGETS', [src, ...targets].filter(Boolean), [...folders, HOME.folder, ...UPCOMING.map((s) => s.folder)]);
}
{
  const rel = 'scripts/gen-og.mjs';
  sameSet(rel, 'SITES', [...read(rel).matchAll(/dir: '([\w-]+)'/g)].map((m) => m[1]),
    [...SITES.filter((s) => s.og !== false).map((s) => s.folder), HOME.folder]);
  // 모아보기 카드의 아래띠는 모아보기에 걸린 사이트 이름을 늘어놓는다.
  const footer = (read(rel).match(/dir: 'home'[\s\S]*?footer: '([^']*)'/) || [, ''])[1];
  sameSet(rel, "모아보기 카드 아래띠(footer)", footer.split('·').map((x) => x.trim()).filter(Boolean), listed.map((s) => s.name));
}
{
  const rel = 'scripts/sync-counts.mjs';
  // 주석 처리된 줄(// { key: '1min' …)은 빼고 센다.
  const got = read(rel).split('\n').filter((l) => !l.trim().startsWith('//'))
    .flatMap((l) => [...l.matchAll(/\{ key: '([\w-]+)',\s*label:/g)].map((m) => m[1]));
  sameSet(rel, 'SITES', got, listed.map((s) => s.folder));
}

/* ── 6. 화면 — 바로가기·모아보기 ─────────────────────────────── */
{
  const rel = 'game/shared/jjam-switcher.js';
  const block = (read(rel).match(/var SITES = \[([\s\S]*?)\n\s*\];/) || [, ''])[1];
  const got = block.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
  const keys = [...got.matchAll(/key: '([\w-]+)'[\s\S]*?url: '([^']+)'/g)].map((m) => `${m[1]}→${m[2]}`);
  // 모아보기에만 먼저 건 사이트(명부의 switcher: false)는 빼고 맞댄다 — 바로가기는 모든 사이트를 다시 발행시킨다.
  const onSwitcher = listed.filter((s) => s.switcher !== false);
  sameSet(rel, 'SITES(바로가기)', keys, onSwitcher.map((s) => `${s.folder}→https://shway81-droid.github.io/${s.repo}/`));
}
{
  const rel = 'home/index.html';
  const t = read(rel);
  const cards = [...t.matchAll(/class="card-link" href="https:\/\/shway81-droid\.github\.io\/([\w-]+)\/"/g)].map((m) => m[1]);
  sameSet(rel, '카드', cards, listed.map((s) => s.repo));
  sameSet(rel, '카드의 개수 칸(data-count)', [...t.matchAll(/data-count="([\w-]+)"/g)].map((m) => m[1]), listed.map((s) => s.folder));
}
{
  // 모아보기는 카드 개수를 데이터에서 뽑는다 — 데이터가 바뀌면 다시 발행되도록 home.yml 의 두 paths 와
  // verify-publish 의 모아보기 paths 에 그 사이트 데이터가 있어야 한다.
  const yml = read('.github/workflows/home.yml');
  const vp = read('scripts/verify-publish.mjs');
  for (const s of listed) {
    const n = (yml.match(new RegExp(`^\\s*- '${s.folder}/[^']+'`, 'gm')) || []).length;
    must('.github/workflows/home.yml', n >= 2, `pull_request·push 두 paths 에 ${s.folder}/ 데이터가 있어야 합니다(지금 ${n}곳)`);
    must('scripts/verify-publish.mjs', vp.includes(`'${s.folder}/`), `모아보기 paths 에 ${s.folder}/ 데이터가 없습니다`);
  }
}

/* ── 7. CLAUDE.md 의 확인 명령 ─────────────────────────────────── */
{
  const rel = 'CLAUDE.md';
  const m = read(rel).match(/for r in ([\w -]+); do curl/);
  sameSet(rel, "발행 확인 명령(for r in …)", m ? m[1].trim().split(/\s+/) : [], [...repos, HOME.repo]);
}

/* ── 결과 ─────────────────────────────────────────────────────── */
if (errors.length) {
  console.log(`✗ 사이트 목록이 명부(scripts/sites.mjs)와 어긋난 곳 ${errors.length}개:`);
  for (const e of errors) console.log(`    ${e}`);
  console.log('\n  사이트를 더했다면 위 자리마다 한 벌씩 더합니다. 명부가 틀렸다면 scripts/sites.mjs 를 고칩니다.');
  process.exit(1);
}
console.log(`✅ 사이트 ${SITES.length}곳 + 모아보기가 명부와 맞습니다 (${checks}건 확인)`);
