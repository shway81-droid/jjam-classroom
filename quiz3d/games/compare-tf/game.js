/* games/compare-tf/game.js — 맞나 틀리나: 식이 맞는지 ⭕❌로 고르면 양팔저울이 양쪽 수를 달아 보여 줌
   문제 만들기는 quiz/ 의 맞나 틀리나 그대로이고, 진행 규칙은 shared/pick-quiz.js 에 있다 */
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

// 바른 식: 맞는 식은 그대로, 틀린 식은 바르게 고쳐서
function eoFix(item) {
  if (item.answer === 'true') return item.display + ' ⭕';
  const m = item.display.split(' ');
  if (m.length === 5) return m.slice(0, 4).join(' ') + ' ' + (m[1] === '+' ? +m[0] + +m[2] : m[0] - m[2]);
  return m[0] + (+m[0] > +m[2] ? ' > ' : ' < ') + m[2];
}

// 식을 저울 양쪽에 올릴 것으로 나눔. '15 - 4 = 10' → 왼쪽 [15, -4](15를 올리고 4를 덜어 냄), 오른쪽 [10]
function eoSides(display) {
  const m = display.split(' ');
  const left = m.length === 5 ? [+m[0], m[1] === '+' ? +m[2] : -m[2]] : [+m[0]], right = [+m[m.length - 1]];
  const sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); }, L = sum(left), R = sum(right);
  return { left: left, right: right, leftText: m.slice(0, -2).join(' '), rightText: m[m.length - 1], L: L, R: R, sign: L > R ? '>' : L < R ? '<' : '=' };
}

// ── 2D 저울 (3D를 못 여는 기기와 첫 화면) ────────────────────
function eoScale(s, open) {
  const t = !open || s.L === s.R ? 0 : (s.L > s.R ? -1 : 1) * 9, dy = Math.sin(t * Math.PI / 180) * 105;
  const pan = function (x, y, text, color) { return '<path d="M' + x + ' ' + y + 'l-42 58h84z" fill="none" stroke="#6D4C2F" stroke-width="3"/><path d="M' + (x - 50) + ' ' + (y + 58) + 'h100q-8 20-50 20t-50-20z" fill="#D9A441" stroke="#6D4C2F" stroke-width="3"/><rect x="' + (x - 40) + '" y="' + (y + 24) + '" width="80" height="33" rx="8" fill="' + color + '"/><text x="' + x + '" y="' + (y + 48) + '" text-anchor="middle" font-size="22" font-weight="900" fill="#fff">' + text + '</text>'; };
  const safe = function (v) { return v.replace('<', '&lt;').replace('>', '&gt;'); };
  return '<svg viewBox="0 0 320 170" xmlns="http://www.w3.org/2000/svg"><path d="M153 34h14l6 116h-26z" fill="#8A5A33"/><rect x="110" y="148" width="100" height="14" rx="7" fill="#6D4C2F"/>' +
    '<rect x="50" y="30" width="220" height="10" rx="5" fill="#8A5A33" transform="rotate(' + t + ' 160 35)"/>' + pan(55, 35 - dy, s.leftText, '#1976D2') + pan(265, 35 + dy, s.rightText, '#E65100') +
    '<circle cx="160" cy="35" r="24" fill="#fff" stroke="#6D4C2F" stroke-width="4"/><text x="160" y="45" text-anchor="middle" font-size="28" font-weight="900" fill="#1C2333">' + (open ? safe(s.sign) : '?') + '</text></svg>';
}
document.getElementById('introIllust').innerHTML = eoScale(eoSides('7 > 5'), true);

pickQuiz({
  key: 'compare-tf', total: EO_PLAN.length, limit: 10000, pause: 3400, tag: '맞힘', unit: '개',
  make: function () {
    const seen = {};
    return EO_PLAN.map(function (phase) {
      let item; do { item = eoGenerateItem(phase); } while (seen[item.display]); seen[item.display] = true;
      const right = item.answer === 'true';
      return { q: item.display, options: ['⭕', '❌'], a: right ? 0 : 1, fix: right ? item.display + ' ⭕' : item.display + ' ❌', tip: right ? '맞는 식이에요' : '바른 식은 ' + eoFix(item), why: right ? '맞는 식이에요 ⭕' : '바른 식은 ' + eoFix(item), sides: eoSides(item.display) };
    });
  },
  face: function (t) { return t + '<small>' + (t === '⭕' ? '맞아요' : '틀려요') + '</small>'; },
  gain: function () { return 1; },
  keys: { KeyA: [0, 0], KeyD: [0, 1], ArrowLeft: [1, 0], ArrowRight: [1, 1] },
  flat: {
    begin: function () {},
    show: function (q) { document.getElementById('flat').innerHTML = eoScale(q.sides, false); },
    reveal: function (q) { document.getElementById('flat').innerHTML = eoScale(q.sides, true); },
  },
});
