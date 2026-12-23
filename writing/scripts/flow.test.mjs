// 사라짐 상태 기계 — 가짜 시계로 잰다. 글이 예고 없이 사라지는 길이 없는지가 핵심이다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as flow from '../js/flow.js';

test('첫 글자 전에는 시계가 돌지 않는다', () => {
  const s = flow.create({ level: 'normal' });
  assert.deepEqual(flow.step(s, 999999), { phase: 'READY', gauge: 0, fade: 0, cut: false });
});

test('멈추면 게이지가 차고, grace 가 지나면 흐려지고, 끝까지 흐려지면 딱 한 번 지운다', () => {
  const s = flow.create({ level: 'normal' });   // grace 5000, fade 3000
  flow.touch(s, 1000, 'write');
  assert.equal(flow.step(s, 3500).gauge, 0.5);
  assert.equal(flow.step(s, 3500).phase, 'WRITING');
  const f = flow.step(s, 7500);
  assert.equal(f.phase, 'FADING');
  assert.equal(f.gauge, 1);
  assert.equal(f.fade, 0.5);
  assert.equal(f.cut, false);
  assert.equal(flow.step(s, 9000).cut, true);
  const after = flow.step(s, 9016);
  assert.equal(after.cut, false);
  assert.equal(after.phase, 'WRITING');
  assert.equal(s.cuts, 1);
});

test('흐려지는 동안 한 글자라도 쓰면 바로 되살아난다', () => {
  const s = flow.create({ level: 'challenge' });  // 3000 / 2000
  flow.touch(s, 0, 'write');
  assert.equal(flow.step(s, 4000).phase, 'FADING');
  flow.touch(s, 4100, 'compose');
  assert.deepEqual(flow.step(s, 4100), { phase: 'WRITING', gauge: 0, fade: 0, cut: false });
});

test("'ignore'·'paste' 는 멈춤 시간을 되돌리지 않는다", () => {
  const s = flow.create({ level: 'challenge' });
  flow.touch(s, 0, 'write');
  flow.touch(s, 2900, 'ignore');
  flow.touch(s, 2950, 'paste');
  assert.equal(flow.step(s, 3100).phase, 'FADING');
});

test('탭을 숨긴 동안은 시계가 멈추고 지우지 않는다. 돌아오면 0 부터 다시 센다', () => {
  const s = flow.create({ level: 'challenge' });
  flow.touch(s, 0, 'write');
  flow.pause(s, 1000);
  const hidden = flow.step(s, 600000);
  assert.equal(hidden.cut, false);
  assert.equal(hidden.phase, 'WRITING');
  flow.resume(s, 600000);
  assert.equal(flow.step(s, 600000).gauge, 0);
  assert.equal(flow.elapsed(s, 601000), 2000);
});

test('흐려지는 중에 숨겨도 지우지 않는다', () => {
  const s = flow.create({ level: 'challenge' });
  flow.touch(s, 0, 'write');
  flow.step(s, 4900);
  flow.pause(s, 4900);
  assert.equal(flow.step(s, 99999).cut, false);
  flow.resume(s, 99999);
  assert.equal(flow.step(s, 99999).phase, 'WRITING');
  assert.equal(s.cuts, 0);
});

test('목표에 닿으면 SAFE — 게이지도 사라짐도 없다', () => {
  const s = flow.create({ level: 'challenge' });
  flow.touch(s, 0, 'write');
  flow.reachGoal(s);
  assert.deepEqual(flow.step(s, 999999), { phase: 'SAFE', gauge: 0, fade: 0, cut: false });
  flow.touch(s, 1000000, 'write');
  assert.equal(s.phase, 'SAFE');
  flow.reset(s);
  assert.equal(s.phase, 'SAFE');
});

test('편하게 쓰기는 끝까지 흐려져도 지우지 않는다', () => {
  const s = flow.create({ level: 'sprout', gentle: true });   // 8000 / 4000
  flow.touch(s, 0, 'write');
  const r = flow.step(s, 60000);
  assert.deepEqual(r, { phase: 'FADING', gauge: 1, fade: 1, cut: false });
  assert.equal(s.cuts, 0);
});

test('글이 비면 READY 로 돌아가 생각할 시간을 준다', () => {
  const s = flow.create({ level: 'challenge' });
  flow.touch(s, 0, 'write');
  assert.equal(flow.step(s, 5000).cut, true);
  flow.reset(s);
  assert.equal(flow.step(s, 999999).phase, 'READY');
  assert.equal(flow.elapsed(s, 7000), 7000);
});

test('난이도 표', () => {
  assert.deepEqual(flow.LEVELS, { sprout: { grace: 8000, fade: 4000 }, normal: { grace: 5000, fade: 3000 }, challenge: { grace: 3000, fade: 2000 } });
});
