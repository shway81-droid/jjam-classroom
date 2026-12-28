/* games/times-quiz/view3d.js — 사람마다 벽돌 성을 3D로 쌓음 (규칙은 game.js · shared/pick-quiz.js)
   벽돌은 답이 열린 뒤, 맞힌 사람의 성에만 올라감. x × y → 한 층에 x개씩 y층 */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), F = await import('../../shared/friends3d.js'), T = K.T;
  const [pals, p] = await Promise.all([F.friends(FRIENDS), K.props()]);
  const W = 3.4, H = 0.44, D = 1.7, BASE = 0.7, LEDGE = 0.1;
  const DAY = [[0, '#BFE6FA'], [14, '#8CCBF2'], [28, '#F7B98B'], [42, '#4B5A9B'], [56, '#25305F']].map(function (a) { return [a[0], new T.Color(a[1])]; });
  const rows = {}, B = [];
  // 벽돌 한 층: 폭은 늘 같고, 한 층에 놓인 벽돌 수가 x
  function row(x, color) {
    const k = x + color; if (rows[k]) return rows[k];
    const w = W / x, list = [K.box('#F3E3C3', 0, 0, 0, W - 0.08, H - 0.02, D - 0.1)];
    for (let i = 0; i < x; i++) list.push(K.rbox(i % 2 ? color : '#' + new T.Color(color).offsetHSL(0, 0, 0.05).getHexString(), (i + 0.5) * w - W / 2, 0, 0, w - 0.07, H - 0.06, D, 0.05));
    return rows[k] = K.merge(list);
  }
  const ledge = K.merge([K.box('#FFF3D6', 0, 0, 0, W + 0.3, LEDGE, D + 0.25)]);
  function reset(o) { K.clear(o.tower, true); K.clear(o.tags); o.top = o.goal = BASE; o.floors = 0; o.cam = 0; o.pal.play('Idle'); }

  // 성 위에 y층을 올림. sec: 다 올라가는 데 걸리는 시간
  function build(o, q, sec) {
    const y0 = o.goal, geo = row(q.x, q.color); o.goal += q.y * H + LEDGE; o.floors += q.y;
    for (let i = 0; i < q.y; i++) {
      const m = K.mesh(geo), y = y0 + (i + 0.5) * H; m.visible = false; o.tower.add(m);
      o.s.tween(0.24, function (k) { m.visible = true; m.position.y = y + (1 - K.ease(k)) * 1.7; }, function () { o.s.puff(5, 0, y + o.s.root.position.y, D / 2, { color: '#FFF3D6', up: 1, life: 0.35 }); }, i / q.y * sec);
    }
    o.s.tween(sec, function (k) { o.top = y0 + (o.goal - y0) * k; }, function () {
      const l = K.mesh(ledge); l.position.y = o.goal - LEDGE / 2; o.tower.add(l);
      const t = K.label(q.x + ' × ' + q.y, { w: 0.95, h: 0.46, r: 0.12, bg: '#FFFFFF', color: '#1C2333' }); t.position.set(W / 2 + 0.52, y0 + q.y * H / 2, D / 2 + 0.05)   /* 벽돌을 가리지 않게 옆에 */; o.tags.add(t);
      o.pal.play('Cheer'); o.s.confetti(0, o.goal + 1.2 + o.s.root.position.y, 0.5);
    }, 0.1);
    if (o.s.areaEl) o.s.say('+' + q.y + '층');
  }
  const api = {
    begin: function (people) { people.forEach(function (r) { reset(B[r.i]); }); },
    show: function () { B.forEach(function (o) { o.pal.play('Idle'); }); },
    reveal: function (q, people) { people.forEach(function (r) { const o = B[r.i]; if (r.ok) build(o, q, 0.5 + q.y * 0.12); else o.pal.play('Hit_A'); }); },
  };
  await K.start({
    max: 4, art: '#introIllust', sky: '#BFE6FA', ground: '#A9C58A', api: api, demoSteps: 230, demoPad: 10,
    make: function (s) {
      const o = { s: s, tower: new T.Group(), tags: new T.Group(), pal: pals[s.i], top: BASE, goal: BASE, floors: 0, cam: 0 }; B.push(o);
      const list = []; for (let i = 0; i < 18; i++) list.push([['tree_single_A', 'trees_A_medium', 'tree_single_B'][i % 3], (i - 8.5) * 2.3, 0, -9 - (i * 5 % 4) * 1.5, 4.6 + i % 3]);
      list.push(['building_home_A_red', -6.5, 0, -6.5, 4.4], ['building_windmill_blue', 6.6, 0, -7, 4.6], ['tree_single_A', -3.6, 0, -2.4, 3.6], ['rock_single_C', 3.2, 0, 0.6, 2.6]);
      const clouds = []; for (let i = 0; i < 14; i++) clouds.push([i % 2 ? 'cloud_big' : 'cloud_small', (i % 2 ? 1 : -1) * (4.5 + i * 3 % 5), 8 + i * 2.1, -9 - i % 3 * 2, 2.2]);
      const sky = K.plant(p, clouds); sky.material = new T.MeshLambertMaterial({ color: '#FFFFFF', emissive: '#90A4B5' });
      s.root.add(K.mesh([K.cyl('#A5D67F', 0, -0.25, 0, 60, 60, 0.5, 40)], K.flat), K.mesh([K.box('#B9BEC6', 0, BASE / 2, 0, W + 0.7, BASE, D + 0.7), K.box('#D5D9DF', 0, BASE - 0.06, 0, W + 0.9, 0.12, D + 0.9)]), K.plant(p, list), sky, o.tower, o.tags, o.pal.g);
      s.fit([-2.7, 0, -0.9], [2.7, 6.3, 1.2], 10);
    },
    tick: function (s, dt) {
      const o = B[s.i]; o.pal.step(dt); o.pal.g.position.y = o.top;
      const want = Math.max(0, o.top - 3.7); o.cam += (want - o.cam) * Math.min(1, dt * 5); s.root.position.y = -o.cam;   // 성이 높아지면 세상을 내려 꼭대기를 보여 줌
      const f = o.cam / H; let k = 0; while (k < DAY.length - 2 && f > DAY[k + 1][0]) k++;
      s.scene.background.copy(DAY[k][1]).lerp(DAY[k + 1][1], K.clamp((f - DAY[k][0]) / (DAY[k + 1][0] - DAY[k][0]), 0, 1));
    },
    demo: function (s) { const o = B[s.i]; build(o, { x: 6, y: 4, color: TQ_COLORS[1] }, 0.5); build(o, { x: 4, y: 5, color: TQ_COLORS[0] }, 1); },
    reset: function (s) { s.tweens = []; reset(B[s.i]); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
