/* 출제 선택. 화면을 모르는 순수 함수만 둔다. */
import { LEVELS } from './topics.js';

// 최근 이만큼은 다시 내지 않는다.
export const RECENT_LIMIT = 50;

export function candidates(items, { topics = [], level = 'all' } = {}) {
  const set = new Set(topics);
  return items.filter((it) => set.has(it.topic) && (level === 'all' || it.level === level));
}

// 고른 주제에 문항이 있는 난이도만 (LEVELS 순서)
export function levelsWith(items, topics = []) {
  const set = new Set(topics);
  const have = new Set(items.filter((it) => set.has(it.topic)).map((it) => it.level));
  return LEVELS.filter((l) => have.has(l));
}

// 같은 값이 끝에서 몇 번 연달아 나왔는지
function tailRun(list) {
  if (list.length === 0) return 0;
  const last = list[list.length - 1];
  let n = 0;
  for (let i = list.length - 1; i >= 0 && list[i] === last; i--) n++;
  return n;
}

export function pickNext(pool, { recentIds = [], recentTopics = [], rng = Math.random } = {}) {
  if (!pool || pool.length === 0) return null;

  const recent = new Set(recentIds);
  let fresh = pool.filter((it) => !recent.has(it.id));

  // 후보를 다 쓰면 기록을 접고 처음부터 다시 낸다.
  let exhausted = false;
  if (fresh.length === 0) {
    fresh = pool.slice();
    exhausted = true;
  }

  // 같은 주제 3연속 회피
  const lastTopic = recentTopics.length ? recentTopics[recentTopics.length - 1] : null;
  const blocked = lastTopic != null && tailRun(recentTopics) >= 2 ? lastTopic : null;

  let usable = blocked === null ? fresh : fresh.filter((it) => it.topic !== blocked);
  // 그 주제뿐이면 문제가 나오는 것이 우선이다.
  if (usable.length === 0) usable = fresh;

  const item = usable[Math.floor(rng() * usable.length)];
  return { item, exhausted };
}
