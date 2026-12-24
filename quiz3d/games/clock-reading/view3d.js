/* games/clock-reading/view3d.js — 자명종을 3D로 보여 주고, 답이 정해진 뒤에 시각을 읽어 준다 (규칙은 game.js) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, R = 2;
  let b = null;
  const hand = function (list) { const g = new T.Group(); g.add(K.mesh(list)); b.dial.add(g); return g; };
  const turn = function (min) { b.now = min; b.hour.rotation.z = -min / 720 * Math.PI * 2; b.minute.rotation.z = -min / 60 * Math.PI * 2; };
  const api = {
    // 앞 문제의 시각에서 가까운 쪽으로 바늘을 돌려 맞춘다
    show: function (h, m) { const to = h % 12 * 60 + m, from = b.now; let d = (to - from % 720 + 1080) % 720 - 360; b.s.tweens.length = 0; b.h = h; b.m = m; b.dial.parent.rotation.z = 0; b.s.tween(0.45, function (k) { turn(from + d * K.ease(k)); }, function () { turn(to); }); },
    // 정각이면 종이 울리고, 30분이면 정각에서 반 바퀴 도는 모습을 다시 보여 준다
    done: function () {
      const at = b.h % 12 * 60, body = b.dial.parent;
      const ring = function () { b.s.say(b.h + '시' + (b.m ? ' 30분' : '')); b.s.tween(0.8, function (k) { body.rotation.z = Math.sin(k * Math.PI * 12) * 0.05 * (1 - k); }); };
      if (!b.m) { turn(at); ring(); return; }
      b.s.tween(0.35, function (k) { turn(at + 30 * (1 - K.ease(k))); }); b.s.tween(1.1, function (k) { turn(at + 30 * K.ease(k)); }, ring, 0.55);
    },
  };
  await K.start({
    single: '#clockFaceWrap', art: '.intro-clock-wrap', quiz: true, sky: '#CDE7F5', ground: '#9DB7C4', api: api, demoPad: 20,
    make: function (s) {
      const body = new T.Group(), dial = new T.Group(); body.position.y = 2.55; s.root.add(body); body.add(dial);
      s.root.add(K.mesh(K.rbox('#C99A63', 0, -0.15, 0, 12, 0.3, 3.4, 0.1)), K.shadow(4));
      const face = function (g) { return g.rotateX(Math.PI / 2); }, list = [face(K.cyl('#E8504A', 0, 0, 0, R + 0.28, R + 0.28, 0.9, 64)), face(K.cyl('#FFFFFF', 0, 0.44, 0, R, R, 0.06, 64)), face(K.torus('#B93631', 0, 0.45, 0, R + 0.13, 0.13))];
      [-1, 1].forEach(function (x) {   // 종, 다리
        list.push(K.ball('#F7C948', 0, 0, 0, 0.72, 0.5, 0.6).rotateZ(-x * 0.62).translate(x * 1.45, 2.05, 0), K.cyl('#8D6E63', 0, 0, 0, 0.09, 0.09, 0.6, 10).rotateZ(-x * 0.62).translate(x * 1.28, 1.86, 0));
        list.push(K.cyl('#8D6E63', 0, 0, 0, 0.13, 0.17, 0.9, 12).rotateZ(x * 0.5).translate(x * 1.4, -2.15, 0));
      });
      list.push(K.torus('#8D6E63', 0, 0, 0, 0.42, 0.09).rotateX(Math.PI / 2).translate(0, 2.55, 0));
      for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, big = i % 5 === 0; list.push(K.box(big ? '#37474F' : '#90A4AE', 0, R - (big ? 0.17 : 0.11), 0.49, big ? 0.07 : 0.03, big ? 0.24 : 0.12, 0.02).rotateZ(-a)); }
      body.add(K.mesh(list));
      for (let n = 1; n <= 12; n++) { const a = n * Math.PI / 6, t = K.label(String(n), { w: 0.6, h: 0.5, px: 0.42, color: '#263238' }); t.position.set(Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0.5); body.add(t); }
      dial.position.z = 0.58; b = { s: s, dial: dial, now: 0 };
      b.hour = hand([K.rbox('#263238', 0, 0.42, 0, 0.17, 1.1, 0.07, 0.03), K.cone('#263238', 0, 1.05, 0, 0.17, 0.28, 4)]); b.minute = hand([K.rbox('#E53935', 0, 0.68, 0.1, 0.1, 1.72, 0.06, 0.03)]);
      dial.add(K.mesh(K.ball('#263238', 0, 0, 0.12, 0.15, 0.15, 0.08))); s.fit([-2.4, 0, -0.5], [2.4, 5.5, 0.6], 6);
    },
    tick: function () {},
    demo: function () { turn(3 * 60 + 30); b.dial.parent.rotation.y = -0.28; },
    reset: function () { b.dial.parent.rotation.y = 0; },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
