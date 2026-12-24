/* games/times-quiz/view3d.js — 풍경 색과 첫 그림의 간판만 정함. 3D 달리기는 shared/run-view3d.js */
'use strict';
window.run3D = import('../../shared/run-view3d.js').then(function (m) {
  return m.world({ sky: '#FFE3C2', grass: '#D9B45B', grass2: '#EFD48A', boards: [['42', '#9A6334'], ['48', '#9A6334']] });
});
window.run3D.catch(function () {});   // 못 열면 run-quiz.js 가 2D로 이어 감
