// 교과 퀴즈의 정답 검사. 문제를 만든 코드의 계산을 믿지 않는다 —
// 화면에 나갈 글자(문제·보기·그림)를 다시 읽고 여기서 따로 풀어 정답 표시와 맞대어 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { solve as more } from './course-solve.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const courses = JSON.parse(read('games/registry.json')).filter((f) => JSON.parse(read(`games/${f}/game.json`)).course);
const N = 1000;

function load(folder) {
  let def;
  const ctx = vm.createContext({ courseQuiz: (d) => { def = d; } });
  vm.runInContext(read('shared/course-kit.js'), ctx);
  vm.runInContext(read(`games/${folder}/game.js`), ctx);
  def.draw = (n, rnd) => ctx.CK.draw(def, n, rnd);
  return def;
}
// 씨앗이 같으면 늘 같은 문제 — 실패하면 다시 볼 수 있다
function seeded(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const text = (h) => String(h).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').trim();
const nums = (h) => (text(h).match(/\d+/g) || []).map(Number);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const F = (h) => { const m = text(h).match(/^(\d+)\/(\d+)$/); assert.ok(m, `분수가 아님: ${h}`); return [+m[1], +m[2]]; };
const eq = (a, b) => a[0] * b[1] === b[0] * a[1];
// 조건에 맞는 보기가 정답 하나뿐인가
const only = (q, ok) => assert.deepEqual([q.a, ...q.o].map((c) => !!ok(c)), [true, false, false, false], JSON.stringify([text(q.q), text(q.a), q.o.map(text), q.why]));

/* ── 그림을 다시 읽는다 ── */
// 쌓기나무 그림 → H. 윗면(밝은 면)의 꼭짓점이 어느 자리 몇 층인지 되짚는다.
function readCubes(svg) {
  const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const m of svg.matchAll(/points="([\d.,\- ]+)" fill="#ffe0a3"/g)) {
    const [X, Y] = m[1].split(' ')[0].split(',').map(Number);
    let hit = null;
    // 같은 점에 놓일 수 있는 자리가 여럿(대각선)이라, 뒤에서부터 그린 차례와 함께 판단한다 → data 로 남기지 않은 대신 수를 센다
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 1; z <= 3; z++) if (150 + (x - y) * 30 === X && 118 + (x + y) * 17 - z * 34 === Y) (hit ||= []).push([x, y, z]);
    assert.ok(hit, '알 수 없는 쌓기나무 자리');
    H.list ||= []; H.list.push(hit);
  }
  // 후보가 하나인 것부터 확정하며 층이 1부터 차례로 쌓이도록 푼다
  const n = H.list.length, sol = [];
  (function go(i, h, last) {
    if (sol.length > 1) return;
    if (i === n) { sol.push(h.map((r) => r.slice())); return; }
    for (const [x, y, z] of H.list[i]) {
      const order = (x + y) * 100 + y * 10 + z;               // 그리는 차례: 뒤 → 앞
      if (h[y][x] !== z - 1 || order < last) continue;
      h[y][x] = z; go(i + 1, h, order); h[y][x] = z - 1;
    }
  })(0, [[0, 0, 0], [0, 0, 0], [0, 0, 0]], -1);
  assert.equal(sol.length, 1, '쌓기나무 그림을 한 가지로 읽을 수 없음');
  return sol[0];
}
const readMap = (svg) => { const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (const m of svg.matchAll(/<text x="(\d+)" y="(\d+)"[^>]*>(\d)</g)) H[(m[2] - 38) / 46][(m[1] - 53) / 46] = +m[3]; return H; };
const cells = (svg) => [...svg.matchAll(/<rect x="(\d+)" y="(\d+)"/g)].map((m) => `${(m[1] - 2) / 20},${(m[2] - 2) / 20}`).sort().join(' ');
const stack = (v) => v.flatMap((n, x) => Array.from({ length: n }, (_, k) => `${x},${2 - k}`)).sort().join(' ');
const depth = (H) => H.filter((r) => r.some(Boolean));
// 그래프 → 이름: 백분율. 글자와 칸의 크기를 둘 다 본다.
function readGraph(fig) {
  const lab = [...fig.matchAll(/font-weight="800" fill="#1c2333">([가-힣]+)<tspan[^>]*>(□|\d+)%</g)].map((m) => [m[1], m[2]]);
  const size = /<rect/.test(fig) ? [...fig.matchAll(/<rect [^>]*width="(\d+)"/g)].map((m) => m[1] / 5)
    : [...fig.matchAll(/L([\d.]+),([\d.]+)A98,98 0 \d 1 ([\d.]+),([\d.]+)Z/g)].map((m) => {
      let d = Math.atan2(m[4] - 108, m[3] - 110) - Math.atan2(m[2] - 108, m[1] - 110); if (d < 0) d += 2 * Math.PI; return Math.round(d * 50 / Math.PI);
    });
  assert.equal(lab.length, 4); assert.equal(size.length, 4);
  assert.equal(size.reduce((a, b) => a + b, 0), 100, '그래프의 합이 100이 아님');
  lab.forEach(([, t], i) => { if (t !== '□') assert.equal(+t, size[i], '글자와 칸 크기가 다름'); });
  return Object.fromEntries(lab.map(([n, t], i) => [n, { v: size[i], hidden: t === '□' }]));
}

const solve = {
  ...more,
  'course-reduce'(q) {
    const t = text(q.q), n = nums(q.q);
    if (t.includes('기약분수로')) return only(q, (c) => { const f = F(c); return eq(f, n) && gcd(...f) === 1; });
    if (t.includes('크기가 같은')) return only(q, (c) => eq(F(c), n));
    if (t.includes('빈칸')) return only(q, (c) => n[0] * n[2] === n[1] * c);
    if (t.includes('공통분모')) {
      let L = Math.max(n[1], n[3]); while (L % n[1] || L % n[3]) L++;
      return only(q, (c) => +c === L);
    }
    if (t.includes('가장 큰')) {
      only(q, (c) => q.o.every((o) => { const a = F(c), b = F(o); return c === o || a[0] * b[1] > b[0] * a[1]; }) && (c === q.a || F(c)[0] * F(q.a)[1] > F(q.a)[0] * F(c)[1]));
      const w = text(q.why).match(/\d+\/\d+/g).map(F);             // 풀이의 통분도 맞는지
      return [q.a, ...q.o].forEach((c, i) => assert.ok(eq(F(c), w[i]) && w[i][1] === w[0][1], q.why));
    }
    assert.fail('검사할 줄 모르는 문제: ' + t);
  },
  'course-cubes'(q) {
    const t = text(q.q), H = t.includes('개수를 썼') ? readMap(q.fig) : readCubes(q.fig);
    // 3D로 쌓는 자료가 2D 그림과 같은지, 보여 줄 방향이 묻는 방향과 같은지
    assert.deepEqual(depth(H).flat(), [...q.m.H].flat(), '3D 쌓기나무가 그림과 다름');
    assert.equal(q.m.see, t.includes('몇 개') ? 'count' : t.includes('앞에서') ? 'front' : t.includes('옆에서') ? 'side' : 'top');
    assert.equal(!!q.m.plan, t.includes('개수를 썼'));
    if (t.includes('몇 개')) return only(q, (c) => parseInt(c) === H.flat().reduce((a, b) => a + b));
    const rows = depth(H);
    if (t.includes('앞에서')) return only(q, (c) => cells(c) === stack([0, 1, 2].map((x) => Math.max(...rows.map((r) => r[x])))));
    if (t.includes('옆에서')) return only(q, (c) => cells(c) === stack(rows.map((r) => Math.max(...r)).reverse()));
    if (t.includes('위에서')) return only(q, (c) => cells(c) === rows.flatMap((r, y) => r.map((n, x) => (n ? `${x},${y}` : ''))).filter(Boolean).sort().join(' '));
    assert.fail('검사할 줄 모르는 문제: ' + t);
  },
  'course-ratio-graph'(q) {
    const t = text(q.q), n = nums(q.q), g = q.fig && readGraph(q.fig);
    const name = g && Object.keys(g).filter((k) => t.includes(k)).sort((a, b) => t.indexOf(a) - t.indexOf(b));
    if (t.startsWith('□')) return only(q, (c) => +c === Object.values(g).find((x) => x.hidden).v);
    if (t.includes('모두')) return only(q, (c) => parseInt(c) * 100 === n[0] * g[name[0]].v);
    if (t.includes('몇 배')) return only(q, (c) => parseInt(c) * g[name[1]].v === g[name[0]].v);
    if (t.includes('전체는')) return only(q, (c) => parseInt(c) * g[name[0]].v === n[0] * 100);
    if (t.includes('가운데')) return only(q, (c) => parseInt(c) * n[0] === n[1] * 100);
    assert.fail('검사할 줄 모르는 문제: ' + t);
  },
};

function shape(q, where) {
  const all = [q.a, ...q.o];
  assert.equal(all.length, 4, where);
  assert.equal(new Set(all.map((c) => (/data-v/.test(c) ? c.match(/data-v="([^"]*)"/)[1] + cells(c) : text(c)))).size, 4, `${where}: 겹치는 보기 — ${all.map(text)}`);
  assert.ok(q.o.length === 3 && q.why, where);
  for (const s of [q.q, q.why, ...all]) assert.ok(s && !/undefined|NaN|null|Infinity|\d\.\d{6}/.test(text(s)), `${where}: ${s}`);
}

for (const folder of courses) {
  const def = load(folder);
  test(`${folder}: 한 판에 서로 다른 10문제가 늘 나오는지`, () => {
    for (let s = 1; s <= 100; s++) {
      const qs = def.draw(10, seeded(s));
      assert.equal(new Set(qs.map((q) => [q.q, q.fig, q.a].join('|'))).size, 10, `씨앗 ${s}`);
    }
  });
  if (def.types) {
    test(`${folder}: 유형마다 ${N}문제를 다시 풀어 정답이 하나뿐인지`, () => {
      assert.ok(solve[folder], `${folder} 를 푸는 법이 이 검사에 없습니다`);
      for (const make of new Set(def.types)) {
        if (make.facts) { make.facts.forEach((q) => shape(q, q.q)); continue; }   // 글 문항은 답을 가리고 사람이 풀어 대조한다
        const rnd = seeded(20261224);
        let made = 0, tries = 0;
        while (made < N) {
          assert.ok(++tries < N * 50, `${make.name}: 문제가 잘 안 만들어집니다`);
          const q = make(rnd);
          if (!q) continue;
          made++;
          shape(q, `${folder}/${make.name}`);
          solve[folder](q);
        }
      }
    });
  } else {
    test(`${folder}: 문항이 30개 이상이고 겹치지 않는지`, () => {
      assert.ok(def.pool.length >= 30, `${def.pool.length}개뿐`);
      assert.equal(new Set(def.pool.map((q) => q.q)).size, def.pool.length, '같은 문제가 있음');
      def.pool.forEach((q) => shape(q, q.q));
    });
  }
}
