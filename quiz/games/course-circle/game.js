/* 원주와 원의 넓이 — 6수03-15, 6수03-16 */
'use strict';
courseQuiz({ types: [around, area, around, area, back, CK.facts(`
원주율이란 무엇일까요? | 원의 지름에 대한 원주의 비율 | 원의 반지름에 대한 넓이의 비율 | 원의 넓이에 대한 지름의 비율 | 원주에 대한 반지름의 비율 | 원주를 지름으로 나눈 값이 원주율입니다.
원의 크기가 커지면 원주율은 어떻게 될까요? | 변하지 않는다 | 커진다 | 작아진다 | 2배가 된다 | 원주율은 원의 크기와 관계없이 일정합니다.
원의 둘레를 무엇이라고 할까요? | 원주 | 지름 | 반지름 | 원주율 | 원의 둘레를 원주라고 합니다.
원의 지름이 2배가 되면 원주는 몇 배가 될까요? | 2배 | 1배 | 4배 | 8배 | 원주는 지름 × 원주율이므로 똑같이 2배가 됩니다.
원의 반지름이 2배가 되면 넓이는 몇 배가 될까요? | 4배 | 1배 | 2배 | 8배 | 반지름을 두 번 곱하므로 2 × 2 = 4배가 됩니다.
원을 아주 잘게 잘라 이어 붙이면 어떤 모양에 가까워질까요? | 직사각형 | 삼각형 | 원 | 오각형 | 가로가 원주의 절반, 세로가 반지름인 직사각형에 가까워집니다.
원의 넓이를 구하는 식은? | 반지름 × 반지름 × 원주율 | 지름 × 원주율 | 지름 × 지름 × 원주율 | 반지름 × 원주율 | 원을 잘라 붙인 직사각형의 넓이에서 나온 식입니다.
`)] });

function pi(rnd) { return CK.pick(rnd, [300, 310, 314]); }
function draw(r, dia) {
  return CK.svg(260, 210, '<circle cx="130" cy="105" r="92" fill="#d8ecfb" stroke="#1c2333" stroke-width="3"/><circle cx="130" cy="105" r="4" fill="#1c2333"/>' +
    CK.seg(dia ? [38, 105] : [130, 105], [222, 105]) + CK.txt(dia ? 130 : 176, 94, dia ? '지름 ' + 2 * r + ' cm' : r + ' cm') + (dia ? '' : CK.txt(176, 128, '반지름')), '원 그림');
}
function around(rnd) {
  var r = CK.int(rnd, 2, 12), p = pi(rnd), dia = rnd() < .5, a = 2 * r * p;
  return CK.askN('원주는 몇 cm일까요?<br>(원주율: ' + CK.dec(p, 2) + ')', a, 2, [dia ? 4 * r * p : r * p, r * r * p, dia ? r * p : 4 * r * p, a + p], ' cm', (dia ? 2 * r + ' × ' : r + ' × 2 × ') + CK.dec(p, 2) + ' = ' + CK.dec(a, 2), draw(r, dia));
}
function area(rnd) {
  var r = CK.int(rnd, 2, 10), p = pi(rnd), dia = rnd() < .5, a = r * r * p;
  return CK.askN('원의 넓이는 몇 cm²일까요?<br>(원주율: ' + CK.dec(p, 2) + ')', a, 2, [2 * r * p, 4 * r * r * p, r * p, a + p], ' cm²', (dia ? '반지름은 ' + r + ' cm입니다. ' : '') + r + ' × ' + r + ' × ' + CK.dec(p, 2) + ' = ' + CK.dec(a, 2), draw(r, dia));
}
function back(rnd) {
  var r = CK.int(rnd, 2, 12), p = pi(rnd), dia = rnd() < .5, a = dia ? 2 * r : r;
  return CK.askN('원주가 ' + CK.dec(2 * r * p, 2) + ' cm인 원의 ' + (dia ? '지름' : '반지름') + '은 몇 cm일까요?<br>(원주율: ' + CK.dec(p, 2) + ')', a, 0, [dia ? r : 2 * r, 4 * r, a + 1, a - 1, a + 2], ' cm', CK.dec(2 * r * p, 2) + ' ÷ ' + CK.dec(p, 2) + (dia ? '' : ' ÷ 2') + ' = ' + a);
}
