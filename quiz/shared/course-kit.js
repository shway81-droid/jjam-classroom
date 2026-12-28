/* shared/course-kit.js — 교과 퀴즈가 문제를 만들 때 쓰는 도구. 화면(DOM)을 건드리지 않는다.
   그래서 scripts/course.test.mjs 가 node 에서 그대로 돌려 정답을 다시 계산해 본다. */
'use strict';

var CK = {
  // rnd 는 0 이상 1 미만을 돌려주는 함수(보통 Math.random)
  int: function (rnd, a, b) { return a + Math.floor(rnd() * (b - a + 1)); },
  pick: function (rnd, arr) { return arr[Math.floor(rnd() * arr.length)]; },
  shuffle: function (rnd, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  },
  gcd: function (a, b) { while (b) { var t = a % b; a = b; b = t; } return a; },
  lcm: function (a, b) { return a / CK.gcd(a, b) * b; },

  /* 후보에서 쓸 만한 오답 셋을 고른다. ok(후보) 가 참인 것만, 서로 겹치지 않게. 모자라면 null(문제를 다시 만든다). */
  wrongs: function (rnd, answer, cands, ok) {
    var out = [];
    CK.shuffle(rnd, cands).forEach(function (c) {
      if (out.length < 3 && c !== answer && out.indexOf(c) < 0 && (!ok || ok(c))) out.push(c);
    });
    return out.length === 3 ? out : null;
  },

  /* 한 판에 낼 문제를 뽑는다. 유형이 여럿이면 골고루 돌아가며, 같은 문제는 두 번 내지 않는다.
     문장이 늘 같은 유형('가장 큰 분수는?')이 있어 그림과 정답까지 보고 같은 문제인지 가린다. */
  draw: function (def, total, rnd) {
    if (def.pool) return CK.shuffle(rnd, def.pool).slice(0, total);
    var types = CK.shuffle(rnd, def.types), seen = {}, qs = [];
    for (var i = 0; qs.length < total && i < 2000; i++) {
      var q = types[qs.length % types.length](rnd), key = q && [q.q, q.fig, q.a].join('|');
      if (q && !seen[key]) { seen[key] = 1; qs.push(q); }
    }
    return qs;
  },

  // 받침에 맞춘 조사 — josa('육', '을', '를'), 숫자는 읽는 소리로(6 → 육 → 을)
  josa: function (word, withB, without) {
    var c = String(word).slice(-1);
    if (/[0-9]/.test(c)) return '013678'.indexOf(c) >= 0 ? withB : without;
    var k = c.charCodeAt(0) - 0xAC00;
    return k >= 0 && k < 11172 && k % 28 ? withB : without;
  },
  ro: function (n) { return '036'.indexOf(String(n).slice(-1)) >= 0 ? '으로' : '로'; },

  /* 위아래로 쓰는 분수. 가운데 빗금은 눈에 안 보이지만 글자로 남아, 12/3 과 1/23 이 같은 글자('123')로 읽히지 않는다. */
  frac: function (n, d) {
    return '<span class="cq-f"><i>' + n + '</i><b>/</b><i>' + d + '</i></span>';
  },

  // 대분수·자연수로 정리한 수. 6/4 → 1 1/2
  num: function (n, d) {
    var g = CK.gcd(n, d), r;
    n /= g; d /= g; r = n % d;
    if (!r) return String(n / d);
    return n < d ? CK.frac(n, d) : '<span class="cq-m">' + Math.floor(n / d) + ' ' + CK.frac(r, d) + '</span>';
  },
  // 소수는 정수로 계산하고 쓸 때만 점을 찍는다(소수 계산 오차가 없게). dec(378, 2) → 3.78
  dec: function (v, k) {
    var s = String(v);
    while (s.length <= k) s = '0' + s;
    return k ? (s.slice(0, -k) + '.' + s.slice(-k)).replace(/\.?0+$/, '') : s;
  },

  /* 문제 하나를 짠다. cands 는 아이들이 자주 하는 실수부터 적고, 앞에서부터 서로 다른 셋을 쓴다. */
  ask: function (q, a, cands, why, fig) {
    var o = [];
    cands.forEach(function (c) { if (o.length < 3 && c !== a && o.indexOf(c) < 0) o.push(c); });
    return o.length < 3 ? null : { q: q, a: a, o: o, why: why, fig: fig };
  },
  // 답이 수(소수 k자리까지, 정수로 넘긴다)와 단위인 문제
  askN: function (q, a, k, cands, unit, why, fig) {
    var f = function (v) { return CK.dec(v, k) + unit; };
    return CK.ask(q, f(a), cands.concat([a + 1, a - 1, a + 2, a + 3]).filter(function (v) { return v > 0 && v === Math.floor(v); }).map(f), why, fig);
  },
  // 답이 분수 [분자, 분모] 인 문제
  askF: function (q, a, cands, why) {
    var f = function (p) { return CK.num(p[0], p[1]); };
    return CK.ask(q, f(a), cands.concat([[a[0] + 1, a[1]], [a[0], a[1] + 1], [a[0] - 1, a[1]], [a[0] + 2, a[1]]]).filter(function (p) { return p[0] > 0 && p[1] > 0; }).map(f), why);
  },
  /* 글로 된 문항. 한 줄에 하나: 문제 | 정답 | 오답 | 오답 | 오답 | 까닭 */
  rows: function (text) {
    return text.trim().split('\n').map(function (l) {
      var c = l.split('|').map(function (s) { return s.trim(); });
      return { q: c[0], a: c[1], o: c.slice(2, 5), why: c[5] };
    });
  },
  /* 지문이나 그림 글자를 보고 푸는 글 문항. '> ' 로 시작하는 줄이 그 아래 문항들의 지문이다.
     그림 글자(이모지)로 시작하면 크게 보여 준다. 지문 안의 / 는 줄바꿈. */
  reading: function (text) {
    return [].concat.apply([], ('\n' + text.trim()).split('\n> ').slice(1).map(function (b) {
      var i = b.indexOf('\n'), p = b.slice(0, i).trim(), big = !/^[\x20-\x7e\uac00-\ud7a3\u2018-\u201d]/.test(p);
      return CK.rows(b.slice(i + 1)).map(function (q) { q.fig = '<div class="' + (big ? 'cq-e' : 'cq-p') + '">' + p.replace(/ \/ /g, '<br>') + '</div>'; return q; });
    }));
  },
  // 계산 문제 사이에 섞는 글 문항
  facts: function (text) {
    var list = CK.rows(text), f = function (rnd) { return CK.pick(rnd, list); };
    f.facts = list;
    return f;
  },

  /* ── 그림 ── */
  svg: function (w, h, body, name) { return '<svg class="cq-fig" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + (name || '문제 그림') + '">' + body + '</svg>'; },
  txt: function (x, y, s, size) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + (size || 17) + '" font-weight="800" fill="#1c2333">' + s + '</text>'; },
  poly: function (pts, fill, cls) { return '<polygon' + (cls ? ' class="' + cls + '"' : '') + ' points="' + pts.map(function (p) { return p.map(function (n) { return Math.round(n * 100) / 100; }).join(','); }).join(' ') + '" fill="' + (fill || '#d8ecfb') + '" stroke="#1c2333" stroke-width="2.5" stroke-linejoin="round"/>'; },
  seg: function (a, b, dash) { return '<path d="M' + a.map(Math.round) + 'L' + b.map(Math.round) + '" stroke="#1c2333" stroke-width="' + (dash ? 1.8 : 2.5) + '"' + (dash ? ' stroke-dasharray="6 5"' : '') + ' fill="none"/>'; },
  // 직육면체. names 면 꼭짓점 이름(ㄱ~ㅇ), 아니면 dims = ['가로 8 cm', '세로 5 cm', '높이 4 cm']
  BOX: { 'ㄱ': [105, 40], 'ㄴ': [50, 85], 'ㄷ': [215, 85], 'ㄹ': [270, 40], 'ㅁ': [105, 155], 'ㅂ': [50, 200], 'ㅅ': [215, 200], 'ㅇ': [270, 155] },
  box: function (dims) {
    var B = CK.BOX, o = CK.poly([B['ㄱ'], B['ㄴ'], B['ㄷ'], B['ㄹ']], '#eaf5fd') + CK.poly([B['ㄴ'], B['ㅂ'], B['ㅅ'], B['ㄷ']], '#d8ecfb') + CK.poly([B['ㄷ'], B['ㅅ'], B['ㅇ'], B['ㄹ']], '#bcdcf3');
    o += CK.seg(B['ㅁ'], B['ㄱ'], 1) + CK.seg(B['ㅁ'], B['ㅂ'], 1) + CK.seg(B['ㅁ'], B['ㅇ'], 1);
    if (dims) o += CK.txt(132, 224, dims[0]) + CK.txt(292, 196, dims[1]) + CK.txt(318, 104, dims[2]);
    else Object.keys(B).forEach(function (k) {
      var left = 'ㄱㄴㅂ'.indexOf(k) >= 0, right = 'ㄷㄹㅅㅇ'.indexOf(k) >= 0;
      o += k === 'ㄷ' ? CK.txt(B[k][0] - 14, B[k][1] + 22, k, 20) : k === 'ㅁ' ? CK.txt(B[k][0] + 14, B[k][1] - 8, k, 20) : CK.txt(B[k][0] + (left ? -14 : right ? 15 : 0), B[k][1] + (k === 'ㅂ' || k === 'ㅅ' ? 14 : 2), k, 20);
    });
    return CK.svg(dims ? 375 : 310, 236, o, '직육면체 그림');
  },
  SIDES: { 3: '삼', 4: '사', 5: '오', 6: '육', 7: '칠', 8: '팔' },

  /* ── 쌓기나무 ── H[y][x] = 그 자리에 쌓은 개수. y 가 클수록 '앞', x 가 클수록 '오른쪽'. */
  cubeTotal: function (H) { return H.reduce(function (s, r) { return s + r.reduce(function (a, b) { return a + b; }, 0); }, 0); },
  // 그림에서 모든 자리의 맨 위(빈 자리는 바닥)가 절반 넘게 보이는가 — 가려진 곳이 있으면 개수를 알 수 없다
  cubesClear: function (H) {
    var R = H.length, C = H[0].length;
    for (var y = 0; y < R; y++) for (var x = 0; x < C; x++) {
      var seen = 0;
      [[.25, .25], [.75, .25], [.25, .75], [.75, .75]].forEach(function (p) {
        var hid = false;
        for (var t = .01; t < 3 && !hid; t += .04) {
          var a = Math.floor(x + p[0] + t), b = Math.floor(y + p[1] + t);
          if (a < C && b < R && H[b][a] > H[y][x] + t) hid = true;
        }
        if (!hid) seen++;
      });
      if (seen < 3) return false;
    }
    return true;
  },
  cubes: function (H) {
    var w = 30, s = 17, h = 34, R = H.length, C = H[0].length, o = '';
    function poly(fill, pts) { return '<polygon points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '" fill="' + fill + '" stroke="#5f3f17" stroke-width="1.6" stroke-linejoin="round"/>'; }
    function at(x, y, z) { return [150 + (x - y) * w, 118 + (x + y) * s - z * h]; }
    for (var y = 0; y < R; y++) for (var x = 0; x < C; x++) if (!H[y][x]) {
      o += '<polygon points="' + [at(x, y, 0), at(x + 1, y, 0), at(x + 1, y + 1, 0), at(x, y + 1, 0)].map(function (p) { return p.join(','); }).join(' ') + '" fill="none" stroke="#c9bd9f" stroke-width="1"/>';
    }
    for (var k = 0; k < R + C - 1; k++) for (var yy = 0; yy < R; yy++) {
      var xx = k - yy;
      if (xx < 0 || xx >= C) continue;
      for (var z = 0; z < H[yy][xx]; z++) {
        o += poly('#ffe0a3', [at(xx, yy, z + 1), at(xx + 1, yy, z + 1), at(xx + 1, yy + 1, z + 1), at(xx, yy + 1, z + 1)]);
        o += poly('#eab65f', [at(xx, yy + 1, z + 1), at(xx + 1, yy + 1, z + 1), at(xx + 1, yy + 1, z), at(xx, yy + 1, z)]);
        o += poly('#c78c38', [at(xx + 1, yy, z + 1), at(xx + 1, yy + 1, z + 1), at(xx + 1, yy + 1, z), at(xx + 1, yy, z)]);
      }
    }
    var f = at(C / 2, R + .75, 0), r = at(C + .75, R / 2, 0);
    function tag(p, t) { return '<text x="' + p[0] + '" y="' + (p[1] + 6) + '" text-anchor="middle" font-size="17" font-weight="800" fill="#1c2333">' + t + '</text>'; }
    return '<svg class="cq-fig" viewBox="20 8 260 224" role="img" aria-label="쌓기나무 그림">' + o + tag(f, '앞') + tag(r, '옆') + '</svg>';
  },
  // 본 모양 — 줄마다 몇 층인지(왼쪽부터). 옆은 오른쪽에서 본 것이라 앞줄이 왼쪽에 온다.
  front: function (H) { return H[0].map(function (_, x) { return Math.max.apply(null, H.map(function (r) { return r[x]; })); }); },
  side: function (H) { return H.map(function (r) { return Math.max.apply(null, r); }).reverse(); },
  // 층 수 목록 → 3×3 칸 그림. data-v 는 검사가 읽는다.
  tower: function (v) { return CK.cells(v.join(''), function (r, c) { return c < v.length && v[c] >= 3 - r; }); },
  top: function (H) { return CK.cells('t' + H.map(function (r) { return r.map(function (n) { return n ? 1 : 0; }).join(''); }).join('.'), function (r, c) { return r < H.length && c < H[0].length && H[r][c] > 0; }); },
  cells: function (key, on) {
    var o = '';
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) if (on(r, c)) o += '<rect x="' + (2 + c * 20) + '" y="' + (2 + r * 20) + '" width="20" height="20" fill="#ffd98f" stroke="#5f3f17" stroke-width="1.6"/>';
    return '<svg class="cq-cells" data-v="' + key + '" viewBox="0 0 64 64" role="img" aria-label="보기 그림">' + o + '</svg>';
  },
  numMap: function (H) {
    var o = '';
    H.forEach(function (r, y) { r.forEach(function (n, x) {
      if (n) o += '<rect x="' + (30 + x * 46) + '" y="' + (6 + y * 46) + '" width="46" height="46" fill="#fff3d6" stroke="#5f3f17" stroke-width="2"/><text x="' + (53 + x * 46) + '" y="' + (38 + y * 46) + '" text-anchor="middle" font-size="26" font-weight="800" fill="#1c2333">' + n + '</text>';
    }); });
    var W = 60 + H[0].length * 46, B = 6 + H.length * 46;
    return '<svg class="cq-fig" viewBox="0 0 ' + W + ' ' + (B + 28) + '" role="img" aria-label="위에서 본 모양에 쌓은 개수를 쓴 그림">' + o + '<text x="' + W / 2 + '" y="' + (B + 22) + '" text-anchor="middle" font-size="17" font-weight="800" fill="#1c2333">앞</text></svg>';
  },

  /* ── 비율그래프 ── items = [{ n: '봄', v: 40, t: '40%' }] (t 는 칸에 쓸 글자) */
  COLORS: ['#f7a8b8', '#7cc8e6', '#f6bd5c', '#a8d79a', '#c9b8ec'],
  pie: function (title, items) {
    var a = -Math.PI / 2, o = '';
    function p(t, r) { return (110 + r * Math.cos(t)).toFixed(1) + ',' + (108 + r * Math.sin(t)).toFixed(1); }
    items.forEach(function (it, i) {
      var b = a + it.v / 50 * Math.PI, m = p((a + b) / 2, it.v < 15 ? 72 : 60).split(',');
      o += '<path d="M110,108L' + p(a, 98) + 'A98,98 0 ' + (it.v > 50 ? 1 : 0) + ' 1 ' + p(b, 98) + 'Z" fill="' + CK.COLORS[i] + '" stroke="#fff" stroke-width="2"/>' +
        '<text x="' + m[0] + '" y="' + (m[1] - 2) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#1c2333">' + it.n + '<tspan x="' + m[0] + '" dy="16">' + it.t + '</tspan></text>';
      a = b;
    });
    return '<figure class="cq-g"><figcaption>' + title + '</figcaption><svg class="cq-fig" viewBox="4 4 212 208" role="img" aria-label="원그래프">' + o + '</svg></figure>';
  },
  band: function (title, items) {
    var x = 10, o = '';
    items.forEach(function (it, i) {
      var w = it.v * 5;
      o += '<rect x="' + x + '" y="28" width="' + w + '" height="64" fill="' + CK.COLORS[i] + '" stroke="#1c2333" stroke-width="1.5"/>' +
        '<text x="' + (x + w / 2) + '" y="57" text-anchor="middle" font-size="16" font-weight="800" fill="#1c2333">' + it.n + '<tspan x="' + (x + w / 2) + '" dy="20">' + it.t + '</tspan></text>';
      x += w;
    });
    for (var k = 0; k <= 10; k++) o += '<path d="M' + (10 + k * 50) + ',20v8" stroke="#1c2333" stroke-width="1.5"/>' + (k % 2 ? '' : '<text x="' + (10 + k * 50) + '" y="15" text-anchor="middle" font-size="13" font-weight="700" fill="#1c2333">' + k * 10 + '</text>');
    return '<figure class="cq-g cq-band"><figcaption>' + title + '</figcaption><svg class="cq-fig" viewBox="0 0 526 98" role="img" aria-label="띠그래프">' + o + '</svg></figure>';
  }
};
