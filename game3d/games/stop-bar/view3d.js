/* games/stop-bar/view3d.js — 타이밍 스톱을 활쏘기로 그림 (판정과 점수는 game.js)
   움직이는 막대 위치(0~1)가 과녁의 가로 자리이고, 쏘는 순간 과녁이 멈춤 */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, p = await K.props(), W = 6, Z = -4, Y = 1.3;
  const face = function (c, r, z) { return K.cyl(c, 0, 0, 0, r, r, 0.12, 44).rotateX(Math.PI / 2).translate(0, 0, z); };
  // 점수 칸 크기는 game.js 의 비율과 같음: 가운데 GOLD_RATIO, 노란 칸 YELLOW_RATIO
  const board = K.merge([face('#8A5A33', W * 0.18, -0.06), face('#FFFFFF', W * 0.17, 0), face('#4FC3F7', W * 0.148, 0.02), face('#FFE57F', W * YELLOW_RATIO / 2, 0.04), face('#F4511E', W * GOLD_RATIO / 2, 0.06), face('#FFCA28', W * GOLD_RATIO / 2 - 0.09, 0.08),
    K.cyl('#8A5A33', 0, -1.9, -0.1, 0.1, 0.1, 1.9, 12), K.rbox('#6D4527', 0, -2.75, -0.1, 1.1, 0.24, 0.6, 0.06)]);
  const arrow = K.merge([K.cyl('#8D6E63', 0, 0, 0, 0.045, 0.045, 1.5, 10), K.cone('#455A64', 0, 0.86, 0, 0.11, 0.26, 12), K.box('#E53935', 0, -0.62, 0, 0.3, 0.3, 0.03), K.box('#FFFFFF', 0, -0.62, 0, 0.03, 0.3, 0.3)]).rotateX(-Math.PI / 2);   // 앞(-z)을 향함
  const bowGeo = K.merge([K.tint(new T.TorusGeometry(1, 0.075, 10, 30, Math.PI * 0.8).rotateZ(Math.PI * 0.1), '#A4682F'), K.rbox('#FFCA28', 0, 1, 0, 0.42, 0.2, 0.2, 0.05), K.cyl('#FFFFFF', 0, 0.31, 0, 0.018, 0.018, 1.9, 6).rotateZ(0)]);
  const at = function (pos) { return (pos - 0.5) * W; };
  const api = {
    round: function () { game3Dslots.forEach(function (s) { const b = s.b; b.shot = null; b.arrow.visible = true; if (b.arrow.parent !== s.root) s.root.add(b.arrow); b.x = 0; b.target.rotation.z = 0; }); },
    shoot: function (i, pos, tier, text) {
      const s = game3Dslots[i], b = s.b, x = at(pos), hit = Math.abs(x) < W * 0.17; b.shot = pos; b.target.position.x = x;
      if (tier === 'timeout') { s.say(text); return; }
      const z1 = hit ? Z + 0.75 : Z - 7;
      s.tween(0.17, function (k) { b.arrow.position.set(0, -0.75 + (Y + 0.75) * Math.sin(k * Math.PI / 2), 2.2 + (z1 - 2.2) * k); b.arrow.rotation.x = 0.85 * (1 - k); }, function () {
        s.say(text); if (!hit) { b.arrow.visible = false; return; }
        s.tween(0.5, function (k) { b.target.rotation.z = Math.sin(k * 30) * 0.05 * (1 - k); });
        if (tier === 'gold') s.confetti(0, Y, Z + 1); else s.puff(tier === 'yellow' ? 16 : 6, 0, Y, Z + 0.4, { color: tier === 'yellow' ? ['#FFE57F', '#FFFFFF'] : '#FFFFFF', up: 2.5, spread: 3.5 });
      });
    },
  };
  function tick(s, dt, t) {
    const b = s.b, go = b.demo ? 0.36 : roundRunning && !stoppedFlags[s.i] ? markerPos(performance.now() - roundStartTime) : null;
    if (b.shot === null) {
      b.target.position.x = at(go === null ? 0 : go); b.arrow.position.set(0, -0.75, 2.2 + Math.sin(t * 4) * 0.03); b.arrow.rotation.x = 0.85;
    }
  }
  await K.start({
    max: 4, sky: '#BFE6F7', art: '.intro-gauge-demo', api: api, tick: tick, demoSteps: 2,
    texts: { '.intro-text': '과녁이 한가운데 올 때 쏴요!', '.intro-subtext': '한가운데 +3점 · 노란 칸 +1점 · 5라운드 합산 승부' },
    make: function (s) {
      const b = s.b = { shot: null, target: new T.Group(), arrow: K.mesh(arrow), bow: K.mesh(bowGeo) };
      b.target.add(K.mesh(board)); b.target.position.set(0, Y, Z); b.bow.rotation.x = -0.35; b.bow.position.set(0, -1.75, 1.6);
      s.root.add(b.target, b.arrow, b.bow, K.mesh([K.box('#A8DD8C', 0, -1.85, -6, 60, 0.3, 26), K.box('#CCFFA2', 0, -9.4, 6.9, 60, 15, 0.2), K.rbox('#C98A55', 0, -1.66, Z - 0.1, W * 1.3, 0.12, 0.9, 0.04), K.ball('#8FCB74', -7, -2, -14, 7, 2.6, 3), K.ball('#7DBB66', 7, -2.2, -15, 8, 3, 3)]));
      s.root.add(K.plant(p, [['tree_single_A', -4.6, -1.7, -8, 1.6], ['tree_single_B', 4.4, -1.7, -8.5, 1.8], ['tree_single_B', 0.9, -1.7, -10, 1.4], ['tree_single_A', -9, -1.7, -9, 1.9], ['tree_single_B', 9.5, -1.7, -9, 1.9], ['cloud_big', -4, 5, -14, 0.5], ['cloud_small', 5, 6, -14, 0.6]]));
      s.fit([-W * 0.66, -2.6, Z], [W * 0.66, 2.9, Z], 7);
    },
    demo: function (s) { s.b.demo = true; }, reset: function (s) { s.b.demo = false; },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
