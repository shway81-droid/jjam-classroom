/* games/memory-match/view3d.js — 카드 뒤집기를 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, DX = 1.2, DZ = 1.38, GRIDS = [[8, 2], [4, 4], [2, 8]];
  const card = K.merge([K.rbox('#FFFFFF', 0, 0, 0, 1.04, 0.1, 1.22, 0.045), K.rbox('#5C6BC0', 0, -0.02, 0, 0.9, 0.1, 1.08, 0.04),
    K.star('#FFD54F', 0.27, 0.03).rotateX(Math.PI / 2).translate(0, -0.075, 0), K.ball('#9FA8DA', -0.32, -0.07, -0.41, 0.06, 0.02), K.ball('#9FA8DA', 0.32, -0.07, 0.41, 0.06, 0.02), K.ball('#9FA8DA', 0.32, -0.07, -0.41, 0.06, 0.02), K.ball('#9FA8DA', -0.32, -0.07, 0.41, 0.06, 0.02)]);
  let b = null;
  function place(now) {
    const w = b.s.wide; if (!b.cards.length || (!now && Math.abs(w - b.wide) < 0.02)) return; b.wide = w;
    const g = GRIDS.slice().sort(function (p, q) { const f = function (n) { return Math.min(w / (n[0] * DX), 1 / (n[1] * DZ * 0.93)); }; return f(q) - f(p); })[0];
    b.cards.forEach(function (c, i) { c.x = (i % g[0] - (g[0] - 1) / 2) * DX; c.z = (Math.floor(i / g[0]) - (g[1] - 1) / 2) * DZ; });
    b.s.fit([-g[0] * DX / 2, 0, -g[1] * DZ / 2], [g[0] * DX / 2, 0.15, g[1] * DZ / 2], 66);
  }
  const api = {
    deal: function (list) {
      K.clear(b.board, false); b.cards = list.map(function (d, i) {
        const g = new T.Group(), pic = K.emoji(d.emoji, 0.86), body = K.mesh(card.clone()); pic.rotation.x = -Math.PI / 2; pic.position.y = 0.062; g.add(body, pic); b.board.add(g);
        return { d: d, g: g, a: Math.PI, lift: 0, in: -i * 0.045, up: 0, color: null };
      }); place(true);
    },
    match: function (i, j, color) {
      [i, j].forEach(function (n) { const c = b.cards[n]; c.color = color; b.s.puff(14, c.x, 0.7, c.z, { color: [color, '#FFD54F', '#FFFFFF'], up: 4, spread: 4, life: 0.8 }); });
    },
    miss: function (i, j) { [i, j].forEach(function (n) { b.cards[n].shake = 1; }); },
  };
  function tick(s, dt, t) {
    place(false);
    b.cards.forEach(function (c, i) {
      const open = c.d.el ? c.d.el.classList.contains('flipped') || c.d.matched : c.open; c.in = Math.min(1, c.in + dt * 3.4); const e = K.ease(K.clamp(c.in, 0, 1));
      const goal = open ? 0 : Math.PI, k = Math.min(1, dt * 14); c.a += (goal - c.a) * k; c.shake = Math.max(0, (c.shake || 0) - dt * 2.4);
      if (c.color) c.up = Math.min(1, c.up + dt * 1.7);   // 짝을 찾으면 솟았다가 작아져서 내려앉음
      const hop = c.color ? Math.sin(Math.min(1, c.up) * Math.PI) * 1.1 : 0, size = c.color ? 1 - 0.22 * c.up : 1;
      c.g.position.set(c.x * e, 0.05 + Math.sin(c.a) * 0.75 + hop + (1 - e) * 2, c.z * e + (1 - e) * 4); c.g.rotation.z = c.a + Math.sin(c.shake * 26) * 0.16 * c.shake; c.g.rotation.y = c.color ? Math.sin(c.up * Math.PI) * 0.5 : 0; c.g.scale.setScalar(size * (c.in > 0 ? 1 : 0.001));
      if (c.color && !c.ring) { c.ring = K.mesh(K.rbox(c.color, 0, -0.06, 0, 1.2, 0.08, 1.38, 0.03)); c.g.add(c.ring); }
    });
  }
  await K.start({
    single: '.board-wrapper', sky: '#8FD0A8', ground: '#7DA58C', api: api, tick: tick, demoSteps: 120, demoPad: 30,
    make: function (s) { b = { s: s, board: new T.Group(), cards: [], wide: 1 }; s.root.add(K.mesh(K.box('#6DBE8C', 0, -0.1, 0, 60, 0.1, 60), K.flat), b.board); },
    demo: function (s) { s.wide = 1; api.deal(['🐶', '🍎', '🐱', '⭐', '🐱', '🚗', '🐶', '🍎', '🐰', '⚽', '⭐', '🐰', '🚗', '🌸', '🌸', '⚽'].map(function (e) { return { emoji: e }; })); s.wide = 3; place(true); b.cards.forEach(function (c, i) { c.open = [0, 6, 3, 9].includes(i); }); },
    reset: function () { K.clear(b.board); b.cards = []; },
    tap: function (s, x, y) { const q = s.hit(x, y, 'y', 0.08); const i = b.cards.findIndex(function (c) { return Math.abs(c.x - q.x) < DX / 2 && Math.abs(c.z - q.z) < DZ / 2; }); if (i >= 0) window.game3DInput.card(i); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
