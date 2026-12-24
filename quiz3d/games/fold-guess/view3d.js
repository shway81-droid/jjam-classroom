/* games/fold-guess/view3d.js — 반으로 접힌 색종이를 3D로 보여 주고, 답이 정해진 뒤에 펼친다 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, FILL = '#7C4DFF', INK = '#4A4458', SHUT = Math.PI * 0.965;
  let b = null;
  // 반쪽 종이. side -1 왼쪽(칸 0·1), 1 오른쪽(칸 2·3 = 1·0 을 뒤집은 것). 색은 뒷면까지 비친다
  const half = function (left, side) {
    const g = [K.box('#FFF8F0', side, 0, 0, 2, 0.05, 4)];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) if (left[r * 2 + c]) g.push(K.box(FILL, side * (c ? 0.5 : 1.5), 0, r - 1.5, 1, 0.056, 1));
    for (let r = 0; r <= 4; r++) g.push(K.box(INK, side, 0, r - 2, 2.04, 0.066, 0.045));
    [0, 1, 2].forEach(function (c) { g.push(K.box(INK, side * c, 0, 0, 0.045, 0.066, 4.04)); });
    return K.mesh(g);
  };
  const api = {
    show: function (left) {
      K.clear(b.paper); b.s.tweens.length = 0; b.paper.add(half(left, -1)); b.flap = new T.Group(); b.flap.position.y = 0.04; b.flap.add(half(left, 1)); b.flap.rotation.z = SHUT; b.paper.add(b.flap); b.ghost.visible = true;
    },
    open: function () {
      b.s.tween(1, function (k) { b.flap.rotation.z = SHUT * (1 - K.ease(k)); b.flap.position.y = 0.04 * (1 - k); }, function () { b.ghost.visible = false; b.s.puff(14, 1, 0.1, 0, { up: 1.4, spread: 4, color: ['#FFFFFF', '#D9CCFF'] }); }, 0.15);
    },
  };
  await K.start({
    single: '#flagDisplay', art: '#introFlagRow', quiz: true, sky: '#DDEBD0', ground: '#A9B890', api: api, demoPad: 30,
    make: function (s) {
      s.root.add(K.mesh(K.box('#C9A273', 0, -0.2, 0, 60, 0.2, 40), K.flat));
      // 펼치면 놓일 자리 (점선)
      const d = []; for (let i = 0; i < 8; i++) { d.push(K.box('#FFFFFF', 2, -0.08, i * 0.5 - 1.75, 0.05, 0.02, 0.28)); if (i < 4) d.push(K.box('#FFFFFF', i * 0.5 + 0.28, -0.08, -2, 0.28, 0.02, 0.05), K.box('#FFFFFF', i * 0.5 + 0.28, -0.08, 2, 0.28, 0.02, 0.05)); }
      b = { s: s, paper: new T.Group(), ghost: K.mesh(d, K.flat) }; s.root.add(b.paper, b.ghost); s.fit([-2.2, 0, -2.1], [2.2, 0.9, 2.1], 66);
    },
    tick: function () {},
    demo: function () { api.show([1, 0, 0, 1, 1, 1, 0, 0]); b.flap.rotation.z = Math.PI * 0.3; },
    reset: function () { K.clear(b.paper); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
