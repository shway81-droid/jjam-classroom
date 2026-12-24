/* 가능성 — 6수04-04, 6수04-05 (6수04-06 함께) */
'use strict';
courseQuiz({ types: [say, number, spin, CK.facts(`
내일 아침 해가 동쪽에서 뜰 가능성을 말로 표현하면? | 확실하다 | 반반이다 | 불가능하다 | ~아닐 것 같다 | 해는 날마다 동쪽에서 떠오릅니다.
주사위 한 개를 굴릴 때 눈의 수가 7이 나올 가능성은? | 불가능하다 | 확실하다 | 반반이다 | ~일 것 같다 | 주사위의 눈은 1부터 6까지입니다.
동전 한 개를 던질 때 그림 면이 나올 가능성은? | 반반이다 | 확실하다 | 불가능하다 | ~일 것 같다 | 그림 면과 숫자 면, 두 가지 가운데 하나입니다.
주사위 한 개를 굴릴 때 짝수의 눈이 나올 가능성을 수로 나타내면? | 1/2 | 0 | 1 | 1/6 | 여섯 눈 가운데 짝수가 2, 4, 6으로 절반입니다.
주사위 한 개를 굴릴 때 1 이상의 눈이 나올 가능성을 수로 나타내면? | 1 | 0 | 1/2 | 1/6 | 모든 눈이 1 이상이므로 확실합니다.
주사위 한 개를 굴릴 때 6보다 큰 눈이 나올 가능성을 수로 나타내면? | 0 | 1 | 1/2 | 1/6 | 6보다 큰 눈은 없으므로 불가능합니다.
5월 다음 달이 6월일 가능성을 말로 표현하면? | 확실하다 | 반반이다 | 불가능하다 | ~아닐 것 같다 | 5월 다음은 언제나 6월입니다.
오늘이 월요일일 때 내일이 수요일일 가능성은? | 불가능하다 | 확실하다 | 반반이다 | ~일 것 같다 | 월요일 다음 날은 화요일입니다.
일이 일어날 가능성이 '반반이다'일 때 수로 나타내면? | 1/2 | 0 | 1 | 2 | 불가능은 0, 반반은 1/2, 확실은 1로 나타냅니다.
비 올 가능성이 '확실하다'에 가까운 날에 알맞은 준비는? | 우산을 챙긴다 | 선글라스만 챙긴다 | 화분에 물을 많이 준다 | 빨래를 밖에 널어 둔다 | 가능성을 알면 알맞게 준비할 수 있습니다.
`)] });

function bag(rnd, w) {
  var o = '<rect x="20" y="16" width="300" height="130" rx="26" fill="#eef3f7" stroke="#1c2333" stroke-width="3"/>', c = [];
  for (var i = 0; i < 8; i++) c.push(i < w);
  CK.shuffle(rnd, c).forEach(function (on, i) { o += '<circle class="' + (on ? 'r' : 'b') + '" cx="' + (62 + i % 4 * 72) + '" cy="' + (52 + Math.floor(i / 4) * 58) + '" r="23" fill="' + (on ? '#e53935' : '#1e88e5') + '" stroke="#1c2333" stroke-width="2.5"/>' + CK.txt(62 + i % 4 * 72, 58 + Math.floor(i / 4) * 58, on ? '<tspan fill="#fff">빨</tspan>' : '<tspan fill="#fff">파</tspan>', 17); });
  return CK.svg(340, 162, o, '주머니에 든 공');
}
function say(rnd) {
  var w = CK.pick(rnd, [0, 1, 4, 4, 7, 8]), W = { 0: '불가능하다', 1: '~아닐 것 같다', 4: '반반이다', 7: '~일 것 같다', 8: '확실하다' };
  return CK.ask('공을 한 개 꺼낼 때<br>빨간 공일 가능성은?', W[w], CK.shuffle(rnd, Object.keys(W).map(function (k) { return W[k]; })), '공 8개 가운데 빨간 공이 ' + (w ? w + '개입니다.' : '하나도 없습니다.'), bag(rnd, w));
}
function number(rnd) {
  var w = CK.pick(rnd, [0, 4, 8]), red = rnd() < .5, h = '<span class="cq-m">' + CK.frac(1, 2) + '</span>', A = { 0: '0', 4: h, 8: '1' }, k = red ? w : 8 - w;
  return CK.ask('공을 한 개 꺼낼 때 ' + (red ? '빨간' : '파란') + ' 공일 가능성을<br>수로 나타내면?', A[k], ['0', h, '1', '<span class="cq-m">' + CK.frac(1, 8) + '</span>'], k === 4 ? '공의 절반이 ' + (red ? '빨간' : '파란') + ' 공이므로 반반입니다.' : k ? '모두 ' + (red ? '빨간' : '파란') + ' 공이므로 확실합니다.' : (red ? '빨간' : '파란') + ' 공이 없으므로 불가능합니다.', bag(rnd, w));
}
function wheel(n) {
  var o = '';
  for (var i = 0; i < 8; i++) {
    var a = (i * 45 - 90) * Math.PI / 180, b = a + Math.PI / 4;
    o += '<path class="' + (i < n ? 'r' : 'b') + '" d="M32,32L' + (32 + 29 * Math.cos(a)).toFixed(1) + ',' + (32 + 29 * Math.sin(a)).toFixed(1) + 'A29,29 0 0 1 ' + (32 + 29 * Math.cos(b)).toFixed(1) + ',' + (32 + 29 * Math.sin(b)).toFixed(1) + 'Z" fill="' + (i < n ? '#e53935' : '#fff') + '" stroke="#1c2333" stroke-width="1.2"/>';
  }
  return '<svg class="cq-spin" data-v="w' + n + '" viewBox="0 0 64 64" role="img" aria-label="회전판">' + o + '</svg>';
}
function spin(rnd) {
  var n = CK.shuffle(rnd, [0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4).sort(function (a, b) { return b - a; }), up = rnd() < .5;
  if (!up) n.reverse();
  return CK.ask('화살이 <b>빨간색</b>에 멈출 가능성이<br>가장 ' + (up ? '높은' : '낮은') + ' 회전판은?', wheel(n[0]), n.slice(1).map(wheel), '빨간색 부분이 ' + (up ? '넓을수록 가능성이 높습니다.' : '좁을수록 가능성이 낮습니다.'));
}
