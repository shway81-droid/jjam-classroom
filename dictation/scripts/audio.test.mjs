// 소리 받기와 읽어 주기 테스트 — 가짜 재생기·가짜 타이머로 (계획 Task B5, Review Focus 1·2)
import test from 'node:test';
import assert from 'node:assert/strict';
import { clipUrls, loadRound, createReader, warmUp } from '../js/audio.js';
import { AUTO_START_MS, SLOW_GAP_MS } from '../js/topics.js';

test('clipUrls — 문장은 보통·천천히, 낱말은 보통만', () => {
  const voice = { clips: { s: { normal: { file: 'audio/s-normal-1.mp3' }, slow: { file: 'audio/s-slow-2.mp3' } }, w: { normal: { file: 'audio/w-normal-3.mp3' } } } };
  assert.deepEqual(clipUrls(voice, { id: 's' }), { normal: 'audio/s-normal-1.mp3', slow: 'audio/s-slow-2.mp3' });
  assert.deepEqual(clipUrls(voice, { id: 'w' }), { normal: 'audio/w-normal-3.mp3' });
});

test('loadRound — 하나라도 404 면 실패, 모두 받으면 통과', async () => {
  const fetchOk = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) });
  await loadRound(['a', 'b'], fetchOk);
  const fetchOne404 = async (u) => ({ ok: u !== 'b', status: u === 'b' ? 404 : 200, arrayBuffer: async () => new ArrayBuffer(1) });
  await assert.rejects(loadRound(['a', 'b', 'c'], fetchOne404), /소리를 불러오지 못했어요/);
  const offline = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(loadRound(['a'], offline), /소리를 불러오지 못했어요/);
});

// 가짜 타이머 — 시간을 손으로 흘린다
function fakeTimers() {
  let now = 0;
  let seq = 0;
  const jobs = new Map();
  return {
    setTimer: (fn, ms) => { const id = ++seq; jobs.set(id, { at: now + ms, fn }); return id; },
    clearTimer: (id) => jobs.delete(id),
    async advance(ms) {
      now += ms;
      for (const [id, j] of [...jobs].sort((a, b) => a[1].at - b[1].at)) {
        if (j.at <= now && jobs.has(id)) { jobs.delete(id); j.fn(); }
      }
      await new Promise((r) => setImmediate(r));
    },
    pending: () => jobs.size,
  };
}

// 가짜 재생기 — 무엇을 틀었는지, 멈췄는지 적고, 끝내기는 손으로
function fakePlayer() {
  const log = [];
  const play = (url) => {
    let finish;
    const h = { url, stopped: false, done: new Promise((r) => { finish = r; }) };
    h.end = () => finish();
    h.stop = () => { h.stopped = true; finish(); };
    log.push(h);
    return h;
  };
  return { play, log };
}
const tick = () => new Promise((r) => setImmediate(r));

test('auto — 1초 뒤 보통, 끝나고 1.5초 뒤 천천히', async () => {
  const t = fakeTimers();
  const p = fakePlayer();
  const r = createReader({ play: p.play, setTimer: t.setTimer, clearTimer: t.clearTimer });
  r.auto({ normal: 'n', slow: 's' });
  await t.advance(AUTO_START_MS - 1);
  assert.equal(p.log.length, 0);
  await t.advance(1);
  assert.deepEqual(p.log.map((h) => h.url), ['n']);
  p.log[0].end();
  await tick();
  await t.advance(SLOW_GAP_MS);
  assert.deepEqual(p.log.map((h) => h.url), ['n', 's']);
});

test('auto 도중 once — 나던 소리가 멈추고 예약된 천천히는 끝내 안 나온다', async () => {
  const t = fakeTimers();
  const p = fakePlayer();
  const r = createReader({ play: p.play, setTimer: t.setTimer, clearTimer: t.clearTimer });
  r.auto({ normal: 'n', slow: 's' });
  await t.advance(AUTO_START_MS);
  r.once('n');
  assert.equal(p.log[0].stopped, true);
  await tick();
  await t.advance(10_000);
  p.log[1].end();
  await tick();
  await t.advance(10_000);
  assert.deepEqual(p.log.map((h) => h.url), ['n', 'n']);
});

test('auto 다음 stop — 아무것도 더 나오지 않는다', async () => {
  const t = fakeTimers();
  const p = fakePlayer();
  const r = createReader({ play: p.play, setTimer: t.setTimer, clearTimer: t.clearTimer });
  r.auto({ normal: 'n', slow: 's' });
  r.stop();
  await t.advance(10_000);
  assert.equal(p.log.length, 0);
  assert.equal(t.pending(), 0);
});

test('보통이 끝나는 사이 stop — 천천히가 예약되지 않는다', async () => {
  const t = fakeTimers();
  const p = fakePlayer();
  const r = createReader({ play: p.play, setTimer: t.setTimer, clearTimer: t.clearTimer });
  r.auto({ normal: 'n', slow: 's' });
  await t.advance(AUTO_START_MS);
  r.stop();
  await tick();
  await t.advance(10_000);
  assert.deepEqual(p.log.map((h) => h.url), ['n']);
});

test('낱말(slow 없음) auto — 보통 한 번만', async () => {
  const t = fakeTimers();
  const p = fakePlayer();
  const r = createReader({ play: p.play, setTimer: t.setTimer, clearTimer: t.clearTimer });
  r.auto({ normal: 'n' });
  await t.advance(AUTO_START_MS);
  p.log[0].end();
  await tick();
  await t.advance(10_000);
  assert.deepEqual(p.log.map((h) => h.url), ['n']);
});

test('warmUp — 깨우는 무음을 한 번 재생한다', () => {
  const log = [];
  warmUp((url) => { log.push(url); return { done: Promise.resolve(), stop() {} }; });
  assert.equal(log.length, 1);
  assert.match(log[0], /^data:audio\/wav/);
});

test('warmUp — 재생이 막혀 예외가 나도 조용히 넘어간다', () => {
  assert.doesNotThrow(() => warmUp(() => { throw new Error('autoplay blocked'); }));
});

// 소리 장치는 샘플레이트가 바뀔 때 다시 켜지기도 한다 — 깨우는 무음이 실제 소리(audio/ 의 MP3, 48kHz)와
// 다른 레이트면 깨우기가 헛돌 수 있다. 무음의 레이트를 소리와 같게 못 박는다.
test('warmUp — 깨우는 무음이 소리 클립과 같은 48kHz 다', () => {
  let uri;
  warmUp((url) => { uri = url; return { done: Promise.resolve(), stop() {} }; });
  const buf = Buffer.from(uri.split(',')[1], 'base64');
  assert.equal(buf.toString('latin1', 0, 4), 'RIFF');
  assert.equal(buf.readUInt32LE(24), 48000); // WAV 헤더의 sampleRate
});
