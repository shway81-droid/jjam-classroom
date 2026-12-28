/* 알파벳 짝꿍 — 4영01-02 (4영02-02 함께) */
'use strict';
// 글자와 헷갈리기 쉬운 글자 셋. 대문자 I 와 소문자 l 은 모양이 같아 서로의 보기에 넣지 않는다.
var MIX = { a: 'deo', b: 'dph', d: 'bpq', c: 'oeg', e: 'acf', f: 'tel', g: 'jqy', h: 'nbk', i: 'jte', j: 'gty', k: 'hxr', l: 'tfk', m: 'nwu', n: 'mhu', o: 'cqe', p: 'qbd', q: 'pgd', r: 'nvk', s: 'zce', t: 'fly', u: 'vnw', v: 'uwy', w: 'mvu', x: 'kyz', y: 'vgj', z: 'sxn' };
var pool = [];
Object.keys(MIX).forEach(function (c) {
  var C = c.toUpperCase(), o = MIX[c].split('');
  pool.push({ q: '대문자 ' + C + '의 소문자는?', a: c, o: o, why: C + '와 ' + c + '는 짝이 되는 글자입니다.' });
  pool.push({ q: '소문자 ' + c + '의 대문자는?', a: C, o: o.map(function (x) { return x.toUpperCase(); }), why: c + '와 ' + C + '는 짝이 되는 글자입니다.' });
});
courseQuiz({ pool: pool });
