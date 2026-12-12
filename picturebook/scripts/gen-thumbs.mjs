/* 서가 작은 그림 만들기 — books/<책>/cover.webp(1600×900) → thumb.webp(480×270)
   서가·오늘의 그림책은 이 작은 그림만 받습니다(2026-12-12). 원본 표지 11장을 서가에서 다 받으면 약 1.8MB 였습니다.
   표지를 새로 넣거나 바꾸면 이것을 돌립니다. cwebp 가 필요합니다(맥: brew install webp).
   실행: node scripts/gen-thumbs.mjs            표지보다 오래됐거나 없는 것만
         node scripts/gen-thumbs.mjs --all      전부 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BOOKS = path.join(ROOT, 'books');
const all = process.argv.includes('--all');
let made = 0;
for (const id of fs.readdirSync(BOOKS).sort()) {
  const cover = path.join(BOOKS, id, 'cover.webp');
  const thumb = path.join(BOOKS, id, 'thumb.webp');
  if (!fs.existsSync(cover)) continue;
  if (!all && fs.existsSync(thumb) && fs.statSync(thumb).mtimeMs >= fs.statSync(cover).mtimeMs) continue;
  try {
    execFileSync('cwebp', ['-quiet', '-resize', '480', '270', '-q', '76', cover, '-o', thumb]);
  } catch (e) {
    console.error(`✗ cwebp 를 돌리지 못했습니다 — brew install webp (${e.message.split('\n')[0]})`);
    process.exit(1);
  }
  console.log(`  ✓ books/${id}/thumb.webp ${(fs.statSync(thumb).size / 1024).toFixed(0)}KB`);
  made++;
}
console.log(made ? `\n✅ 작은 그림 ${made}장을 만들었습니다.` : '✅ 모두 최신입니다.');
