/* 막대그래프와 꺾은선그래프 — 4수04-01, 4수04-02 (4수04-03 함께) */
'use strict';
courseQuiz({ types: [unit, bar, barDiff, line, change, CK.facts(`
하루 동안 교실의 기온이 어떻게 변하는지 나타내기에 알맞은 그래프는? | 꺾은선그래프 | 막대그래프 | 그림그래프 | 어느 것도 아니다 | 시간에 따라 변하는 모습은 꺾은선그래프에 잘 나타납니다.
좋아하는 운동별 학생 수를 견주기에 알맞은 그래프는? | 막대그래프 | 꺾은선그래프 | 지도 | 시간표 | 항목마다 크기를 견줄 때는 막대그래프가 알맞습니다.
막대그래프에서 막대의 길이가 나타내는 것은? | 항목의 수나 양 | 항목의 이름 | 그래프의 제목 | 조사한 날짜 | 막대가 길수록 수나 양이 많습니다.
꺾은선그래프에서 선이 가장 많이 기울어진 곳은 무엇을 뜻할까요? | 가장 크게 변했다 | 변하지 않았다 | 조사하지 않았다 | 수가 가장 작다 | 선이 많이 기울수록 더 크게 변했습니다.
꺾은선그래프에서 선이 옆으로 반듯하면 무엇을 뜻할까요? | 변화가 없다 | 크게 늘었다 | 크게 줄었다 | 조사하지 않았다 | 기울지 않은 선은 변화가 없음을 뜻합니다.
한 달에 한 번씩 잰 강아지의 무게를 나타내기에 알맞은 그래프는? | 꺾은선그래프 | 막대그래프 | 그림그래프 | 어느 것도 아니다 | 시간에 따라 자라는 모습은 꺾은선그래프에 잘 나타납니다.
꺾은선그래프에서 물결선을 쓰는 까닭은? | 필요 없는 부분을 줄이려고 | 그래프를 예쁘게 하려고 | 제목을 쓰려고 | 자료를 숨기려고 | 필요 없는 부분을 줄이면 변하는 모습이 더 잘 보입니다.
`)] });

var U = [1, 2, 5, 10];
function axis(v, u, names, title, unit, body) {   // 세로 눈금 10칸, 다섯 칸마다 수를 쓴다
  var o = '';
  for (var i = 0; i <= 10; i++) o += '<path d="M60,' + (190 - i * 17) + 'h350" stroke="' + (i % 5 ? '#b9c0cc' : '#1c2333') + '" stroke-width="' + (i % 5 ? 1 : 1.6) + '"/>' + (i % 5 ? '' : CK.txt(40, 196 - i * 17, i * u, 16));
  names.forEach(function (n, k) { o += CK.txt(X(k, names.length), 211, n, 16); });
  return '<figure class="cq-g"><figcaption>' + title + ' (' + unit + ')</figcaption>' + CK.svg(420, 218, o + '<path d="M60,20v170" stroke="#1c2333" stroke-width="2"/>' + body, '그래프') + '</figure>';
}
function X(k, n) { return 60 + 350 / n * (k + .5); }
function some(rnd, n) { var v = []; while (v.length < n) { var x = CK.int(rnd, 1, 10); if (v.indexOf(x) < 0) v.push(x); } return v; }

function bars(rnd) {
  var T = CK.pick(rnd, [['좋아하는 운동별 학생 수', '명', ['축구', '피구', '수영', '달리기']], ['반별 모은 책의 수', '권', ['1반', '2반', '3반', '4반']], ['가고 싶은 나라별 학생 수', '명', ['스위스', '호주', '캐나다', '이집트']], ['요일별 팔린 빵의 수', '개', ['월', '화', '수', '목']]]);
  var u = CK.pick(rnd, U), v = some(rnd, 4), b = v.map(function (x, k) { return '<rect class="bar" x="' + (X(k, 4) - 17) + '" y="' + (190 - x * 17) + '" width="34" height="' + x * 17 + '" fill="' + CK.COLORS[k] + '" stroke="#1c2333" stroke-width="1.5"/>'; }).join('');
  return { u: u, v: v, unit: T[1], n: T[2].map(function (n) { return T[1] === '개' ? n + '요일' : n; }), f: axis(v, u, T[2], T[0], T[1], b) };
}
function lines(rnd) {
  var T = CK.pick(rnd, [['강낭콩의 키', 'cm', ['1일', '5일', '9일', '13일', '17일'], 1], ['월별 읽은 책의 수', '권', ['3월', '4월', '5월', '6월', '7월'], 0], ['시각별 교실의 온도', '도', ['9시', '10시', '11시', '12시', '1시'], 0]]);
  var u = CK.pick(rnd, T[1] === '도' ? [1, 2] : U), v = some(rnd, 5);
  if (T[3]) v.sort(function (a, b) { return a - b; });
  var p = v.map(function (x, k) { return [X(k, 5), 190 - x * 17]; });
  var b = '<path class="line" d="' + p.map(function (q, i) { return (i ? 'L' : 'M') + q.join(','); }).join('') + '" fill="none" stroke="#D32F2F" stroke-width="3"/>' + p.map(function (q) { return '<circle class="pt" cx="' + q[0] + '" cy="' + q[1] + '" r="5" fill="#D32F2F"/>'; }).join('');
  return { u: u, v: v, unit: T[1], n: T[2], f: axis(v, u, T[2], T[0], T[1], b) };
}
function sp(S) { return S.unit === 'cm' ? ' cm' : S.unit; }

function unit(rnd) {
  var S = bars(rnd);
  return CK.askN('세로 눈금 한 칸은 몇 ' + S.unit + '을 나타낼까요?'.replace(S.unit + '을', S.unit + CK.josa(S.unit, '을', '를')), S.u, 0, [S.u * 5, S.u * 10, S.u + 1, S.u + 2, S.u + 3], S.unit, '다섯 칸이 ' + 5 * S.u + S.unit + '이므로 한 칸은 ' + S.u + S.unit + '입니다.', S.f);
}
function readAt(S, i, q) { var a = S.v[i] * S.u; return CK.askN(q, a, 0, [S.u > 1 ? S.v[i] : a + 3, a + S.u, a - S.u, a + 2 * S.u, a + 3 * S.u], sp(S), '한 칸이 ' + S.u + sp(S) + '이고 ' + S.v[i] + '칸이므로 ' + a + sp(S) + '입니다.', S.f); }
function bar(rnd) { var S = bars(rnd), i = CK.int(rnd, 0, 3); return readAt(S, i, S.n[i] + CK.josa(S.n[i], '은', '는') + ' 몇 ' + S.unit + '일까요?'); }
function line(rnd) { var S = lines(rnd), i = CK.int(rnd, 0, 4); return readAt(S, i, S.n[i] + '에는 몇 ' + S.unit + (S.unit === '도' ? '였을까요?' : CK.josa(S.unit === 'cm' ? '터' : S.unit, '이었을까요?', '였을까요?'))); }
function barDiff(rnd) {
  var S = bars(rnd), i = CK.int(rnd, 0, 3), j = CK.int(rnd, 0, 3), k = S.v[i] - S.v[j], a = k * S.u;
  if (k <= 0) return null;
  return CK.askN(S.n[i] + CK.josa(S.n[i], '은', '는') + ' ' + S.n[j] + '보다 몇 ' + S.unit + ' 더 많을까요?', a, 0, [S.u > 1 ? k : a + 3, a + S.u, a - S.u, a + 2 * S.u, a + 3 * S.u], S.unit, S.v[i] * S.u + ' − ' + S.v[j] * S.u + ' = ' + a, S.f);
}
function change(rnd) {
  var S = lines(rnd), up = S.unit === 'cm' || rnd() < .5, d = [0, 1, 2, 3].map(function (i) { return (S.v[i + 1] - S.v[i]) * (up ? 1 : -1); }), m = Math.max.apply(null, d), i = d.indexOf(m);
  if (m < 2 || d.filter(function (x) { return x === m; }).length > 1) return null;
  function s(k) { var a = S.n[k]; return a + CK.josa(a, '과', '와') + ' ' + S.n[k + 1] + ' 사이'; }
  return CK.ask('가장 많이 ' + (S.unit === '도' ? up ? '올라간' : '내려간' : S.unit === 'cm' ? '자란' : up ? '늘어난' : '줄어든') + ' 때는?', s(i), [0, 1, 2, 3].filter(function (k) { return k !== i; }).map(s), '선이 ' + (up ? '올라가면서' : '내려가면서') + ' 가장 많이 기울어진 곳을 찾습니다.', S.f);
}
