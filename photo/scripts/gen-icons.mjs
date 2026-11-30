/* ===================================================================
   favicon.svg → 앱 아이콘 PNG 세트 + 공유 미리보기(og-image.png) 생성
   (낱말 word/scripts/gen-icons.mjs 를 본떴다. og-image 는 이 사이트에서 더했다.)
   ===================================================================
   사이트 아이콘의 단일 소스는 favicon.svg 하나다.
   브라우저 탭·헤더 로고·앱 아이콘이 모두 이 파일에서 나온다.

   PNG가 따로 필요한 이유: 안드로이드·iOS 홈 화면은 SVG를 쓰지 않는다.
   SVG만 넣어 두면 "홈 화면에 추가"에서 아이콘이 비거나 깨진다.

     assets/icons/icon-192.png            일반 (모서리 바깥 투명)
     assets/icons/icon-512.png            일반 고해상도
     assets/icons/icon-maskable-512.png   안드로이드 적응형
     assets/icons/apple-touch-icon.png    iOS 홈 화면 180px
     og-image.png                         링크 공유 미리보기 1200×630

   여백 비율이 이 파일에 있는 이유:
   - 안드로이드는 아이콘을 기기마다 다른 모양(원·둥근사각·물방울)으로 잘라낸다.
     보장되는 영역은 지름 80% 원뿐이라, 사진기 몸통 양 끝까지 그 안에 들어오도록
     내용을 0.66배로 줄여 배경을 꽉 채운다. 안 그러면 모서리가 잘린다.
   - iOS 마스크는 원이 아니라 스퀘어클이라 더 크게(0.80) 써도 잘리지 않는다.
     다만 iOS는 투명을 검정으로 칠하므로 배경을 반드시 채워야 한다.

   실행: node scripts/gen-icons.mjs
   (playwright 필요 — npm ci 로 설치된다)
   =================================================================== */

import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'favicon.svg');
const OUT = path.join(ROOT, 'assets', 'icons');

const MASKABLE_SCALE = 0.66;   // 안드로이드 안전 영역(지름 80% 원) 안에 들어오도록
const APPLE_SCALE = 0.80;      // iOS 스퀘어클 마스크

if (!fs.existsSync(SRC)) {
  console.error('  ✗ favicon.svg 가 없습니다.');
  process.exit(1);
}

const svg = fs.readFileSync(SRC, 'utf8');

// 바탕 사각형의 채움색 — 여백 있는 버전의 배경으로 쓴다.
const bgMatch = svg.match(/<rect[^>]*rx="24"[^>]*fill="(#[0-9A-Fa-f]{3,8})"/);
if (!bgMatch) {
  console.error('  ✗ favicon.svg 에서 바탕색을 찾지 못했습니다 (rx="24" 인 rect 의 fill).');
  process.exit(1);
}
const bg = bgMatch[1];

// 바탕 사각형을 뺀 내용만 — 축소해서 가운데 배치한다.
const inner = svg
  .replace(/^[\s\S]*?<rect[^>]*rx="24"[^>]*\/>/, '')
  .replace(/<\/svg>\s*$/, '');

const padded = (scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${bg}"/>
  <g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${inner}</g>
</svg>`;

const JOBS = [
  { file: 'icon-192.png', size: 192, markup: svg, transparent: true },
  { file: 'icon-512.png', size: 512, markup: svg, transparent: true },
  { file: 'icon-maskable-512.png', size: 512, markup: padded(MASKABLE_SCALE), transparent: false },
  { file: 'apple-touch-icon.png', size: 180, markup: padded(APPLE_SCALE), transparent: false },
];

// 브라우저 찾기 — 미리 설치된 크로미움을 우선 쓰고, 없으면 playwright 기본 경로.
// (playwright 브라우저 내려받기가 막힌 환경에서는 시스템 크롬으로도 돈다:
//  JJAM_CHROME 에 실행 파일 경로를 넣어 주면 그걸 쓴다.)
function findChromium() {
  if (process.env.JJAM_CHROME && fs.existsSync(process.env.JJAM_CHROME)) return process.env.JJAM_CHROME;
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  if (!fs.existsSync(base)) return undefined;
  for (const d of fs.readdirSync(base)) {
    const p = path.join(base, d, 'chrome-linux', 'chrome');
    if (d.startsWith('chromium-') && fs.existsSync(p)) return p;
  }
  return undefined;
}

const browser = await chromium.launch({
  headless: true,
  executablePath: findChromium(),
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

fs.mkdirSync(OUT, { recursive: true });
console.log(`  바탕색 ${bg}`);

for (const job of JOBS) {
  const page = await browser.newPage({
    viewport: { width: job.size, height: job.size },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<!doctype html><meta charset="utf-8">
     <style>html,body{margin:0;padding:0;background:transparent}
     svg{display:block;width:${job.size}px;height:${job.size}px}</style>
     ${job.markup}`,
    { waitUntil: 'load' }
  );
  await page.waitForTimeout(120);
  const out = path.join(OUT, job.file);
  await page.screenshot({ path: out, omitBackground: job.transparent });
  console.log(`  ↻ assets/icons/${job.file.padEnd(24)} ${job.size}px  ${(fs.statSync(out).size / 1024).toFixed(1)} KB`);
  await page.close();
}

// 공유 미리보기 — 글자는 사이트의 웹폰트 서브셋을 data: URL 로 넣어 그린다(외부 폰트 없이).
const fontB64 = fs.readFileSync(path.join(ROOT, 'assets', 'fonts', 'PretendardVariable.subset.woff2')).toString('base64');
const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await og.setContent(
  `<!doctype html><meta charset="utf-8">
   <style>
     @font-face { font-family: P; font-weight: 45 920; src: url(data:font/woff2;base64,${fontB64}) format('woff2'); }
     html,body { margin:0; width:1200px; height:630px; }
     body { font-family: P, sans-serif; background: ${bg}; color: #fff; display:flex; align-items:center;
            gap:64px; padding:0 110px; box-sizing:border-box; }
     .logo svg { width: 300px; height: 300px; display:block; overflow: visible; filter: drop-shadow(0 18px 40px rgba(0,0,0,.25)); }
     .logo rect { stroke: rgba(255,255,255,.55); stroke-width: 2; }
     h1 { margin:0; font-size: 104px; font-weight: 900; letter-spacing: -0.02em; line-height: 1.1; }
     p { margin: 22px 0 0; font-size: 40px; font-weight: 700; opacity: .92; line-height: 1.35; }
   </style>
   <div class="logo">${svg}</div>
   <div><h1>짬짬이 사진</h1><p>사진을 보고<br>반 전체가 외치는 놀이</p></div>`,
  { waitUntil: 'load' }
);
await og.evaluate(() => document.fonts.ready);
await og.waitForTimeout(200);
const ogOut = path.join(ROOT, 'og-image.png');
await og.screenshot({ path: ogOut });
console.log(`  ↻ og-image.png                    1200×630  ${(fs.statSync(ogOut).size / 1024).toFixed(1)} KB`);
await og.close();

await browser.close();
console.log('\n✅ 앱 아이콘·공유 미리보기 생성 완료 — manifest.json 의 icons 목록과 파일명이 맞는지 확인하세요.');
