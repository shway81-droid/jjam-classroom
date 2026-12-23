/* 짬짬이 글쓰기 — 효과음 (WebAudio 로 합성, 소리 파일 없음)

   첫 누름 전에는 소리를 내지 않는다(브라우저 자동 재생 정책). unlock() 을 첫 누름에서 부른다.
   끄기는 settings.sound — setOn(false) 면 아무 소리도 내지 않는다. */

let ctx = null;
let on = true;

export function setOn(v) { on = !!v; }

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { /* 소리가 없어도 수업은 된다 */ }
}

function tone(freq, { at = 0, dur = 0.15, type = 'sine', gain = 0.12, to = null } = {}) {
  if (!on || !ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

export const play = {
  motor: (sec) => tone(92, { dur: Math.max(0.1, sec), type: 'sawtooth', gain: 0.035, to: 104 }),   // 집게 모터
  grab: () => { tone(900, { dur: 0.05, type: 'square', gain: 0.07 }); tone(600, { at: 0.06, dur: 0.06, type: 'square', gain: 0.06 }); },
  drop: () => tone(520, { dur: 0.22, type: 'triangle', gain: 0.14, to: 130 }),                      // 캡슐 톡
  open: () => { tone(784, { dur: 0.14 }); tone(1047, { at: 0.1, dur: 0.14 }); tone(1319, { at: 0.2, dur: 0.3 }); },
  tick: () => tone(1500, { dur: 0.04, type: 'square', gain: 0.035 }),                               // 흐려지는 동안 똑딱
  gone: () => tone(330, { dur: 0.28, type: 'triangle', gain: 0.1, to: 160 }),                       // 문장이 사라짐
  safe: () => { tone(523, { dur: 0.15 }); tone(659, { at: 0.12, dur: 0.15 }); tone(784, { at: 0.24, dur: 0.15 }); tone(1047, { at: 0.36, dur: 0.45 }); },
  soon: () => tone(880, { dur: 0.12, gain: 0.08 }),                                                 // 끝 1분·10초 전
  bell: () => { tone(1175, { dur: 1.2, gain: 0.16 }); tone(1568, { at: 0.02, dur: 0.9, gain: 0.07 }); tone(1175, { at: 0.7, dur: 1.4, gain: 0.13 }); },
};
