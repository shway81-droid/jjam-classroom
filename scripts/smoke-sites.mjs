/* ===================================================================
   사이트 첫 화면 확인 — 열다섯 사이트와 모아보기를 실제 브라우저로 한 번씩 연다
   ===================================================================
   2026-12-12. 머지하면 몇 분 안에 교실 화면에 나가는데, 열 사이트의 본체 코드(app.js)는
   어떤 검사도 실행해 보지 않았다(데이터 검증은 파일을 직접 읽고, 단위 시험은 작은 모듈만 부른다).
   괄호 하나가 빠져도 모든 검사가 초록이고 교실에는 빈 화면이 뜰 수 있었다.

   사이트마다 보는 것
     1. 페이지 오류(잡히지 않은 예외·문법 오류)가 없다
     2. 같은 출처(이 저장소) 파일 요청이 실패하지 않는다 — 경로 오타·빠진 파일
     3. 화면에 글자가 실제로 그려졌다 — 데이터를 못 받아 빈 화면이 아니다
     4. 머리띠 바로가기 자리(.jjam-switch)가 있으면 단추가 실제로 그려졌다
   바깥 출처(유튜브 썸네일 등)의 실패는 보지 않는다 — 이 저장소가 고칠 수 있는 것이 아니다.
   서비스 워커는 막는다(매번 같은 조건으로 보려고). 미리 받기 목록은 check-precache.mjs 가 본다.

   실행
     node scripts/smoke-sites.mjs              명부의 사이트 전부 + 모아보기
     node scripts/smoke-sites.mjs draw story   고른 폴더만
   브라우저: game/ 의 playwright 를 빌려 쓴다(`cd game && npm ci`). 크로미움이 따로 있으면
     CHROMIUM_PATH=/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome node scripts/smoke-sites.mjs
   =================================================================== */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { SITES, HOME } from './sites.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WAIT_MS = 2500;          // 첫 데이터 fetch·그리기를 기다리는 시간
const MIN_TEXT = 20;           // 이보다 글자가 적으면 빈 화면으로 본다

const pick = process.argv.slice(2);
const targets = [...SITES.map((s) => ({ folder: s.folder, name: s.name })), { folder: HOME.folder, name: HOME.name },
  { folder: HOME.folder, name: '성취기준으로 찾기', page: 'standards.html' }]
  .filter((t) => !pick.length || pick.includes(t.folder));
if (!targets.length) {
  console.error(`✗ 고른 폴더가 명부에 없습니다: ${pick.join(' ')}`);
  process.exit(1);
}

// ── 저장소 루트를 그대로 내주는 작은 서버 ─────────────────────────
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg',
  '.wav': 'audio/wav', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

// ── 브라우저 ──────────────────────────────────────────────────
let chromium;
try {
  ({ chromium } = createRequire(path.join(ROOT, 'game', 'package.json'))('playwright'));
} catch {
  console.error('✗ playwright 가 없습니다. `cd game && npm ci` 뒤에 다시 돌리세요.');
  process.exit(1);
}
const exe = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});

const fails = [];
for (const t of targets) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`페이지 오류: ${String(e.message || e).split('\n')[0]}`));
  page.on('requestfailed', (r) => {
    if (r.url().startsWith(ORIGIN)) problems.push(`요청 실패: ${r.url().slice(ORIGIN.length)} (${r.failure()?.errorText})`);
  });
  page.on('response', (r) => {
    if (r.url().startsWith(ORIGIN) && r.status() >= 400) problems.push(`파일 없음(${r.status()}): ${r.url().slice(ORIGIN.length)}`);
  });

  try {
    await page.goto(`${ORIGIN}/${t.folder}/${t.page || 'index.html'}`, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(WAIT_MS);
    const look = await page.evaluate(() => {
      const sw = document.querySelector('.jjam-switch');
      return {
        text: (document.body?.innerText || '').replace(/\s+/g, ' ').trim().length,
        switcher: sw ? sw.querySelectorAll('.jjam-switch-btn').length : null,
      };
    });
    if (look.text < MIN_TEXT) problems.push(`화면에 글자가 거의 없습니다(${look.text}자) — 빈 화면일 수 있습니다`);
    if (look.switcher === 0) problems.push('머리띠 바로가기 자리는 있는데 단추가 하나도 그려지지 않았습니다');
    if (problems.length) {
      fails.push({ t, problems });
      console.log(`  ✗ ${t.folder} (${t.name})`);
    } else {
      console.log(`  ✓ ${t.folder} (${t.name}) — 글자 ${look.text}자${look.switcher != null ? `, 바로가기 ${look.switcher}개` : ''}`);
    }
  } catch (e) {
    fails.push({ t, problems: [...problems, `열지 못했습니다: ${e.message.split('\n')[0]}`] });
    console.log(`  ✗ ${t.folder} (${t.name})`);
  }
  await ctx.close();
}

await browser.close();
server.close();

if (fails.length) {
  console.error(`\n❌ 첫 화면 확인 실패 — ${fails.length}곳`);
  for (const { t, problems } of fails) {
    console.error(`  ${t.folder} (${t.name})`);
    for (const p of [...new Set(problems)]) console.error(`    - ${p}`);
  }
  process.exit(1);
}
console.log(`\n✅ 첫 화면 확인 — ${targets.length}곳 모두 오류 없이 그려졌습니다.`);
