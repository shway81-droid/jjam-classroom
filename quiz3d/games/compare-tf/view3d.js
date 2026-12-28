/* games/compare-tf/view3d.js — 양팔저울을 3D로 그림 (규칙은 game.js · shared/pick-quiz.js)
   블록을 올리고 저울이 기우는 것은 답이 열린 뒤에만 보여 줌. 그 전에는 빈 저울이 수평으로 멈춰 있다 */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), F = await import('../../shared/friends3d.js'), T = K.T;
  const [pals, p] = await Promise.all([F.friends(FRIENDS), K.props()]);
  const ARM = 3.1, TOP = 5.1, DROP = 3.3, U = 0.25, BLUE = '#1E88E5', SKY = '#64B5F6', ORANGE = '#F4731F';
  const geos = {}, bar = function (n, color) {   // 낱개(1) 또는 십 막대(10). 막대도 한 칸씩 금이 보임
    return geos[n + color] = geos[n + color] || K.merge(Array.from({ length: n }, function (_, i) { return K.box(color, 0, (i + 0.5) * U, 0, U * 0.92, U * 0.92, U * 0.92); }));
  };
  let b = null;

  // 접시 하나: 줄 · 접시 · 식 이름표 · 블록
  function pan(side) {
    const g = new T.Group(), load = new T.Group(), tag = new T.Group();
    const line = function (x, z) { const c = new T.CylinderGeometry(0.03, 0.03, Math.hypot(DROP, x, z), 6), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-x, DROP, -z).normalize()); return K.tint(c.applyQuaternion(q).translate(x / 2, -DROP / 2, z / 2), '#8A6A3A'); };
    g.add(K.mesh([line(-1.5, 0.5), line(1.5, 0.5), line(-1.5, -0.5), line(1.5, -0.5), K.rbox('#E0AE45', 0, -DROP - 0.08, 0, 3.3, 0.16, 1.5, 0.07), K.rbox('#C08A28', 0, -DROP - 0.2, 0, 2.6, 0.12, 1.1, 0.05)]));
    load.position.y = -DROP; tag.position.set(0, -DROP - 0.52, 0.75); g.add(load, tag); g.position.x = side * ARM;
    return { g: g, load: load, tag: tag, side: side };
  }
  // 한쪽에 올릴 블록. 십은 열 칸 막대로 세우고 낱개는 그 옆에 쌓음. 빼기는 먼저 다 올린 뒤 끝에서부터 덜어 냄
  function blocks(parts, colors) {
    const cells = []; let x = 0;
    parts.forEach(function (n, k) {
      if (n < 0) { cells.slice(n).forEach(function (q) { q.out = true; }); return; }
      for (let i = 0; i < n; i++) cells.push({ x: x + Math.floor(i / 10) * 1.12, y: i % 10, color: colors[k] });
      x += Math.ceil(n / 10) * 1.12 + 0.6;
    });
    const w = Math.max.apply(null, cells.map(function (q) { return q.x; })), list = [];
    cells.forEach(function (q, i) {
      const ten = cells.slice(i - q.y, i - q.y + 10), whole = ten.length === 10 && ten.every(function (t) { return t.x === q.x && !t.out; });
      if (!whole || q.y === 0) list.push({ n: whole ? 10 : 1, x: (q.x - w / 2) * U, y: q.y * U, color: q.color, out: q.out });
    });
    return list;
  }
  function pile(target, list) {
    list.forEach(function (q, i) {
      const m = K.mesh(bar(q.n, q.color)); m.position.set(q.x, q.y, 0); m.visible = false; target.load.add(m);
      b.s.tween(0.25, function (k) { m.visible = true; m.position.y = q.y + (1 - k) * (1 - k) * 2.4; }, null, i / list.length * 0.5);
      if (q.out) b.s.tween(0.45, function (k) { m.position.y = q.y + k * 1.6; m.scale.setScalar(Math.max(0.001, 1 - k)); }, null, 0.85);
    });
  }
  function badge(text, bg, color) { K.clear(b.mark); b.mark.add(K.label(text, { w: 1.25, h: 1.25, r: 0.62, px: 0.95, bg: bg, color: color })); }
  function wipe() { b.pans.forEach(function (q) { q.load.clear(); K.clear(q.tag); }); }
  function tilt(a) {
    b.angle = a; b.beam.rotation.z = a;
    b.pans.forEach(function (q) { q.g.position.set(q.side * ARM * Math.cos(a), TOP + q.side * ARM * Math.sin(a), 0); });
  }

  const api = {
    begin: function (people) { pals.forEach(function (f, i) { f.g.visible = i < people.length; f.play('Idle'); }); b.count = people.length; b.wide = null; },
    show: function (q) {
      const s = q.sides; b.s.tweens = []; tilt(0); wipe();   // 느린 기기에서 앞 문제의 움직임이 남아 다음 문제에 엉뚱한 힌트를 주지 않게 바로 수평으로
      badge('?', '#FFFFFF', '#1C2333');
      [s.leftText, s.rightText].forEach(function (t, i) { b.pans[i].tag.add(K.label(t, { w: 1.9, h: 0.62, r: 0.2, bg: i ? ORANGE : BLUE, color: '#FFFFFF' })); });
      pals.forEach(function (f) { f.play('Idle'); });
    },
    reveal: function (q, people) {
      const s = q.sides, d = s.L - s.R, late = s.left[1] < 0 ? 1.15 : 0.7;
      pile(b.pans[0], blocks(s.left, [BLUE, SKY])); pile(b.pans[1], blocks(s.right, [ORANGE]));
      // 무거운 쪽으로 기움. 차이가 1이어도 눈에 띄게, 커도 접시가 땅에 닿지 않게
      const a = d ? Math.sign(d) * (0.12 + Math.min(0.13, Math.abs(d) * 0.012)) : 0;
      b.s.tween(1.1, function (k) { tilt(d ? a * (1 - Math.exp(-5 * k) * Math.cos(k * 11)) : Math.sin(k * 12) * 0.035 * (1 - k)); }, function () { tilt(a); }, late);
      b.s.tween(0.01, function () {}, function () {
        badge(s.sign, d ? '#FFF59D' : '#B9F6CA', '#1C2333');
        people.forEach(function (r) { pals[r.i].play(r.ok ? 'Cheer' : 'Hit_A'); });
        if (people.some(function (r) { return r.ok; })) b.s.confetti(0, TOP + 0.9, 0.6);
      }, late + 0.45);
    },
  };
  // 넓은 칠판에서는 저울 양옆에, 좁은 화면에서는 저울 앞에 섬
  function stand(s) {
    const wide = s.wide > 1.75, n = b.count, key = wide + '/' + n; if (b.wide === key) return; b.wide = key;
    const at = wide ? (n === 1 ? [-6.2] : n === 2 ? [-6.2, 6.2] : n === 3 ? [-7.4, -5.9, 6.2] : [-7.4, -5.9, 5.9, 7.4]) : Array.from({ length: n }, function (_, i) { return (i - (n - 1) / 2) * (n > 3 ? 2.3 : 2.8); });
    at.forEach(function (x, i) { pals[i].g.position.set(x, 0, wide ? 0.6 : 2.6); pals[i].g.rotation.y = wide ? -Math.sign(x) * 0.35 : 0; });
    const w = wide ? (n < 2 ? 7 : n < 3 ? 7 : 8.2) : 5; s.fit([-w, 0, -0.8], [w, TOP + 1, wide ? 1 : 3], 9);
  }
  await K.start({
    single: '#stage', art: '#introIllust', sky: '#BFE6FA', ground: '#9CCB7C', api: api, demoSteps: 200, demoPad: 14,
    make: function (s) {
      const beam = K.mesh([K.rbox('#8A5A33', 0, 0, 0, ARM * 2 + 0.3, 0.26, 0.3, 0.1), K.ball('#E0AE45', -ARM, 0, 0, 0.2), K.ball('#E0AE45', ARM, 0, 0, 0.2)]), mark = new T.Group(); beam.position.y = TOP; mark.position.set(0, TOP, 0.5);
      b = { s: s, beam: beam, mark: mark, pans: [pan(-1), pan(1)], angle: 0, count: 4, wide: null };
      s.root.add(K.mesh([K.cyl('#A5D67F', 0, -0.25, 0, 60, 60, 0.5, 40)], K.flat), K.mesh([K.cyl('#E9D3A2', 0, 0.02, 0.4, 9, 9, 0.04, 48)], K.flat),
        K.mesh([K.cyl('#8A5A33', 0, TOP / 2, 0, 0.17, 0.3, TOP, 16), K.cyl('#6D4526', 0, 0.2, 0, 1.0, 1.3, 0.4, 28), K.cyl('#E0AE45', 0, 0.45, 0, 0.5, 0.6, 0.14, 24)]), beam, mark, b.pans[0].g, b.pans[1].g);
      const list = []; for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 2.7; list.push([['trees_A_medium', 'tree_single_A', 'trees_B_medium', 'tree_single_B'][i % 4], x, 0, -13 - (i * 7 % 5) * 1.6, 5 + i % 3]); }
      [-1, 1].forEach(function (d) { list.push(['building_windmill_blue', d * 17, 0, -11, 5], ['building_home_A_red', d * 11, 0, -10.5, 4.6], ['hills_A_trees', d * 27, 0, -20, 9]); });
      s.root.add(K.plant(p, list)); pals.forEach(function (f) { f.g.scale.setScalar(1.05); s.root.add(f.g); });
      tilt(0); badge('?', '#FFFFFF', '#1C2333');
    },
    tick: function (s, dt) { stand(s); pals.forEach(function (f) { f.step(dt); }); },
    demo: function (s) { s.wide = 16 / 9; stand(s); const q = { sides: eoSides('12 + 5 = 13') }; api.show(q); api.reveal(q, [0, 1, 2, 3].map(function (i) { return { i: i, ok: i % 3 === 0 }; })); },
    reset: function (s) { s.tweens = []; wipe(); tilt(0); badge('?', '#FFFFFF', '#1C2333'); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
