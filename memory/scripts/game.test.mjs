// 한 판의 상태 기계 시험 — 가짜 pick 으로 결정적으로
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../js/game.js';

function fakePick() {
  const calls = [];
  const pick = (stage, used) => {
    calls.push({ stage, used: new Set(used) });
    for (let n = 1; n <= 5; n++) {
      const id = `s${stage}-${n}`;
      if (!used.has(id)) return { id, stage, text: '오리가 피자를 굽는다' };
    }
    return null;
  };
  return { pick, calls };
}
const mk = (pick) => createGame({ pick, now: () => '2026-12-10T00:00:00.000Z' });
const toTyping = (g) => { g.soundReady(); g.soundEnded(); };
const RIGHT = '오리가 피자를 굽는다';
const WRONG = '오리가 피아노를 굽는다';

test('시작 상태', () => {
  const g = mk(fakePick().pick);
  assert.equal(g.state, 'loading');
  assert.equal(g.stage, 1);
  assert.equal(g.cleared, 0);
  assert.equal(g.lives, 2);
  assert.equal(g.replaysLeft, 1);
  assert.equal(g.replaysUsed, 0);
  assert.equal(g.finished, false);
  assert.equal(g.sentence.id, 's1-1');
});

test('playing 에서는 submit·replay 가 막힌다', () => {
  const g = mk(fakePick().pick);
  assert.equal(g.soundReady(), true);
  assert.equal(g.state, 'playing');
  assert.equal(g.submit(RIGHT), false);
  assert.equal(g.replay(), false);
  assert.equal(g.state, 'playing');
});

test('빈 입력은 거절되고 목숨 그대로', () => {
  const g = mk(fakePick().pick);
  toTyping(g);
  assert.equal(g.submit('   '), false);
  assert.equal(g.state, 'typing');
  assert.equal(g.lives, 2);
});

test('맞으면 correct, 두 번 판정 없음, next 로 다음 단계', () => {
  const g = mk(fakePick().pick);
  toTyping(g);
  g.replay();
  assert.equal(g.replaysLeft, 0);
  g.soundEnded();
  assert.equal(g.submit(RIGHT), true);
  assert.equal(g.state, 'correct');
  assert.equal(g.cleared, 1);
  assert.equal(g.submit(RIGHT), false);
  assert.equal(g.cleared, 1);
  assert.equal(g.next(), true);
  assert.equal(g.state, 'loading');
  assert.equal(g.stage, 2);
  assert.equal(g.replaysLeft, 1);
  assert.equal(g.replaysUsed, 1);
});

test('틀리면 목숨 -1, next 는 같은 단계 다른 문장', () => {
  const { pick, calls } = fakePick();
  const g = mk(pick);
  toTyping(g);
  assert.equal(g.submit(WRONG), true);
  assert.equal(g.state, 'wrong');
  assert.equal(g.lives, 1);
  assert.equal(g.lastInput, WRONG);
  assert.equal(g.next(), true);
  assert.equal(g.state, 'loading');
  assert.equal(g.stage, 1);
  assert.equal(g.sentence.id, 's1-2');
  assert.ok(calls[calls.length - 1].used.has('s1-1'));
});

test('두 번째 틀림 → over, entry', () => {
  const g = mk(fakePick().pick);
  toTyping(g); g.submit(RIGHT); g.next();
  toTyping(g); g.replay(); g.soundEnded(); g.submit(WRONG); g.next();
  toTyping(g); g.submit(WRONG);
  assert.equal(g.lives, 0);
  assert.equal(g.next(), true);
  assert.equal(g.state, 'over');
  assert.equal(g.finished, false);
  assert.deepEqual(g.entry('철수'), { name: '철수', stage: 1, replays: 1, lives: 0, at: '2026-12-10T00:00:00.000Z' });
  assert.equal(g.next(), false);
});

test('15단계 통과 → over, finished', () => {
  const g = mk(fakePick().pick);
  for (let i = 1; i <= 15; i++) {
    assert.equal(g.stage, i);
    toTyping(g);
    g.submit(RIGHT);
    g.next();
  }
  assert.equal(g.state, 'over');
  assert.equal(g.finished, true);
  assert.equal(g.cleared, 15);
  const e = g.entry('영희');
  assert.equal(e.stage, 15);
  assert.equal(e.lives, 2);
});

test('다시 듣기는 문장마다 한 번', () => {
  const g = mk(fakePick().pick);
  toTyping(g);
  assert.equal(g.replay(), true);
  assert.equal(g.state, 'playing');
  g.soundEnded();
  assert.equal(g.replay(), false);
  assert.equal(g.state, 'typing');
  assert.equal(g.replaysUsed, 1);
});

test('소리 실패 → error → retry → 같은 문장 loading', () => {
  const g = mk(fakePick().pick);
  const id = g.sentence.id;
  assert.equal(g.soundFailed(), true);
  assert.equal(g.state, 'error');
  assert.equal(g.lives, 2);
  assert.equal(g.soundReady(), false);
  assert.equal(g.retry(), true);
  assert.equal(g.state, 'loading');
  assert.equal(g.sentence.id, id);
  assert.equal(g.retry(), false);
});

test('pick 이 null 이면 over', () => {
  const g = createGame({ pick: (s) => (s === 1 ? { id: 'a', stage: 1, text: '가나다라마바' } : null) });
  toTyping(g); g.submit('가나다라마바');
  assert.equal(g.next(), true);
  assert.equal(g.state, 'over');
  assert.equal(g.finished, false);
  assert.equal(g.cleared, 1);
});

test('잘못된 상태에서 부르면 false', () => {
  const g = mk(fakePick().pick);
  assert.equal(g.soundEnded(), false);
  assert.equal(g.next(), false);
  assert.equal(g.replay(), false);
  assert.equal(g.state, 'loading');
});
