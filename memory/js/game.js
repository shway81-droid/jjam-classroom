/* —— 한 판의 상태 기계 [순수, DOM 없음] ——
   loading → playing → typing → correct/wrong → (loading | over). 맞지 않는 상태에서 부르면 false. */
import { STAGES, MAX_LIVES, REPLAYS } from './stages.js';
import { judge } from './judge.js';

export function createGame({ pick, now = () => new Date().toISOString() }) {
  let state = 'loading';
  let stage = 1;
  let cleared = 0;
  let lives = MAX_LIVES;
  let replaysLeft = REPLAYS;
  let replaysUsed = 0;
  let sentence = null;
  let lastInput = '';
  let finished = false;
  const used = new Set();

  /** 지금 단계의 새 문장을 고른다. 없으면 판을 끝낸다. */
  function load() {
    const s = pick(stage, used);
    if (!s) { sentence = null; state = 'over'; return; }
    used.add(s.id);
    sentence = s;
    replaysLeft = REPLAYS;
    lastInput = '';
    state = 'loading';
  }
  const from = (st, fn) => (...a) => (state === st ? (fn(...a), true) : false);

  const game = {
    soundReady: from('loading', () => { state = 'playing'; }),
    soundFailed: from('loading', () => { state = 'error'; }),
    retry: from('error', () => { state = 'loading'; }),
    soundEnded: from('playing', () => { state = 'typing'; }),
    replay() {
      if (state !== 'typing' || replaysLeft <= 0) return false;
      replaysLeft--; replaysUsed++; state = 'playing';
      return true;
    },
    submit(input) {
      if (state !== 'typing') return false;
      const r = judge(sentence, input);
      if (r.empty) return false;
      lastInput = String(input);
      if (r.ok) { cleared++; state = 'correct'; } else { lives--; state = 'wrong'; }
      return true;
    },
    next() {
      if (state === 'correct') {
        if (cleared >= STAGES) { finished = true; state = 'over'; } else { stage++; load(); }
        return true;
      }
      if (state === 'wrong') {
        if (lives > 0) load(); else state = 'over';
        return true;
      }
      return false;
    },
    entry: (name) => ({ name, stage: cleared, replays: replaysUsed, lives, at: now() }),
    get state() { return state; },
    get stage() { return stage; },
    get cleared() { return cleared; },
    get lives() { return lives; },
    get replaysLeft() { return replaysLeft; },
    get replaysUsed() { return replaysUsed; },
    get sentence() { return sentence; },
    get lastInput() { return lastInput; },
    get finished() { return finished; },
  };
  load();
  return game;
}
