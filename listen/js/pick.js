/* —— 문장 고르기 [순수] ——
   그 단계·숨기지 않음·소리가 있음·이번 판에 안 나온 것 중에서, 최근에 낸 것을 피해 무작위로 하나.
   피할 것밖에 안 남았으면(한 바퀴 다 돈 것) recent 를 무시한다 — 앱은 그때 clearRecent(stage) 를 부른다. */

/**
 * @param {Array} sentences
 * @param {number} stage
 * @param {{recent: string[], usedThisGame: Set<string>, playable: (s:object)=>boolean, random?: ()=>number}} opts
 */
export function pickSentence(sentences, stage, { recent, usedThisGame, playable, random = Math.random }) {
  const pool = sentences.filter(
    (s) => s.stage === stage && !s.hidden && playable(s) && !usedThisGame.has(s.id),
  );
  if (pool.length === 0) return null;
  const fresh = pool.filter((s) => !recent.includes(s.id));
  const from = fresh.length > 0 ? fresh : pool;
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))];
}
