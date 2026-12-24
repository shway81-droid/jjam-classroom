/* games/num-path/view3d.js — 숫자 길을 연못 징검다리로 그림 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, p = await K.props();
  // 1~25 를 한 장에 그려 두고 돌마다 필요한 숫자만 잘라 씀
  await document.fonts.ready; const cv = document.createElement('canvas'); cv.width = cv.height = 640; const cx = cv.getContext('2d'); cx.font = '900 92px "Pretendard Variable", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#2B2118';
  for (let n = 0; n < 25; n++) cx.fillText(n + 1, n % 5 * 128 + 64, Math.floor(n / 5) * 128 + 70);
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const ink = new T.MeshBasicMaterial({ map: map, transparent: true, depthWrite: false });
  const face = Array.from({ length: 25 }, function (_, n) { const g = new T.PlaneGeometry(0.72, 0.72).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (n % 5 + u.getX(i)) / 5, 1 - (Math.floor(n / 5) + 1 - u.getY(i)) / 5); return g; });
  const stone = function (side, top) { return K.merge([K.cyl(side, 0, 0.02, 0, 0.41, 0.45, 0.2, 22), K.cyl(top, 0, 0.13, 0, 0.36, 0.41, 0.04, 22)]); }, given = stone('#90A0AA', '#DCE5EA'), mine = stone('#E08A2E', '#FFCC80');
  const pos = function (n, i) { return [i % n - (n - 1) / 2, Math.floor(i / n) - (n - 1) / 2]; };
  function build(b, n) {
    b.n = n; K.clear(b.land); const w = n / 2, list = [K.rbox('#C9A777', 0, -0.17, 0, n + 0.8, 0.2, n + 0.8, 0.08), K.rbox('#4FB6DB', 0, -0.13, 0, n + 0.3, 0.2, n + 0.3, 0.05)];
    for (let i = 0; i < n * n; i++) { const q = pos(n, i); list.push(K.tint(new T.CylinderGeometry(0.4, 0.4, 0.02, 24, 1, false, 0.3 + i, Math.PI * 2 - 0.5).translate(q[0], -0.015, q[1]), i % 3 ? '#7BC67E' : '#8AD08C')); }
    b.land.add(K.mesh(list), K.plant(p, [['tree_single_A', -w - 1.5, -0.2, -w + 0.2, 0.9], ['tree_single_B', w + 1.5, -0.2, -w + 0.4, 1], ['tree_single_B', -w - 1.6, -0.2, w - 0.6, 0.9], ['tree_single_A', w + 1.6, -0.2, w - 0.8, 0.9], ['tree_single_A', -w * 0.4, -0.2, -w - 1.5, 0.9], ['tree_single_B', w * 0.5, -0.2, -w - 1.6, 1]]));
    b.s.fit([-w - 0.35, -0.1, -w - 0.4], [w + 0.35, 0.2, w + 0.35], 68);
  }
  const put = function (b, i, v, clue, drop) {
    const g = new T.Group(), q = pos(b.n, i), f = new T.Mesh(face[v - 1], ink); f.position.set(0, 0.156, 0.06); g.add(K.mesh(clue ? given : mine), f); g.position.set(q[0], 0, q[1]); b.stones[i] = { g: g, v: v }; b.path.add(g);
    if (drop) { b.s.puff(9, q[0], 0.1, q[1], { up: 2.2, spread: 2, color: ['#B3E5FC', '#FFFFFF'], life: 0.5 }); b.s.tween(0.2, function (k) { g.position.y = (1 - k) * 1.1; g.scale.setScalar(0.6 + 0.4 * k); }); }
  };
  const api = {
    fresh: function () { game3Dslots.forEach(function (s) { s.b.n = 0; s.b.done = false; }); },
    // 판이 바뀔 때마다 부름: 새 돌은 놓고, 되돌린 돌은 가라앉히고, 친구는 이어진 데까지 건너감
    board: function (i, values, clue, n, next) {
      const b = game3Dslots[i].b, first = b.n !== n; if (first) { b.s.tweens = []; build(b, n); K.clear(b.path, true); b.stones = {}; b.walk = []; b.at = 0; }
      values.forEach(function (v, k) {
        const old = b.stones[k]; if (v && !old) put(b, k, v, clue[k], !first);
        if (!v && old) { delete b.stones[k]; b.s.tween(0.2, function (e) { old.g.position.y = -e * 0.5; old.g.scale.setScalar(1 - e * 0.5); }, function () { b.path.remove(old.g); }); }
      });
      const goal = Math.max(1, next - 1), from = b.walk.length ? b.walk[b.walk.length - 1].v : b.at; const cell = function (v) { return pos(n, values.indexOf(v)); };
      if (first) { const q = cell(1); b.at = 1; b.x = q[0]; b.z = q[1]; }
      if (first || goal > from) for (let v = (first ? 1 : from) + 1; v <= goal; v++) b.walk.push({ v: v, q: cell(v) });
      else if (goal < from) { b.walk = [{ v: goal, q: cell(goal) }]; }
      if (next > n * n) b.done = true;
    },
    no: function (i, k) { const b = game3Dslots[i].b, q = pos(b.n, k); b.shake = 0.4; b.s.puff(7, q[0], 0.05, q[1], { up: 1.8, spread: 1.4, color: ['#81D4FA', '#FFFFFF'], life: 0.4 }); },
  };
  function tick(s, dt, t) {
    const b = s.b; let y = 0; b.shake = Math.max(0, b.shake - dt);
    if (b.walk.length) {
      const w = b.walk[0]; if (!w.a) { w.a = [b.x, b.z]; w.t = 0; } w.t = Math.min(1, w.t + dt / 0.2); b.x = w.a[0] + (w.q[0] - w.a[0]) * w.t; b.z = w.a[1] + (w.q[1] - w.a[1]) * w.t; y = Math.sin(w.t * Math.PI) * 0.4;
      if (w.t === 1) { b.at = w.v; b.walk.shift(); }
    } else if (b.done && !b.party) { b.party = true; s.confetti(b.x, 1, b.z); }
    if (!b.done) b.party = false;
    b.kid.pose(t, 0, false, b.done && !b.walk.length); b.kid.g.position.set(b.x + Math.sin(t * 50) * 0.04 * (b.shake ? 1 : 0), 0.13 + y, b.z - 0.3);
  }
  await K.start({
    max: 4, sky: '#A9DB8E', ground: '#86A878', api: api, tick: tick, demoSteps: 60, demoPad: 16,
    texts: { '.intro-text': '1부터 차례로 징검다리를 놓아 연못을 건너요!', '.intro-subtext': '바로 옆 칸(위·아래·왼쪽·오른쪽)에만 놓을 수 있어요 · 적힌 숫자가 단서 · 3라운드' },
    make: function (s) { const b = s.b = { s: s, land: new T.Group(), path: new T.Group(), stones: {}, walk: [], n: 0, at: 0, x: 0, z: 0, shake: 0, kid: K.kid(K.PLAYER[s.i]) }; b.kid.g.scale.setScalar(0.5); s.root.add(K.mesh(K.box('#A9DB8E', 0, -0.32, 0, 60, 0.1, 60)), b.land, b.path, b.kid.g); },
    demo: function (s) { window.game3Dslots = [s]; const sol = [1, 2, 0, 0, 0, 3, 4, 0, 0, 0, 5, 0, 13, 0, 0, 16]; api.board(0, sol, sol.map(function (v) { return v === 1 || v === 4 || v > 9; }), 4, 6); s.fit([-3.7, 0, -1.75], [3.7, 0.3, 1.9], 50); },
    reset: function (s) { s.b.n = 0; },
    tap: function (s, x, y) { const n = s.b.n, q = s.hit(x, y, 'y', 0.05), c = Math.round(q.x + (n - 1) / 2), r = Math.round(q.z + (n - 1) / 2); if (n && r >= 0 && c >= 0 && r < n && c < n) handleCellTap(s.i, r * n + c); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
