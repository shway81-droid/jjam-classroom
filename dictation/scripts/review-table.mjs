// 주제별 검토 표 — 사용자님이 문항의 글자·발음을 한눈에 보고 확인하도록(스펙 7절 순서, 계획 C4).
//   node scripts/review-table.mjs   →   docs/문항_검토표.md
// 생성물이지만 검토용으로 커밋한다. 손으로 고치지 말고 data/items.json 을 고친 뒤 다시 만든다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOPICS, KIND_NAME } from '../js/topics.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', '문항_검토표.md');

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|');

export function reviewTable(items) {
  const out = [
    '# 받아쓰기 문항 검토표',
    '',
    '> `node scripts/review-table.mjs` 가 `data/items.json` 에서 만든다 — 손으로 고치지 않는다.',
    '> **발음**은 표준 발음(아이들 화면에는 나오지 않는다). **색칠**은 정답 화면에서 색을 입힐 부분.',
    '',
    `전체 ${items.length}문항 (낱말 ${items.filter((i) => i.kind === 'word').length} · 문장 ${items.filter((i) => i.kind === 'sentence').length})`,
    '',
  ];
  for (const t of TOPICS) {
    const list = items.filter((i) => i.topic === t.key);
    out.push(`## ${t.n}. ${t.name} (${list.length})`, '');
    if (!list.length) {
      out.push('(아직 문항 없음)', '');
      continue;
    }
    out.push('| id | 종류 | 글 | 발음 | 색칠 | 뜻 |', '|---|---|---|---|---|---|');
    for (const i of list) {
      const gloss = i.gloss ? Object.entries(i.gloss).map(([w, g]) => `${w} — ${g}`).join(' · ') : '';
      const id = i.hidden ? `${i.id} (숨김)` : i.id;
      out.push(`| ${cell(id)} | ${KIND_NAME[i.kind] ?? i.kind} | ${cell(i.text)} | ${cell(i.pron)} | ${cell((i.mark || []).join(', '))} | ${cell(gloss)} |`);
    }
    out.push('');
  }
  return out.join('\n');
}

const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'items.json'), 'utf8')).items;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, reviewTable(items));
console.log(`✔ ${path.relative(ROOT, OUT)} — ${items.length}문항`);
