// 사이트별 1분 사용법 영상을 굽는다 → intro/guides/jjam-<사이트>-guide.mp4
//
//   cd intro && node scripts/render-guides.mjs            (여덟 편 모두)
//   cd intro && node scripts/render-guides.mjs game draw  (몇 편만)
//
// 먼저 `npm run prep`(글꼴·효과음·아이콘·배경음악)과 `node scripts/capture-guides.mjs`
// (사이트 화면)를 돌려 둔다. 크로미움이 다른 곳에 있으면 CHROME_PATH 를 함께 준다.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = join(dirname(fileURLToPath(import.meta.url)), '..');
const ALL = ['game', 'quiz', 'word', 'story', 'video', '1min', 'draw', 'picturebook', 'photo', 'dictation', 'fold', 'history', 'memory', 'writing', 'game3d', 'quiz3d', 'standards'];
const want = process.argv.slice(2);
const keys = want.length ? want : ALL;
for (const k of keys) if (!ALL.includes(k)) throw new Error(`'${k}' 는 없는 사이트입니다. (${ALL.join(', ')})`);

mkdirSync(join(HERE, 'guides'), { recursive: true });
const cli = join(HERE, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
for (const k of keys) {
  const out = join('guides', `jjam-${k}-guide.mp4`);
  console.log(`\n▶ ${k} → ${out}`);
  const args = [cli, 'render', `Guide-${k}`, out, '--crf=20', '--log=error'];
  if (process.env.CHROME_PATH) args.push(`--browser-executable=${process.env.CHROME_PATH}`);
  execFileSync(process.execPath, args, { cwd: HERE, stdio: 'inherit' });
}
