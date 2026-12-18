// 재생 가능 판정(playable.mjs) 시험 — 네트워크 없이 돈다.
//   node --test scripts/playable.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { playIssues } from './playable.mjs';

const ok = { status: { privacyStatus: 'public', uploadStatus: 'processed', embeddable: true }, contentDetails: {} };
const withCd = (cd) => ({ ...ok, contentDetails: cd });

test('평범한 공개 영상은 문제없다', () => {
  assert.deepEqual(playIssues(ok), []);
});

test('유튜브가 돌려주지 않은 영상은 삭제·비공개로 본다', () => {
  assert.equal(playIssues(undefined).length, 1);
});

test('한국 전용 공개(디즈니 단편 JbT31Vmvat0)는 정상이다 — 국외에서만 막힌다', () => {
  assert.deepEqual(playIssues(withCd({ regionRestriction: { allowed: ['KR'] } })), []);
});

test('공개 국가에 한국이 없으면 잡는다', () => {
  const r = playIssues(withCd({ regionRestriction: { allowed: ['US', 'CA'] } }));
  assert.equal(r.length, 1);
  assert.match(r[0], /한국에서 볼 수 없습니다/);
});

test('공개 국가 목록이 비어 있으면(아무 데도 안 열림) 잡는다', () => {
  assert.match(playIssues(withCd({ regionRestriction: { allowed: [] } }))[0], /한국에서 볼 수 없습니다/);
});

test('한국이 차단 목록에 있으면 잡고, 다른 나라만 막혔으면 넘어간다', () => {
  assert.match(playIssues(withCd({ regionRestriction: { blocked: ['KR', 'JP'] } }))[0], /차단 목록/);
  assert.deepEqual(playIssues(withCd({ regionRestriction: { blocked: ['DE'] } })), []);
});

test('연령 제한·퍼가기 막힘·비공개·내려감을 각각 잡는다', () => {
  assert.match(playIssues(withCd({ contentRating: { ytRating: 'ytAgeRestricted' } }))[0], /연령 제한/);
  assert.match(playIssues({ ...ok, status: { ...ok.status, embeddable: false } })[0], /퍼가기/);
  assert.match(playIssues({ ...ok, status: { ...ok.status, privacyStatus: 'private' } })[0], /비공개/);
  assert.match(playIssues({ ...ok, status: { ...ok.status, uploadStatus: 'rejected' } })[0], /내려갔습니다/);
});

test('일부 공개(unlisted)는 링크로 재생되므로 정상이다', () => {
  assert.deepEqual(playIssues({ ...ok, status: { ...ok.status, privacyStatus: 'unlisted' } }), []);
});

test('까닭이 여럿이면 모두 알려 준다', () => {
  const r = playIssues({
    status: { privacyStatus: 'public', embeddable: false },
    contentDetails: { regionRestriction: { blocked: ['KR'] }, contentRating: { ytRating: 'ytAgeRestricted' } },
  });
  assert.equal(r.length, 3);
});
