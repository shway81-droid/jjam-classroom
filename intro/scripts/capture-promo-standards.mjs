// '수업 주제로 찾기' 소개 영상(학급 대시보드 소개 영상과 같은 모양)에 쓸 화면을 찍는다
//   → intro/public/promo/standards/*.png + shots.json(누를 곳의 자리) + data.json(영상에 나오는 숫자)
//
//   cd intro && node scripts/capture-promo-standards.mjs
//
// 사용법 영상(capture-guides.mjs)과 원칙은 같다 — 그리지 않고 저장소를 띄워 실제로 눌러 가며 찍는다.
// 다만 소개 영상은 화면을 기기 테두리 안에 크게 띄우므로, 1920 창이 아니라 1280×720 창을 3배로 찍는다
// (1920 창에서는 가운데 1120px 만 내용이라 양옆이 텅 빈다).
// 영상에 나오는 숫자(수업 주제 수·시리즈 수)는 손으로 적지 않고 home/data/standards.json 에서 센다.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = join(HERE, '..');
const OUT = join(HERE, 'public', 'promo', 'standards');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const W = 1280;
const H = 720;
const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, reducedMotion: 'no-preference' });
const problems = [];
const shots = {};

async function open(url, wait = 1200) {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => problems.push(`${url}: ${e}`));
  await p.goto(base + url, { waitUntil: 'networkidle', timeout: 45000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(wait);
  return p;
}
async function must(p, sel, what) {
  const el = p.locator(sel).first();
  try {
    await el.waitFor({ state: 'visible', timeout: 10000 });
  } catch {
    throw new Error(`${what}: '${sel}' 를 찾지 못했습니다 — home/standards.html 이 바뀌었으면 이 파일을 고쳐야 합니다.`);
  }
  return el;
}
/** 찍고, 짚을 곳(target)의 자리를 창에 대한 비율로 남긴다 */
async function shot(p, name, target) {
  const entry = { file: `${name}.png` };
  if (target) {
    const b = await (await must(p, target, `${name} 의 짚을 곳`)).boundingBox();
    entry.target = { x: b.x / W, y: b.y / H, w: b.width / W, h: b.height / H };
  }
  await p.mouse.move(W - 2, H - 2);
  await p.waitForTimeout(250);
  await p.screenshot({ path: join(OUT, entry.file) });
  shots[name] = entry;
  console.log(`  · ${name}.png${target ? `  → ${target}` : ''}`);
}

try {
  // 1) 짬짬이 교실 첫 화면 — "시리즈가 너무 많아졌다"는 첫 장면의 기기 속 화면
  const h = await open('home/');
  await shot(h, 'home');
  await h.close();

  // 2) 학년 → 과목 → 주제 → 딱 맞는 활동
  const p = await open('home/standards.html');
  await shot(p, 'grade', '#list a.pc[href="#5"]');
  await p.locator('#list a.pc[href="#5"]').click();
  await p.waitForTimeout(900);
  await shot(p, 'subject', '#list a.pc:has-text("수학")');
  await p.locator('#list a.pc:has-text("수학")').first().click();
  await p.waitForTimeout(900);
  const topic = '#list button.chip:has-text("직육면체")';
  await (await must(p, topic, '주제 카드')).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(500);
  await shot(p, 'topic', topic);
  await p.locator(topic).first().click();
  await p.waitForTimeout(900);
  const act = '#list .card.detail .box.fit a.act';
  await (await must(p, '#list .card.detail', '주제 풀이 칸')).evaluate((el) => el.scrollIntoView({ block: 'end' }));
  await p.waitForTimeout(600);
  await shot(p, 'fit', act);
  const href = await p.locator(act).first().getAttribute('href');
  await p.close();

  // 3) 그 활동이 바로 열린 화면 — 발행 주소를 저장소의 같은 폴더로 바꿔 연다
  const DIR = { jjam: 'game', 'jjam-quiz': 'quiz', 'jjam-word': 'word', 'jjam-story': 'story', 'jjam-memory': 'memory', 'jjam-picturebook': 'picturebook' };
  const m = href?.match(/^https:\/\/shway81-droid\.github\.io\/([^/]+)\/(.*)$/);
  if (!m || !DIR[m[1]]) throw new Error(`활동 주소를 저장소 폴더로 바꾸지 못했습니다: ${href}`);
  const q = await open(`${DIR[m[1]]}/${m[2]}`, 1800);
  await shot(q, 'open', '#playBtn');
  await q.close();

  // 4) 낱말로 바로 찾기
  const s = await open('home/standards.html');
  await s.locator('#find').fill('분수');
  await s.waitForTimeout(900);
  await shot(s, 'search', '#find');
  await s.close();
} finally {
  await browser.close();
  server.close();
}

// 영상에 나오는 숫자와 떠다니는 낱말 카드
const std = JSON.parse(readFileSync(join(REPO, 'home', 'data', 'standards.json'), 'utf8'));
const named = std.rows.filter((r) => r[8]);
const series = [...new Set(std.acts.map((a) => a[0]))];
// 떠다니는 낱말 카드 — 선생님이 바로 알아볼 주제 이름. 데이터에 없는 이름은 빼서(이름이 바뀌면) 조용히 틀리지 않게 한다.
const WANT = ['직육면체', '독도', '분수의 덧셈·뺄셈', '합동', '대칭', '혼합 계산', '날씨', '동물의 한살이', '고체·액체·기체', '삼국과 고대', '우리나라 사랑', '고운 말', '순서대로 듣기', '약수'];
const data = {
  topics: named.length,
  fit: named.filter((r) => r[6]?.length).length,
  series: series.length,
  seriesNames: series,
  chips: WANT.filter((w) => named.some((r) => r[8] === w)),
};
writeFileSync(join(OUT, 'shots.json'), JSON.stringify(shots, null, 2) + '\n');
writeFileSync(join(OUT, 'data.json'), JSON.stringify(data, null, 2) + '\n');
console.log(`  · 수업 주제 ${data.topics} · 딱 맞아요 ${data.fit} · 시리즈 ${data.series}`);
console.log(`  · 낱말 카드: ${data.chips.join(', ')}`);
if (problems.length) {
  console.error('⚠ 자바스크립트 오류:', problems);
  process.exit(1);
}
