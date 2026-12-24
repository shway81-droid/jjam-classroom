/* 비례식과 비례배분 — 6수02-04, 6수02-05 */
'use strict';
courseQuiz({ types: [blank, same, simple, share, story] });

function co(rnd, hi) { for (;;) { var a = CK.int(rnd, 1, hi), b = CK.int(rnd, 2, hi); if (a !== b && CK.gcd(a, b) === 1) return [a, b]; } }

function blank(rnd) {
  var p = co(rnd, 9), k = CK.int(rnd, 2, 7), v = [p[0], p[1], p[0] * k, p[1] * k], i = CK.int(rnd, 0, 3), a = v[i], s = v.map(function (x, j) { return j === i ? '□' : x; });
  return CK.askN(s[0] + ' : ' + s[1] + ' = ' + s[2] + ' : ' + s[3] + '<br>□에 알맞은 수는?', a, 0, [a + k, a - k, i > 1 ? v[i ^ 1] + p[i - 2] : a * k, a + p[1], a * 2], '', '비례식에서 바깥쪽 두 수의 곱과 안쪽 두 수의 곱은 같습니다.');
}
function same(rnd) {
  var p = co(rnd, 9), k = CK.int(rnd, 2, 6), a = p[0], b = p[1];
  return CK.ask(a + ' : ' + b + CK.josa(b, '과', '와') + ' 비율이 같은 비는?', a * k + ' : ' + b * k, [b * k + ' : ' + a * k, (a + k) + ' : ' + (b + k), a * k + ' : ' + b * (k + 1), a * (k + 1) + ' : ' + b * k], '앞과 뒤에 똑같이 ' + k + CK.josa(k, '을', '를') + ' 곱해도 비율은 같습니다.');
}
function simple(rnd) {
  var p = co(rnd, 9), a = p[0], b = p[1], k = CK.int(rnd, 2, 4), q, why;
  if (rnd() < .5) { q = CK.dec(a * k, 1) + ' : ' + CK.dec(b * k, 1); why = '10을 곱해 자연수로 만든 뒤 가장 작은 수로 나타냅니다.'; }
  else {
    // 1/b' : 1/a' 꼴 — 분모의 공배수를 곱한다
    if (a < 2) return null;
    q = CK.frac(1, b) + ' : ' + CK.frac(1, a); why = '두 분모의 공배수 ' + a * b + CK.josa(a * b, '을', '를') + ' 곱합니다.';
  }
  return CK.ask(q + '<br>가장 간단한 자연수의 비로 나타내면?', a + ' : ' + b, [b + ' : ' + a, a * 2 + ' : ' + b * 2, a + 1 + ' : ' + b, a + ' : ' + (b + 1)], why);
}
function share(rnd) {
  var p = co(rnd, 7), k = CK.int(rnd, 2, 9), n = (p[0] + p[1]) * k, i = CK.int(rnd, 0, 1), a = p[i] * k;
  return CK.askN('구슬 ' + n + '개를 형과 동생에게 ' + p[0] + ' : ' + p[1] + CK.ro(p[1]) + ' 나누어 줍니다.<br>' + ['형', '동생'][i] + '은 몇 개를 받을까요?', a, 0, [n - a, n / p[i], a + k, a - k, n / 2], '개', n + ' × ' + CK.frac(p[i], p[0] + p[1]) + ' = ' + a + '입니다.');
}
function story(rnd) {
  var a = CK.int(rnd, 2, 6), u = CK.int(rnd, 3, 12) * 10, b = a + CK.int(rnd, 1, 6), t = CK.pick(rnd, [['쿠키', '개', '밀가루', ' g'], ['주스', '잔', '물', ' mL'], ['빵', '개', '우유', ' mL']]), v = u * b;
  return CK.askN(t[0] + ' ' + a + t[1] + CK.josa(t[1], '을', '를') + ' 만드는 데 ' + t[2] + CK.josa(t[2], '이', '가') + ' ' + u * a + t[3] + ' 필요합니다.<br>' + b + t[1] + CK.josa(t[1], '을', '를') + ' 만들려면 얼마나 필요할까요?', v, 0, [u * a + b - a, v + u, v - u, u * a * b], t[3], a + ' : ' + u * a + ' = ' + b + ' : □에서 □는 ' + v + '입니다.');
}
