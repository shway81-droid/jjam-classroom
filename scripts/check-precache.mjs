/* ===================================================================
   미리 받기 확인 — 서비스 워커가 설치할 때 받는 파일이 모두 있고, 새로 받는가
   ===================================================================
   2026-12-12. 사이트마다 sw.js 의 설치(install) 단계가 파일 목록을 미리 받아 둔다.
     1. 목록에 없는 파일이 하나라도 있으면 addAll 이 통째로 실패해 새 서비스 워커가 설치되지 않는다.
        캐시 우선 사이트는 그러면 교실 기기가 **옛 화면에 계속 머문다.** 이걸 보는 시험이 여섯 사이트에만 있었다.
     2. 설치 때 브라우저 HTTP 캐시(GitHub Pages 는 10분)를 거쳐 받으면, 발행 직후 새로 고친 기기는
        **10분 전 옛 파일을 새 이름의 캐시에 굳힌다.** 캐시 우선 사이트는 그 폴더가 다음에 바뀔 때까지 남는다.
        게임은 일찍 알고 `fresh()`(cache: 'no-cache')로 막았다 — 캐시 우선 사이트는 모두 그렇게 받아야 한다.

   어떻게 보나 — sw.js 를 node:vm 에서 그대로 돌리고 install 이벤트를 한 번 보낸다. caches·fetch 는
   가짜로 바꿔 끼워 "설치가 무엇을 어떤 방식으로 받았는가"를 적는다(fetch 는 디스크의 실제 파일을 돌려준다 —
   게임처럼 목록 파일을 먼저 받아 읽고 그다음을 받는 곳도 그대로 따라간다). 사이트 코드는 고치지 않는다.

   실행: node scripts/check-precache.mjs   (CI '공통 파일 일치 확인'이 돌린다)
   =================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { SITES, HOME } from './sites.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://check.invalid';

// 틀(HTML·JS·CSS)을 인터넷에서 먼저 받는 사이트 — 설치 때 옛 파일이 들어가도 다음 방문에 새것으로 덮인다.
// 이 곳들은 '새로 받기'를 요구하지 않는다(받으면 더 좋지만, 고치면 그 사이트가 다시 발행된다).
// 캐시 우선으로 바꾸는 사이트가 생기면 여기서 빼야 한다.
const NETWORK_FIRST = new Set(['story', 'word', 'photo', 'dictation', 'fold', 'history', 'home']);

// '새로 받기'를 아직 고치는 중인 캐시 우선 사이트 — 경고만 하고 실패시키지 않는다.
// 여러 사이트를 한꺼번에 다시 발행하지 않으려고(루트 CLAUDE.md 2번) 그리기부터 고치고 나머지는 다음 PR 에서 고친다.
// 고치면 여기서 뺀다. **비면 이 줄을 지운다.**
const PENDING = new Set(['quiz', 'video', '1min', 'picturebook']);

const fileOf = (u, folder) => {
  const url = new URL(u);
  if (url.origin !== ORIGIN) return null;                    // 바깥 출처는 보지 않는다
  let p = decodeURIComponent(url.pathname);
  if (!p.startsWith(`/${folder}/`)) return { outside: p };
  p = p.slice(folder.length + 2);
  if (p === '' || p.endsWith('/')) p += 'index.html';
  return { file: path.join(ROOT, folder, p), rel: p };
};

async function inspect(folder) {
  const swPath = path.join(ROOT, folder, 'sw.js');
  if (!fs.existsSync(swPath)) return { none: true };
  const base = `${ORIGIN}/${folder}/sw.js`;
  const got = [];                        // { url, cache, via }
  const listeners = {};

  class SWRequest extends Request {
    constructor(input, init) {
      super(typeof input === 'string' ? new URL(input, base).href : input, init);
    }
  }
  const respond = (u) => {
    const f = fileOf(u, folder);
    if (f?.file && fs.existsSync(f.file) && fs.statSync(f.file).isFile()) {
      return new Response(fs.readFileSync(f.file), { status: 200 });
    }
    return new Response('not found', { status: 404 });
  };
  const note = (input, via, init) => {
    const req = input instanceof Request ? input : new SWRequest(input, init);
    got.push({ url: req.url, cache: init?.cache || req.cache, via });
    return req;
  };
  const cacheStub = {
    async addAll(list) {
      const res = list.map((x) => { const r = note(x, 'addAll'); return respond(r.url); });
      if (res.some((r) => !r.ok)) throw new TypeError('addAll: 받지 못한 파일이 있습니다');
    },
    async add(x) { const r = note(x, 'add'); if (!respond(r.url).ok) throw new TypeError('add 실패'); },
    async put() {}, async match() { return undefined; }, async keys() { return []; }, async delete() { return true; },
  };
  const sandbox = {
    location: new URL(base),
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {}, matchAll: async () => [] },
    registration: { scope: `${ORIGIN}/${folder}/` },
    caches: { open: async () => cacheStub, keys: async () => [], match: async () => undefined, delete: async () => true },
    fetch: async (input, init) => { const r = note(input, 'fetch', init); return respond(r.url); },
    Request: SWRequest, Response, Headers, URL, console: { log() {}, warn() {}, error() {} },
    setTimeout, clearTimeout, Promise, AbortController,
  };
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(swPath, 'utf8'), sandbox, { filename: `${folder}/sw.js` });

  if (!listeners.install) return { noInstall: true };
  const waits = [];
  listeners.install({ waitUntil: (p) => waits.push(p) });
  const settled = await Promise.allSettled(waits);
  const failed = settled.find((s) => s.status === 'rejected');
  return { got, installError: failed ? String(failed.reason?.message || failed.reason) : null };
}

const targets = [...SITES.map((s) => s.folder), HOME.folder];
const problems = [];
for (const folder of targets) {
  const r = await inspect(folder);
  if (r.none) { console.log(`  · ${folder} — 서비스 워커 없음`); continue; }
  if (r.noInstall) { console.log(`  · ${folder} — 설치 단계 없음`); continue; }
  const mine = [];
  for (const g of r.got) {
    const f = fileOf(g.url, folder);
    if (!f) continue;
    if (f.outside) { problems.push(`${folder}: 자기 폴더 밖 파일을 미리 받습니다 — ${f.outside}`); continue; }
    mine.push({ ...g, ...f });
  }
  const missing = [...new Set(mine.filter((g) => !fs.existsSync(g.file)).map((g) => g.rel))];
  for (const m of missing) problems.push(`${folder}: 미리 받기 목록의 파일이 없습니다 — ${m} (설치가 실패해 기기가 옛 화면에 머뭅니다)`);
  if (r.installError && !missing.length) problems.push(`${folder}: 설치가 실패합니다 — ${r.installError}`);
  if (!mine.length) problems.push(`${folder}: 설치 때 받는 파일을 하나도 찾지 못했습니다 — sw.js 를 이 검사가 읽지 못하는 모양으로 바꿨는지 보세요`);

  const stale = [...new Set(mine.filter((g) => g.cache !== 'no-cache' && g.cache !== 'reload' && g.cache !== 'no-store').map((g) => g.rel))];
  if (stale.length && PENDING.has(folder)) {
    console.log(`  ! ${folder} — 설치 때 ${stale.length}개 파일을 HTTP 캐시를 거쳐 받습니다(고치는 중, 경고만)`);
  } else if (stale.length && !NETWORK_FIRST.has(folder)) {
    problems.push(`${folder}: 캐시 우선 사이트인데 설치 때 ${stale.length}개 파일을 HTTP 캐시를 거쳐 받습니다(예: ${stale.slice(0, 3).join(', ')}) — ` +
      `발행 직후 기기에 10분 전 옛 파일이 굳습니다. new Request(url, { cache: 'no-cache' }) 로 받으세요(game/sw.js 의 fresh)`);
  }
  console.log(`  ${missing.length || (stale.length && !NETWORK_FIRST.has(folder) && !PENDING.has(folder)) ? '✗' : '✓'} ${folder} — 미리 받기 ${mine.length}개` +
    `${NETWORK_FIRST.has(folder) ? ' (인터넷 먼저)' : stale.length ? '' : ', 모두 새로 받기'}`);
}

if (problems.length) {
  console.error(`\n❌ 미리 받기 확인 실패 — ${problems.length}건`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log(`\n✅ 미리 받기 확인 — ${targets.length}곳 모두 이상 없음`);
