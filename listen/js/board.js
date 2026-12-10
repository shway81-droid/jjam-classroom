/* —— 순위표 [순수] ——
   기록은 (통과한 단계 → 15단계끼리는 남은 목숨 → 적게 쓴 다시 듣기 → 먼저 한 쪽) 순서로 겨룬다.
   이름은 학생이 쓰므로 길이와 금칙어를 여기서 걸러 낸다. */

import { STAGES, MAX_LIVES, BOARD_SIZE, NAME_MAX } from './stages.js';
import { violations, NAME_SWEARS } from './banned.js';

/** @typedef {{name:string, stage:number, replays:number, lives:number, at:string}} Entry */

/** 앞이 더 높은 기록이면 음수. */
export function compareEntries(a, b) {
  if (a.stage !== b.stage) return b.stage - a.stage;
  if (a.stage === STAGES && a.lives !== b.lives) return b.lives - a.lives;
  if (a.replays !== b.replays) return a.replays - b.replays;
  if (a.at < b.at) return -1;
  if (a.at > b.at) return 1;
  return 0;
}

const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

function wellFormed(x) {
  return (
    x !== null &&
    typeof x === 'object' &&
    typeof x.name === 'string' &&
    x.name.trim().length > 0 &&
    [...x.name].length <= NAME_MAX &&
    isInt(x.stage, 0, STAGES) &&
    isInt(x.replays, 0, Number.MAX_SAFE_INTEGER) &&
    isInt(x.lives, 0, MAX_LIVES) &&
    typeof x.at === 'string' &&
    Number.isFinite(Date.parse(x.at))
  );
}

const pick = (x) => ({ name: x.name, stage: x.stage, replays: x.replays, lives: x.lives, at: x.at });

/** 저장소에서 읽은 아무 값이나 받아 올바른 표로. */
export function normalizeBoard(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter(wellFormed).map(pick).sort(compareEntries).slice(0, BOARD_SIZE);
}

/** 표에 들어가면 순위(1부터), 못 들면 null. 같은 기록은 먼저 있던 쪽이 위다. */
export function qualifies(board, entry) {
  const rank = board.filter((b) => compareEntries(b, entry) <= 0).length + 1;
  return rank <= BOARD_SIZE ? rank : null;
}

export function insertEntry(board, entry) {
  return [...board, pick(entry)].sort(compareEntries).slice(0, BOARD_SIZE);
}

export function removeAt(board, index) {
  if (!Number.isInteger(index) || index < 0 || index >= board.length) return [...board];
  return board.filter((_, i) => i !== index);
}

// 홀로 쓴 자모(호환 자모 U+3131–U+318E) — 이름에는 완성된 글자만 받는다.
const LONE_JAMO = /[\u3131-\u318E]/;

/** 앞뒤 공백을 자르고, NAME_MAX 글자까지만 남기고, 홀로 쓴 자모·금칙어·욕설을 거른다. */
export function checkName(name) {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed) return { ok: false, why: '이름을 써 주세요' };
  const cut = [...trimmed].slice(0, NAME_MAX).join('').trim();
  if (LONE_JAMO.test(cut)) return { ok: false, why: '글자를 끝까지 이어서 써 주세요' };
  // 띄어쓰기(와 한글 아닌 글자)로 금칙어를 쪼개 쓰는 것도 막는다
  const squeezed = cut.replace(/[^\uAC00-\uD7A3]/g, '');
  const bad = (s) => violations(s).length > 0 || NAME_SWEARS.test(s);
  if (bad(cut) || bad(squeezed)) return { ok: false, why: '다른 이름을 써 주세요' };
  return { ok: true, name: cut };
}
