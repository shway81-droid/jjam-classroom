// 소리 받기·재생 테스트 — 가짜 fetch·가짜 Audio 로 (계획 Task B5)
import test from 'node:test';
import assert from 'node:assert/strict';
import { clipUrl, loadClip, createPlayer, warmUp, LOAD_ERROR } from '../js/audio.js';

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
