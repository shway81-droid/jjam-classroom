/* 짬짬이 글쓰기 — 주제 불러오기·고르기 (fetch 하나 + 순수 함수)

   pick(data, { grade, drawers, recent, month, rand }) → 주제 하나 (후보가 없으면 null)
     켜 둔 서랍이면서 고른 학년인 주제 → 최근에 나온 주제 제외 → 이번 달 season 이 맞으면 무게 3 → 무게 무작위.
     후보가 모두 최근이면 그중 가장 오래전에 나온 절반에서 고른다(방금 나온 주제가 또 나오지 않게).
   list(data, { grade, drawer }) → 그 학년·서랍의 주제를 번호 차례로 (주제 고르기 화면)
   byNo(data, no) → 번호로 찾기 (학년·서랍 설정과 상관없다)
   remember(recent, no) → 최근 30개 목록에 더한 새 배열 */

export const RECENT_MAX = 30;
export const SEASON_WEIGHT = 3;

export async function load(url = 'data/prompts.json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error('주제를 불러오지 못했어요');
  return res.json();
}

export function pick(data, { grade, drawers, recent = [], month = null, rand = Math.random } = {}) {
  const on = new Set(drawers || data.drawers.map((d) => d.id));
  const all = data.prompts.filter((p) => on.has(p.drawer) && (!grade || p.grades.includes(grade)));
  if (!all.length) return null;
  let pool = all.filter((p) => !recent.includes(p.no));
  if (!pool.length) {
    const age = (p) => recent.lastIndexOf(p.no);          // 작을수록 오래전
    const sorted = [...all].sort((a, b) => age(a) - age(b));
    pool = sorted.slice(0, Math.max(1, Math.floor(sorted.length / 2)));
  }
  const weight = (p) => (month && Array.isArray(p.season) && p.season.includes(month) ? SEASON_WEIGHT : 1);
  const total = pool.reduce((n, p) => n + weight(p), 0);
  let r = rand() * total;
  for (const p of pool) {
    r -= weight(p);
    if (r < 0) return p;
  }
  return pool[pool.length - 1];
}

export function list(data, { grade, drawer }) {
  return data.prompts.filter((p) => p.drawer === drawer && p.grades.includes(grade)).sort((a, b) => a.no - b.no);
}

export function byNo(data, no) {
  const n = Number(no);
  if (!Number.isInteger(n)) return null;
  return data.prompts.find((p) => p.no === n) || null;
}

export function remember(recent, no) {
  return [...(recent || []).filter((n) => n !== no), no].slice(-RECENT_MAX);
}

export function drawerOf(data, id) {
  return data.drawers.find((d) => d.id === id) || null;
}
