// 주제 목록 테스트 — 스펙 4절 표와 같은가
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, ROUND_SIZES, DEFAULT_ROUND, AUTO_START_MS, SLOW_GAP_MS, topicByKey } from '../js/topics.js';

const KEYS = ['no-batchim', 'vowels', 'batchim', 'double-initial', 'liaison', 'tensing', 'double-batchim-1',
  'same-sound-batchim', 'h-sound', 'double-batchim-2', 'palatal', 'homophone'];

test('주제는 12개, 번호가 1..12 차례이고 키가 스펙 순서 그대로다', () => {
  assert.equal(TOPICS.length, 12);
  assert.deepEqual(TOPICS.map((t) => t.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(TOPICS.map((t) => t.key), KEYS);
  assert.equal(new Set(TOPICS.map((t) => t.key)).size, 12);
});

test('12번만 문장 전용', () => {
  for (const t of TOPICS) {
    assert.deepEqual(t.kinds, t.key === 'homophone' ? ['sentence'] : ['word', 'sentence'], t.key);
  }
});

test('이름·예 낱말이 비어 있지 않다', () => {
  for (const t of TOPICS) {
    assert.ok(t.name && t.name.trim(), t.key);
    assert.ok(t.example && t.example.trim(), t.key);
  }
});

test('판 크기와 읽기 시간', () => {
  assert.deepEqual(ROUND_SIZES, [3, 5, 10]);
  assert.equal(DEFAULT_ROUND, 5);
  assert.equal(AUTO_START_MS, 1000);
  assert.equal(SLOW_GAP_MS, 1500);
  assert.equal(topicByKey('liaison').n, 5);
  assert.equal(topicByKey('없는 주제'), undefined);
});
