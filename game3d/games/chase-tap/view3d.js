/* games/chase-tap/view3d.js — 점프하는 표적을 두더지로 그림
   누르기와 점수는 game.js 의 (보이지 않는) 원래 표적이 맡고, 여기서는 표적을 두더지 자리로 옮겨 줌 */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, GAP = 1.75, DEEP = 1.5;
  const mole = K.merge([K.ball('#8D5A3B', 0, 0.5, 0, 0.55, 0.72, 0.5), K.ball('#D9A87C', 0, 0.38, 0.2, 0.38, 0.46, 0.36), K.ball('#F2C9A5', 0, 0.72, 0.4, 0.26, 0.17, 0.18), K.ball('#EF6C7A', 0, 0.8, 0.57, 0.1, 0.08, 0.08),
    K.ball('#2B2118', -0.18, 0.94, 0.4, 0.06, 0.09, 0.05), K.ball('#2B2118', 0.18, 0.94, 0.4, 0.06, 0.09, 0.05), K.ball('#FFFFFF', -0.165, 0.97, 0.445, 0.02), K.ball('#FFFFFF', 0.195, 0.97, 0.445, 0.02),
    K.ball('#8D5A3B', -0.34, 1.12, 0, 0.13), K.ball('#8D5A3B', 0.34, 1.12, 0, 0.13), K.ball('#F2A07B', -0.46, 0.42, 0.34, 0.14, 0.1, 0.14), K.ball('#F2A07B', 0.46, 0.42, 0.34, 0.14, 0.1, 0.14), K.box('#FFFFFF', 0, 0.58, 0.55, 0.13, 0.12, 0.03)]);
  const SHAPES = [[1, 5], [2, 5], [3, 5], [3, 4], [3, 3], [4, 3], [5, 3], [5, 2]];
  // 칸 모양에 맞춰 굴 개수를 정함
  function layout(b) {
    if (b.wide && Math.abs(b.wide - b.s.wide) < 0.05) return; b.wide = b.s.wide; let best = SHAPES[0], far = 9;
    SHAPES.forEach(function (q) { const d = Math.abs(Math.log(q[0] * GAP / (q[1] * GAP * 0.72 + 0.6) / b.wide)); if (d < far) { far = d; best = q; } });
    const c = best[0], r = best[1], list = []; b.holes = [];
    for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) { const q = [(x - (c - 1) / 2) * GAP, (y - (r - 1) / 2) * GAP]; b.holes.push(q); list.push(K.torus('#9A6B43', q[0], 0.02, q[1], 0.68, 0.11), K.cyl('#3E2A1C', q[0], 0.012, q[1], 0.66, 0.66, 0.02, 28)); }
    b.hole %= b.holes.length; b.moles.forEach(function (m, i) { const q = b.holes[i === b.on ? b.hole : (b.hole + 1) % b.holes.length]; m.g.position.x = q[0]; m.g.position.z = q[1]; });   // 칸 크기가 바뀌면 새 굴 자리로
    K.clear(b.land); b.land.add(K.mesh(list)); const w = c * GAP / 2, d = r * GAP / 2; b.s.fit([-w, 0, -d + 0.1], [w, 0.9, d - 0.15], 46);
  }
  const api = {
    jump: function (i, el) {
      const b = game3Dslots[i].b; layout(b); b.el = el; b.moles[b.on].goal = 0; let h = b.hole;
      while (h === b.hole) h = Math.floor(Math.random() * b.holes.length);
      b.hole = h; b.on = 1 - b.on; const m = b.moles[b.on], q = b.holes[h]; m.g.position.set(q[0], -DEEP, q[1]); m.up = 0; m.goal = 1; m.hit = 0;
    },
    hit: function (i) { const b = game3Dslots[i].b, m = b.moles[b.on], p = m.g.position; m.hit = 1; b.s.puff(20, p.x, 1.2, p.z + 0.3, { color: ['#FFCA28', '#FFFFFF', '#FF8A65'], up: 4, spread: 5, life: 0.6 }); },
  };
  function tick(s, dt, t) {
    const b = s.b; layout(b); if (b.el && !b.el.isConnected) { b.el = null; b.moles.forEach(function (m) { m.goal = 0; }); }
    b.moles.forEach(function (m, i) {
      m.up += (m.goal - m.up) * Math.min(1, dt * (m.goal ? 20 : 15)); m.hit = Math.max(0, m.hit - dt * 4);
      m.g.position.y = -DEEP + m.up * DEEP + (m.goal ? Math.sin(t * 7 + i) * 0.03 : 0); m.g.scale.set(1 + m.hit * 0.25, 1 - m.hit * 0.35, 1 + m.hit * 0.25); m.g.rotation.y = Math.sin(t * 3 + i * 2) * 0.22; m.g.visible = m.up > 0.02;
    });
    if (b.el) {   // 누르는 자리를 두더지에 맞춤
      const q = b.holes[b.hole], f = b.el.parentElement.getBoundingClientRect(), p = s.toScreen(q[0], 0.6, q[1]), e = s.toScreen(q[0] + 0.72, 0.6, q[1]), r = Math.max(28, e.x - p.x), st = b.el.style;
      st.width = st.height = r * 2 + 'px'; st.left = p.x - f.left - r + 'px'; st.top = p.y - f.top - r + 'px';
    }
  }
  await K.start({
    max: 4, zone: '.game-zones .player-zone', sky: '#9BD67F', ground: '#6E9E58', api: api, tick: tick, demoSteps: 40,
    texts: { '.intro-desc': '굴에서 튀어나오는 두더지를 잡아요!', '.intro-sub': '30초 동안 가장 많이 잡은 플레이어가 승리!' },
    make: function (s) {
      const ground = K.mesh(K.box('#9BD67F', 0, -0.05, 0, 60, 0.1, 60), K.flat); s.b = { s: s, land: new T.Group(), hole: 0, on: 0, moles: [0, 1].map(function () { const g = K.mesh(mole); s.root.add(g); return { g: g, up: 0, goal: 0, hit: 0 }; }) };
      s.root.add(ground, s.b.land);
    },
    demo: function (s) { s.wide = 2.3; const b = s.b; layout(b); [6, 13].forEach(function (h, i) { const m = b.moles[i], q = b.holes[h % b.holes.length]; m.g.position.set(q[0], 0, q[1]); m.goal = 1; }); },
    reset: function (s) { s.b.wide = 0; s.b.moles.forEach(function (m) { m.goal = m.up = 0; }); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
