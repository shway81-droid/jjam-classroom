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

/* ── 3~4학년 (2026-12-28) ── */
const DIG = '영일이삼사오육칠팔구';
// 한글로 읽은 수 → 수. '삼만 이백오' → 30205
function hangul(s) {
  let total = 0;
  for (const part of s.split(' ')) {
    const m = part.match(/^([일이삼사오육칠팔구십백천]+)(만|억|조)?$/); assert.ok(m, `읽을 수 없음: ${s}`);
    let v = 0, d = 0;
    for (const c of m[1]) { const u = { 십: 10, 백: 100, 천: 1000 }[c]; if (u) { v += (d || 1) * u; d = 0; } else d = DIG.indexOf(c); }
    total += (v + d) * ({ 만: 1e4, 억: 1e8, 조: 1e12 }[m[2]] || 1);
  }
  return total;
}
const sayDec = (s) => { const m = s.match(/^([영일이삼사오육칠팔구]) 점 ([영일이삼사오육칠팔구]+)$/); return m ? num(`${DIG.indexOf(m[1])}.${[...m[2]].map((c) => DIG.indexOf(c)).join('')}`) : null; };
const less = (a, b) => a[0] * b[1] < b[0] * a[1];
// '가장 큰/작은' — 보기 넷 가운데 끝에 있는 것이 정답 하나뿐인가
const extreme = (q, read = (c) => calc(c)) => { const big = /가장 큰/.test(text(q.q)), all = [q.a, ...q.o].map((c) => read(text(c))); only(q, (c) => { const v = read(c); return all.filter((w) => (big ? !less(v, w) : !less(w, v))).length === 4; }); };
const secs = (s) => { const g = (u) => +(s.match(new RegExp(`(\\d+)${u}`)) || [0, 0])[1]; assert.ok(/\d+(초|분|시간)/.test(s), s); return (g('시간') || g('시')) * 3600 + g('분') * 60 + g('초'); };
const amount = (s) => { const g = (u) => +(s.match(new RegExp(`(\\d+) ${u}(?![a-zA-Z])`)) || [0, 0])[1]; return (g('L') + g('kg')) * 1000 + g('mL') + g('g') + g('t') * 1e6; };
const unitOf = (s) => (/L/.test(s) ? 'L' : 'g');
const paths = (fig) => [...fig.matchAll(/<path d="M([\d.-]+),([\d.-]+)L([\d.-]+),([\d.-]+)"/g)].map((m) => [[+m[1], +m[2]], [+m[3], +m[4]]]);
const circles = (fig) => [...fig.matchAll(/<circle(?: class="(\w+)")? cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)"/g)].map((m) => ({ k: m[1], x: +m[2], y: +m[3], r: +m[4] }));
const poly1 = (fig) => pts(fig.match(/<polygon[^>]*points="([^"]+)"/)[1]);
const corner = (P, i) => { const n = P.length, p = P[i], a = P[(i + 1) % n], b = P[(i + n - 1) % n], t = Math.abs(Math.atan2(a[1] - p[1], a[0] - p[0]) - Math.atan2(b[1] - p[1], b[0] - p[0])) * 180 / Math.PI; return t > 180 ? 360 - t : t; };
const nearest = (P, l) => P.map((p, i) => [dist(p, [l.x, l.y - 6]), i]).sort((a, b) => a[0] - b[0])[0][1];
const inBox = (fig) => { const [, w, h] = fig.match(/viewBox="0 0 (\d+) (\d+)"/); labels(fig).forEach((l) => assert.ok(l.x > 5 && l.x < w - 5 && l.y > 8 && l.y < +h + 1, `글자가 그림 밖: ${l.t} ${l.x},${l.y}`)); };
// 그림의 각도 글자가 실제 모양과 맞는지 보고, □ 자리의 각을 잰다
function squareAngle(fig) {
  const P = poly1(fig); let box;
  inBox(fig);
  labels(fig).forEach((l) => { const a = corner(P, nearest(P, l)); if (l.t === '□') box = a; else assert.ok(Math.abs(a - parseInt(l.t)) < 1.2, `각도 글자와 그림이 다름 ${l.t} ${a}`); });
  return Math.round(box);
}
const triName = (v) => (v.some((x) => x > 90) ? '둔각삼각형' : v.some((x) => x === 90) ? '직각삼각형' : '예각삼각형');
// 막대·꺾은선그래프 → { 이름: 값 }, 한 칸의 크기
function readAxis(fig) {
  const L = labels(fig), left = L.filter((l) => l.x === 40).sort((a, b) => b.y - a.y), u = +left[1].t / 5, val = (y) => { const v = (190 - y) / 17; assert.ok(Math.abs(v - Math.round(v)) < 1e-9, '눈금에 맞지 않음'); return Math.round(v) * u; };
  assert.equal(+left[0].t, 0); assert.equal(+left[2].t, 10 * u);
  const names = L.filter((l) => l.y === 211), marks = fig.includes('class="bar"') ? [...fig.matchAll(/class="bar" x="([\d.]+)" y="([\d.]+)" width="34" height="([\d.]+)"/g)].map((m) => { assert.equal(+m[2] + +m[3], 190); return { x: +m[1] + 17, y: +m[2] }; }) : circles(fig).filter((c) => c.k === 'pt');
  assert.equal(names.length, marks.length); marks.forEach((m, i) => assert.ok(Math.abs(m.x - names[i].x) < .01));
  return { u, n: names.map((l) => l.t), v: marks.map((m) => val(m.y)) };
}
function readPicto(fig) {
  const L = labels(fig), key = L.filter((l) => l.y === 233).map((l) => parseInt(l.t)), names = L.filter((l) => l.x === 54); assert.equal(names.length, 4);
  return names.map((l) => { const c = circles(fig).filter((k) => k.k && Math.abs(k.y - (l.y - 7)) < 1); c.forEach((k) => assert.ok(k.x + k.r < 506, '그림이 칸 밖으로 나감')); return { n: l.t, v: c.reduce((s, k) => s + key[k.k === 'big' ? 0 : 1], 0) }; });
}
const blankEq = (q) => { const e = text(q.q).split('□에')[0].trim(); only(q, (c) => { const [a, b] = e.replace('□', c).split(' = '); return same(calc(a), calc(b)); }); };
const slope = (s) => Math.atan2(s[1][1] - s[0][1], s[1][0] - s[0][0]) * 180 / Math.PI;

Object.assign(solve, {
  'course-add3'(q) {
    const t = text(q.q), n = I(t); [n[0], n[1], parseInt(q.a)].forEach((x) => assert.ok(x < 2000));
    if (t.includes('□')) return blankEq(q);
    if (t.includes('= ?')) return eqn(q);
    return is(q, [t.includes('모두') ? n[0] + n[1] : Math.abs(n[0] - n[1]), 1]);
  },
  'course-frac-kind'(q) {
    const t = text(q.q), P = (c) => { const m = c.match(/^(?:(\d+) )?(\d+)\/(\d+)$/); assert.ok(m, c); return { w: m[1] && +m[1], n: +m[2], d: +m[3] }; }, ok = (c, k) => { const f = P(c); return k === '대분수' ? !!f.w && f.n < f.d : f.w ? false : k === '진분수' ? f.n < f.d : k === '가분수' ? f.n >= f.d : f.n === 1; };
    if (t.includes('어느 것')) return only(q, (c) => ok(c, t.split('는')[0]));
    if (t.includes('가장')) return extreme(q);
    const v = calc(t.split('나타내면?')[1].trim()), k = t.slice(0, 3); assert.ok(ok(text(q.a), k)); return only(q, (c) => ok(c, k) && same(calc(c), v));
  },
  'course-compass'(q) {
    const t = text(q.q), n = I(t);
    if (t.includes('어느 것')) {
      inBox(q.fig);
      const [c] = circles(q.fig), L = labels(q.fig).filter((l) => l.t !== 'ㅇ'), at = (k) => { const l = L.find((x) => x.t === k), d = dist([l.x, l.y - 6], [c.x, c.y]); return [c.x + (l.x - c.x) * c.r / d, c.y + (l.y - 6 - c.y) * c.r / d]; }, segs = paths(q.fig);
      return only(q, (o) => { const [a, b] = o.slice(3), A = a === 'ㅇ' ? [c.x, c.y] : at(a), B = b === 'ㅇ' ? [c.x, c.y] : at(b); assert.ok(segs.some(([p, r]) => (dist(p, A) < 3 && dist(r, B) < 3) || (dist(p, B) < 3 && dist(r, A) < 3)), `그리지 않은 선분 ${o}`); return t.includes('반지름은') ? a === 'ㅇ' : a !== 'ㅇ' && dist(A, B) > 2 * c.r - 1; });
    }
    if (t.includes('맞닿게')) { inBox(q.fig); const C = circles(q.fig).filter((c) => c.r > 10), s = paths(q.fig)[0]; assert.equal(C.length, n[1]); return is(q, [Math.round(dist(...s) / C[0].r) * n[0], 1]); }
    if (t.includes('정사각형')) return is(q, fr(parseInt(labels(q.fig)[0].t), 2));
    return is(q, t.includes('벌려야') || t.includes('원의 반지름은') ? fr(n[0], 2) : [2 * n[0], 1]);
  },
  'course-seconds'(q) {
    const t = text(q.q), eq = (v) => only(q, (c) => secs(c) === v);
    if (t.includes('시계가')) {
      const turn = (k) => { const m = q.fig.match(new RegExp(`class="${k}" d="M110,110L([\\d.]+),([\\d.]+)"`)); return ((Math.atan2(m[2] - 110, m[1] - 110) / 2 / Math.PI + .25 + 1) % 1); };
      const s = Math.round(turn('s') * 60) % 60, m = Math.round(turn('m') * 60 - s / 60), h = (Math.round(turn('h') * 12 - m / 60 - s / 3600) + 12) % 12 || 12;
      return eq(h % 13 * 3600 + m * 60 + s);
    }
    if (t.includes('몇 초일까요')) return eq(secs(t.split('는')[0]));
    if (t.includes('몇 분')) return eq(I(t)[0]);
    if (t.includes('= ?')) { const [a, b] = t.replace(' = ?', '').split(/ [+−] /).map(secs); return eq(t.includes('+') ? a + b : a - b); }
    const a = secs(t.match(/\d+시 \d+분 \d+초/)[0]), r = t.split('에 시작해서')[1];
    return eq(t.includes('끝난') ? a + secs(r) : secs(r) - a);
  },
  'course-litre'(q) {
    const t = text(q.q), same1 = (v) => only(q, (c) => { assert.ok(!/ (mL|g)/.test(c) || +c.match(/(\d+) (mL|g)/)[1] < 1000, c); return amount(c) === v && unitOf(c) === unitOf(t); });
    if (t.includes('몇 kg')) return only(q, (c) => +c.replace(' kg', '') === I(t)[0] * 1000);
    if (t.includes('몇 t')) return only(q, (c) => +c.replace(' t', '') * 1000 === I(t)[0]);
    const v = [...t.matchAll(/(?:\d+ (?:L|kg)(?: \d+ (?:mL|g)(?![a-z]))?|\d+ (?:mL|g))/g)].map((m) => amount(m[0])); assert.equal(v.length, 2, t);
    return same1(/ \+ |모두/.test(t) ? v[0] + v[1] : v[0] - v[1]);
  },
  'course-estimate'(q) {
    const t = text(q.q), V = (s) => { const v = calc(s); return v[0] / v[1]; };
    if (t.includes('알맞은 식')) { const n = I(t), gap = (c) => { const m = I(c); assert.ok(m.every((x) => x % 100 === 0)); return Math.abs(m[0] - n[0]) + Math.abs(m[1] - n[1]); }; return only(q, (c) => gap(c) < 20 && c.includes(t.includes('+') ? '+' : '−')); }
    if (t.includes('보다 큰')) { const L = I(t)[0]; [q.a, ...q.o].forEach((c) => assert.ok(Math.abs(V(c) - L) > 60)); return only(q, (c) => V(c) > L); }
    const real = t.includes('원인') ? I(t)[0] * I(t)[1] : V(t.match(/^[\d ]+[+−×÷] \d+/)[0]), all = [q.a, ...q.o].map((c) => parseInt(c)).sort((a, b) => Math.abs(a - real) - Math.abs(b - real));
    assert.ok(Math.abs(all[0] - real) * 2.5 < Math.abs(all[1] - real), `둘 다 가까움 ${t} ${all}`);
    return only(q, (c) => parseInt(c) === all[0]);
  },
  'course-tenth'(q) {
    const t = text(q.q);
    if (t.includes('색칠한')) { const R = [...q.fig.matchAll(/<rect[^>]*fill="(#\w+)"/g)].map((m) => m[1]); assert.equal(R.length % 10, 0); return is(q, fr(R.filter((c) => c !== '#fff').length, 10)); }
    if (t.includes('가장')) return extreme(q);
    if (t.includes('읽은')) return only(q, (c) => { const v = sayDec(c); return v && same(v, num(t.match(/^\d\.\d/)[0])); });
    if (t.includes('개인 수는')) return is(q, fr(I(t)[2], 10));
    if (t.includes('몇 개')) return is(q, mulF(num(t.match(/^\d\.\d/)[0]), 10));
    if (t.includes('mm')) { const c = +(t.match(/(\d+) cm /) || [0, 0])[1]; return is(q, fr(c * 10 + +t.match(/(\d+) mm/)[1], 10)); }
    return is(q, calc(t.match(/^[\d./]+/)[0]));
  },
  'course-decimal-size'(q) {
    const t = text(q.q); let m;
    if (t.includes('가장')) return extreme(q);
    if (t.includes('읽은')) return only(q, (c) => { const v = sayDec(c), s = t.match(/^\d\.\d+/)[0]; return v && same(v, num(s)) && c.split(' 점 ')[1].length === s.length - 2; });
    if ((m = t.match(/^(\d\.\d+)에서 (\d)/))) { const i = m[1].indexOf(m[2]); assert.equal(m[1].lastIndexOf(m[2]), i); return is(q, fr(+m[2], 10 ** (i - 1))); }
    if (t.includes('개인 수')) return is(q, [...t.matchAll(/([\d.]+)[이가] (\d)개/g)].reduce((s, x) => { const v = mulF(num(x[1]), +x[2]); return fr(s[0] * v[1] + v[0] * s[1], s[1] * v[1]); }, [0, 1]));
    m = t.match(/^([\d.]+)의 (10배|1\/10)/); return is(q, mulF(num(m[1]), m[2] === '10배' ? 10 : [1, 10]));
  },
  'course-triangle'(q) {
    const t = text(q.q), n = I(t);
    if (t.startsWith('세 각')) { assert.equal(n[0] + n[1] + n[2], 180); const eq = n[0] === n[1] && n[1] === n[2]; return only(q, (c) => (c === '정삼각형' ? eq : c === triName(n))); }
    if (t.includes('될 수 있는')) return only(q, (c) => { const v = I(c).sort((a, b) => a - b); assert.ok(v[0] + v[1] > v[2], c); return v[0] === v[1] || v[1] === v[2]; });
    if (t.includes('□')) { const P = poly1(q.fig); assert.ok(Math.abs(dist(P[0], P[2]) - dist(P[1], P[2])) < .1); return is(q, [squareAngle(q.fig), 1]); }
    if (t.startsWith('그림')) { const P = poly1(q.fig), v = [0, 1, 2].map((i) => Math.round(corner(P, i))); assert.equal(q.fig.includes('class="sq"'), v.includes(90)); assert.ok(v.every((x) => x === 90 || Math.abs(x - 90) >= 10), v.join()); return only(q, (c) => (c === '정삼각형' ? v.every((x) => x === 60) : c === triName(v))); }
    if (t.includes('나머지 한 변')) { assert.ok(2 * n[0] > n[1]); return is(q, [2 * n[0] + n[1], 1]); }
    return is(q, t.includes('한 변은') ? fr(n[0], 3) : [3 * n[0], 1]);
  },
  'course-quad'(q) {
    const t = text(q.q), n = I(t);
    if (t.startsWith('그림')) {
      const P = poly1(q.fig), e = [0, 1, 2, 3].map((i) => dist(P[i], P[(i + 1) % 4])), par = (i) => { const a = slope([P[i], P[i + 1]]), b = slope([P[i + 2], P[(i + 3) % 4]]); return Math.abs(((a - b) % 180 + 180 + 1) % 180 - 1) < .5; };
      const eq = e.every((x) => Math.abs(x - e[0]) < .5), sq = [0, 1, 2, 3].every((i) => Math.abs(corner(P, i) - 90) < .5), p = [par(0), par(1)];
      P.forEach((x) => assert.ok(x[0] >= 5 && x[0] <= 355 && x[1] >= 5 && x[1] <= 195, '그림 밖')); if (!eq) assert.ok(Math.max(...e) - Math.min(...e) > 10, '네 변이 같아 보임'); if (!sq) assert.ok(Math.abs(corner(P, 0) - 90) > 8, '직각처럼 보임');
      const is4 = (c) => ({ 사다리꼴: p[0] || p[1], 평행사변형: p[0] && p[1], 마름모: eq, 직사각형: sq, 정사각형: eq && sq }[c] || false);
      return only(q, (c) => is4(c) === !t.includes('아닌'));
    }
    if (t.includes('□')) { const P = poly1(q.fig); if (t.includes('마름모')) assert.ok(Math.abs(dist(P[0], P[1]) - dist(P[1], P[2])) < .5); P.forEach((x) => assert.ok(x[0] >= 5 && x[0] <= 355)); return is(q, [squareAngle(q.fig), 1]); }
    if (t.includes('마름모의')) return is(q, [4 * n[0], 1]);
    return is(q, t.includes('평행사변형') ? [2 * (n[0] + n[1]), 1] : fr(n[0], 4));
  },
  'course-pictograph'(q) {
    const t = text(q.q), n = I(t);
    if (t.includes('나타낼까요')) return only(q, (c) => { const m = I(c); assert.ok(m[1] < 10); return n[0] * m[0] + n[1] * m[1] === n[2]; });
    const g = readPicto(q.fig), s = t.replace(/ 마을| 농장/g, ''), who = g.filter((x) => s.includes(x.n)).sort((a, b) => s.indexOf(a.n) - s.indexOf(b.n));
    if (t.includes('가장')) { const v = g.map((x) => x.v), best = g[v.indexOf((t.includes('많은') ? Math.max : Math.min)(...v))]; return only(q, (c) => c.replace(/ 마을| 농장/, '') === best.n); }
    if (t.includes('모두')) return is(q, [who[0].v + who[1].v, 1]);
    if (t.includes('더 많')) return is(q, [who[0].v - who[1].v, 1]);
    assert.equal(who.length, 1); return is(q, [who[0].v, 1]);
  },
  'course-bar-line'(q) {
    const t = text(q.q), g = readAxis(q.fig);
    if (t.includes('한 칸')) return is(q, [g.u, 1]);
    if (t.includes('때는')) { const up = /늘어난|올라간|자란/.test(t) ? 1 : -1, d = g.v.slice(1).map((x, i) => (x - g.v[i]) * up), m = Math.max(...d); assert.ok(m > 0); return only(q, (c) => { const i = g.n.findIndex((n, k) => new RegExp(`^${n}[과와] ${g.n[k + 1]} 사이$`).test(c)); assert.ok(i >= 0, c); return d[i] === m; }); }
    const who = g.n.map((n, i) => ({ i, at: t.replace(/요일/g, '').search(new RegExp(`(^| )${n}`)) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at);
    if (t.includes('더 많')) return is(q, [g.v[who[0].i] - g.v[who[1].i], 1]);
    assert.equal(who.length, 1, t); return is(q, [g.v[who[0].i], 1]);
  },
  'course-big-number'(q) {
    const t = text(q.q), n = I(t); let m;
    if (t.includes('읽은')) return only(q, (c) => hangul(c) === n[0]);
    if (t.includes('쓴 것')) return only(q, (c) => +c === hangul(t.split(' 수로')[0]));
    if (t.includes('가장')) return extreme(q, (c) => [+c, 1]);
    if ((m = t.match(/^(\d+)에서 (\d)/))) { const i = m[1].indexOf(m[2]); assert.equal(m[1].lastIndexOf(m[2]), i); return only(q, (c) => c === m[2] + '0'.repeat(m[1].length - 1 - i)); }
    if (t.includes('뛰어')) { const v = [...t.matchAll(/(\d+)만/g)].map((x) => +x[1]); assert.equal(v.length, 4); assert.ok(v[2] - v[1] === v[0] && v[3] - v[2] === v[0]); return only(q, (c) => c === `${v[3] + v[0]}만`); }
    if ((m = t.match(/만이 (\d+)개, 일이 (\d+)개/))) return only(q, (c) => +c === m[1] * 10000 + +m[2]);
    assert.fail(t);
  },
  'course-div2'(q) {
    const t = text(q.q), n = I(t);
    if (t.includes('= ?')) return eqn(q);
    if (t.includes('어떤 수')) return is(q, [n[0] * n[1] + n[2], 1]);
    const d = n.length > 2 ? n[2] : n[1], r = n[0] % d, k = Math.floor(n[0] / d); assert.ok(d > 11 && d < 100 && n[0] < 1000);
    if (t.includes('몫과')) return only(q, (c) => c === `몫 ${k}, 나머지 ${r}`);
    return is(q, [t.includes('적어도') ? k + (r ? 1 : 0) : r, 1]);
  },
  'course-frac-same': eqn,
  'course-decimal-add'(q) {
    const t = text(q.q);
    if (t.includes('□')) return blankEq(q);
    if (t.includes('= ?')) return eqn(q);
    const [a, b] = N(t), k = t.includes('모두') ? 1 : -1; return is(q, fr(a[0] * b[1] + k * b[0] * a[1], a[1] * b[1]));
  },
  'course-pattern'(q) {
    const t = text(q.q), bal = (c) => { const [a, b] = c.split(' = '); return same(calc(a), calc(b)); };
    if (t.includes('등호')) return only(q, bal);
    if (!q.fig) return blankEq(q);
    const E = [...q.fig.matchAll(/<td>([^<]+)<\/td>/g)].map((m) => m[1]); E.slice(0, 3).forEach((e) => assert.ok(bal(e), e));
    const v = E.slice(0, 3).map(I), nx = v[2].map((x, i) => { assert.equal(v[1][i] - v[0][i], x - v[1][i], '규칙이 일정하지 않음'); return 2 * x - v[1][i]; }), op = E[0].match(/[+−×÷]/)[0];
    if (E.length === 4) { assert.equal(E[3], `${nx[0]} ${op} ${nx[1]} = □`); return is(q, [nx[2], 1]); }
    [q.a, ...q.o].forEach((c) => assert.ok(bal(c), `계산이 틀린 보기 ${c}`)); return only(q, (c) => c === `${nx[0]} ${op} ${nx[1]} = ${nx[2]}`);
  },
  'course-line'(q) {
    const t = text(q.q), n = I(t);
    if (t.startsWith('그림')) {
      inBox(q.fig); const [A, B] = circles(q.fig), [s] = paths(q.fig), L = labels(q.fig), nm = (p) => L.find((l) => Math.abs(l.x - p.x) < 1).t, over = (p) => Math.min(dist(s[0], [p.x, p.y]), dist(s[1], [p.x, p.y])) > 20, a = nm(A), b = nm(B), k = [over(A), over(B)];
      return only(q, (c) => { const m = c.match(/^(\S+) (.)(.)$/), first = m[2] === a; return m[1] === '선분' ? !k[0] && !k[1] : m[1] === '직선' ? k[0] && k[1] : first ? !k[0] && k[1] : k[0] && !k[1]; });
    }
    if (t.startsWith('점')) { const [a, b] = [...t.matchAll(/점 ([ㄱ-ㅎ])/g)].map((m) => m[1]); return only(q, (c) => c === (t.includes('시작') ? `반직선 ${a}${b}` : t.includes('양쪽') ? `직선 ${a}${b}` : `선분 ${a}${b}`)); }
    if (t.includes('각형')) return is(q, [{ ...SIDE, 구: 9 }[t[0]], 1]);
    const c = circles(q.fig); let k = 0; for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) k++; return is(q, [k, 1]);
  },
  'course-parallel'(q) {
    const t = text(q.q); inBox(q.fig);
    if (t.includes('사이의 거리')) { const s = paths(q.fig).filter(([a, b]) => a[1] !== b[1]), L = labels(q.fig); assert.equal(s.length, 4); s.forEach(([a, b]) => { const l = L.find((x) => Math.abs(x.x - (a[0] + b[0]) / 2) < 2); assert.ok(l, '길이 글자 없음'); if (a[0] === b[0]) only(q, (c) => c === l.t); }); return; }
    const S = paths(q.fig), L = labels(q.fig), nm = (s) => L.find((l) => dist([l.x, l.y - 7], s[1]) < 18).t, ref = S.find((s) => nm(s) === t.match(/직선 (.)/)[1]);
    return only(q, (c) => { const s = S.find((x) => nm(x) === c.slice(3)), d = Math.abs(((slope(s) - slope(ref)) % 180 + 180) % 180), off = t.includes('평행') ? Math.min(d, 180 - d) : Math.abs(d - 90); assert.ok(off < 1.2 || off > 15, `헷갈리는 직선 ${off}`); return off < 1.2; });
  },
  'course-angle'(q) {
    const t = text(q.q), n = I(t);
    if (t.includes('= ?')) return is(q, [t.includes('+') ? n[0] + n[1] : n[0] - n[1], 1]);
    if (t.includes('사각형')) return is(q, [360 - n[0] - n[1] - n[2], 1]);
    if (t.includes('삼각형')) return is(q, [squareAngle(q.fig), 1]);
    if (t.includes('각도기')) {
      const [, x, ex, ey] = q.fig.match(/class="ray" d="M(\d+),190L180,190L([\d.]+),([\d.]+)"/).map(Number), th = Math.atan2(190 - ey, ex - 180) * 180 / Math.PI, a = Math.round(x > 180 ? th : 180 - th);
      const cls = x > 180 ? 'in' : 'out';   // 놓인 변이 0인 눈금으로 읽는다
      for (const m of q.fig.matchAll(new RegExp(`class="${cls}" x="([\\d.]+)" y="([\\d.]+)"[^>]*>(\\d+)<`, 'g'))) { const w = Math.atan2(190 - (m[2] - 4), m[1] - 180) * 180 / Math.PI; assert.ok(Math.abs((x > 180 ? w : 180 - w) - m[3]) < .6, '각도기 눈금'); }
      return is(q, [a, 1]);
    }
    if (t.includes('직선 위')) { inBox(q.fig); return is(q, [180 - labels(q.fig).filter((l) => l.t !== '□').reduce((s, l) => s + parseInt(l.t), 0), 1]); }
    assert.fail(t);
  },
});
