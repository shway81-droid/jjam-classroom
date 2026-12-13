// 단계별 검토 표 — 사용자님이 문장의 글·음절 수를 한눈에 보고 확인하도록.
//   node scripts/review-table.mjs   →   docs/문장_검토표.md
// 생성물이지만 검토용으로 커밋한다. 손으로 고치지 말고 data/sentences.json 을 고친 뒤 다시 만든다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SYLLABLES, STAGES } from '../js/stages.js';
import { isSyllable } from '../js/hangul.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', '문장_검토표.md');

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|');
const count = (s) => [...s].filter(isSyllable).length;

export function reviewTable(sentences) {
  const out = [
    '# 기억력 문장 검토표',
    '',
    '> `node scripts/review-table.mjs` 가 `data/sentences.json` 에서 만든다 — 손으로 고치지 않는다.',
    '',
    `전체 ${sentences.length}문장`,
    '',
  ];
  for (let st = 1; st <= STAGES; st++) {
    const list = sentences.filter((s) => s.stage === st);
    const [lo, hi] = SYLLABLES[st - 1];
    out.push(`## ${st}단계 — ${lo}~${hi}자 (${list.length})`, '');
    if (!list.length) { out.push('(아직 문장 없음)', ''); continue; }
    out.push('| id | 음절 수 | 문장 | alt |', '|---|---|---|---|');
    for (const s of list) {
      const id = s.hidden ? `${s.id} (숨김)` : s.id;
      out.push(`| ${cell(id)} | ${count(s.text)} | ${cell(s.text)} | ${cell((s.alt || []).join(' / '))} |`);
    }
    out.push('');
  }
  return out.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sentences = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'sentences.json'), 'utf8')).sentences;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, reviewTable(sentences));
  console.log(`✔ ${path.relative(ROOT, OUT)} — ${sentences.length}문장`);
}
