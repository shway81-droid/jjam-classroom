/* —— 출제 고르기 [순수] ——
   한 판에 낼 문항을 고른다. 같은 문항이 금방 다시 나오지 않게 최근에 낸 것을 빼고,
   주제 안에서 다 쓰면 기록을 접고 다시 섞는다(낱말·사진의 pick.js 방식). */

/** 이 판에 낼 수 있는 문항 — 그 주제·종류, 숨기지 않음, 소리 있음(문장은 천천히까지). dev 면 소리 조건 없음. */
export function candidates(items, voice, { topic, kind, dev = false }) {
  const clips = (voice && voice.clips) || {};
  return items.filter((it) => {
    if (it.topic !== topic || it.kind !== kind || it.hidden) return false;
    if (dev) return true;
    const c = clips[it.id];
    if (!c || !c.normal || !c.normal.file) return false;
    if (kind === 'sentence' && !(c.slow && c.slow.file)) return false;
    return true;
  });
}

function shuffled(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 최근에 안 낸 것에서 min(size, pool.length) 개를 겹치지 않게 고른다.
 * 안 낸 것이 모자라면 그것을 먼저 넣고 나머지를 전체에서 채운다 — 기록을 접었다는 뜻으로 exhausted: true.
 */
export function pickRound(pool, size, recentIds, rng = Math.random) {
  const want = Math.min(size, pool.length);
  const recent = new Set(recentIds || []);
  const fresh = shuffled(pool.filter((it) => !recent.has(it.id)), rng);
  if (fresh.length >= want) return { items: fresh.slice(0, want), exhausted: false };
  const used = new Set(fresh.map((it) => it.id));
  const rest = shuffled(pool.filter((it) => !used.has(it.id)), rng);
  return { items: [...fresh, ...rest].slice(0, want), exhausted: true };
}

/* —— 단계 한 판 ——
   단계에 묶인 주제들에서 고루 섞어 고른다(주제 하나로 몰리지 않게).
   쉬운 단계(words)는 앞쪽 절반(내림)을 낱말로, 나머지를 문장으로 — 10문항이면 낱말 5 + 문장 5, 5문항이면 2 + 3.
   낱말이 먼저 나오고 문장이 뒤에 나온다(쉬운 것부터). 같은 종류 안에서는 섞는다. */

/** 단계의 후보 — { word: [...], sentence: [...] }. 낱말을 안 쓰는 단계는 word 가 빈 목록. */
export function levelCandidates(items, voice, level, { dev = false } = {}) {
  const of = (kind) => level.topics.flatMap((topic) => candidates(items, voice, { topic, kind, dev }));
  return { word: level.words ? of('word') : [], sentence: of('sentence') };
}

/** 이 단계 한 판에 낱말·문장을 몇 개씩 — 낱말이 모자라면 문장으로 채운다(반대도). */
export function levelSplit(level, size, pools) {
  let w = level.words ? Math.floor(size / 2) : 0;
  w = Math.min(w, pools.word.length);
  const s = Math.min(size - w, pools.sentence.length);
  w = Math.min(size - s, pools.word.length);
  return { word: w, sentence: s };
}

// 주제마다 줄을 세우고 돌아가며 하나씩 뽑는다. 주제 순서도 섞는다.
function roundRobin(lists, want, rng) {
  const queues = shuffled(lists.filter((l) => l.length), rng).map((l) => l.slice());
  const out = [];
  while (out.length < want && queues.some((q) => q.length)) {
    for (const q of queues) {
      if (out.length >= want) break;
      if (q.length) out.push(q.shift());
    }
  }
  return out;
}

/** 한 종류(낱말 또는 문장) — 최근에 안 낸 것에서 주제를 돌아가며, 모자라면 나머지에서. */
function pickMixed(pool, want, recent, rng) {
  if (want <= 0) return { items: [], exhausted: false };
  const topics = [...new Set(pool.map((it) => it.topic))];
  const byTopic = (list) => topics.map((t) => shuffled(list.filter((it) => it.topic === t), rng));
  const fresh = roundRobin(byTopic(pool.filter((it) => !recent.has(it.id))), want, rng);
  if (fresh.length >= want) return { items: shuffled(fresh, rng), exhausted: false };
  const used = new Set(fresh.map((it) => it.id));
  const rest = roundRobin(byTopic(pool.filter((it) => !used.has(it.id))), want - fresh.length, rng);
  return { items: shuffled([...fresh, ...rest], rng), exhausted: true };
}

/**
 * 단계 한 판. pools 는 levelCandidates 의 결과. 낱말 먼저, 문장 뒤.
 * exhausted 는 어느 한 종류라도 최근 기록을 접어야 했다는 뜻 — 부른 쪽이 기록을 지우고 이번 판만 남긴다.
 */
export function pickLevelRound(level, pools, size, recentIds, rng = Math.random) {
  const recent = new Set(recentIds || []);
  const split = levelSplit(level, size, pools);
  const w = pickMixed(pools.word, split.word, recent, rng);
  const s = pickMixed(pools.sentence, split.sentence, recent, rng);
  return { items: [...w.items, ...s.items], exhausted: w.exhausted || s.exhausted };
}
