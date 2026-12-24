// 교과 퀴즈의 수학 문제를 다시 푸는 법. 문제를 만든 game.js 의 계산은 쓰지 않고, 화면에 나갈 글자와 그림만 읽어 푼다.
import assert from 'node:assert/strict';

export const text = (h) => String(h).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').trim();
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const fr = (n, d = 1) => { const g = gcd(n, d) || 1; return [n / g, d / g]; };
const lcm = (a, b) => a * b / gcd(a, b);
const same = (a, b) => a[0] * b[1] === b[0] * a[1];
const num = (s) => { const [a, b = ''] = s.split('.'); return fr(+(a + b), 10 ** b.length); };

// 식 계산 — 대분수·분수·소수를 읽고 분수로 정확히 계산한다
export function calc(s) {
  const t = s.match(/\d+ \d+\/\d+|\d+\/\d+|\d+\.\d+|\d+|[+−×÷()]/g); let i = 0;
  const atom = () => {
    const x = t[i++];
    if (x === '(') { const v = sum(); i++; return v; }
    const m = x.match(/^(?:(\d+) )?(\d+)\/(\d+)$/);
    return m ? fr((+m[1] || 0) * +m[3] + +m[2], +m[3]) : num(x);
  };
  const mul = () => { let v = atom(); while (t[i] === '×' || t[i] === '÷') { const o = t[i++], w = atom(); v = o === '×' ? fr(v[0] * w[0], v[1] * w[1]) : fr(v[0] * w[1], v[1] * w[0]); } return v; };
  const sum = () => { let v = mul(); while (t[i] === '+' || t[i] === '−') { const o = t[i++] === '+' ? 1 : -1, w = mul(); v = fr(v[0] * w[1] + o * w[0] * v[1], v[1] * w[1]); } return v; };
  const v = sum(); assert.equal(i, t.length, `식을 다 읽지 못함: ${s}`); return v;
}
// 조건에 맞는 보기가 정답 하나뿐인가
export const only = (q, ok) => assert.deepEqual([q.a, ...q.o].map((c) => !!ok(text(c), c)), [true, false, false, false], JSON.stringify([text(q.q), text(q.a), q.o.map(text), text(q.why), text(q.fig || '')]));
const is = (q, v) => only(q, (c) => same(calc(c.replace(/[^\d./ ]/g, '').trim()), v));
const eqn = (q) => is(q, calc(text(q.q).split('입니다. ').pop().split('=')[0]));          // '… = ?'
const N = (s) => (s.match(/\d+(\.\d+)?/g) || []).map(num);
const I = (s) => (s.match(/\d+/g) || []).map(Number);
const inR = (x, n, w) => { const c = x[0] - n * x[1]; return w === '이상' ? c >= 0 : w === '이하' ? c <= 0 : w === '초과' ? c > 0 : c < 0; };
const pts = (s) => s.trim().split(' ').map((p) => p.split(',').map(Number));
const labels = (fig) => [...fig.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*>(.*?)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], t: text(m[3]) }));
const val = (fig, name) => { const m = labels(fig).map((l) => l.t).join(' ').match(new RegExp(name + ' (\\d+) cm')); assert.ok(m, `그림에 ${name} 없음`); return +m[1]; };
const SIDE = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8 };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const piOf = (t) => num(t.match(/원주율: ([\d.]+)/)[1]);
const mulF = (...a) => a.reduce((x, y) => { const v = Array.isArray(y) ? y : [y, 1]; return fr(x[0] * v[0], x[1] * v[1]); }, [1, 1]);

/* 합동 그림: 두 삼각형의 꼭짓점 이름과 자리를 읽어 변의 길이로 짝을 찾는다 */
function match(fig) {
  const [P, Q] = [...fig.matchAll(/<polygon points="([^"]+)"/g)].map((m) => pts(m[1])), L = labels(fig).filter((l) => /^[ㄱ-ㅎ]$/.test(l.t));
  const nm = (p) => L.slice().sort((a, b) => dist([a.x, a.y - 6], p) - dist([b.x, b.y - 6], p))[0].t;
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const ok = perms.filter((r) => [0, 1, 2].every((i) => Math.abs(dist(P[i], P[(i + 1) % 3]) - dist(Q[r[i]], Q[r[(i + 1) % 3]])) < .5));
  assert.equal(ok.length, 1, '짝이 하나로 정해지지 않음');
  const to = {}; P.forEach((p, i) => { to[nm(p)] = nm(Q[ok[0][i]]); });
  assert.equal(new Set([...Object.keys(to), ...Object.values(to)]).size, 6, '꼭짓점 이름을 읽을 수 없음');
  return { P, Q, to, nm };
}
const BOXV = { ㄱ: [0, 0, 1], ㄴ: [0, 1, 1], ㄷ: [1, 1, 1], ㄹ: [1, 0, 1], ㅁ: [0, 0, 0], ㅂ: [0, 1, 0], ㅅ: [1, 1, 0], ㅇ: [1, 0, 0] };
function boxCheck(fig) {   // 그림의 글자 자리가 위 표와 맞는가
  const L = Object.fromEntries(labels(fig).map((l) => [l.t, l]));
  for (const k in BOXV) { const [x, y, z] = BOXV[k], X = 105 + x * 165 - y * 55, Y = 155 + y * 45 - z * 115; assert.ok(Math.hypot(L[k].x - X, L[k].y - Y) < 30, `꼭짓점 ${k} 자리`); }
}
const solidN = (name) => { const m = name.match(/^(.)각(기둥|뿔)$/); return { n: SIDE[m[1]], pyr: m[2] === '뿔' }; };
const parts = (name, w) => { const { n, pyr } = solidN(name); const V = pyr ? n + 1 : 2 * n, E = pyr ? 2 * n : 3 * n; return w === '면' ? E - V + 2 : w === '모서리' ? E : V; };   // 오일러 공식

export const solve = {
  'course-mixed-calc'(q) {
    const t = text(q.q);
    if (!t.includes('가장 먼저')) return eqn(q);
    return only(q, (c) => c === t.match(/\(([^)]+)\)/)[1]);
  },
  'course-range'(q) {
    const t = text(q.q), R = [...t.matchAll(/(\d+) ?(?:cm|kg|세|권)? ?(이상|이하|초과|미만)/g)].map((m) => [+m[1], m[2]]);
    if (t.includes('수직선')) {
      const X = Object.fromEntries(labels(q.fig).map((l) => [l.x, +l.t])), [a, b] = [...q.fig.matchAll(/<circle cx="(\d+)"[^>]*fill="(#\w+)"/g)].map((m) => [X[m[1]], m[2] !== '#fff']);
      return only(q, (c) => c === `${a[0]} ${a[1] ? '이상' : '초과'} ${b[0]} ${b[1] ? '이하' : '미만'}`);
    }
    if (t.includes('자연수')) { let n = 0; for (let i = 1; i < 200; i++) if (R.every(([m, w]) => inR([i, 1], m, w))) n++; assert.equal(R.length, 2); return is(q, [n, 1]); }
    assert.equal(R.length, 1, t);
    return only(q, (c) => inR(N(c)[0], ...R[0]));
  },
  'course-divisor'(q) {
    const t = text(q.q), [a, b] = I(t);
    if (t.includes('최대공약수')) { let g = 0; for (let i = 1; i <= a; i++) if (!(a % i) && !(b % i)) g = i; return is(q, [g, 1]); }
    if (t.includes('최소공배수')) { let m = 1; while (m % a || m % b) m++; return is(q, [m, 1]); }
    if (t.includes('공배수')) return only(q, (c) => !(c % a) && !(c % b));
    if (t.includes('몇 개')) { let n = 0; for (let i = 1; i <= a; i++) if (!(a % i)) n++; return is(q, [n, 1]); }
    if (t.includes('배수')) return only(q, (c) => !(c % a));
    if (t.includes('약수')) return only(q, (c) => !(a % c));
    assert.fail(t);
  },
  'course-frac-add': eqn,
  'course-frac-mul'(q) { const t = text(q.q), m = t.match(/^(\d+)의 (\d+\/\d+)/); return m ? is(q, calc(`${m[1]} × ${m[2]}`)) : eqn(q); },
  'course-frac-decimal'(q) {
    const t = text(q.q);
    if (/가장 (큰|작은)/.test(t)) { const s = t.includes('큰') ? 1 : -1, all = [q.a, ...q.o].map((c) => calc(text(c))); return only(q, (c) => { const v = calc(c); return all.every((w) => s * (v[0] * w[1] - w[0] * v[1]) >= 0); }); }
    return is(q, calc(t.match(/^[\d./]+/)[0]));
  },
  'course-decimal-mul': eqn,
  'course-relation'(q) {
    const t = text(q.q), f = (c, n) => calc(c.replace('△ = ', '').replace('□', n));
    if (t.includes('알맞은 식')) { const k = I(t)[0], op = t.includes('나누어') ? '÷' : t.includes('많') ? '+' : t.includes('적') ? '−' : '×'; return only(q, (c) => c === `△ = □ ${op} ${k}`); }
    const [x, y] = q.fig.split('</tr>').slice(0, 2).map((r) => [...r.matchAll(/<td>(\d+)</g)].map((m) => +m[1])), fits = (c) => x.every((n, i) => same(f(c, n), [y[i], 1]));
    if (t.includes('식으로')) return only(q, fits);
    const rules = []; for (const op of '+−×÷') for (let k = 1; k < 40; k++) if (fits(`△ = □ ${op} ${k}`)) rules.push(`△ = □ ${op} ${k}`);
    assert.equal(rules.length, 1, `규칙이 하나가 아님: ${x} → ${y} ${rules}`);
    return is(q, f(rules[0], I(t)[0]));
  },
  'course-congruent'(q) {
    const t = text(q.q), { P, Q, to, nm } = match(q.fig), ang = (A, i) => { const a = A[i], b = A[(i + 1) % 3], c = A[(i + 2) % 3]; return Math.acos(((b[0] - a[0]) * (c[0] - a[0]) + (b[1] - a[1]) * (c[1] - a[1])) / dist(a, b) / dist(a, c)) * 180 / Math.PI; };
    let m;
    if ((m = t.match(/점 (.)의 대응점/))) return only(q, (c) => c === `점 ${to[m[1]]}`);
    if ((m = t.match(/변 (.)(.)의 대응변/))) return only(q, (c) => [...c.slice(2)].sort().join() === [to[m[1]], to[m[2]]].sort().join());
    if ((m = t.match(/각 (.)의 크기/))) {
      const g = labels(q.fig).filter((l) => l.t.endsWith('°'));
      g.forEach((l) => { const i = [0, 1, 2].sort((a, b) => dist([l.x, l.y], P[a]) - dist([l.x, l.y], P[b]))[0]; assert.ok(Math.abs(ang(P, i) - parseInt(l.t)) < 1.5, '각의 크기 표시가 그림과 다름'); });
      return only(q, (c) => Math.abs(parseInt(c) - ang(Q, Q.findIndex((p) => nm(p) === m[1]))) < 1.5);
    }
    if ((m = t.match(/변 (.)(.)의 길이/))) {
      const [a, b] = [m[1], m[2]].map((k) => P[P.findIndex((p) => to[nm(p)] === k)]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6];
      const l = labels(q.fig).filter((x) => x.t.endsWith('cm')).sort((x, y) => dist([x.x, x.y], mid) - dist([y.x, y.y], mid))[0];
      assert.ok(Math.abs(dist(a, b) / 12 - parseInt(l.t)) <= .51, '길이 표시가 그림과 다름');
      return is(q, [parseInt(l.t), 1]);
    }
    assert.fail(t);
  },
  'course-area'(q) {
    const t = text(q.q), v = (n) => val(q.fig, n); let m;
    if ((m = t.match(/^(\d+) (k?m|cm)²는 몇 (k?m|cm)²/))) { const L = { km: 1000 * 100, m: 100, cm: 1 }; return is(q, fr(+m[1] * L[m[2]] ** 2, L[m[3]] ** 2)); }
    if ((m = t.match(/한 변이 (\d+) cm인 정(.)각형/))) return is(q, [m[1] * SIDE[m[2]], 1]);
    if (t.includes('둘레')) return is(q, [2 * (t.includes('직') ? v('가로') + v('세로') : v('밑변') + v('옆 변')), 1]);
    if (/직사각형|정사각형/.test(t)) return is(q, [v('가로') * v('세로'), 1]);
    if (t.includes('평행')) return is(q, [v('밑변') * v('높이'), 1]);
    if (t.includes('삼각형')) return is(q, fr(v('밑변') * v('높이'), 2));
    if (t.includes('사다리꼴')) return is(q, fr((v('윗변') + v('아랫변')) * v('높이'), 2));
    if (t.includes('마름모')) return is(q, fr(v('한 대각선') * v('다른 대각선'), 2));
    assert.fail(t);
  },
  'course-chance'(q) {
    const t = text(q.q), red = (s) => (s.match(/class="r"/g) || []).length;
    if (t.includes('회전판')) { const s = t.includes('높은') ? 1 : -1, all = [q.a, ...q.o].map(red); return only(q, (_, c) => all.every((n) => s * (red(c) - n) >= 0) && all.filter((n) => n === red(c)).length === 1); }
    assert.equal((q.fig.match(/<circle/g) || []).length, 8);
    const r = red(q.fig), n = t.includes('파란') ? 8 - r : r;
    if (t.includes('수로')) return is(q, fr(n, 8));
    return only(q, (c) => c === (n === 0 ? '불가능하다' : n === 8 ? '확실하다' : n === 4 ? '반반이다' : n < 4 ? '~아닐 것 같다' : '~일 것 같다'));
  },
  'course-box'(q) {
    const t = text(q.q); let m;
    if ((m = t.match(/한 모서리가 (\d+)/))) return is(q, [m[1] * 12, 1]);
    if (t.includes('합은')) return is(q, [4 * (val(q.fig, '가로') + val(q.fig, '세로') + val(q.fig, '높이')), 1]);
    boxCheck(q.fig);
    const axis = (s) => [0, 1, 2].filter((k) => new Set([...s].map((c) => BOXV[c][k])).size === 1);
    if ((m = t.match(/면 ([ㄱ-ㅎ]{4})/))) return only(q, (c) => { const a = axis(m[1]), b = axis(c.slice(2)); assert.equal(b.length, 1, c); return a[0] === b[0] && ![...c.slice(2)].some((x) => m[1].includes(x)); });
    if ((m = t.match(/모서리 ([ㄱ-ㅎ]{2})/))) return only(q, (c) => { assert.equal(axis(c.slice(4)).length, 2, c); return axis(c.slice(4)).join() === axis(m[1]).join(); });
    assert.fail(t);
  },
  'course-frac-div'(q) {
    const t = text(q.q);
    if (t.includes('곱셈으로')) { const e = t.match(/^[\d/]+ ÷ [\d/]+/)[0]; return only(q, (c) => same(calc(c), calc(e))); }
    return t.includes('몫을') ? is(q, calc(t.split('의')[0])) : eqn(q);
  },
  'course-decimal-div'(q) { const t = text(q.q); return t.includes('몫을') ? is(q, calc(t.split('의')[0])) : eqn(q); },
  'course-ratio'(q) {
    const t = text(q.q), n = I(t); let m;
    if ((m = t.match(/^(.+?) (\d+)개와 (.+?) (\d+)개가 있습니다\. (.*)$/))) {
      const v = { [m[1]]: m[2], [m[3]]: m[4] }, s = m[5], x = (k) => k.replace(/ 수$/, ''); let r;
      if ((r = s.match(/^(.+ 수)와 (.+ 수)의 비/))) r = [x(r[1]), x(r[2])]; else if ((r = s.match(/^(.+ 수)에 대한 (.+ 수)의 비/))) r = [x(r[2]), x(r[1])]; else if ((r = s.match(/^(.+ 수)의 (.+ 수)에 대한 비/))) r = [x(r[1]), x(r[2])];
      return only(q, (c) => c === `${v[r[0]]} : ${v[r[1]]}`);
    }
    if (t.includes('기준량')) return is(q, [n[1], 1]);
    if (t.includes('비교하는 양')) return is(q, [n[0], 1]);
    if (t.includes('백분율')) return is(q, fr(n[0] * 100, n[1]));
    if (t.includes('비율을')) return is(q, fr(n[0], n[1]));
    if (t.includes('할인율')) return is(q, fr((n[0] - n[1]) * 100, n[0]));
    if (t.includes('할인합니다')) return is(q, fr(n[0] * (100 - n[1]), 100));
    assert.fail(t);
  },
  'course-proportion'(q) {
    const t = text(q.q), n = I(t);
    if (t.includes('□')) { const s = t.match(/(\S+) : (\S+) = (\S+) : (\S+)/).slice(1); return only(q, (c) => { const v = s.map((x) => (x === '□' ? +c : +x)); return v[0] * v[3] === v[1] * v[2]; }); }
    if (t.includes('비율이 같은')) return only(q, (c) => { const v = I(c); return v[0] * n[1] === v[1] * n[0]; });
    if (t.includes('간단한')) { const [a, b] = t.match(/^(\S+) : (\S+)/).slice(1).map(calc); return only(q, (c) => { const v = I(c); return gcd(...v) === 1 && same(fr(v[0], v[1]), fr(a[0] * b[1], a[1] * b[0])); }); }
    if (t.includes('구슬')) return is(q, fr(n[0] * (/ 형은 /.test(t) ? n[1] : n[2]), n[1] + n[2]));
    if (t.includes('필요합니다')) return is(q, fr(n[1] * n[2], n[0]));
    assert.fail(t);
  },
  'course-solid'(q) {
    const t = text(q.q); let m;
    if (t.includes('이름은')) { const n = pts(q.fig.match(/class="base" points="([^"]+)"/)[1]).length, top = +q.fig.match(/data-top="(\d)"/)[1]; return only(q, (c) => { const s = solidN(c); return s.n === n && s.pyr === (top === 1); }); }
    if ((m = t.match(/^(.각(?:기둥|뿔))의 (면|모서리|꼭짓점)/))) return is(q, [parts(m[1], m[2]), 1]);
    if ((m = t.match(/^(면|모서리|꼭짓점)[이가] (\d+)개인 (각기둥|각뿔)/))) return only(q, (c) => c.endsWith(m[3].slice(1)) && parts(c, m[1]) === +m[2]);
    assert.fail(t);
  },
  'course-net'(q) {
    const t = text(q.q), n = I(t);
    if (t.includes('접으면')) {
      const B = [...q.fig.matchAll(/class="base" points="([^"]+)"/g)].map((m) => pts(m[1])), S = (q.fig.match(/class="side"/g) || []).length;
      assert.equal(B.length, 2); B.forEach((b) => { assert.equal(b.length, S); b.forEach((p, i) => assert.ok(Math.abs(dist(p, b[(i + 1) % S]) - dist(b[0], b[1])) < .1, '밑면이 정다각형이 아님')); b.forEach((p) => assert.ok(p[0] >= 0 && p[0] <= 300 && p[1] >= 0 && p[1] <= 248, `그림 밖으로 나감 ${p}`)); });
      return only(q, (c) => solidN(c).n === S);
    }
    if (t.includes('옆면의 가로')) return is(q, mulF(2, val(q.fig, '반지름'), piOf(t)));
    if (t.includes('밑면의 반지름')) { const w = num(labels(q.fig).map((l) => l.t).join(' ').match(/가로 ([\d.]+) cm/)[1]), p = piOf(t); return is(q, fr(w[0] * p[1], w[1] * p[0] * 2)); }
    const m = t.match(/한 변 (\d+) cm인 정(.)각형/); return is(q, [m[1] * SIDE[m[2]], 1]);
  },
  'course-circle'(q) {
    const t = text(q.q), p = piOf(t); let m;
    if ((m = t.match(/원주가 ([\d.]+) cm인 원의 (지름|반지름)/))) { const w = num(m[1]); return is(q, fr(w[0] * p[1], w[1] * p[0] * (m[2] === '지름' ? 1 : 2))); }
    const L = labels(q.fig).map((l) => l.t).join(' '), d = L.includes('반지름') ? [2 * I(L)[0], 1] : [I(L)[0], 1];
    return is(q, t.includes('넓이') ? mulF(d, d, p, [1, 4]) : mulF(d, p));
  },
  'course-volume'(q) {
    const t = text(q.q), n = I(t); let m;
    if ((m = t.match(/^(\d+) (c?m)³는 몇/))) return is(q, m[2] === 'm' ? [m[1] * 1e6, 1] : fr(+m[1], 1e6));
    if (t.includes('정육면체')) return is(q, [t.includes('부피') ? n[0] ** 3 : 6 * n[0] ** 2, 1]);
    const a = val(q.fig, '가로'), b = val(q.fig, '세로');
    if (t.includes('□')) return is(q, fr(n[0], a * b));
    const h = val(q.fig, '높이');
    return is(q, [t.includes('부피') ? a * b * h : 2 * (a * b + b * h + a * h), 1]);
  },
};
