// store.js — localStorage 래퍼. 브라우저 없이 시험하려고 backend 를 주입한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/store.js';
import { RECENT_LIMIT } from '../js/pick.js';

function memoryBackend() {
  const map = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('키는 jjam-photo: 로 시작한다', () => {
  const b = memoryBackend();
  const s = createStore(b);
  s.pushRecent('a', '과자');
  s.setMuted(true);
  s.saveSetup({ topics: ['과자'] });
  assert.deepEqual([...b.map.keys()].sort(), ['jjam-photo:muted', 'jjam-photo:recent', 'jjam-photo:setup']);
});

test('pushRecent: id 는 최신이 앞, 주제는 최신이 뒤', () => {
  const s = createStore(memoryBackend());
  s.pushRecent('a', '과자');
  s.pushRecent('b', '악기');
  assert.deepEqual(s.recentIds(), ['b', 'a']);
  assert.deepEqual(s.recentTopics(), ['과자', '악기']);
});

test('pushRecent: RECENT_LIMIT 을 넘기면 오래된 id 부터 버리고 중복은 없다', () => {
  const s = createStore(memoryBackend());
  for (let i = 0; i < RECENT_LIMIT + 10; i++) s.pushRecent(`id-${i}`, '과자');
  s.pushRecent(`id-${RECENT_LIMIT + 9}`, '과자');
  const got = s.recentIds();
  assert.equal(got.length, RECENT_LIMIT);
  assert.equal(got[0], `id-${RECENT_LIMIT + 9}`);
  assert.equal(s.recentTopics().length, 4);
});

test('clearRecent: id 만 비우고 주제는 남긴다', () => {
  const s = createStore(memoryBackend());
  s.pushRecent('a', '과자');
  s.clearRecent();
  assert.deepEqual(s.recentIds(), []);
  assert.deepEqual(s.recentTopics(), ['과자']);
});

test('망가진 값·예외를 던지는 저장소에서도 멈추지 않는다', () => {
  const b = memoryBackend();
  b.map.set('jjam-photo:recent', '{망가짐');
  b.map.set('jjam-photo:setup', '[1,2]');
  const s = createStore(b);
  assert.deepEqual(s.recentIds(), []);
  assert.equal(s.loadSetup(), null);
  const broken = createStore({ getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } });
  broken.pushRecent('a', '과자');
  assert.equal(broken.isMuted(), false);
});
