/* games/ten-blocks/view3d.js — 십 묶음과 낱개를 수 모형처럼 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, GAP = 1.5;
  const cube = function (c, y) { return K.rbox(c, 0, y, 0, 0.97, 0.94, 0.97, 0.07); };
  const rod = K.merge(Array.from({ length: 10 }, function (_, i) { return cube(i % 2 ? '#29A3EE' : '#42B6F8', i + 0.5); })), one = cube('#FFB300', 0.5);
  let b = null;
  const api = {
    show: function (tens, ones) {
      K.clear(b.board, true); const cols = Math.ceil(ones / 5), w = tens * GAP + (ones ? 0.9 + cols * GAP : 0); let x = -w / 2 + GAP / 2; b.n = [tens, ones]; b.rods = []; b.ones = [];
      const drop = function (m, wait) { m.visible = false; b.s.tween(0.26, function (k) { m.visible = true; m.position.y = m.y + (1 - k * k) * 5; }, function () { b.s.puff(3, m.position.x, m.y + 0.1, 0.7, { up: 0.8, spread: 2, color: '#FFFFFF' }); }, wait); };
      for (let i = 0; i < tens; i++) { const m = K.mesh(rod); m.position.set(x, 0, 0); m.y = 0; b.board.add(m); b.rods.push(m); drop(m, i * 0.03); x += GAP; }
      x += 0.9;   // 낱개는 다섯 개씩 한 줄
      for (let i = 0; i < ones; i++) { const m = K.mesh(one); m.y = i % 5 * 1.12; m.position.set(x + Math.floor(i / 5) * GAP, m.y, 0); b.board.add(m); b.ones.push(m); drop(m, 0.06 + i * 0.02); }
      const half = Math.max(w / 2, 5) + 0.2; b.s.fit([-half, -1.9, -0.5], [half, 10.2, 0.7], 14);
    },
    done: function () {
      b.s.say(b.n[0] + '묶음 ' + b.n[1] + '개 = ' + (b.n[0] * 10 + b.n[1]));
      b.rods.concat(b.ones).forEach(function (m, i) { b.s.tween(0.34, function (k) { m.position.y = m.y + Math.sin(k * Math.PI) * 0.7; }, null, i * 0.06); });
    },
  };
  await K.start({
    single: '#problemExpr', quiz: true, art: '#introIllust', sky: '#E3F3D6', ground: '#A9BF97', api: api, demoSteps: 60, demoPad: 20,
    make: function (s) { b = { s: s, board: new T.Group() }; s.root.add(K.mesh([K.rbox('#C98A55', 0, -0.32, 0, 24, 0.5, 4, 0.1)]), b.board); },
    tick: function () {},
    demo: function () { api.show(3, 7); },
    reset: function () { K.clear(b.board, true); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
