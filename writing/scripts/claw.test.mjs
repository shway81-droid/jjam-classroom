import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout, plan, pose, under, LIMIT_MS, CHUTE_X, TRAY_Y, HOME_X, VIEW } from '../js/claw.js';

const ALL = ['day', 'imagine', 'whatif', 'opinion', 'next', 'mix', 'senses'];

test('캡슐은 14~20개, 켜 둔 서랍마다 둘 이상, 기계 안에 있다', () => {
  for (let k = 1; k <= ALL.length; k += 1) {
    const ids = ALL.slice(0, k);
    const caps = layout(k * 7, ids);
    assert.ok(caps.length >= 14 && caps.length <= 20);
    for (const id of ids) assert.ok(caps.filter((c) => c.drawer === id).length >= 2, `${id} 캡슐이 모자라다`);
    assert.ok(caps.every((c) => ids.includes(c.drawer)));
    assert.ok(caps.every((c) => c.x > 50 && c.x < 610 && c.y > 250 && c.y < 440 && c.x < VIEW.w));
  }
});

test('같은 씨앗이면 같은 장면', () => {
  const a = layout(42, ALL);
  assert.deepEqual(a, layout(42, ALL));
  assert.deepEqual(plan(7, a, { drawer: 'mix' }), plan(7, a, { drawer: 'mix' }));
  assert.notDeepEqual(a, layout(43, ALL));
});

test('뽑힌 주제의 서랍 색 캡슐을 집으러 간다. 시간표는 8초 안', () => {
  for (let seed = 1; seed <= 60; seed += 1) {
    const caps = layout(seed, ALL);
    for (const id of ALL) {
      const pl = plan(seed, caps, { drawer: id, fromX: seed % 2 ? 90 : 570 });
      assert.equal(pl.target.drawer, id);
      assert.ok(pl.total <= LIMIT_MS, `${pl.total}ms`);
      assert.equal(pl.total, pl.steps.reduce((n, s) => n + s.ms, 0));
    }
  }
});

test('집게가 캡슐을 집어 출구에 떨어뜨리고 캡슐이 열린다', () => {
  const caps = layout(5, ALL);
  const pl = plan(5, caps, { drawer: 'day' });
  const first = pose(pl, 0);
  assert.equal(first.x, HOME_X);
  assert.deepEqual(first.cap, { x: pl.target.x, y: pl.target.y });
  const grab = pl.steps.find((s) => s.name === 'grab');
  assert.equal(Math.round(pose(pl, grab.at).x), pl.target.x);
  const carry = pl.steps.find((s) => s.name === 'carry');
  const mid = pose(pl, carry.at + carry.ms / 2);
  assert.equal(mid.grip, 1);
  assert.equal(mid.cap.x, mid.x);
  const end = pose(pl, pl.total);
  assert.deepEqual(end.cap, { x: CHUTE_X, y: TRAY_Y });
  assert.equal(end.open, 1);
  assert.equal(end.done, true);
  assert.equal(pose(pl, pl.total - 1).done, false);
});

test('움직임 줄이기면 1초짜리 장면', () => {
  const caps = layout(5, ALL);
  const pl = plan(5, caps, { drawer: 'next', reduced: true });
  assert.equal(pl.total, 1000);
  assert.equal(pose(pl, 1000).open, 1);
});

test('집게 아래 가장 위 캡슐을 고른다 · 지정한 캡슐을 집는다', () => {
  const caps = layout(9, ALL);
  const c = under(caps, 250);
  assert.ok(Math.abs(c.x - 250) <= 44);
  assert.ok(caps.filter((o) => Math.abs(o.x - 250) <= 44).every((o) => o.y >= c.y));
  assert.equal(plan(1, caps, { capsuleId: c.id }).target.id, c.id);
  assert.equal(under(caps, 700), null);
  assert.equal(plan(1, caps, { drawer: 'none' }), null);
});
