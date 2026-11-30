/* 정답지 순서 출제. 번호는 전체 데이터 순서로 1부터. 화면을 모르는 순수 함수만 둔다. */
import { SET_SIZE } from './topics.js';

/** 문항 id 에서 번호(1부터)로. */
export function numberItems(items) {
  const numbers = new Map();
  let n = 0;
  for (const it of items) numbers.set(it.id, ++n);
  return numbers;
}

/** 고른 조건의 후보를 SET_SIZE 개씩 끊는다. 번호는 첫 문항과 끝 문항의 번호. */
export function setsOf(pool, numbers) {
  const sets = [];
  for (let at = 0; at < pool.length; at += SET_SIZE) {
    const chunk = pool.slice(at, at + SET_SIZE);
    sets.push({
      start: at,
      size: chunk.length,
      from: numbers.get(chunk[0].id),
      to: numbers.get(chunk[chunk.length - 1].id),
    });
  }
  return sets;
}

/** 지금 자리 pos 의 다음. 끝까지 가면 처음으로 돈다. */
export function nextInOrder(pool, pos) {
  if (!pool || pool.length === 0) return null;
  const next = pos + 1 >= pool.length ? 0 : pos + 1;
  return { item: pool[next], pos: next, wrapped: next === 0 && pos >= 0 };
}
