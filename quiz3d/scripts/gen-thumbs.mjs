/* 첫 화면 카드 그림(assets/thumbs/<게임>.jpg, 640×360)을 실제 3D 장면으로 만든다
     node scripts/gen-thumbs.mjs            모두
     node scripts/gen-thumbs.mjs ox-quiz …  몇 개만
   게임 첫 화면에 나오는 3D 그림(view3d.js 의 demo)을 그대로 쓴다. 크롬을 따로 쓰려면 CHROMIUM_PATH=… */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'assets/thumbs');
const need = createRequire(import.meta.url);
let pw; try { pw = need('playwright'); } catch { pw = createRequire(path.join(ROOT, '../game/package.json'))('playwright'); }
const TYPE = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((q, a) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); a.end(fs.readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const list = process.argv.length > 2 ? process.argv.slice(2) : JSON.parse(fs.readFileSync(path.join(ROOT, 'games/registry.json'), 'utf8'));
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--ignore-gpu-blocklist'] });
fs.mkdirSync(OUT, { recursive: true });

async function shot(game) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/${game}/index.html`);
  const src = await (await page.waitForFunction(() => { const i = document.querySelector('.k3-intro img'); return i && i.src; }, null, { timeout: 30000 })).jsonValue();
  const jpg = await page.evaluate(async (u) => {
    const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 640; c.height = 360;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 640, 360); return c.toDataURL('image/jpeg', 0.84);
  }, src);
  const file = path.join(OUT, game + '.jpg'); fs.writeFileSync(file, Buffer.from(jpg.split(',')[1], 'base64'));
  console.log(`  ↻ ${game}.jpg ${Math.round(fs.statSync(file).size / 1024)} KB`); await page.close();
}
for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(shot));
await browser.close(); server.close(); console.log('✅ 카드 그림', list.length, '장');
