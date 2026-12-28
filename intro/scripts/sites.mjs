// 여덟 사이트의 이름·한 줄 소개·시간·개수를 **모아보기에서 그대로 읽어 온다**
//   → intro/public/sites.json
//
// 영상 자막에 손으로 베껴 적지 않는 이유 ─────────────────────────────
// 저장소 맨 위 scripts/sync-counts.mjs 머리말이 같은 이야기를 한다. 모아보기 카드에
// 손으로 적어 둔 개수가 1분사회는 열 시간 만에, 낱말은 처음부터 틀려 있었다.
// 영상은 더 나쁘다 — 한 번 올리면 고치기 어렵고 유튜브·메신저에 그대로 남는다.
// 그래서 글귀는 home/index.html 에서 읽고, 개수는 sync-counts.mjs 로 데이터에서 다시
// 뽑는다. 저장소의 home/index.html 은 **건드리지 않는다**(발행에 닿는 파일이다 —
// 사본을 만들어 그 사본에 넣는다).
//
//   cd intro && node scripts/sites.mjs
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = join(HERE, '..');
const OUT = join(HERE, 'public', 'sites.json');

mkdirSync(join(HERE, 'public'), { recursive: true });
const tmp = join(HERE, 'public', '.home-copy.html');
copyFileSync(join(REPO, 'home', 'index.html'), tmp);

try {
  // 사본의 개수를 데이터에 맞춘다(저장소 파일은 낡아 있을 수 있다)
  execFileSync(process.execPath, [join(REPO, 'scripts', 'sync-counts.mjs'), '--target', tmp], { stdio: 'pipe' });
  const html = readFileSync(tmp, 'utf8');

  const sites = [];
  // 2026-11-24(#89)부터 카드는 <div class="card"> 이고 링크는 그 안의 투명한 .card-link 다
  // (사용법 단추를 링크 안에 넣을 수 없어서). 예전 <a class="card"> 모양만 읽던 것을 2026-12-01 에 고쳤다.
  const card = /<div class="card">\s*<a class="card-link" href="([^"]+)"[^>]*><\/a>([\s\S]*?)<div class="card-foot">/g;
  let m;
  while ((m = card.exec(html))) {
    const [, url, inner] = m;
    const pick = (re, what) => {
      const g = inner.match(re);
      if (!g) throw new Error(`모아보기 카드에서 ${what} 를 찾지 못했습니다 (${url}). home/index.html 이 바뀌었으면 이 파일도 고쳐야 합니다.`);
      return g[1].trim();
    };
    const amt = inner.match(/<span class="amt" data-count="([^"]+)">([^<]*)<\/span>/);
    if (!amt) throw new Error(`모아보기 카드에서 개수를 찾지 못했습니다 (${url}).`);
    sites.push({
      key: amt[1],
      url,
      name: pick(/<h3>([^<]+)<\/h3>/, '이름'),
      line: pick(/<p class="line">([^<]+)<\/p>/, '한 줄 소개'),
      min: pick(/<span class="min">([^<]+)<\/span>/, '걸리는 시간'),
      amt: amt[2].trim(),
      home: true, // 모아보기 카드에 있다(마무리 장면의 'N 사이트를 한곳에서'가 이것만 센다)
    });
  }

  // 모아보기 카드는 열다섯(2026-12-01 사진, 2026-12-07 받아쓰기, 2026-12-12 종이접기·한국사, 2026-12-13 기억력, 2026-12-23 글쓰기, 2026-12-24 게임(3D), 2026-12-25 퀴즈(3D)가 들어옴 — '추가 예정' 칸이 있으면
  // <div class="card soon"> 이라 위 정규식에 잡히지 않는다). 수업영상(1min)은 2026-11-24 카드에서 빠졌지만
  // (사이트 발행은 그대로) 영상에는 나오므로, 모아보기에 없는 곳은 앞서 만든 sites.json 의 항목을 이어 쓴다.
  if (sites.length !== 15) {
    throw new Error(`모아보기 카드 열다섯이 나와야 하는데 ${sites.length}개를 읽었습니다. home/index.html 의 카드 모양이 바뀌었나요?`);
  }
  let prev = [];
  try { prev = JSON.parse(readFileSync(OUT, 'utf8')); } catch {}
  for (const p of prev) if (!sites.some((x) => x.key === p.key)) sites.push({ ...p, home: false });
  // 새로 받은 저장소에는 앞선 sites.json 이 없다(.gitignore) — 그러면 수업영상이 빠져 여기서 멈췄다(2026-12-02).
  // 그때는 카드가 빠지기 전(2026-11-23) 모아보기 글귀로 채우고, 개수만 데이터에서 다시 센다.
  if (!sites.some((x) => x.key === '1min')) {
    const lessons = JSON.parse(readFileSync(join(REPO, '1min', 'data', 'lessons.json'), 'utf8'));
    sites.push({
      key: '1min',
      url: 'https://shway81-droid.github.io/jjam-1min/',
      name: '짬짬이 수업영상',
      line: '차시마다, 수업에 바로 쓰는 영상',
      min: '1~10분',
      amt: `차시 영상 ${lessons.length.toLocaleString('en-US')}`,
      home: false,
    });
  }
  // 2026-12-28 '수업 주제로 찾기'(home/standards.html). 사이트가 아니라 모아보기 맨 앞의 찾기 칸이라
  // <div class="card finder"> 이고(위 정규식에 잡히지 않는다) 개수 칸도 없다. 1분 사용법 영상에만 나오므로
  // home:false 로 넣고(마무리 장면의 사이트 수에 세지 않는다), 수업 주제 수는 데이터에서 센다.
  const finder = html.match(/<div class="card finder">\s*<a class="card-link" href="([^"]+)"[^>]*><\/a>([\s\S]*?)<div class="card-foot">/);
  if (!finder) throw new Error('모아보기에서 수업 주제로 찾기 칸(<div class="card finder">)을 찾지 못했습니다.');
  const fpick = (re, what) => {
    const g = finder[2].match(re);
    if (!g) throw new Error(`수업 주제로 찾기 칸에서 ${what} 를 찾지 못했습니다.`);
    return g[1].trim();
  };
  const std = JSON.parse(readFileSync(join(REPO, 'home', 'data', 'standards.json'), 'utf8'));
  const topics = std.rows.filter((r) => r[8]).length; // 주제 이름이 있는 성취기준 = 화면에 카드로 나오는 수업 주제
  const old = sites.findIndex((x) => x.key === 'standards');
  if (old >= 0) sites.splice(old, 1); // 앞선 sites.json 에서 이어 온 것은 버리고 새로 읽는다
  sites.push({
    key: 'standards',
    url: 'https://xn--hu5b58ba.com/standards.html',
    name: fpick(/<h3>([^<]+)<\/h3>/, '이름'),
    line: fpick(/<p class="line">([^<]+)<\/p>/, '한 줄 소개'),
    // 카드의 '1~6학년' 알약은 2026-12-28 뺐다 — 있으면 읽고 없으면 수업 주제가 있는 학년 범위를 적는다
    min: finder[2].match(/<span class="min">([^<]+)<\/span>/)?.[1].trim() ?? '1~6학년',
    amt: `수업 주제 ${topics.toLocaleString('en-US')}`,
    home: false,
  });

  if (sites.length !== 17) {
    throw new Error(`열일곱이 나와야 하는데 ${sites.length}개입니다(모아보기 열다섯 + 수업영상 + 수업 주제로 찾기).`);
  }

  writeFileSync(OUT, JSON.stringify(sites, null, 2) + '\n');
  for (const s of sites) console.log(`  · ${s.name} — ${s.line} (${s.min} · ${s.amt})`);
} finally {
  rmSync(tmp, { force: true });
}
