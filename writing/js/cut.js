/* 짬짬이 글쓰기 — 지울 범위 찾기 (순수 함수)

   cutRange(text, mode, { protectPrefix }) → [start, end) 또는 null
     word      마지막 낱말(붙은 문장부호까지)
     sentence  마지막 문장 (기본)
     all       모두
   끝의 공백·줄바꿈은 건너뛰고 찾되, 지울 때는 끝까지 함께 지운다.
   protectPrefix: 이어 쓰기에서 카드의 첫 문장을 그대로 옮겨 적었으면 그 길이만큼은 지우지 않는다. */

const END = '.?!…。';                       // . ? ! … 。
const CLOSE = '"\'”’)」』';        // " ' ” ’ ) 」 』 — 앞 문장에 붙인다
const isSpace = (ch) => ch === ' ' || ch === '\n' || ch === '\t' || ch === '\r' || ch === ' ' || ch === '　';

export function cutRange(text, mode = 'sentence', { protectPrefix = 0 } = {}) {
  const s = String(text || '');
  let e = s.length;
  while (e > 0 && isSpace(s[e - 1])) e -= 1;
  const keep = Math.max(0, Math.min(protectPrefix, s.length));
  if (e === 0 || e <= keep) return null;

  let start = 0;
  if (mode === 'all') {
    start = 0;
  } else if (mode === 'word') {
    start = e;
    while (start > 0 && !isSpace(s[start - 1])) start -= 1;
  } else {
    // 마지막 문장이 시작하는 자리 = e 보다 앞에 있는 마지막 문장 경계.
    let i = 0;
    while (i < e) {
      const ch = s[i];
      if (ch === '\n') {
        i += 1;
        if (i < e) start = i;
      } else if (END.includes(ch)) {
        while (i < e && END.includes(s[i])) i += 1;
        while (i < e && CLOSE.includes(s[i])) i += 1;
        if (i < e) start = i;
      } else {
        i += 1;
      }
    }
    while (start < e && isSpace(s[start])) start += 1;
  }
  start = Math.max(start, keep);
  if (start >= e) return null;
  return [start, s.length];
}

/* 크게 보기(발표)에서 한 장씩 넘길 덩어리. 문단(줄바꿈)으로 나누고, 긴 문단은 문장 경계에서 max 자 안팎으로 다시 나눈다. */
export function pages(text, max = 150) {
  const out = [];
  for (const para of String(text || '').split(/\n+/)) {
    const p = para.trim();
    if (!p) continue;
    if (p.length <= max) { out.push(p); continue; }
    let buf = '';
    for (const sent of sentences(p)) {
      if (buf && (buf + ' ' + sent).length > max) { out.push(buf); buf = sent; }
      else buf = buf ? buf + ' ' + sent : sent;
    }
    if (buf) out.push(buf);
  }
  return out;
}

function sentences(p) {
  const out = [];
  let from = 0;
  let i = 0;
  while (i < p.length) {
    if (END.includes(p[i])) {
      while (i < p.length && END.includes(p[i])) i += 1;
      while (i < p.length && CLOSE.includes(p[i])) i += 1;
      out.push(p.slice(from, i).trim());
      from = i;
    } else {
      i += 1;
    }
  }
  if (from < p.length && p.slice(from).trim()) out.push(p.slice(from).trim());
  return out;
}
