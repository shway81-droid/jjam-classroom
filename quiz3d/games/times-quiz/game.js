/* games/times-quiz/game.js — 구구단: 곱셈을 맞히면 곱한 만큼 벽돌을 쌓아 성을 높임 (7 × 6 → 7개씩 6층)
   문제와 오답 후보는 quiz/ 의 구구단 그대로이고, 진행 규칙은 shared/pick-quiz.js 에 있다 */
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

// 2D 벽돌: x개씩 y층
function wall(x, y, color) {
  return '<div class="tq-wall" style="grid-template-columns:repeat(' + x + ',1fr)">' + ('<i style="background:' + color + '"></i>').repeat(x * y) + '</div>';
}

// ── 첫 화면 그림 (3D를 못 여는 기기) ─────────────────────────
document.getElementById('introIllust').innerHTML = '<svg viewBox="0 0 220 110" xmlns="http://www.w3.org/2000/svg">' +
  '<rect x="6" y="6" width="208" height="98" rx="16" fill="#CDEBFA" stroke="#2C2C2C" stroke-width="3"/>' +
  '<text x="66" y="64" text-anchor="middle" font-size="28" font-weight="900">4 × 3</text>' +
  [0, 1, 2].map(function (r) { return [0, 1, 2, 3].map(function (c) { return '<rect x="' + (118 + c * 21) + '" y="' + (76 - r * 20) + '" width="19" height="18" rx="4" fill="#E07A4F"/>'; }).join(''); }).join('') + '</svg>';

const TQ_COLORS = ['#E07A4F', '#5B9BD5', '#E2A93B', '#6BAF6B', '#B07CC6'];
pickQuiz({
  key: 'times-quiz-floors', total: TOTAL_QUESTIONS, limit: 12000, pause: 3400, tag: '성', unit: '층', each: true,
  make: function () {
    return shuffle(QUESTION_POOL).slice(0, TOTAL_QUESTIONS).map(function (item, k) {
      const m = item.q.split(' '), x = +m[0], y = +m[2], options = shuffle([item.a].concat(item.o)), whole = item.q.replace('?', item.a);
      return { q: item.q, options: options, a: options.indexOf(item.a), fix: whole, tip: x + '개씩 ' + y + '층이면 ' + item.a + '개', why: whole, x: x, y: y, color: TQ_COLORS[k % TQ_COLORS.length] };
    });
  },
  face: function (t) { return t; },
  gain: function (q) { return q.y; },   // 맞히면 y층 높아짐
  keys: { Digit1: [0, 0], Digit2: [0, 1], Digit3: [0, 2], Digit4: [0, 3], Digit7: [1, 0], Digit8: [1, 1], Digit9: [1, 2], Digit0: [1, 3] },
  flat: {
    begin: function (people) { people.forEach(function (r) { r.area.innerHTML = '<div class="pq-flat tq-flat"></div>'; }); },
    show: function () {},
    reveal: function (q, people) { people.forEach(function (r) { if (r.ok) r.area.firstChild.insertAdjacentHTML('afterbegin', wall(q.x, q.y, q.color)); }); },
  },
});
