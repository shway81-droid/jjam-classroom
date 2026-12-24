/* games/times-quiz/game.js — 구구단: 곱셈 답이 적힌 문으로 달려 들어감
   문제와 오답 후보는 quiz/ 의 구구단 그대로이고, 문이 둘이라 오답 셋 가운데 하나만 쓴다. 달리기 규칙은 shared/run-quiz.js */
'use strict';

const TOTAL_QUESTIONS = 10;

// ── Question pool: 구구단 2~9단 (64문제) ─────────────────────
// { q: 'x × y = ?', a: 정답(곱), o: [오답 3개] } — 오답은 흔한 실수(한 줄·한 칸 어긋난 곱),
// 모두 양수이고 서로 다르며 정답과 다르도록 만들어 정답이 하나로 확정된다.
function buildTimesPool() {
  const pool = [];
  for (let x = 2; x <= 9; x++) {
    for (let y = 2; y <= 9; y++) {
      const ans = x * y;
      // 그럴듯한 오답 후보: 곱셈표에서 한 줄/한 칸 어긋난 값 + 근처 값
      const cand = [ans + x, ans - x, ans + y, ans - y, ans + 1, ans - 1, ans + 2, ans - 2, ans + 10];
      const wrongs = [];
      for (const c of cand) {
        if (c > 0 && c !== ans && wrongs.indexOf(c) === -1) wrongs.push(c);
        if (wrongs.length === 3) break;
      }
      pool.push({ q: `${x} × ${y} = ?`, a: String(ans), o: wrongs.map(String) });
    }
  }
  return pool;
}
const QUESTION_POOL = buildTimesPool();

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ── 첫 화면 그림 (3D를 못 여는 기기) ─────────────────────────
document.getElementById('introIllust').innerHTML = '<svg viewBox="0 0 220 110" xmlns="http://www.w3.org/2000/svg">' +
  '<rect x="6" y="6" width="208" height="98" rx="16" fill="#FFF8E1" stroke="#2C2C2C" stroke-width="3"/>' +
  '<text x="110" y="42" text-anchor="middle" font-size="26" font-weight="900">6 × 7</text>' +
  '<rect x="26" y="54" width="74" height="40" rx="10" fill="#FFE0B2" stroke="#2C2C2C" stroke-width="3"/><text x="63" y="82" text-anchor="middle" font-size="24" font-weight="900">42</text>' +
  '<rect x="120" y="54" width="74" height="40" rx="10" fill="#C8E6C9" stroke="#2C2C2C" stroke-width="3"/><text x="157" y="82" text-anchor="middle" font-size="24" font-weight="900">48</text></svg>';

runQuiz({
  key: 'times-quiz', total: TOTAL_QUESTIONS,
  make: function () {
    return shuffle(QUESTION_POOL).slice(0, TOTAL_QUESTIONS).map(function (item) {
      const right = Math.random() < 0.5, wrong = shuffle(item.o)[0], whole = item.q.replace('?', item.a);
      return { q: item.q, left: right ? wrong : item.a, right: right ? item.a : wrong, side: right ? 1 : -1, fix: whole, why: whole };
    });
  },
  pad: function (t) { return '<b>' + t + '</b>'; },
});
