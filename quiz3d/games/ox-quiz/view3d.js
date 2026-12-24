/* games/ox-quiz/view3d.js — 어린이들이 O판·X판으로 뛰고, 틀린 판이 물에 꺼진다 (규칙은 game.js)
   누가 무엇을 골랐는지는 모두 고른 뒤 함께 뛸 때 처음 보인다 */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, HOME = 2.1, BX = 2.7, BZ = -0.75;
  let b = null;
  const board = function (o) {
    const c = o ? '#1E88E5' : '#E53935', g = new T.Group(); g.add(K.mesh([K.rbox(o ? '#1565C0' : '#B71C1C', 0, -0.42, 0, 4.7, 0.3, 2.9, 0.12), K.rbox(c, 0, -0.16, 0, 4.7, 0.16, 2.9, 0.07)]));
    const mark = o ? K.mesh(K.torus('#FFFFFF', 0, 0, 0, 0.85, 0.14).scale(1, 0.25, 1)) : K.mesh([K.box('#FFFFFF', 0, 0, 0, 2.2, 0.06, 0.3).rotateY(0.75), K.box('#FFFFFF', 0, 0, 0, 2.2, 0.06, 0.3).rotateY(-0.75)]);
    mark.position.y = 0.02; g.add(mark); g.position.set(o ? -BX : BX, 0, BZ); return g;
  };
  const spread = function (i, n, gap) { return (i - (n - 1) / 2) * gap; };
  const reset = function (n) {
    b.s.tweens.length = 0; b.n = n; b.o.position.y = b.x.position.y = 0; b.o.rotation.z = b.x.rotation.z = 0;
    b.kids.forEach(function (k, i) { k.on = i < n; k.g.visible = k.on; k.joy = k.fall = false; k.g.position.set(spread(i, n, 1.7), 0, HOME); });
  };
  const api = {
    show: reset,
    pick: function (i) { const k = b.kids[i]; b.s.tween(0.3, function (t) { k.g.position.y = Math.sin(t * Math.PI) * 0.35; }); },   // 골랐다는 표시로 제자리에서 폴짝
    jump: function (picks, answer) {
      const s = b.s, bad = answer ? b.x : b.o;
      picks.forEach(function (p, i) {
        if (p === null) return;
        const k = b.kids[i], x0 = k.g.position.x, x1 = (p ? -BX : BX) + spread(i, b.n, 1), y = 1.5;
        s.tween(0.55, function (t) { const e = K.ease(t); k.g.position.set(x0 + (x1 - x0) * e, Math.sin(t * Math.PI) * y, HOME + (BZ + 0.55 - HOME) * e); }, function () { s.puff(5, x1, 0.1, BZ + 0.6, { up: 1, spread: 2 }); }, i * 0.05);
      });
      const down = picks.map(function (p, i) { return p !== null && p !== answer ? b.kids[i] : null; }).filter(Boolean);
      s.tween(0.45, function (t) { bad.rotation.z = Math.sin(t * 40) * 0.025; }, null, 0.85);
      s.tween(0.45, function (t) { bad.position.y = -t * t * 3; down.forEach(function (k) { k.g.position.y = -t * t * 3; k.fall = true; }); }, function () {
        s.puff(40, bad.position.x, -0.9, BZ + 1.2, { up: 4, spread: 4, color: ['#FFFFFF', '#B3E5FC', '#4FC3F7'], floor: -1 }); down.forEach(function (k) { k.g.visible = false; });
        picks.forEach(function (p, i) { if (p === answer) { b.kids[i].joy = true; s.confetti(b.kids[i].g.position.x, 1.4, BZ); } });
      }, 1.3);
    },
  };
  await K.start({
    single: '#stage3d', quiz: true, sky: '#A9E1F7', ground: '#7FB7C9', api: api, demoSteps: 3, demoPad: 16,
    make: function (s) {
      s.root.add(K.mesh(K.box('#4DB6E2', 0, -1.2, 0, 120, 0.4, 70), K.flat));
      const foam = []; for (let i = 0; i < 26; i++) foam.push(K.box('#8AD3F0', (i * 7.3) % 40 - 20, -0.99, (i * 4.7) % 14 - 9, 1.1, 0.02, 0.1)); s.root.add(K.mesh(foam, K.flat));
      s.root.add(K.mesh([K.rbox('#C98F4E', 0, -0.62, HOME + 0.1, 8, 0.4, 1.3, 0.1), K.rbox('#8BC34A', 0, -0.22, HOME + 0.1, 8, 0.22, 1.3, 0.08)]));
      b = { s: s, n: 0, o: board(true), x: board(false), kids: K.PLAYER.map(function (c, i) { const k = K.kid(c), t = K.label('P' + (i + 1), { w: 0.62, h: 0.34, bg: c, color: '#fff', r: 0.17, px: 0.25 }); t.position.y = 1.46; k.g.add(t, K.shadow(0.5)); k.g.scale.setScalar(1.12); return k; }) };
      s.root.add(b.o, b.x); b.kids.forEach(function (k) { s.root.add(k.g); }); s.fit([-5, -0.2, -2.1], [5, 1.5, 2.8], 36);
    },
    tick: function (s, dt, t) { if (b) b.kids.forEach(function (k, i) { if (k.on) k.pose(t + i * 0.7, k.fall ? 1 : 0, false, k.joy); }); },
    demo: function () { reset(4); [-1, 1, -1, 1].forEach(function (d, i) { b.kids[i].g.position.set(d * BX + (i < 2 ? -0.7 : 0.7), i === 1 ? 0.9 : 0, BZ + 0.6); b.kids[i].joy = i === 1; }); },
    reset: function () { reset(0); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
