// 성취기준 찾기(home/standards.html)의 자료를 만든다.
//   node docs/curriculum/build.mjs          links.txt 를 검증하고 home/data/standards.json 을 만든다
//   node docs/curriculum/build.mjs --check  만들지 않고, 틀린 연결이나 낡은 결과가 있으면 실패한다(home.yml 이 돌린다)
// 사람이 고치는 것은 links.txt 하나다. standards.json 은 고시 원문, home/data/standards.json 은 생성물이다.
import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = 'home/data/standards.json';
const text = (p) => fs.readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const json = (p) => JSON.parse(text(p));
const by = (list, key) => Object.fromEntries(list.map((x) => [x[key], x]));
const site = (repo) => `https://shway81-droid.github.io/${repo}/`;
const errors = [];

// 아직 발행하지 않은 그림책. links.txt 에는 미리 적어 두고 화면에는 내지 않는다.
// picturebook/data/books.json 에 들어오면 저절로 나온다(그때 이 목록에서 지워도 된다).
const COMING = new Set(('ant-grasshopper emperor-clothes fox-crane fox-grapes golden-goose green-frog heungbu-nolbu magpie-bell '
  + 'one-millet rabbit-liver red-bean-granny shepherd-boy sun-moon-siblings sweet-porridge town-country-mouse ugly-duckling '
  + 'weaver-cowherd windy-bride').split(' '));

/* 활동 이름은 모두 각 사이트의 자료·코드에서 읽는다. 여기 손으로 적으면 이름이 바뀔 때 어긋난다. */
const games = by(json('game/games/meta.json'), 'folder');
const quizzes = by(json('quiz/games/meta.json'), 'folder');
const games3d = by(json('game3d/games/meta.json'), 'folder');
const quizzes3d = by(json('quiz3d/games/meta.json'), 'folder');
const videos = by(json('video/data/videos.json'), 'id');
const books = by(json('picturebook/data/books.json').books, 'id');
const writing = json('writing/data/prompts.json');
const drawers = by(writing.drawers, 'id');
const prompts = by(writing.prompts, 'no');
const words = json('word/data/words.json').items;
const wordTypes = Object.fromEntries([...text('word/js/app.js').matchAll(/^ {2}(\w+): \{ label: '([^']+)'/gm)].map((m) => [m[1], m[2]]));
const storyTypes = Object.fromEntries([...text('story/js/app.js').matchAll(/^ {4}'([\w-]+)':\s*\{ icon: '[^']*',\s*name: '([^']+)'/gm)].map((m) => [m[1], m[2]]));
const drawThemes = Object.fromEntries([...text('draw/js/app.js').matchAll(/\['(\w+)', '([^']+)'\]/g)].map((m) => [m[1], m[2]]));
const photoTopics = [...text('photo/js/topics.js').matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
const topicSource = text('dictation/js/topics.js');
const dictTopics = Object.fromEntries([...topicSource.matchAll(/key: '([^']+)',\s*n:\s*\d+,\s*name: '([^']+)'/g)].map((m) => [m[1], m[2]]));
const dictLevels = {};
for (const m of topicSource.matchAll(/\{ n: (\d+), tag: '[^']+',\s*topics: \[([^\]]+)\]/g)) for (const k of m[2].match(/[\w-]+/g)) dictLevels[k] ??= m[1];
const historyTitle = (n) => { try { return text(`history/data/topic${n}.js`).match(/title: "([^"]+)"/)?.[1]; } catch { return undefined; } };
const folds = { plane: /종이비행기/, boat: /돛단배/, kite: /가오리연/ };
const foldSource = text('fold/js/models.js');

/* 토큰 → [사이트, 이름, 주소, 안내]. 안내는 사이트 첫 화면까지만 갈 수 있을 때 무엇을 고를지 알려 준다. */
const MAKE = {
  g: (v) => games[v] && ['게임', games[v].name, `${site('jjam')}games/${v}/`, ''],
  q: (v) => quizzes[v] && ['퀴즈', quizzes[v].name, `${site('jjam-quiz')}games/${v}/`, ''],
  G: (v) => games3d[v] && ['게임(3D)', games3d[v].name, `${site('jjam-game3d')}games/${v}/`, ''],
  Q: (v) => quizzes3d[v] && ['퀴즈(3D)', quizzes3d[v].name, `${site('jjam-quiz3d')}games/${v}/`, ''],
  v: (v) => videos[v] && ['영상', videos[v].title, `https://www.youtube.com/watch?v=${videos[v].youtubeId}`, ''],
  b: (v) => books[v] && ['그림책', books[v].title, site('jjam-picturebook'), '서가에서 이 책을 고르세요'],
  s: (v) => storyTypes[v] && ['이야기', storyTypes[v], site('jjam-story'), `‘${storyTypes[v]}’를 고르세요`],
  r: (v) => {
    const go = (name, hint) => ['글쓰기', name, site('jjam-writing'), hint];
    if (!v) return go('주제 뽑아 쓰기', '[주제 뽑기]를 누르세요');
    if (drawers[v]) return go(`${drawers[v].name} 주제`, `[나만의 글쓰기]에서 ‘${drawers[v].name}’을 고르세요`);
    return prompts[v] && go(prompts[v].text, `[나만의 글쓰기]에서 번호 ${v}번을 넣으세요`);
  },
  w: (v) => {
    const [type, short] = v.split(':');
    const topic = short === '역사' ? '역사 인물' : short;
    if (!wordTypes[type] || !words.some((x) => x.type === type && (!topic || x.topic === topic))) return null;
    return ['낱말', wordTypes[type] + (topic ? ` · ${topic}` : ''), site('jjam-word'),
      `‘${wordTypes[type]}’를 고르세요` + (topic ? `. 주제는 ‘${topic}’입니다` : '')];
  },
  d: (v) => dictTopics[v] && dictLevels[v] && ['받아쓰기', `${dictLevels[v]}단계`, site('jjam-dictation'), `${dictLevels[v]}단계를 고르세요 (${dictTopics[v]})`],
  p: (v) => { const t = photoTopics.find((x) => x.replace(/\s/g, '') === v); return t && ['사진', t, site('jjam-photo'), `주제에서 ‘${t}’를 고르세요`]; },
  h: (v) => { const t = historyTitle(v); return t && ['한국사', t, site('jjam-history'), `주제 ${v}번을 고르세요`]; },
  f: (v) => {
    if (!v) return ['종이접기', '종이접기 작품', site('jjam-fold'), '접고 싶은 작품을 고르세요'];
    const name = folds[v] && foldSource.match(folds[v])?.[0];
    return name && ['종이접기', name, site('jjam-fold'), `‘${name}’을 고르세요`];
  },
  D: (v) => {
    if (!v) return ['그리기', '따라 그리기', site('jjam-draw'), '그리고 싶은 그림을 고르세요'];
    return drawThemes[v] && ['그리기', `${drawThemes[v]} 그림`, site('jjam-draw'), `‘${drawThemes[v]}’을 고르세요`];
  },
  m: () => ['기억력', '한 번 듣고 쓰기', site('jjam-memory'), '바로 시작하면 됩니다'],
};
// 받침에 맞춰 을/를
const josa = (s) => s.replace(/([가-힣])’(을|를)/g, (m, c) => `${c}’${(c.charCodeAt(0) - 0xac00) % 28 ? '을' : '를'}`);

const acts = [];
const index = new Map();
function use(token, code) {
  if (index.has(token)) return index.get(token);
  const i = token.indexOf(':');
  const kind = token.slice(0, i), value = token.slice(i + 1);
  let n = null;
  const act = MAKE[kind]?.(value);
  if (act) { act[3] = josa(act[3]); n = acts.push(act) - 1; }
  else if (!(kind === 'b' && COMING.has(value))) errors.push(`${code}: 없는 활동 ${token}`);
  index.set(token, n);
  return n;
}

const BAND = { '초1-2': ['저', 'low', [1, 2]], '초3-4': ['중', 'mid', [3, 4]], '초5-6': ['고', 'high', [5, 6]] };
function gradeFits(token, band) {
  const [v, r, b] = BAND[band];
  const id = token.slice(2);
  if (token.startsWith('v:') && videos[id]) return videos[id].grade.some((g) => g[0] === v);
  if (/^r:\d/.test(token) && prompts[id]) return prompts[id].grades.includes(r);
  if (token.startsWith('b:') && books[id]) return books[id].grades.some((g) => b.includes(g));
  return true;
}

// 3D 사이트는 2D 와 폴더 이름·문제·규칙이 같다. links.txt 에 2D(g:·q:)만 적으면 3D 짝이 바로 뒤에 저절로 붙는다.
// (똑같이 나누기·주사위 합·십 묶음 세기는 2D 는 게임, 3D 는 퀴즈에 있어서 두 곳을 다 본다.)
function withTwin(token) {
  const [, kind, id] = token.match(/^([gq]):(.+)$/) || [];
  if (!kind) return [token];
  return [token, ...(games3d[id] ? [`G:${id}`] : []), ...(quizzes3d[id] ? [`Q:${id}`] : [])];
}

const standards = json('docs/curriculum/standards.json');
const known = by(standards, 'code');
const links = {};
for (const line of text('docs/curriculum/links.txt').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [code, a = '', b = '', why = ''] = line.split('|').map((s) => s.trim());
  if (!known[code]) { errors.push(`없는 성취기준 ${code}`); continue; }
  if (links[code]) errors.push(`${code}: 두 번 적혀 있습니다`);
  const list = (s) => s.split(/\s+/).filter(Boolean);
  const all = [...list(a), ...list(b)];
  if (new Set(all).size !== all.length) errors.push(`${code}: 같은 활동이 두 번 있습니다`);
  if (!why) errors.push(`${code}: 설명이 없습니다`);
  for (const t of all) if (!gradeFits(t, known[code].g)) errors.push(`${code}: 학년이 맞지 않는 활동 ${t}`);
  // 받아쓰기는 여러 주제가 한 단계로 묶여 같은 줄이 될 수 있다 — 이름이 같으면 한 번만 보인다.
  const pick = (s, seen) => list(s).flatMap(withTwin).map((t) => use(t, code)).filter((n) => n !== null
    && !seen.has(acts[n].slice(0, 2).join()) && seen.add(acts[n].slice(0, 2).join()));
  const seen = new Set();
  links[code] = [pick(a, seen), pick(b, seen), why];
}

// 카드 그림 — Tabler Icons(MIT)에서 쓰는 것만 옮겨 둔 icons.json. 주제마다 하나씩 topics.txt 셋째 칸에 이름을 적는다.
const icons = json('docs/curriculum/icons.json');
const pics = {};
// 찾기 쪽의 카드에 쓰는 짧은 주제 이름. 활동이 연결된 성취기준은 모두 있어야 하고, 한 학년·과목 안에서 겹치면 안 된다.
const topics = {};
for (const line of text('docs/curriculum/topics.txt').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [code, name = '', pic = ''] = line.split('|').map((s) => s.trim());
  if (!known[code]) { errors.push(`주제 이름: 없는 성취기준 ${code}`); continue; }
  if (topics[code]) errors.push(`주제 이름: ${code} 가 두 번 적혀 있습니다`);
  if (!name || name.length > 14) errors.push(`주제 이름: ${code} 는 1~14자여야 합니다`);
  if (!icons[pic]) errors.push(`주제 그림: ${code} 의 그림 '${pic}' 이 icons.json 에 없습니다`);
  topics[code] = name;
  pics[code] = pic;
}
const taken = {};
for (const { code, g, s } of standards) {
  if (!links[code] || !(links[code][0].length + links[code][1].length)) continue;
  if (!topics[code]) { errors.push(`주제 이름: ${code} 에 이름이 없습니다 (topics.txt)`); continue; }
  const key = `${g} ${s} ${topics[code]}`;
  if (taken[key]) errors.push(`주제 이름: ${code} 와 ${taken[key]} 의 이름이 같습니다`);
  taken[key] = code;
}

// 3~6학년 성취기준이 교과서에서 나오는 학년(grades.txt). 적히지 않은 것은 그 학년군의 두 학년 모두다. 1~2학년은 나누지 않는다.
const years = {};
for (const line of text('docs/curriculum/grades.txt').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [code, ys = ''] = line.split('|').map((s) => s.trim());
  if (!known[code]) { errors.push(`학년: 없는 성취기준 ${code}`); continue; }
  if (years[code]) errors.push(`학년: ${code} 가 두 번 적혀 있습니다`);
  years[code] = ys.split(/\s+/).filter(Boolean).map(Number);
  const band = known[code].g.slice(1).split('-').map(Number);
  if (band[0] < 3 || !years[code].length || years[code].some((y) => !band.includes(y))) errors.push(`학년: ${code} 의 학년(${ys})이 학년군과 맞지 않습니다`);
}
const yearsOf = (code, g) => (g === '초1-2' ? [] : years[code] || g.slice(1).split('-').map(Number));

const rows = standards.map(({ code, g, s, area, t }) => {
  const [fit, with_, why] = links[code] || [[], [], ''];
  // 고시 원문의 가운뎃점(U+22C5)은 웹폰트에 없어 화면용은 같은 모양의 · 로 바꾼다
  const dot = (x) => x.replaceAll('⋅', '·');
  return [code, g.slice(1), s, dot(area), dot(t), fit.length + with_.length ? why : '', fit, with_, topics[code] || '', yearsOf(code, g), pics[code] || ''];
});
const out = `{"icons":${JSON.stringify(icons)},
"acts":[\n${acts.map((x) => JSON.stringify(x)).join(',\n')}\n],"rows":[\n${rows.map((x) => JSON.stringify(x)).join(',\n')}\n]}\n`;

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'));
  console.error(`연결표(docs/curriculum/links.txt·topics.txt·grades.txt)에 고칠 곳이 ${errors.length}개 있습니다.`);
  process.exit(1);
}
const count = [0, 0, 0];
for (const r of rows) count[r[6].length ? 0 : r[7].length ? 1 : 2]++;
console.log(`성취기준 ${rows.length} — 딱 맞아요 ${count[0]} · 함께만 ${count[1]} · 아직 없음 ${count[2]} · 활동 ${acts.length}`);
if (process.argv.includes('--check')) {
  const now = fs.existsSync(join(ROOT, OUT)) ? text(OUT) : '';
  if (now !== out) {
    console.error(`✗ ${OUT} 이 낡았습니다. node docs/curriculum/build.mjs 를 돌리고 함께 커밋하세요.`);
    process.exit(1);
  }
  console.log(`✓ ${OUT} 최신`);
} else {
  fs.mkdirSync(join(ROOT, dirname(OUT)), { recursive: true });
  fs.writeFileSync(join(ROOT, OUT), out);
}
