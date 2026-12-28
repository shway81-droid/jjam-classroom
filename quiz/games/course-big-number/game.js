/* 큰 수 — 4수01-01, 4수01-02 */
'use strict';
courseQuiz({ types: [readIt, writeIt, place, compare, jump, make, CK.facts(`
1000만이 10개인 수는? | 1억 | 1만 | 100만 | 1조 | 1000만의 10배는 1억입니다.
1000억이 10개인 수는? | 1조 | 1억 | 100억 | 1만 | 1000억의 10배는 1조입니다.
1000이 10개인 수는? | 10000 | 1000 | 100000 | 1000000 | 1000이 10개이면 10000입니다.
10000은 9999보다 얼마만큼 더 큰 수일까요? | 1 | 10 | 100 | 1000 | 9999보다 1만큼 더 큰 수가 10000입니다.
10000은 9900보다 얼마만큼 더 큰 수일까요? | 100 | 1 | 10 | 1000 | 9900 + 100 = 10000
100만의 10배는? | 1000만 | 10만 | 1억 | 1조 | 10배 하면 자리가 하나씩 올라갑니다.
1억은 1만이 몇 개인 수일까요? | 10000개 | 100개 | 1000개 | 10개 | 1만의 10000배가 1억입니다.
`)] });

var D = '영일이삼사오육칠팔구';
function four(n) { var s = String(n), o = ''; for (var i = 0; i < s.length; i++) { var d = +s[i], u = ['', '십', '백', '천'][s.length - 1 - i]; if (d) o += (d === 1 && u ? '' : D[d]) + u; } return o; }
function say(n) { var U = ['', '만', '억', '조'], o = []; for (var i = 0; n > 0; i++, n = Math.floor(n / 10000)) if (n % 10000) o.unshift(four(n % 10000) + U[i]); return o.join(' '); }
function big(rnd, eok) {   // 만(또는 억) 앞이 1 하나뿐인 수는 '일만'과 '만'이 헷갈려 뺀다
  var g = function () { return CK.pick(rnd, [CK.int(rnd, 1001, 9999), CK.int(rnd, 101, 999), CK.int(rnd, 2, 99) * 100, CK.int(rnd, 11, 99), CK.int(rnd, 2, 9)]); }, m = g(), o = CK.pick(rnd, [0, CK.int(rnd, 2, 9999), CK.int(rnd, 2, 99)]);
  return (eok ? CK.int(rnd, 2, 99) * 1e8 : 0) + m * 10000 + o;
}
function swap(rnd, n) { var s = String(n).split(''), i = CK.int(rnd, 0, s.length - 2), t = s[i]; s[i] = s[i + 1]; s[i + 1] = t; return s[0] === '0' ? n * 10 : +s.join(''); }
function wrong(rnd, n) { return CK.shuffle(rnd, [n * 10, Math.floor(n / 10), swap(rnd, n), swap(rnd, n), n + 1000]).concat([n + 10000, n + 200000]).filter(function (x) { return x >= 20000 && Math.floor(x / 10000) % 10000 !== 1 && Math.floor(x / 1e8) !== 1; }); }

function readIt(rnd) {
  var n = big(rnd, rnd() < .35);
  return CK.ask(n + CK.josa(n, '을', '를') + ' 바르게 읽은 것은?', say(n), wrong(rnd, n).map(say), '뒤에서부터 네 자리씩 끊어 만, 억을 붙여 읽습니다.');
}
function writeIt(rnd) {
  var n = big(rnd, rnd() < .35);
  return CK.ask(say(n) + '<br>수로 바르게 쓴 것은?', String(n), wrong(rnd, n).map(String), '네 자리씩 끊어 쓰고, 읽지 않은 자리에는 0을 씁니다.');
}
function place(rnd) {
  var len = CK.int(rnd, 5, 9), d = CK.shuffle(rnd, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, len), i = CK.int(rnd, 0, len - 4), z = len - 1 - i, a = d[i] * Math.pow(10, z);
  return CK.ask(d.join('') + '에서 ' + d[i] + CK.josa(d[i], '이', '가') + ' 나타내는 값은?', String(a), CK.shuffle(rnd, [a * 10, a / 10, a / 100, a * 100]).map(String), ['', '', '', '천', '만', '십만', '백만', '천만', '억'][z] + '의 자리 숫자이므로 ' + a + CK.josa(a, '을', '를') + ' 나타냅니다.');
}
function compare(rnd) {
  var gt = rnd() < .5, len = CK.int(rnd, 5, 8), base = CK.int(rnd, 11, 98) * Math.pow(10, len - 2), v = [];
  [0, 1, 2, 3].forEach(function (k) { v.push(base + CK.int(rnd, 1, 9) * Math.pow(10, len - 3) + CK.int(rnd, 0, 999)); });
  if (rnd() < .5) v[3] = gt ? Math.floor(v[3] / 100) * 10 + 9 : v[3] * 10;
  if (new Set(v).size < 4) return null;
  v.sort(function (a, b) { return gt ? b - a : a - b; });
  return CK.ask('가장 ' + (gt ? '큰' : '작은') + ' 수는?', String(v[0]), v.slice(1).map(String), '자릿수가 많을수록 큰 수이고, 자릿수가 같으면 높은 자리부터 견줍니다.');
}
function jump(rnd) {
  var k = CK.int(rnd, 4, 7), s = Math.pow(10, k), a = CK.int(rnd, 21, 960) * s / 10;
  if (Math.floor(a / 1e4) < 2) return null;
  function f(n) { return n % 10000 ? null : n / 10000 + '만'; }
  var v = [0, 1, 2, 3].map(function (i) { return a + i * s; });
  if (v[3] >= 1e8 || v.map(f).indexOf(null) >= 0) return null;
  return CK.ask(s / 10000 + '만씩 뛰어 셉니다. □에 알맞은 수는?<br>' + v.slice(0, 3).map(f).join(' → ') + ' → □', f(v[3]), [v[3] + s, v[2] + s / 10, v[3] + s / 10, v[2] + 10 * s, v[3] - s / 10, v[3] + 2 * s].map(f).filter(Boolean), s / 10000 + '만씩 뛰어 세면 ' + ['', '', '', '', '만', '십만', '백만', '천만'][k] + '의 자리 숫자가 1씩 커집니다.');
}
function make(rnd) {
  var m = CK.int(rnd, 12, 9876), o = CK.pick(rnd, [CK.int(rnd, 11, 98), CK.int(rnd, 101, 987), CK.int(rnd, 1001, 9876)]), n = m * 10000 + o;
  return CK.ask('만이 ' + m + '개, 일이 ' + o + '개인 수는?', String(n), [+('' + m + o) === n ? n * 10 : +('' + m + o), m * 1000 + o, n * 10, m * 100000 + o, n + 10000].map(String), '만의 자리 뒤에는 숫자가 네 개 있어야 합니다. 빈자리에는 0을 씁니다.');
}
