/* games/dice-net/view3d.js — 전개도를 3D로 펼쳐 두었다가, 답이 정해지면 접어 주사위를 만든다 (규칙은 game.js)
   펼친 모양:      위
              왼쪽 앞 오른쪽
                  아래
                   뒤      ('뒤'는 '아래'에 붙어 함께 접힌다) */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T, X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0);
  // [경첩 자리, 경첩에서 면 가운데까지, 도는 축, 도는 방향, 매달린 면]
  const HINGE = {
    front: [[0, 0], [0, 0], X, 0], top: [[0, 0.5], [0, 0.5], X, -1], bottom: [[0, -0.5], [0, -0.5], X, 1],
    left: [[-0.5, 0], [-0.5, 0], Y, -1], right: [[0.5, 0], [0.5, 0], Y, 1], back: [[0, -1], [0, -0.5], X, 1, 'bottom'],
  };
  const NAMES = ['front', 'top', 'bottom', 'left', 'right', 'back'];
  let b = null;

  // 면 한 장: 바깥쪽(+z)에 수가 적힌 얇은 판
  function plate(text, look) {
    const g = new T.Group(), t = 0.05;
    g.add(K.mesh([K.box(look.edge, 0, 0, -t / 2, 1, 1, t), K.box(look.bg, 0, 0, 0.002, 0.93, 0.93, 0.004), K.box('#FFFFFF', 0, 0, -t - 0.001, 0.93, 0.93, 0.002)]));
    const n = K.label(text, { w: 0.86, h: 0.86, color: look.ink, px: 0.66 }); n.position.z = 0.008; g.add(n);
    return g;
  }
  const PLAIN = { bg: '#EDE7F6', edge: '#4A3A78', ink: '#4527A0' }, BLANK = { bg: '#FFF176', edge: '#4A3A78', ink: '#D84315' }, PAIR = { bg: '#FFF176', edge: '#4A3A78', ink: '#4527A0' };
  function put(name, text, look) {
    const h = b.hinge[name]; if (h.plate) { h.remove(h.plate); K.clear(h.plate); }
    h.plate = plate(text, look); h.plate.position.set(HINGE[name][1][0], HINGE[name][1][1], 0); h.add(h.plate);
  }
  function fold(k) {
    NAMES.forEach(function (n) { const h = HINGE[n]; b.hinge[n].quaternion.setFromAxisAngle(h[2], h[3] * k * Math.PI / 2); });
    b.net.position.z = k * 0.5;   // 다 접으면 상자의 가운데가 원점
  }
  function show(q) {
    const s = b.s; s.tweens.length = 0; b.q = q; b.die.quaternion.identity(); b.die.position.set(0, 0, 0);
    NAMES.forEach(function (n) { put(n, n === q.blank ? '?' : String(q.faces[n]), n === q.blank ? BLANK : PLAIN); });
    fold(0); s.orbit = { c: [0, -0.5, 0], w: 3.5, h: 4.25, az: 0, el: 0 };
  }
  // 이 면이 앞으로 오게(글자도 바로 서게) 주사위를 돌리는 값
  function facing(name) {
    const q = new T.Quaternion(), h = b.hinge;
    if (HINGE[name][4]) q.copy(h[HINGE[name][4]].quaternion); q.multiply(h[name].quaternion);
    return new T.Quaternion().setFromAxisAngle(X, 0.42).multiply(new T.Quaternion().setFromAxisAngle(Y, -0.5)).multiply(q.invert());
  }
  function spin(name, sec, wait) {
    let from = null, to = null;
    b.s.tween(sec, function (k) { from = from || b.die.quaternion.clone(); to = to || facing(name); b.die.quaternion.copy(from).slerp(to, K.ease(k)); }, null, wait);
  }
  const api = {
    show: show,
    fold: function () {
      const s = b.s, q = b.q;
      put(q.blank, String(q.answer), BLANK); put(q.opposite, String(q.faces[q.opposite]), PAIR);
      s.turn({ az: -28, el: 24, c: [0, 0.05, 0] }, 0.6, 0.3);
      s.tween(1.3, function (k) { fold(K.ease(k)); }, null, 0.5);
      s.turn({ c: [0, 0, 0], w: 2.1, h: 2.1, az: 0, el: 0 }, 0.7, 1.7);
      spin(q.blank, 0.7, 1.8); spin(q.opposite, 0.9, 3.4);
      s.tween(0.01, function () {}, function () { document.getElementById('problemStatus').textContent = '마주 보는 두 면: ' + q.answer + ' + ' + q.faces[q.opposite] + ' = 7'; }, 2.5);
    },
  };
  await K.start({
    single: '#problemExpr', quiz: true, fov: 8, sky: '#DCD3F2', api: api, demoPad: 26,
    make: function (s) {
      b = { s: s, die: new T.Group(), net: new T.Group(), hinge: {} }; s.root.add(b.die);
      const front = new T.DirectionalLight('#FFFFFF', 1.5); front.position.set(1, 1, 8); s.root.add(front);   // 정면으로 본 전개도가 어둡지 않게
      b.die.add(b.net);
      NAMES.forEach(function (n) { const g = b.hinge[n] = new T.Group(); g.position.set(HINGE[n][0][0], HINGE[n][0][1], 0); (HINGE[n][4] ? b.hinge[HINGE[n][4]] : b.net).add(g); });
    },
    demo: function (s) {
      show({ faces: { front: 1, back: 6, top: 2, bottom: 5, left: 3, right: 4 }, blank: 'top', opposite: 'bottom', answer: 2 });
      fold(0.45); s.orbit = { c: [0, -0.35, -0.3], w: 3.4, h: 3, az: -30, el: 24 };
    },
    tick: function () {},
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
