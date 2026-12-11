// 작품 데이터(js/models.js) 검증 — PRD 원칙 1·6: 한 작품 6단계 이하, 단계 이름 12자 이내, 한 단계 = 한 번 접기.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, GROUPS, TIERS, startWords } from '../js/models.js';
import { run, frame, bbox } from '../js/engine.js';

const area = (pts) => Math.abs(pts.reduce((s, p, i) => {
  const q = pts[(i + 1) % pts.length];
  return s + p[0] * q[1] - q[0] * p[1];
}, 0) / 2);

/** 점이 종이(어느 한 장) 위나 가장자리에 있는가 */
function onPaper(st, pt, eps = 0.05) {
  return st.polys.some(({ pts }) => {
    // 볼록 다각형: 모든 변에 대해 같은 쪽(가장자리 허용)
    let sign = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const c = ((b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0])) / len;
      if (Math.abs(c) < eps) continue;
      if (sign === 0) sign = Math.sign(c);
      else if (Math.sign(c) !== sign) return false;
    }
    return true;
  });
}

test('난이도·종류별 칸: 작품마다 칸이 있고, 한 칸에 8개까지(4칸 × 2줄)', () => {
  const gids = GROUPS.map((g) => g.id), tids = TIERS.map((t) => t.id);
  for (const m of MODELS) {
    assert.ok(gids.includes(m.group), `${m.name}: 칸 '${m.group}'`);
    assert.ok(tids.includes(m.tier), `${m.name}: 난이도 '${m.tier}'`);
  }
  for (const t of TIERS) for (const g of GROUPS) {
    const n = MODELS.filter((m) => m.tier === t.id && m.group === g.id).length;
    assert.ok(n <= 8, `${t.name}·${g.name}: ${n}개`);
  }
});

test('작품 id 는 겹치지 않는다', () => {
  const ids = MODELS.map((m) => m.id);
  assert.equal(new Set(ids).size, ids.length);
});

for (const m of MODELS) {
  test(`${m.name}: 기본 정보`, () => {
    assert.ok(m.name && m.finish, '이름·완성 문장');
    assert.match(m.color, /^#[0-9A-F]{6}$/i);
    assert.ok([1, 2, 3].includes(m.level));
    // 벌려 눌러 접기의 작은 접기는 2개 이상, 각각 잡을 점·갖다 댈 점이 있다
    for (const st of m.steps.filter((x) => x.parts)) assert.ok(st.parts.length >= 2 && st.parts.every((q) => q.from && q.to), `${st.title}: parts`);
    const tier = TIERS.find((t) => t.id === m.tier);
    assert.ok(m.steps.length >= 1 && m.steps.length <= tier.maxSteps, `${tier.name}: ${tier.maxSteps}단계 이하 (지금 ${m.steps.length})`);
    // 쉬움은 앞으로 접기·한 장만·뒤집기만 — 뒤로 접기·접었다 펴기는 보통부터
    if (m.tier === 'easy') assert.ok(m.steps.every((s) => !s.mountain && !s.crease), '쉬움에 뒤로 접기·접었다 펴기');
    // 안으로 접어 넣기·벌려 눌러 접기는 어려움에만
    if (m.tier !== 'hard') assert.ok(m.steps.every((s) => !s.reverse && !s.parts), `${tier.name}에 넣어 접기·벌려 눌러 접기`);
    assert.ok(startWords(m.start).say);
  });

  test(`${m.name}: 단계마다 이름 12자 이내, 설명 한 문장`, () => {
    for (const s of m.steps) {
      assert.ok(s.title && [...s.title].length <= 12, `단계 이름 '${s.title}'`);
      assert.ok(s.say && s.say.length <= 40, `설명 '${s.say}'`);
    }
  });

  test(`${m.name}: 접을 때마다 종이가 실제로 움직이고, 넓이 합은 늘 10000`, () => {
    const states = run(m);
    states.forEach((st, i) => {
      const sum = st.polys.reduce((a, p) => a + area(p.pts), 0);
      assert.ok(Math.abs(sum - 10000) < 1e-3, `${i}단계 뒤 넓이 ${sum}`);
    });
    m.steps.forEach((s, i) => {
      if (s.type === 'flip') return;
      const moving = frame(states[i], s, 0.5).filter((p) => p.moving);
      assert.ok(moving.length > 0, `${i + 1}단계 '${s.title}': 움직이는 종이가 없다(잡을 점이 종이 밖?)`);
    });
  });

  test(`${m.name}: 잡을 점은 지금 종이 위에, 갖다 댈 점은 접은 뒤 종이 위에`, () => {
    const states = run(m);
    m.steps.forEach((s, i) => {
      if (s.type === 'flip') return;
      assert.ok(onPaper(states[i], s.from), `${i + 1}단계 '${s.title}': 잡을 점 ${s.from} 이 종이 밖`);
      assert.ok(onPaper(states[i + 1], s.to), `${i + 1}단계 '${s.title}': 갖다 댈 점 ${s.to} 이 접은 뒤 종이 밖`);
    });
  });

  test(`${m.name}: 한 단계 = 한 번 — 접은 뒤 모습이 앞 단계와 달라진다`, () => {
    const states = run(m);
    for (let i = 1; i < states.length; i++) {
      const a = bbox(states[i - 1].polys), b = bbox(states[i].polys);
      const sameBox = ['x0', 'y0', 'x1', 'y1'].every((k) => Math.abs(a[k] - b[k]) < 1e-6);
      const sameFaces = JSON.stringify(states[i - 1].polys.map((p) => p.up)) === JSON.stringify(states[i].polys.map((p) => p.up));
      assert.ok(!(sameBox && sameFaces && states[i - 1].polys.length === states[i].polys.length), `${i}단계가 아무것도 바꾸지 않는다`);
    }
  });
}
