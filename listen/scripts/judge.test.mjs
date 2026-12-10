// 판정 시험 — 설계 5절 표의 14개 행을 그대로 박았다(14번째 준말 행은 2026-12-10 최종 검토에서 더함).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fold, judge, diffMarks, findNumSlots } from '../js/judge.js';

const ORI = { text: '오리가 피자를 굽는다' };
const REF = { text: '우리 집 냉장고가 밤마다 노래를 부른다' };
const PENG = {
  text: '펭귄 세 마리가 수요일마다 수영장에서 라면을 끓여 먹는다',
  num: ['세'],
  alt: ['펭귄 3마리가 수요일마다 수영장에서 라면을 끓여 먹는다'],
};
const DOG = { text: '강아지가 꽃도 먹었다' };
const MOON = { text: '천문대 망원경으로 달을 보았더니 토끼 네 마리가 절구로 떡을 만들다가 손을 흔들었다', num: ['네'] };

const ROWS = [
  [ORI, '오리가피자를굽는다', true],
  [ORI, '오리가 피자를 굽는다.', true],
  [REF, '우리 집 냉장고가 밤마다 노레를 부른다', true],
  [DOG, '강아지가 꼿도 먹었다', true],
  [PENG, '펭귄 3마리가 수요일마다 수영장에서 라면을 끓여 먹는다', true],
  [ORI, '오리가 피아노를 굽는다', false],
  [PENG, '펭귄 네 마리가 수요일마다 수영장에서 라면을 끓여 먹는다', false],
  [REF, '우리 집 냉장고가 노래를 부른다', false],
  [ORI, '피자를 오리가 굽는다', false],
  [ORI, '오리는 피자를 굽는다', false],
  [ORI, '오리가 피자를 구웠다', false],
  [REF, '우리 집 냉장구가 밤마다 노래를 부른다', true],
  [ORI, '오리가 피지를 굽는다', false],
  [MOON, '천문대 망원경으로 달을 봤더니 토끼 네 마리가 절구로 떡을 만들다가 손을 흔들었다', true],
];

ROWS.forEach(([s, input, ok], i) => {
  test(`설계 5절 예시 ${i + 1}: ${input} → ${ok ? '통과' : '탈락'}`, () => {
    assert.equal(judge(s, input).ok, ok);
  });
});

test('설계 5절 예시 — 정답 그대로, 원문 그대로 쓴 숫자 낱말', () => {
  assert.equal(judge(PENG, PENG.text).ok, true);
});

test('빈 입력과 부호만 있는 입력은 empty', () => {
  assert.deepEqual(judge(ORI, ''), { ok: false, empty: true });
  assert.deepEqual(judge(ORI, '  . '), { ok: false, empty: true });
});

test('받침이 뒤 글자로 넘어가는 소리 — 먹어요/머거요, 좋아요/조아요, 읽어요/일거요', () => {
  const t = (a, b) => judge({ text: a }, b).ok;
  assert.equal(t('먹어요', '머거요'), true);
  assert.equal(t('좋아요', '조아요'), true);
  assert.equal(t('읽어요', '일거요'), true);
});

test('꽃을/꼿을 은 소리가 다르다([꼬츨]/[꼬슬]) — 9음절이면 탈락', () => {
  assert.equal(judge({ text: '오리가 꽃을 굽는다' }, '오리가 꼿을 굽는다').ok, false);
});

test('fold 는 음절·숫자만 남기고 토큰 수는 음절 수와 같다', () => {
  assert.equal(fold('가 나.').length, 2);
  assert.equal(fold('먹어요').length, 3);
  assert.deepEqual(fold('3')[0], { cho: '3', jung: '', jong: '' });
  assert.deepEqual(fold('ㄱ')[0], { cho: 'ㄱ', jung: '', jong: '' });
  assert.deepEqual(fold('ㅏ')[0], { cho: '', jung: 'ㅏ', jong: '' });
});

test('fold 모음·받침 접기', () => {
  assert.deepEqual(fold('개')[0], fold('게')[0]);
  assert.deepEqual(fold('꽃')[0], fold('꼳')[0]);
  assert.deepEqual(fold('의')[0], fold('이')[0]);
});

test('diffMarks — 오리가 피자를 / 오리가 피아노를: 정답에서 자만 칠한다', () => {
  const m = diffMarks('오리가 피자를', '오리가 피아노를');
  const chars = [...'오리가 피자를'];
  assert.deepEqual(chars.filter((_, i) => m.answer[i]), ['자']);
  assert.equal(m.answer.length, chars.length);
  assert.equal(m.input.length, [...'오리가 피아노를'].length);
  assert.deepEqual([...'오리가 피아노를'].filter((_, i) => m.input[i]), ['아', '노']);
});

// ── 보강 1차: 소리 바뀜(연음·거센소리·구개음화) — 맞춤법대로 쓴 것과 소리대로 쓴 것이 같게 접힌다 ──
const SAME = [
  ['많이', '마니'], ['싫어', '시러'], ['끓여', '끄려'], ['괜찮아', '괜차나'],
  ['좋다', '조타'], ['많다', '만타'], ['싫지', '실치'],
  ['축하', '추카'], ['입학', '이팍'], ['맏형', '마텽'],
  ['같이', '가치'], ['굳이', '구지'], ['닫히다', '다치다'],
];
for (const [spell, sound] of SAME) {
  for (const [x, y] of [[spell, sound], [sound, spell]]) {
    test(`fold: ${x} = ${y}`, () => {
      assert.deepEqual(fold(x), fold(y));
      assert.equal(fold(x).length, [...x].length);
    });
  }
}

test('judge: 많이/마니 — 소리대로 쓴 것도 통과', () => {
  const s = { text: '친구가 간식을 많이 먹었다' };
  assert.equal(judge(s, '친구가 간식을 마니 먹었다').ok, true);
});

// ── 숫자 낱말 자리: 어절 첫머리에서만, 어절 전체가 그 낱말인 곳을 먼저 ──
test('num: 앞 어절의 세상에서 가 아니라 세 마리의 세 가 자리다', () => {
  const s = { text: '세상에서 가장 큰 펭귄 세 마리가 운다', num: ['세'], alt: ['세상에서 가장 큰 펭귄 3마리가 운다'] };
  assert.equal(judge(s, '세상에서 가장 큰 펭귄 네 마리가 운다').ok, false);
  assert.equal(judge(s, s.text).ok, true);
  assert.deepEqual([...findNumSlots(s.text, s.num).slots], [9]);
  assert.deepEqual(findNumSlots(s.text, s.num).ambiguous, ['세']);
});

test('num: 낱말 가운데 글자는 자리가 아니다', () => {
  const r = findNumSlots('오세요 세 마리', ['세']);
  assert.deepEqual([...r.slots], [3]);
  assert.deepEqual(r.ambiguous, []);
  assert.deepEqual(findNumSlots('오세요', ['세']).missing, ['세']);
});

// ── 보강 2차 ──
for (const [x, y] of [['못해', '모태'], ['맞히다', '마치다']]) {
  for (const [p, q] of [[x, y], [y, x]]) {
    test(`fold: ${p} = ${q}`, () => {
      assert.deepEqual(fold(p), fold(q));
      assert.equal(fold(p).length, [...p].length);
    });
  }
}

test('섞어 쓴 alt 는 남은 숫자 낱말의 자리를 지킨다', () => {
  const s = {
    text: '세 마리와 네 마리가 왔다',
    num: ['세', '네'],
    alt: ['3마리와 4마리가 왔다', '3마리와 네 마리가 왔다', '세 마리와 4마리가 왔다'],
  };
  assert.equal(judge(s, '3마리와 세 마리가 왔다').ok, false); // 기억 틀림
  assert.equal(judge(s, '3마리와 네 마리가 왔다').ok, true);
  assert.equal(judge(s, '세 마리와 4마리가 왔다').ok, true);
  assert.equal(judge(s, '3마리와 4마리가 왔다').ok, true);
  assert.equal(judge(s, '세 마리와 네 마리가 왔다').ok, true);
});

// ── 최종 검토 반영: 자판을 두 번 눌러 생긴 홀로 자모, 준말 ──
const FROG = { text: '개구리들이 연못에서 합창 연습을 한다' }; // s05-06, 16음절 → 여유 1

test('홀로 자모: 끝에 모음을 한 번 더 누른 것(…한다ㅏ)은 오타 하나로 통과', () => {
  assert.equal(judge(FROG, '개구리들이 연못에서 합창 연습을 한다ㅏ').ok, true);
});

test('홀로 자모: 낱말 가운데 자음을 한 번 더 누른 것(합ㅂ창)은 오타 하나로 통과', () => {
  assert.equal(judge(FROG, '개구리들이 연못에서 합ㅂ창 연습을 한다').ok, true);
});

test('홀로 자모: 여유를 넘게 끼우면 탈락(16음절, 여유 1에 둘)', () => {
  assert.equal(judge(FROG, '개구리들이 연못에서 합ㅂ창 연습을 한다ㅏ').ok, false);
  assert.equal(judge(FROG, '개구리들이 연못에서 합창 연습을 한다ㅏㅏ').ok, false);
  assert.equal(judge(FROG, '개구리들이 연못에서 합창 연습을 헌다ㅏ').ok, false); // 오타 하나 + 홀로 자모 하나
});

test('홀로 자모: 모음이 빠져 자음만 남은 것(한ㄷ)은 전처럼 자모 하나 오타', () => {
  assert.equal(judge(FROG, '개구리들이 연못에서 합창 연습을 한ㄷ').ok, true);
});

test('홀로 자모: 끼운 자모를 건너뛰고 받침이 넘어가는 소리를 본다(먹ㅇ어 = 먹어)', () => {
  const s = { text: '염소 다섯 마리가 교실에 들어와 출석부를 먹어 치웠다', num: ['다섯'] }; // 21음절 → 여유 2
  assert.equal(judge(s, '염소 다섯 마리가 교실에 들어와 출석부를 먹ㅇ어 치웠다').ok, true);
});

test('홀로 자모: 10음절 미만은 여유 0 이라(설계 5절 3번) 끝에 덧붙은 자모 하나도 탈락', () => {
  assert.equal(judge({ text: '라면이 목욕을 한다' }, '라면이 목욕을 한다ㅏ').ok, false);
  assert.equal(judge({ text: '라면이 목욕을 한다' }, '라면이 목욕을 한다').ok, true);
});

test('홀로 자모만 쓴 입력은 비어 있지는 않지만 탈락', () => {
  assert.deepEqual(judge(FROG, 'ㅏ'), { ok: false, empty: false });
});

for (const [x, y] of [['보았더니', '봤더니'], ['되었다', '됐다'], ['주었다', '줬다'], ['두었다', '뒀다'], ['되었다', '됬다'], ['나왔다', '나왓다']]) {
  for (const [p, q] of [[x, y], [y, x]]) {
    test(`준말: ${p} 정답에 ${q} 도 통과`, () => {
      assert.deepEqual(fold(p), fold(q));
      assert.equal(judge({ text: `동생이 ${p}` }, `동생이 ${q}`).ok, true); // 짧은 문장(여유 0)에서도
    });
  }
}

test('준말: 펴도 음절이 빠진 것은 그대로 탈락(봤다/보다, 구웠다/굽는다)', () => {
  assert.equal(judge({ text: '동생이 봤다' }, '동생이 보다').ok, false);
  assert.equal(judge(ORI, '오리가 피자를 구웠다').ok, false);
});

test('준말: 숫자 낱말 자리는 준말을 편 뒤에도 그 낱말에 있다 — s11-03(보았더니 … 네 마리)', () => {
  const s = {
    text: '천문대 망원경으로 달을 보았더니 토끼 네 마리가 절구로 떡을 만들다가 손을 흔들었다',
    num: ['네'],
    alt: ['천문대 망원경으로 달을 보았더니 토끼 4마리가 절구로 떡을 만들다가 손을 흔들었다'],
  };
  assert.equal(judge(s, '천문대 망원경으로 달을 봤더니 토끼 네 마리가 절구로 떡을 만들다가 손을 흔들었다').ok, true);
  assert.equal(judge(s, '천문대 망원경으로 달을 봤더니 토끼 4마리가 절구로 떡을 만들다가 손을 흔들었다').ok, true);
  assert.equal(judge(s, '천문대 망원경으로 달을 봤더니 토끼 세 마리가 절구로 떡을 만들다가 손을 흔들었다').ok, false);
});

test('준말: 정답 쪽 준말이 숫자 낱말 앞에 있어도 자리가 밀리지 않는다', () => {
  const s = { text: '강아지가 집에 왔다 고양이 세 마리도 왔다', num: ['세'], alt: ['강아지가 집에 왔다 고양이 3마리도 왔다'] };
  assert.deepEqual([...findNumSlots(s.text, s.num).slots], [11]); // 펴기 전 번호 — 왔 은 한 자리
  assert.equal(judge(s, '강아지가 집에 오았다 고양이 세 마리도 왔다').ok, true);
  assert.equal(judge(s, '강아지가 집에 왔다 고양이 3마리도 왔다').ok, true);
  assert.equal(judge(s, '강아지가 집에 왔다 고양이 네 마리도 왔다').ok, false);
  assert.equal(judge(s, '강아지가 집에 왔다 고양이 시 마리도 왔다').ok, false); // 숫자 자리는 자모 하나(ㅔ→ㅣ)도 안 봐준다
});

test('diffMarks — 준말과 본딧말은 칠하지 않는다', () => {
  const r = diffMarks('달을 보았더니', '달을 봤더니');
  assert.deepEqual(r.answer, new Array(7).fill(false));
  assert.deepEqual(r.input, new Array(6).fill(false));
});

test('전에 통과하던 자모 하나 오타는 그대로 통과 — 모음을 빠뜨린 감ㄱ에, 준말의 자모 하나(나았다 ← 나왔다)', () => {
  assert.equal(judge({ text: '선풍기가 감기에 걸렸다' }, '선풍기가 감ㄱ에 걸렸다').ok, true); // 10음절 → 여유 1
  assert.equal(judge({ text: '오늘 급식에 공룡 알이 나왔다' }, '오늘 급식에 공룡 알이 나았다').ok, true);
  assert.equal(judge({ text: '강아지가 산책 가자고 목줄을 물고 왔다' }, '강아지가 산책 가자고 목줄을 물고 았다').ok, true);
});

// ── 홀로 쓴 자모는 건너뛰기만 하고 짝짓지 않는다(한 자음을 두 번 세어 빠진 조사가 통과하던 구멍) ──
const S0811 = { text: '교실 문을 열었더니 아기 돼지 네 마리가 교탁 위에서 자고 있었다', num: ['네'],
  alt: ['교실 문을 열었더니 아기 돼지 4마리가 교탁 위에서 자고 있었다'] }; // s08-11
const S0419 = { text: '냉장고를 열었더니 펭귄이 인사했다' }; // s04-19

test('홀로 자모: 조사를 빠뜨리고 자음을 두 번 누른 것(문 열ㄹ었더니)은 탈락 — s08-11', () => {
  assert.equal(judge(S0811, '교실 문 열ㄹ었더니 아기 돼지 네 마리가 교탁 위에서 자고 있었다').ok, false);
});

test('홀로 자모: 음절이 빠지고 홀로 자모가 대신 들어간 것(ㅕ었더니)은 탈락 — s04-19', () => {
  assert.equal(judge(S0419, '냉장고를 ㅕ었더니 펭귄이 인사했다').ok, false);
});

test('홀로 자모: 음절이 빠지지 않은 두 번 누르기는 긴 문장에서 그대로 통과 — s08-11', () => {
  assert.equal(judge(S0811, '교실 문을 열ㄹ었더니 아기 돼지 네 마리가 교탁 위에서 자고 있었다').ok, true);
});
