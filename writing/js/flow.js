/* 짬짬이 글쓰기 — 사라짐 상태 기계 (순수 함수, 시계는 인자로 받는다)

   READY -> (첫 글자) -> WRITING -> (멈춤이 grace 를 넘음) -> FADING -> (흐려짐이 fade 를 넘음) -> 지움 -> WRITING
   FADING 중에 쓰는 입력이 오면 바로 WRITING 으로 되살아난다.
   목표에 닿으면 SAFE — 게이지도 사라짐도 없다. 편하게 쓰기(gentle)면 FADING 끝에서 지우지 않고 붙들어 둔다.

   app.js 가 화면을 그릴 때마다 step(state, now) 를, 입력이 올 때 touch(state, now, kind) 를 부른다.
   DOM·Date 를 직접 쓰지 않는다 — scripts/flow.test.mjs 가 가짜 시계로 잰다. */

export const LEVELS = {
  sprout: { grace: 8000, fade: 4000 },
  normal: { grace: 5000, fade: 3000 },
  challenge: { grace: 3000, fade: 2000 },
};

export const WARN_AT = 0.5;   // 게이지가 이만큼 차면 호박색(경고)

export function create({ level = 'normal', gentle = false } = {}) {
  const lv = LEVELS[level] || LEVELS.normal;
  return {
    phase: 'READY',
    grace: lv.grace,
    fade: lv.fade,
    gentle: !!gentle,
    last: 0,          // 마지막으로 '쓴' 때
    startedAt: null,  // 첫 글자를 친 때 (시간 목표는 여기서부터 센다)
    pausedAt: null,   // 탭을 숨긴 때
    pausedTotal: 0,   // 숨겨 둔 시간의 합 (흐른 시간에서 뺀다)
    cuts: 0,          // 사라진 횟수
  };
}

/* kind: 'write'(글이 바뀐다) · 'compose'(한글 조합 중) 는 쓰는 중이다. 그 밖('ignore'·'paste')은 멈춤 시간을 되돌리지 않는다. */
export function touch(state, now, kind) {
  if (kind !== 'write' && kind !== 'compose') return state;
  if (state.startedAt === null) state.startedAt = now;
  if (state.phase === 'SAFE') return state;
  state.phase = 'WRITING';
  state.last = now;
  return state;
}

export function step(state, now) {
  if (state.phase === 'READY' || state.phase === 'SAFE') {
    return { phase: state.phase, gauge: 0, fade: 0, cut: false };
  }
  const t = state.pausedAt !== null ? state.pausedAt : now;
  const idle = Math.max(0, t - state.last);
  if (idle < state.grace) {
    state.phase = 'WRITING';
    return { phase: 'WRITING', gauge: idle / state.grace, fade: 0, cut: false };
  }
  const f = Math.min(1, (idle - state.grace) / state.fade);
  state.phase = 'FADING';
  if (f < 1 || state.gentle || state.pausedAt !== null) {
    return { phase: 'FADING', gauge: 1, fade: f, cut: false };
  }
  // 끝까지 흐려졌다 — 딱 한 번 지우라고 알리고 다시 쓰는 중으로 돌아간다.
  state.phase = 'WRITING';
  state.last = now;
  state.cuts += 1;
  return { phase: 'FADING', gauge: 1, fade: 1, cut: true };
}

/* 글이 다 사라져 비었다 — 첫 글자 전으로 돌아가 생각할 시간을 준다. */
export function reset(state) {
  if (state.phase !== 'SAFE') state.phase = 'READY';
  return state;
}

/* 탭을 숨긴 동안은 시계를 멈춘다. 돌아오면 멈춘 시간을 0 부터 다시 센다. */
export function pause(state, now) {
  if (state.pausedAt === null) state.pausedAt = now;
  return state;
}

export function resume(state, now) {
  if (state.pausedAt === null) return state;
  state.pausedTotal += now - state.pausedAt;
  state.pausedAt = null;
  if (state.phase === 'WRITING' || state.phase === 'FADING') {
    state.phase = 'WRITING';
    state.last = now;
  }
  return state;
}

export function reachGoal(state) {
  state.phase = 'SAFE';
  return state;
}

/* 첫 글자부터 흐른 시간(ms). 숨겨 둔 동안은 세지 않는다. */
export function elapsed(state, now) {
  if (state.startedAt === null) return 0;
  const t = state.pausedAt !== null ? state.pausedAt : now;
  return Math.max(0, t - state.startedAt - state.pausedTotal);
}
