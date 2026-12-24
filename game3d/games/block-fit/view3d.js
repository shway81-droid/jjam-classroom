/* games/block-fit/view3d.js — 조각 채우기를 나무 퍼즐처럼 3D로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, SMALL = 0.66;
  // 조각 하나: 칸마다 도톰한 나무 토막, 이웃한 칸 사이는 이어 붙임. 기준 칸(누르는 자리)에는 흰 점
  function pieceGeo(p) {
    const has = new Set(p.shape.map(function (s) { return s.dr + ',' + s.dc; })), list = [K.ball('#FFFFFF', 0, 0, 0.26, 0.13, 0.13, 0.05)];
    p.shape.forEach(function (s) {
      const x = s.dc, y = -s.dr; list.push(K.rbox(p.color, x, y, 0, 0.94, 0.94, 0.5, 0.08));
      if (has.has(s.dr + ',' + (s.dc + 1))) list.push(K.box(p.color, x + 0.5, y, 0, 0.3, 0.78, 0.44));
      if (has.has((s.dr + 1) + ',' + s.dc)) list.push(K.box(p.color, x, y - 0.5, 0, 0.78, 0.3, 0.44));
    });
    return K.merge(list);
  }
  function build(b, pieces, R, C) {
    if (b.land) b.land.geometry.dispose(); if (b.pieces) b.pieces.forEach(function (q) { q.m.geometry.dispose(); }); K.clear(b.board, true);
    const list = [K.rbox('#A96D3E', 0, 0, -0.42, C + 0.7, R + 0.7, 0.3, 0.1), K.rbox('#C98A55', 0, 0, -0.32, C + 0.5, R + 0.5, 0.2, 0.05)];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) list.push(K.rbox('#F3DDBB', c - (C - 1) / 2, (R - 1) / 2 - r, -0.24, 0.93, 0.93, 0.1, 0.03));
    b.land = K.mesh(list); b.board.add(b.land); b.R = R; b.C = C; b.src = pieces; b.wide = 0; b.joy = 0;
    b.pieces = pieces.map(function (p) { const m = K.mesh(pieceGeo(p)); b.board.add(m); return { p: p, m: m, new: true }; });
  }
  // 남은 조각을 판 옆(넓은 칸) 또는 아래(좁은 칸)에 늘어놓음
  function layout(b) {
    if (!b.pieces || Math.abs(b.wide - b.s.wide) < 0.03) return; b.wide = b.s.wide; const gap = 0.45;
    const flow = function (max) {
      const spots = []; let x = 0, y = 0, high = 0, wide = 0;
      b.pieces.forEach(function (q) { const w = q.p.bboxW * SMALL, h = q.p.bboxH * SMALL; if (x && x + w > max) { x = 0; y += high + gap; high = 0; } spots.push([x, y, w, h]); x += w + gap; wide = Math.max(wide, x - gap); high = Math.max(high, h); });
      return { spots: spots, w: wide, h: y + high };
    };
    let best = null;
    [0, 1].forEach(function (side) { for (let max = 2; max < 12; max += 0.5) { const f = flow(max), W = side ? b.C + 1 + f.w + 1 : Math.max(b.C + 0.8, f.w), H = side ? Math.max(b.R + 0.8, f.h) : b.R + 1 + f.h + 0.3, k = Math.min(b.wide / W, 1 / H); if (!best || k > best.k) best = { k: k, f: f, side: side, W: W, H: H }; } });
    const f = best.f, bx = best.side ? -best.W / 2 + b.C / 2 + 0.4 : 0, by = best.side ? 0 : best.H / 2 - b.R / 2 - 0.4, tx = best.side ? best.W / 2 - f.w - 0.35 : -f.w / 2, ty = best.side ? f.h / 2 : -best.H / 2 + f.h;
    b.bx = bx; b.by = by; b.land.position.set(bx, by, 0);
    b.pieces.forEach(function (q, i) { const s = f.spots[i]; q.box = [tx + s[0], ty - s[1], s[2], s[3]]; q.home = [tx + s[0] + (0.5 - q.p.bboxMinDc) * SMALL, ty - s[1] - 0.5 * SMALL]; });
    b.s.fit([-best.W / 2, -best.H / 2, 0], [best.W / 2, best.H / 2, 0.3], -9);
  }
  const cellAt = function (b, r, c) { return [b.bx + c - (b.C - 1) / 2, b.by + (b.R - 1) / 2 - r]; };
  const view = {
    sync: function (i) { const b = game3Dslots[i].b; if (b.src !== zonePieces[i]) build(b, zonePieces[i], rows, cols); },
    cheer: function (i) { const b = game3Dslots[i].b; b.joy = 0.001; b.s.confetti(b.bx, b.by, 1); },
  };
  function tick(s, dt, t) {
    const b = s.b; if (!b.pieces) return; layout(b); if (b.joy) b.joy += dt;
    b.pieces.forEach(function (q, n) {
      const grid = b.demo || zoneGrid[s.i]; let at = null;
      if (q.p.placed) for (let r = 0; r < b.R && !at; r++) { const c = grid[r].indexOf(q.p.id); if (c >= 0) at = [r, c]; }   // 첫 줄에서 처음 만나는 칸
      let goal, size, z;
      if (at) { const o = q.p.shape.filter(function (h) { return h.dr === 0; }).reduce(function (m, h) { return Math.min(m, h.dc); }, 0), e = cellAt(b, at[0], at[1] - o); goal = e; size = 1; z = 0; }
      else { const sel = !b.demo && zoneSel[s.i] === q.p.id; goal = q.home; size = sel ? 0.8 : SMALL; z = sel ? 1 + Math.sin(t * 6) * 0.06 : 0; }
      const m = q.m, k = q.new ? 1 : Math.min(1, dt * 15), far = Math.hypot(goal[0] - m.position.x, goal[1] - m.position.y); q.new = false;
      m.position.x += (goal[0] - m.position.x) * k; m.position.y += (goal[1] - m.position.y) * k; m.position.z += (z + Math.min(1.2, far * 0.5) - m.position.z) * k; m.scale.setScalar(m.scale.x + (size - m.scale.x) * k);
      if (at && !q.was) q.fly = true; if (at && q.fly && far < 0.06) { q.fly = false; s.puff(10, goal[0], goal[1], 0.4, { color: [q.p.color, '#FFFFFF'], up: 1.6, spread: 3, life: 0.4 }); } q.was = !!at;
      if (b.joy) m.position.z += Math.max(0, Math.sin(b.joy * 9 - n * 0.6)) * 0.25 * Math.max(0, 1 - b.joy / 2);
    });
  }
  await K.start({
    max: 4, sky: '#D9F0EC', api: view, tick: tick, demoSteps: 40, demoPad: 20,
    make: function (s) { s.b = { s: s, board: new T.Group() }; s.root.add(s.b.board); },
    demo: function (s) {
      const mk = function (id, color, shape, placed) { const d = shape.map(function (q) { return q[1]; }), m = Math.min.apply(null, d); return { id: id, color: color, placed: placed, shape: shape.map(function (q) { return { dr: q[0], dc: q[1] }; }), bboxMinDc: m, bboxW: Math.max.apply(null, d) - m + 1, bboxH: Math.max.apply(null, shape.map(function (q) { return q[0]; })) + 1 }; };
      s.wide = 1.85; s.b.demo = [[0, 0, 0, 1], [0, null, null, 1], [null, null, 2, 1], [null, 2, 2, 1]];
      build(s.b, [mk(0, '#EF5350', [[0, 0], [0, 1], [0, 2], [1, 0]], true), mk(1, '#42A5F5', [[0, 0], [1, 0], [2, 0], [3, 0]], true), mk(2, '#66BB6A', [[0, 0], [1, -1], [1, 0]], true), mk(3, '#FFA726', [[0, 0], [0, 1], [1, -1], [1, 0], [2, -1]], false)], 4, 4); layout(s.b);
    },
    reset: function (s) { s.b.demo = null; s.b.src = null; },
    tap: function (s, x, y) {
      const b = s.b; if (!b.pieces) return; const q = s.hit(x, y, 'z', 0.1), c = Math.round(q.x - b.bx + (b.C - 1) / 2), r = Math.round((b.R - 1) / 2 - (q.y - b.by));
      if (r >= 0 && c >= 0 && r < b.R && c < b.C) { handleCellTap(s.i, r, c); return; }
      let best = null, far = 0.45;   // 가장 가까운 남은 조각
      b.pieces.forEach(function (g) { if (g.p.placed) return; const o = g.box, d = Math.hypot(Math.max(o[0] - q.x, 0, q.x - o[0] - o[2]), Math.max(q.y - o[1], 0, o[1] - o[3] - q.y)); if (d < far) { far = d; best = g; } });
      if (best) handlePieceTap(s.i, best.p.id);
    },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
