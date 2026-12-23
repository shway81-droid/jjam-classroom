/* 주제 데이터(data/prompts.json) 검사 — 설계서 11절.
   node scripts/validate-data.mjs            꼴·번호·길이·칸마다 2개 이상 (만드는 동안)
   node scripts/validate-data.mjs --publish  칸마다 6개 이상 (발행 기준 — 뽑기가 금방 되풀이되지 않게) */
import { readFileSync } from 'node:fs';

export const GRADES = ['low', 'mid', 'high'];
export const LIMIT = { text: 30, ask: 25, starter: 40, word: 6 };

export function validate(data, { minPerCell = 2 } = {}) {
  const errs = [];
  const bad = (m) => errs.push(m);
  if (data.version !== 1) bad('version 은 1 이어야 한다');
  const retired = Array.isArray(data.retired) ? data.retired : (bad('retired 목록이 없다'), []);
  const ids = new Set();
  for (const d of data.drawers || []) {
    if (!/^[a-z]+$/.test(d.id || '')) bad(`서랍 id 가 이상하다: ${d.id}`);
    if (ids.has(d.id)) bad(`서랍 id 가 겹친다: ${d.id}`);
    ids.add(d.id);
    if (!d.name) bad(`서랍 ${d.id}: 이름이 없다`);
    if (!/^#[0-9A-Fa-f]{6}$/.test(d.color || '')) bad(`서랍 ${d.id}: 색이 #RRGGBB 가 아니다`);
    if (d.tip !== null && typeof d.tip !== 'string') bad(`서랍 ${d.id}: tip 은 글이거나 null`);
  }
  if (!ids.size) bad('서랍이 없다');
  const nos = new Set();
  const texts = new Set();
  const cell = new Map();
  for (const p of data.prompts || []) {
    const at = `주제 ${p.no}`;
    if (!Number.isInteger(p.no) || p.no < 1 || p.no > 999) bad(`${at}: 번호는 1~999`);
    if (nos.has(p.no)) bad(`${at}: 번호가 겹친다`);
    if (retired.includes(p.no)) bad(`${at}: 지운 번호(retired)를 다시 썼다`);
    nos.add(p.no);
    if (!ids.has(p.drawer)) bad(`${at}: 없는 서랍 ${p.drawer}`);
    if (!Array.isArray(p.grades) || !p.grades.length || p.grades.some((g) => !GRADES.includes(g))) bad(`${at}: grades 는 low·mid·high 중 하나 이상`);
    if (typeof p.text !== 'string' || !p.text.trim()) bad(`${at}: text 가 없다`);
    else {
      if (p.text.length > LIMIT.text) bad(`${at}: text 가 ${LIMIT.text}자를 넘는다(${p.text.length})`);
      if (texts.has(p.text)) bad(`${at}: 같은 text 가 또 있다 — ${p.text}`);
      texts.add(p.text);
    }
    if (!Array.isArray(p.ask) || p.ask.length !== 2) bad(`${at}: ask 는 질문 두 개`);
    else for (const q of p.ask) {
      if (typeof q !== 'string' || !q.trim()) bad(`${at}: 빈 질문`);
      else if (q.length > LIMIT.ask) bad(`${at}: 질문이 ${LIMIT.ask}자를 넘는다(${q.length}) — ${q}`);
    }
    if (p.drawer === 'next') {
      if (typeof p.starter !== 'string' || !p.starter.trim()) bad(`${at}: 이어 쓰기는 starter(첫 문장)가 있어야 한다`);
      else if (p.starter.length > LIMIT.starter) bad(`${at}: starter 가 ${LIMIT.starter}자를 넘는다`);
    } else if (p.starter !== null) bad(`${at}: starter 는 이어 쓰기 서랍에만`);
    if (p.drawer === 'mix') {
      if (!Array.isArray(p.words) || p.words.length !== 3) bad(`${at}: 낱말 섞기는 words 셋이 있어야 한다`);
      else for (const w of p.words) if (typeof w !== 'string' || !w || w.length > LIMIT.word) bad(`${at}: 낱말은 1~${LIMIT.word}자 — ${w}`);
    } else if (p.words !== null) bad(`${at}: words 는 낱말 섞기 서랍에만`);
    if (p.season !== null && (!Array.isArray(p.season) || !p.season.length || p.season.some((m) => !Number.isInteger(m) || m < 1 || m > 12))) bad(`${at}: season 은 null 또는 달(1~12) 목록`);
    for (const g of p.grades || []) cell.set(`${p.drawer}/${g}`, (cell.get(`${p.drawer}/${g}`) || 0) + 1);
  }
  for (const id of ids) for (const g of GRADES) {
    const n = cell.get(`${id}/${g}`) || 0;
    if (n < minPerCell) bad(`${id}/${g} 칸에 주제가 ${n}개뿐이다(적어도 ${minPerCell}개)`);
  }
  return errs;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const publish = process.argv.includes('--publish');
  const data = JSON.parse(readFileSync(new URL('../data/prompts.json', import.meta.url), 'utf8'));
  const errs = validate(data, { minPerCell: publish ? 6 : 2 });
  if (errs.length) {
    for (const e of errs) console.error(`  ✗ ${e}`);
    console.error(`\n주제 데이터에 문제 ${errs.length}건${publish ? ' (발행 기준)' : ''}`);
    process.exit(1);
  }
  console.log(`  ✓ 주제 ${data.prompts.length}개 · 서랍 ${data.drawers.length}개${publish ? ' (발행 기준 통과)' : ''}`);
}
