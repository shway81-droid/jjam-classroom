/* games/compare-tf/game.js — 맞나 틀리나: 식이 맞으면 ⭕문, 틀리면 ❌문으로 달려 들어감
   문제 만들기는 quiz/ 의 맞나 틀리나 그대로이고, 달리기 규칙은 shared/run-quiz.js 에 있다 */
'use strict';

// 단계마다 문제 수: 부등호 4 → 두 자리 비교 6 → 계산식 6 (원래 8라운드의 2:3:3 과 같은 비율)
const EO_PLAN = [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3];

function eoRandInt(n) {
  return Math.floor(Math.random() * n);
}

// 문항 생성
// returns { display: string, answer: 'true'|'false' }
function eoGenerateItem(phaseNum) {
  var display, truth;
  if (phaseNum === 1) {
    // 한 자리 부등호: a,b in 1..9, a≠b, op '>' or '<'
    var a = 1 + eoRandInt(9);
    var b = 1 + eoRandInt(9);
    while (b === a) { b = 1 + eoRandInt(9); }
    var op = eoRandInt(2) === 0 ? '>' : '<';
    truth = op === '>' ? a > b : a < b;
    display = a + ' ' + op + ' ' + b;
  } else if (phaseNum === 2) {
    // 두 자리 비교/등호
    if (eoRandInt(2) === 0) {
      // 부등호 비교
      var c = 10 + eoRandInt(90);
      var d = 10 + eoRandInt(90);
      while (d === c) { d = 10 + eoRandInt(90); }
      var op2 = eoRandInt(2) === 0 ? '>' : '<';
      truth = op2 === '>' ? c > d : c < d;
      display = c + ' ' + op2 + ' ' + d;
    } else if (eoRandInt(2) === 0) {
      // 등호 참: 같은 수
      var e = 10 + eoRandInt(90);
      truth = true;
      display = e + ' = ' + e;
    } else {
      // 등호 거짓: 다른 수
      var f = 10 + eoRandInt(90);
      var g = 10 + eoRandInt(90);
      while (g === f) { g = 10 + eoRandInt(90); }
      truth = false;
      display = f + ' = ' + g;
    }
  } else {
    // 계산식 진위
    var x = 1 + eoRandInt(19);
    var y = 1 + eoRandInt(19);
    var aop, real;
    if (eoRandInt(2) === 0) {
      aop = '+';
      real = x + y;
    } else {
      aop = '-';
      if (x < y) { var tmp = x; x = y; y = tmp; }
      real = x - y;
    }
    var shown;
    if (eoRandInt(2) === 0) {
      // 참
      shown = real;
    } else {
      // 거짓: real + off, off in [-3,3] nonzero, shown>=0, shown!=real
      var off = 0;
      do {
        off = eoRandInt(7) - 3; // -3..3
      } while (off === 0 || real + off < 0);
      shown = real + off;
    }
    truth = shown === real;
    display = x + ' ' + aop + ' ' + y + ' = ' + shown;
  }
  var answer = truth ? 'true' : 'false';
  return { display: display, answer: answer };
}

// 틀린 사람에게 보여 줄 말: 맞는 식은 그대로, 틀린 식은 바르게 고쳐서
function eoFix(item) {
  if (item.answer === 'true') return item.display + ' ⭕';
  const m = item.display.split(' ');
  if (m.length === 5) return m.slice(0, 4).join(' ') + ' ' + (m[1] === '+' ? +m[0] + +m[2] : m[0] - m[2]);
  return m[0] + (+m[0] > +m[2] ? ' > ' : ' < ') + m[2];
}

// ── Intro illustration ───────────────────────────────────────
(function() {
  var el = document.getElementById('introIllust');
  if (el) {
    el.innerHTML = '<svg viewBox="0 0 220 110" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="6" y="6" width="208" height="98" rx="16" fill="#FFF8E1" stroke="#2C2C2C" stroke-width="3"/>' +
      '<rect x="18" y="24" width="74" height="44" rx="10" fill="#F3E5F5" stroke="#2C2C2C" stroke-width="3"/>' +
      '<text x="55" y="54" text-anchor="middle" font-size="20" font-weight="900">5 &gt; 3</text>' +
      '<text x="55" y="92" text-anchor="middle" font-size="22" font-weight="900">⭕</text>' +
      '<rect x="120" y="24" width="84" height="44" rx="10" fill="#FFF3E0" stroke="#2C2C2C" stroke-width="3"/>' +
      '<text x="162" y="54" text-anchor="middle" font-size="17" font-weight="900">2 + 2 = 5</text>' +
      '<text x="162" y="92" text-anchor="middle" font-size="22" font-weight="900">❌</text>' +
      '</svg>';
  }
})();

runQuiz({
  key: 'compare-tf', total: EO_PLAN.length,
  make: function () {
    const seen = {};
    return EO_PLAN.map(function (phase) {
      let item; do { item = eoGenerateItem(phase); } while (seen[item.display]); seen[item.display] = true;
      return { q: item.display, left: '⭕', right: '❌', side: item.answer === 'true' ? -1 : 1, fix: eoFix(item), why: item.answer === 'true' ? '맞는 식이에요 ⭕' : '바른 식은 ' + eoFix(item) };
    });
  },
  pad: function (t) { return '<b>' + t + '</b><small>' + (t === '⭕' ? '맞아요' : '틀려요') + '</small>'; },
  door: function (t) { return t === '⭕' ? '#3F8FDB' : '#E2604F'; },
});
