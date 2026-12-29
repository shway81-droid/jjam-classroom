/* —— 특별 문장의 목소리 ——
   5·10·15단계는 이미 녹음해 둔 소리에 WebAudio 로 효과를 입혀 들려준다(새 녹음 없음).
   말을 알아듣는 것이 먼저다 — 효과는 약하게 섞고 원래 소리를 늘 함께 남긴다. */

const curve = (() => {
  const c = new Float32Array(257);
  for (let i = 0; i < 257; i++) c[i] = Math.tanh(((i - 128) / 128) * 2.2);
  return c;
})();

function gain(ctx, value) {
  const g = ctx.createGain();
  g.gain.value = value;
  return g;
}

function filter(ctx, type, frequency) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  return f;
}

/** 잔향(동굴) — 뒤로 갈수록 잦아드는 잡음 */
function caveImpulse(ctx, sec = 1.5) {
  const n = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
  }
  return buf;
}

const CHAINS = {
  robot(ctx, src, out) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 55;
    const ring = gain(ctx, 0);
    osc.connect(ring.gain);
    const near = ctx.createDelay(0.05);
    near.delayTime.value = 0.011;
    src.connect(ring).connect(gain(ctx, 1.1)).connect(out);
    src.connect(gain(ctx, 0.4)).connect(out);
    src.connect(near).connect(gain(ctx, 0.35)).connect(out);
    osc.start();
    return [osc];
  },
  cave(ctx, src, out) {
    const room = ctx.createConvolver();
    room.buffer = caveImpulse(ctx);
    const echo = ctx.createDelay(0.5);
    echo.delayTime.value = 0.2;
    src.connect(gain(ctx, 0.95)).connect(out);
    src.connect(room).connect(gain(ctx, 0.5)).connect(out);
    src.connect(echo).connect(gain(ctx, 0.18)).connect(out);
    return [];
  },
  radio(ctx, src, out) {
    const shape = ctx.createWaveShaper();
    shape.curve = curve;
    src.connect(filter(ctx, 'highpass', 420)).connect(filter(ctx, 'lowpass', 3000)).connect(shape).connect(gain(ctx, 0.52)).connect(out);
    const n = ctx.sampleRate;
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const hiss = ctx.createBufferSource();
    hiss.buffer = buf;
    hiss.loop = true;
    hiss.connect(filter(ctx, 'bandpass', 1800)).connect(gain(ctx, 0.02)).connect(out);
    hiss.start();
    return [hiss];
  },
};

/** 소리가 끝난 뒤 울림이 잦아들 때까지 더 기다리는 시간(ms) */
export const TAIL_MS = { cave: 900 };

/** src 노드를 효과에 이어 dest 로 낸다. 돌려주는 함수를 부르면 효과가 멈춘다. */
export function connectFx(ctx, src, name, dest) {
  const out = gain(ctx, 1);
  const running = CHAINS[name](ctx, src, out);
  out.connect(dest);
  return () => {
    running.forEach((n) => { try { n.stop(); } catch { /* 이미 멈췄다 */ } });
    out.disconnect();
  };
}

/**
 * Audio 요소에 효과를 입힌다. 못 입히면 null — 그때는 원래 소리로 들린다.
 * 소리 장치(ctx)가 돌고 있을 때만 잇는다. 멈춘 장치에 이으면 아예 들리지 않기 때문이다.
 */
export function applyFx(ctx, audio, name) {
  if (!ctx || ctx.state !== 'running' || !CHAINS[name]) return null;
  try {
    return connectFx(ctx, ctx.createMediaElementSource(audio), name, ctx.destination);
  } catch {
    return null;
  }
}
