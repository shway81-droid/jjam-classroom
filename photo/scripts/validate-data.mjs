// 임시 검증 — 데이터 파일이 있는지만 본다. 이후 작업에서 실제 검증으로 바꾼다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(ROOT, 'data', 'photos.json');
if (!fs.existsSync(file)) {
  console.error('✖ data/photos.json 이 없다');
  process.exit(1);
}
console.log('✔ data/photos.json 있음 (임시 검증)');
