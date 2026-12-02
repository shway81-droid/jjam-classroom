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
