/* games/course-box/view3d.js — 직육면체의 평행한 면과 길이가 같은 모서리에 색을 칠해 보여 준다 (문제는 game.js)
   묻는 면·모서리는 처음부터 파란색, 답은 답이 정해진 뒤에만 칠한다 */
'use strict';
(async function () {
  const { K, courseView, solid, count, GROUP } = await import('../../shared/course-view3d.js');
  const NAMES = 'ㅂㅅㅇㅁㄴㄷㄹㄱ';   // solid() 의 점 번호 순서: 아래 앞왼 → 앞오 → 뒤오 → 뒤왼, 그다음 위
  const ASK = '#1E88E5', ANS = '#F4511E';
  const key = function (s) { return Array.from(s).sort().join(''); };
  const find = function (v, w, name) { return v.sol.parts[w].find(function (p) { return key(p.ids.map(function (i) { return NAMES[i]; })) === key(name); }); };
  const paintFace = function (p, c) { p.mesh.material.color.set(c); p.mesh.material.opacity = 0.75; };
  const paintEdge = function (p, c) { p.mesh.material.color.set(c); p.mesh.scale.set(2.6, 1, 2.6); };

  function build(v, m) {
    const k = m.d ? 3.4 / Math.max(m.d[0], m.d[1], m.d[2]) : 1, a = m.d ? m.d[0] * k : 3.2, b = m.d ? m.d[1] * k : 2.2, h = m.d ? m.d[2] * k : 2.1;
    v.sol = solid([[-a / 2, b / 2], [a / 2, b / 2], [a / 2, -b / 2], [-a / 2, -b / 2]], h, 0); v.g.add(v.sol.g); v.h = h; v.b = b;
    v.s.orbit = { c: [0, h / 2, 0], w: a * 0.87 + b * 0.5 + (m.d ? 2.8 : 1.5), h: h * 0.92 + (a + b) * 0.25 + 1, az: 28, el: 22 }; v.free = true;
    if (m.d) {
      const look = { w: 1.75, h: 0.5, bg: '#fff', r: 0.16, px: 0.34 }, t = m.d;
      v.face('가로 ' + t[0] + ' cm', look, 0, -0.32, b / 2 + 0.2); v.face('세로 ' + t[1] + ' cm', look, a / 2 + 0.75, -0.2, 0); v.face('높이 ' + t[2] + ' cm', look, -a / 2 - 1, h / 2, b / 2);
    } else if (m.see === 'face' || m.see === 'edge') v.sol.V.forEach(function (p, i) {
      const t = v.face(NAMES[i], { w: 0.52, h: 0.52, px: 0.44, bg: 'rgba(255,255,255,0.85)', r: 0.26 }, p.x * 1.14, h / 2 + (p.y - h / 2) * 1.26, p.z * 1.14); t.material.depthTest = false; t.renderOrder = 3;
    });
    if (m.see === 'face') paintFace(find(v, 0, m.from), ASK);
    if (m.see === 'edge') paintEdge(find(v, 1, m.from), ASK);
    if (m.count !== undefined || m.see === 'perp' || m.see === 'pairs') v.cap('손가락으로 돌려 봐요');
  }

  function reveal(v, m) {
    const s = v.s, at = function (sec, f) { s.tween(0.01, function () {}, f, sec); };
    if (m.count !== undefined) {
      const end = count(v, v.sol, m.count, 0.4); s.turn({ az: 28 + 360 }, end, 0.4);
      at(end, function () { v.cap(['면 6개', '모서리 12개', '꼭짓점 8개'][m.count]); }); return end * 1000 + 2400;
    }
    if (m.see === 'face') {
      // 묻는 면을 그대로 밀어 마주 보는 면에 겹쳐 본다
      const p = find(v, 0, m.from), q = find(v, 0, m.to), go = p.mesh.clone(), d = q.at.clone().sub(p.at); go.material = p.mesh.material.clone(); v.g.add(go);
      s.tween(1.6, function (k) { go.position.copy(d).multiplyScalar(K.ease(k)); }, function () { v.g.remove(go); paintFace(q, ANS); v.cap('꼭 겹쳐요 → 평행한 면'); }, 0.4);
      s.turn({ az: 28 + 360 }, 3, 2.8); return 6600;
    }
    if (m.see === 'edge') {
      m.all.forEach(function (e, i) { at(0.4 + i * 0.6, function () { paintEdge(find(v, 1, e), e === m.from ? ASK : ANS); }); });
      at(2.8, function () { v.cap('길이가 같은 모서리 4개'); }); s.turn({ az: 28 + 360 }, 3, 2.8); return 6600;
    }
    if (m.see === 'sum') {
      // 길이가 같은 모서리끼리 넷씩 같은 색으로 (가로·세로·높이)
      const E = v.sol.parts[1], S = [[0, 2, 4, 6], [1, 3, 5, 7], [8, 9, 10, 11]];
      S.forEach(function (ids, g) { ids.forEach(function (i, j) { at(0.4 + g * 1.1 + j * 0.2, function () { paintEdge(E[i], GROUP[g]); }); }); at(1.1 + g * 1.1, function () { v.cap(['가로 4개', '가로 4개 · 세로 4개', '가로 · 세로 · 높이 4개씩'][g]); }); });
      at(4, function () { v.cap(m.cap); }); return 6600;
    }
    const F = v.sol.parts[0];   // 면 차례: 앞 · 오른쪽 · 뒤 · 왼쪽 · 아래 · 위
    if (m.see === 'perp') {
      paintFace(F[5], ASK); [0, 1, 2, 3].forEach(function (i) { at(0.6 + i * 0.6, function () { paintFace(F[i], ANS); v.cap('수직인 면 ' + (i + 1) + '개'); }); });
      s.turn({ az: 28 + 360, el: 30 }, 3.6, 0.4); return 6600;
    }
    [[0, 2], [1, 3], [4, 5]].forEach(function (p, i) { at(0.5 + i, function () { p.forEach(function (j) { paintFace(F[j], GROUP[i]); }); v.cap('평행한 면 ' + (i + 1) + '쌍'); }); });
    s.turn({ az: 28 + 360 }, 3.6, 0.6); return 6600;
  }
  await courseView({ demo: { see: 'face', from: 'ㄱㄴㄷㄹ', to: 'ㅁㅂㅅㅇ' }, demoSec: 2.3, demoPad: 24, build: build, reveal: reveal });
})().catch(function (e) { console.warn('3D 화면을 열지 못해 2D로 보여 줘요:', e); });
