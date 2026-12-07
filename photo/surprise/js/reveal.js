/* —— 공개 연출 로직 ——
   사진을 블러/타일로 조금씩 공개하는 "계산"만 둔다. 실제 CSS filter·타일 그리드 DOM 적용은
   overlay.js(Task 4)가 맡는다. 모두 DOM 을 모르는 순수 함수다.

   한 문항은 step 0(가장 가려짐) → TOTAL_STEPS(완전 공개)로 나아간다. */

export const TOTAL_STEPS = 6;

/* 문자열 → 32bit 해시(FNV-1a). 같은 입력이면 늘 같은 값 → 공개 방식·타일 순서가 결정론적. */
function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/* 작은 결정론적 난수기(mulberry32) — seed 가 같으면 같은 수열. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clampStep = (step, total) => Math.max(0, Math.min(total, step));

/* 이 문항을 블러로 공개할지 타일로 공개할지. 'mix' 면 id 해시로 결정론적으로 고른다
   (같은 문항은 되돌아가도 같은 방식). */
export function modeFor(itemId, setting) {
  if (setting === 'blur' || setting === 'tile') return setting;
  return (hashStr(itemId) & 1) === 0 ? 'blur' : 'tile';
}

/* step 0 → maxPx(가장 흐림), step total → 0(또렷). 단조 감소. */
export function blurPxForStep(step, total = TOTAL_STEPS, maxPx = 24) {
  const s = clampStep(step, total);
  return Math.round(maxPx * (1 - s / total) * 10) / 10;
}

/* 0..rows*cols-1 의 결정론적 셔플. seed 가 같으면 같은 순열. 타일을 이 순서로 걷어낸다. */
export function tileOrder(rows, cols, seed) {
  const n = rows * cols;
  const arr = Array.from({ length: n }, (_, i) => i);
  const rng = mulberry32(hashStr(seed));
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/* 해당 step 까지 걷어낸(=공개된) 타일 수. step 0 → 0, step total → tileCount. */
export function tilesRemovedAt(step, total = TOTAL_STEPS, tileCount) {
  const s = clampStep(step, total);
  return Math.round((tileCount * s) / total);
}

/* 아직 가려진 비율. step 0 → 1, step total → 0. 별 점수 산정(score.starsForCover)에 쓴다. */
export function coveredRatio(step, total = TOTAL_STEPS) {
  const s = clampStep(step, total);
  return (total - s) / total;
}
