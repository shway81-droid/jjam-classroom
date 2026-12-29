// 소리 받기·재생 테스트 — 가짜 fetch·가짜 Audio 로 (계획 Task B5)
import test from 'node:test';
import assert from 'node:assert/strict';
import { clipUrl, loadClip, createPlayer, warmUp, LOAD_ERROR, LOAD_TIMEOUT_MS } from '../js/audio.js';

test('clipUrl — 있는 id 는 파일, 없으면 null', () => {
  const voice = { clips: { a: { file: 'audio/a-1234567890.mp3', dur: 2 } } };
  assert.equal(clipUrl(voice, 'a'), 'audio/a-1234567890.mp3');
  assert.equal(clipUrl(voice, 'zz'), null);
  assert.equal(clipUrl(null, 'a'), null);
  assert.equal(clipUrl({}, 'a'), null);
});

test('loadClip — 200 이면 통과, 404·네트워크 오류면 LOAD_ERROR', async () => {
  await loadClip('u', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }));
  await assert.rejects(loadClip('u', async () => ({ ok: false, status: 404 })), { message: LOAD_ERROR });
  await assert.rejects(loadClip('u', async () => { throw new TypeError('Failed to fetch'); }), { message: LOAD_ERROR });
  assert.equal(LOAD_ERROR, '소리를 불러오지 못했어요');
});

function fakeAudio() {
  const made = [];
  const make = (url) => {
    const ls = {};
    const a = {
      url, paused: false, played: false, playbackRate: 1, preservesPitch: false,
      addEventListener: (n, f) => { ls[n] = f; },
      play: () => { a.played = true; return Promise.resolve(); },
      pause: () => { a.paused = true; },
      fire: (n) => ls[n] && ls[n](),
    };
    made.push(a);
    return a;
  };
  return { make, made };
}
const tick = () => new Promise((r) => setImmediate(r));

test('createPlayer — 속도와 음높이 유지를 건다', async () => {
  const f = fakeAudio();
  const p = createPlayer({ make: f.make });
  const done = p.play('x.mp3', 1.15);
  assert.equal(f.made[0].playbackRate, 1.15);
  assert.equal(f.made[0].preservesPitch, true);
  assert.equal(f.made[0].played, true);
  f.made[0].fire('ended');
  await done;
});

test('createPlayer — 특별 문장의 효과: 끝나면 멈추고, 못 입혀도(null) 원래 소리로 끝까지 간다', async () => {
  const f = fakeAudio();
  const p = createPlayer({ make: f.make });
  let stops = 0;
  const seen = [];
  const one = p.play('x.mp3', 1, (a) => { seen.push(a); return { stop: () => { stops++; }, tail: 0 }; });
  assert.equal(seen[0], f.made[0]);
  f.made[0].fire('ended');
  await one;
  assert.equal(stops, 1);
  const two = p.play('y.mp3', 1, () => null);
  assert.equal(f.made[1].played, true);
  f.made[1].fire('ended');
  await two;
  // 울림이 잦아들기를 기다리는 사이에 멈춰도 한 번만 끝난다
  const three = p.play('z.mp3', 1, () => ({ stop: () => { stops++; }, tail: 30 }));
  f.made[2].fire('ended');
  p.stop();
  await three;
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(stops, 2);
});

test('createPlayer — 새로 부르면 앞 소리를 멈추고 앞 약속도 풀린다', async () => {
  const f = fakeAudio();
  const p = createPlayer({ make: f.make });
  let first = false;
  p.play('a', 1).then(() => { first = true; });
  const second = p.play('b', 1.1);
  await tick();
  assert.equal(f.made[0].paused, true);
  assert.equal(first, true);
  assert.equal(f.made[1].paused, false);
  assert.equal(f.made[1].playbackRate, 1.1);
  f.made[1].fire('ended');
  await second;
});

test('createPlayer — stop 과 오류도 약속을 푼다', async () => {
  const f = fakeAudio();
  const p = createPlayer({ make: f.make });
  const a = p.play('a', 1);
  p.stop();
  await a;
  assert.equal(f.made[0].paused, true);
  const b = p.play('b', 1);
  f.made[1].fire('error');
  await b;
  p.stop(); // 아무것도 없어도 던지지 않는다
});

test('createPlayer — play 가 거절돼도(자동재생 막힘) 풀린다', async () => {
  const f = fakeAudio();
  const p = createPlayer({ make: (u) => { const a = f.make(u); a.play = () => Promise.reject(new Error('NotAllowed')); return a; } });
  await p.play('a', 1);
});

test('warmUp — 가짜 재생기에 무음을 한 번 틀고, 던져도 조용하다', () => {
  const urls = [];
  warmUp((u) => urls.push(u));
  assert.equal(urls.length, 1);
  assert.match(urls[0], /^data:audio\/wav;base64,/);
  warmUp(() => { throw new Error('x'); });
});

test('sfx — Node 에서 불러와도 던지지 않고 호출도 무해하다', async () => {
  const { sfx, devTone } = await import('../js/sfx.js');
  for (const k of ['countdown', 'correct', 'wrong', 'over', 'record']) sfx[k]();
  devTone(1);
});

// ── 최종 검토 반영: 응답이 끝내 안 오면 "소리를 받고 있어요…" 에 멈추지 않는다 ──
test('loadClip — 응답이 오지 않으면 시간 한도 뒤 LOAD_ERROR, 받던 요청은 끊는다', async () => {
  assert.equal(LOAD_TIMEOUT_MS, 15000);
  let signal = null;
  const never = (u, init) => { signal = init && init.signal; return new Promise(() => {}); };
  const t0 = Date.now();
  await assert.rejects(loadClip('u', never, { timeoutMs: 30 }), { message: LOAD_ERROR });
  assert.ok(Date.now() - t0 < 1000);
  assert.equal(signal.aborted, true);
});

test('loadClip — 응답은 왔는데 몸통이 끝나지 않아도 시간 한도 뒤 LOAD_ERROR', async () => {
  const stalled = async () => ({ ok: true, arrayBuffer: () => new Promise(() => {}) });
  await assert.rejects(loadClip('u', stalled, { timeoutMs: 30 }), { message: LOAD_ERROR });
});

test('loadClip — 한도 안에 받으면 그대로 통과(타이머가 남지 않는다)', async () => {
  await loadClip('u', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }), { timeoutMs: 50 });
});
