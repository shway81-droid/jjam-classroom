/* games/money-count/view3d.js — 동전과 지폐를 3D로 놓아 주고, 답이 정해진 뒤에 하나씩 세어 준다 (규칙은 game.js)
   돈 그림은 실제 돈이 아니라 색과 크기만 비슷한 놀이 돈이다 */
'use strict';
(async function () {
  const K = await import('../../assets/3d/kit.js'), T = K.T;
  const COIN = { 10: ['#D08A55', '#A9683A', 0.62], 50: ['#C9D0D6', '#98A2AB', 0.74], 100: ['#D3D9DE', '#98A2AB', 0.84], 500: ['#DDE2E6', '#8F9AA3', 0.96] };
  const BILL = { 1000: ['#8FB8E8', '#2F5F9E'], 5000: ['#F2B179', '#A8541B'], 10000: ['#92CF9B', '#2C7A3C'] };
  let b = null;
  const piece = function (n) {
    const g = new T.Group(), big = BILL[n], c = big || COIN[n]; let w;
    if (big) { w = 2.7; g.add(K.mesh([K.rbox(c[0], 0, 0.04, 0, 2.6, 0.08, 1.25, 0.04), K.box('#FFFFFF', 0, 0.083, 0, 2.4, 0.004, 1.05), K.box(c[0], 0, 0.087, 0, 2.3, 0.004, 0.95)])); }
    else { w = c[2] * 2 + 0.14; g.add(K.mesh([K.cyl(c[0], 0, 0.08, 0, c[2], c[2], 0.16, 40), K.torus(c[1], 0, 0.15, 0, c[2] - 0.06, 0.04)])); }
    const t = K.label(String(n), { w: big ? 2.1 : c[2] * 1.62, h: big ? 0.8 : c[2] * 0.9, px: big ? 0.62 : c[2] * 0.72, color: big ? c[1] : '#2B3238' }); t.rotation.x = -Math.PI / 2; t.position.y = big ? 0.095 : 0.175; g.add(t);
    return { g: g, w: w, d: big ? 1.35 : c[2] * 2 + 0.1, n: n };
  };
  // 큰 돈부터 줄지어 놓는다. 자리 가운데가 (cx, cz)
  const lay = function (nums, wide, cx, wait) {
    const rows = [[]]; let x = 0;
    nums.forEach(function (n) { const p = piece(n); if (x + p.w > wide && x) { rows.push([]); x = 0; } x += p.w; rows[rows.length - 1].push(p); });
    const deep = rows.map(function (r) { return Math.max.apply(null, r.map(function (p) { return p.d; })); }), all = deep.reduce(function (a, c) { return a + c; }, 0), out = []; let z = -all / 2;
    rows.forEach(function (r, i) {
      let at = cx - r.reduce(function (a, p) { return a + p.w; }, 0) / 2;
      r.forEach(function (p) {
        const px = at + p.w / 2, pz = z + deep[i] / 2, k0 = out.length; at += p.w; b.g.add(p.g); p.g.position.set(px, 0, pz); out.push(p);
        p.g.visible = false; b.s.tween(0.28, function (k) { p.g.visible = true; p.g.position.y = (1 - k) * (1 - k) * 2.6; }, null, (wait || 0) + k0 * 0.05);
      }); z += deep[i];
    });
    return out;
  };
  const split = function (n) { const out = []; [10000, 5000, 1000, 500, 100, 50, 10].forEach(function (u) { while (n >= u) { out.push(u); n -= u; } }); return out; };
  const sum = function (text) { const a = b.s.areaEl; if (!a) return; let el = a.querySelector('.money-sum'); if (!el) { el = document.createElement('div'); el.className = 'money-sum'; a.appendChild(el); } el.textContent = text; };
  const api = {
    show: function (m) {
      b.s.tweens.length = 0; K.clear(b.g); sum(''); b.m = m;
      if (m.have) { const l = []; m.have.forEach(function (h) { for (let i = 0; i < h[1]; i++) l.push(h[0]); }); b.list = lay(l.sort(function (x, y) { return y - x; }), 7.8, 0); return; }
      b.list = lay([m.pay], 8, -2.7);
      const box = new T.Group(); box.add(K.mesh([K.rbox('#F06292', 0, 0.55, 0, 2, 1.1, 1.1, 0.12), K.box('#FFF59D', 0, 0.56, 0, 0.24, 1.13, 1.13)])); box.position.set(2.8, 0, -0.35); b.g.add(box);
      const t = K.label(m.item + ' ' + m.price + '원', { w: 2.5, h: 0.62, bg: '#FFFFFF', r: 0.2, px: 0.4 }); t.rotation.x = -Math.PI / 2; t.position.set(2.8, 0.03, 0.95); b.g.add(t);
    },
    count: function () {
      const m = b.m;
      if (m.pay) { sum(m.pay + ' - ' + m.price + ' = ?'); const back = lay(split(m.pay - m.price), 2.2, 0, 0.5); b.list.forEach(function (p) { b.s.tween(0.5, function (k) { p.g.position.z = -K.ease(k) * 0.9; }); }); b.s.tween(0.01, function () {}, function () { sum(m.pay + ' - ' + m.price + ' = ' + (m.pay - m.price) + '원'); }, 0.9 + back.length * 0.1); return; }
      const gap = Math.min(0.45, 2.2 / b.list.length); let total = 0;
      b.list.forEach(function (p, i) { b.s.tween(0.4, function (k) { p.g.visible = true; p.g.position.y = Math.sin(k * Math.PI) * 0.8; }, null, i * gap); b.s.tween(0.01, function () {}, function () { total += p.n; sum((i === b.list.length - 1 ? '모두 ' : '') + total + '원'); }, i * gap + 0.1); });
    },
  };
  await K.start({
    single: '#moneyStage', art: '.intro-illust', quiz: true, sky: '#F6E3C0', ground: '#C7AE86', api: api, demoPad: 30, demoSteps: 60,
    make: function (s) {
      s.root.add(K.mesh([K.rbox('#B9814A', 0, -0.3, 0, 8.7, 0.4, 4.7, 0.15), K.rbox('#3F8F6B', 0, -0.1, 0, 8.3, 0.18, 4.3, 0.08)])); b = { s: s, g: new T.Group(), list: [], m: {} }; s.root.add(b.g); s.fit([-4.3, 0, -2.3], [4.3, 0.3, 2.3], 66);
    },
    tick: function () {},
    demo: function () { api.show({ have: [[1000, 1], [500, 2], [100, 3], [10, 1]] }); },
    reset: function () { K.clear(b.g); },
  });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
