// 가림 타일은 색종이다 — 짬짬이 사이트 일곱 색을 칸마다 돌아가며 칠하고 흰 물음표를 얹는다(2026-12-07).
// 노란 칸(#f4b740) 위 흰 물음표는 대비가 1.6:1 이라 교실 뒤에서 안 보인다 — 그림자로 받친다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'css', 'app.css'), 'utf8');
const rule = (sel) => (css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.()+]/g, '\\$&')}\\s*\\{([^}]*)\\}`)) || [, ''])[1];

test('타일은 일곱 색을 돌아가며 칠한다', () => {
  const colors = [rule('.tile').match(/background:\s*(#[0-9a-f]{6})/i)?.[1]];
  for (let k = 2; k <= 7; k++) colors.push(rule(`.tile:nth-child(7n+${k})`).match(/background:\s*(#[0-9a-f]{6})/i)?.[1]);
  assert.ok(colors.every(Boolean), `일곱 칸 색 중 빠진 것이 있습니다: ${colors}`);
  assert.equal(new Set(colors.map((c) => c.toLowerCase())).size, 7, '일곱 색이 서로 달라야 합니다');
});

test('타일에 물음표가 있고, 밝은 칸에서도 읽히게 그림자가 있다', () => {
  assert.match(rule('.tile::after'), /content:\s*"\?"/);
  assert.match(rule('.tile'), /text-shadow:/, '흰 물음표가 노란 칸에서 안 보입니다 — text-shadow 로 받쳐 주세요');
});
