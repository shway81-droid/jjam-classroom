import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, GROUPS, PROMPTS, LEVELS, LEVEL_LABEL, REVEAL_TOPICS, LIVE_CHANNEL, SET_SIZE, ROUND_SIZES, topicOf, promptOf } from '../js/topics.js';

test('주제 13개와 순서', () => {
  assert.equal(TOPICS.length, 13);
  assert.deepEqual(TOPICS.slice(0, 6).map(t => t.label), ['과자','아이스크림','음식','국내 랜드마크','세계 랜드마크','악기']);
  assert.deepEqual(TOPICS.slice(6).map(t => t.label), ['가수','배우','예능인','운동선수','역사 인물','예술가','과학자']);
});

test('key 규칙과 group', () => {
  assert.deepEqual(TOPICS.slice(0, 6).map(t => t.key), ['snack','icecream','food','korea','world','instrument']);
  assert.ok(TOPICS.slice(6).every(t => t.group === 'people' && t.prefix === 'person'));
  assert.deepEqual(GROUPS.map(g => g.key), ['food','place','thing','people']);
});

test('문제 문구', () => {
  assert.equal(promptOf('국내 랜드마크'), '어디일까요?');
  assert.equal(promptOf('가수'), '누구일까요?');
  assert.equal(promptOf('없는 주제'), PROMPTS.thing);
  assert.equal(promptOf('악기'), '무엇일까요?');
  assert.equal(promptOf('과자'), '무엇일까요?');
  assert.equal(topicOf('없는 주제'), undefined);
  assert.equal(topicOf('악기').group, 'thing');
  assert.deepEqual(PROMPTS, { food:'무엇일까요?', thing:'무엇일까요?', place:'어디일까요?', people:'누구일까요?' });
});

test('상수', () => {
  assert.deepEqual(LEVELS, ['easy','normal','hard']);
  assert.deepEqual(LEVEL_LABEL, { easy:'쉬움', normal:'보통', hard:'어려움' });
  assert.deepEqual(REVEAL_TOPICS, ['과자','아이스크림']);
  assert.equal(LIVE_CHANNEL, 'jjam-photo:live');
  assert.equal(SET_SIZE, 10);
  assert.deepEqual(ROUND_SIZES, [10, 20, 30, 40]);
});
