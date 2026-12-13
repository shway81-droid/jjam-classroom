// 순위표 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { compareEntries, normalizeBoard, qualifies, insertEntry, removeAt, checkName } from '../js/board.js';

const e = (o = {}) => ({ name: '가나', stage: 5, replays: 0, lives: 1, at: '2026-12-10T01:00:00.000Z', ...o });

test('단계가 높은 쪽이 위', () => {
  assert.ok(compareEntries(e({ stage: 3 }), e({ stage: 2 })) < 0);
});
test('같은 단계면 다시 듣기가 적은 쪽이 위', () => {
  assert.ok(compareEntries(e({ replays: 0 }), e({ replays: 1 })) < 0);
});
test('둘 다 15단계면 목숨이 많은 쪽이 위', () => {
  assert.ok(compareEntries(e({ stage: 15, lives: 1 }), e({ stage: 15, lives: 0 })) < 0);
});
test('15단계가 아니면 목숨은 보지 않는다', () => {
  assert.ok(compareEntries(e({ lives: 0, at: 'a' }), e({ lives: 2, at: 'b' })) < 0);
});
test('모두 같으면 먼저 한 쪽이 위', () => {
  assert.ok(compareEntries(e({ at: '2026-12-10T01:00:00.000Z' }), e({ at: '2026-12-10T02:00:00.000Z' })) < 0);
});

test('normalizeBoard — 배열이 아니면 빈 표, 꼴이 틀린 항목은 버림', () => {
  assert.deepEqual(normalizeBoard('x'), []);
  assert.deepEqual(normalizeBoard(null), []);
  assert.deepEqual(normalizeBoard([{ name: 1 }]), []);
  assert.deepEqual(normalizeBoard([e({ stage: 16 }), e({ stage: -1 }), e({ lives: 3 }), e({ at: 5 }), null]), []);
});
test('normalizeBoard — 정렬하고 앞 열 개만', () => {
  const raw = Array.from({ length: 12 }, (_, i) => e({ stage: i + 1 }));
  const b = normalizeBoard(raw);
  assert.equal(b.length, 10);
  assert.equal(b[0].stage, 12);
  assert.equal(b[9].stage, 3);
});

test('qualifies — 자리가 남으면 들어가고 순위를 돌려준다', () => {
  const b = [e({ stage: 9 }), e({ stage: 4 })];
  assert.equal(qualifies(b, e({ stage: 6 })), 2);
  assert.equal(qualifies(b, e({ stage: 1 })), 3);
  assert.equal(qualifies([], e({ stage: 0 })), 1);
});
test('qualifies — 열 명이 찬 표에 꼴찌와 똑같은 기록은 못 든다', () => {
  const b = normalizeBoard(Array.from({ length: 10 }, (_, i) => e({ stage: i + 1 })));
  const last = b[9];
  assert.equal(qualifies(b, { ...last }), null);
  assert.equal(qualifies(b, { ...last, at: '2027-01-01T00:00:00.000Z' }), null);
  assert.equal(qualifies(b, e({ stage: 11 })), 1);
  assert.equal(qualifies(b, e({ stage: 1, replays: 0, at: '2026-12-09T00:00:00.000Z' })), 10);
});

test('insertEntry·removeAt', () => {
  const b = [e({ stage: 9 }), e({ stage: 4 })];
  const n = insertEntry(b, e({ stage: 6, name: '다라' }));
  assert.deepEqual(n.map((x) => x.stage), [9, 6, 4]);
  assert.equal(b.length, 2);
  assert.deepEqual(removeAt(n, 1).map((x) => x.stage), [9, 4]);
  assert.equal(removeAt(n, 7).length, 3);
  const full = normalizeBoard(Array.from({ length: 10 }, (_, i) => e({ stage: i + 1 })));
  assert.equal(insertEntry(full, e({ stage: 15 })).length, 10);
});

test('checkName', () => {
  assert.equal(checkName('  ').ok, false);
  assert.equal(checkName('  ').why, '이름을 써 주세요');
  assert.deepEqual(checkName('가나다라마바사'), { ok: true, name: '가나다라마바' });
  assert.deepEqual(checkName('  하늘 '), { ok: true, name: '하늘' });
  const r = checkName('바보');
  assert.equal(r.ok, false);
  assert.equal(r.why, '다른 이름을 써 주세요');
  assert.equal(checkName(5).ok, false);
});

test('normalizeBoard — 이름·시각이 이상한 항목은 버림', () => {
  assert.deepEqual(normalizeBoard([e({ at: 'x' }), e({ name: ' ' }), e({ name: '가나다라마바사' })]), []);
  assert.equal(normalizeBoard([e({ name: '가나다라마바' })]).length, 1);
});

test('checkName — 띄어쓰기로 쪼갠 금칙어도 막는다', () => {
  assert.equal(checkName('바 보').ok, false);
  assert.equal(checkName('바  보').why, '다른 이름을 써 주세요');
});

// ── 최종 검토 반영: 순위표에 욕설이 오르지 않게 ──
test('checkName — 초성만 쓴 욕(ㅅㅂ·ㅂㅅ)과 홀로 쓴 자모는 막는다', () => {
  for (const n of ['ㅅㅂ', 'ㅂㅅ', 'ㅆㅂ', 'ㅅ ㅂ', '하늘ㅋ', 'ㅏ']) {
    assert.deepEqual(checkName(n), { ok: false, why: '글자를 끝까지 이어서 써 주세요' }, n);
  }
});

test('checkName — 이름 전용 욕설 목록, 띄어 써도 막는다', () => {
  for (const n of ['시발', '씨발놈', '개새끼', '병신', '존나', '지랄', '시 발', '개 새 끼', '존  나', '나는새끼곰']) {
    assert.deepEqual(checkName(n), { ok: false, why: '다른 이름을 써 주세요' }, n);
  }
});

test('checkName — 보통 이름은 그대로 받는다', () => {
  for (const n of ['하늘별', '김민준', '이서연', '졸라맨', '3반최고', '박 지 우']) {
    assert.equal(checkName(n).ok, true, n);
  }
  assert.equal(checkName('3반최고').name, '3반최고'); // 숫자는 이름 자판에 없어 칠 수 없지만, 들어와도 전처럼 그대로 둔다
});
