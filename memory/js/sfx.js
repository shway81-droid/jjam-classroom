/* —— 효과음 ——
   WebAudio 합성뿐, 파일 없음. AudioContext 는 첫 사용 때(사용자 조작 뒤) 만든다.
   WebAudio 가 없으면(Node·시험) 모두 아무 일도 하지 않는다 — 던지지 않는다. */

let ctx = null;

/** 소리 장치 — 특별 문장의 효과(fx.js)도 같은 장치를 쓴다. 못 쓰는 환경이면 null. */
export function getCtx() {
  if (ctx) {
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') ctx.resume().catch(() => {});
    return ctx;
  }
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

/** 음 하나 — 시작 지연(at, 초) 뒤 dur 초 동안, 소리가 서서히 잦아든다. */
function tone(c, { freq, at = 0, dur = 0.3, type = 'sine', vol = 0.3, to = null }) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);
  osc.type = type;
  const t = c.currentTime + at;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur * 0.9);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.start(t);
  osc.stop(t + dur);
}

function safe(fn) {
  return (...args) => {
    try {
      const c = getCtx();
      if (c) fn(c, ...args);
    } catch { /* 소리가 안 나도 게임은 계속된다 */ }
  };
}

export const sfx = {
  /** 문장 듣기 전 카운트다운 한 박 */
  countdown: safe((c) => tone(c, { freq: 880, dur: 0.12, type: 'square', vol: 0.12 })),
  /** 맞았다 — 오름 3음 */
  correct: safe((c) => [523, 659, 784].forEach((freq, i) => tone(c, { freq, at: i * 0.09, dur: 0.32, vol: 0.35 }))),
  /** 틀렸다 — 낮게 내려가는 소리 */
  wrong: safe((c) => tone(c, { freq: 220, to: 80, dur: 0.32, type: 'sawtooth', vol: 0.45 })),
  /** 끝(목숨 없음) — 낮고 긴 소리 */
  over: safe((c) => {
    tone(c, { freq: 196, dur: 0.5, type: 'triangle', vol: 0.4 });
    tone(c, { freq: 147, at: 0.3, dur: 0.7, type: 'triangle', vol: 0.4 });
  }),
  /** 새 기록 — 팡파르 */
  record: safe((c) => [392, 494, 523, 659, 784].forEach((freq, i) => tone(c, { freq, at: i * 0.12, dur: 0.38, type: 'triangle', vol: 0.3 }))),
};

/** 개발용 삐 소리(?dev=1, 소리 없는 문장) — seconds 초 동안 */
export const devTone = safe((c, seconds = 1) => {
  tone(c, { freq: 440, dur: Math.max(0.05, seconds), type: 'sine', vol: 0.15 });
});
