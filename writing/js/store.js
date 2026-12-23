/* 짬짬이 글쓰기 — 저장 (localStorage 감싸기)

   jjam-writing:settings  { grade, level, drawers[], goal:{kind,value}, cut, gentle, sound }
   jjam-writing:recent    [no, …] 최근 30 (prompts.remember 가 만든다)
   jjam-writing:drawer    [{ no, text, body, chars, ms, cuts, at }] 최근 10 — 지켜 낸 글만. 쓰는 중인 글은 저장하지 않는다.

   localStorage 가 막힌 기기(사생활 보호 모드)에서는 메모리로만 돈다 — 오류로 멈추지 않는다.
   밖으로 나가는 것은 없다. */

export const KEY = 'jjam-writing:';
export const DRAWER_MAX = 10;

export const GRADES = ['low', 'mid', 'high'];
export const LEVEL_IDS = ['sprout', 'normal', 'challenge'];
export const CUTS = ['word', 'sentence', 'all'];
export const GOALS = { time: [3, 5, 10], chars: [100, 200, 400] };

export function defaults(drawerIds = []) {
  return {
    grade: 'mid',
    level: 'normal',
    drawers: [...drawerIds],
    goal: { kind: 'time', value: 5 },
    cut: 'sentence',
    gentle: false,
    sound: true,
  };
}

/* 저장된 값이 낡았거나 손상됐어도 쓸 수 있는 설정으로 바로잡는다. */
export function clean(raw, drawerIds = []) {
  const d = defaults(drawerIds);
  const s = raw && typeof raw === 'object' ? raw : {};
  const out = { ...d };
  if (GRADES.includes(s.grade)) out.grade = s.grade;
  if (LEVEL_IDS.includes(s.level)) out.level = s.level;
  if (Array.isArray(s.drawers)) {
    const on = drawerIds.filter((id) => s.drawers.includes(id));
    if (on.length) out.drawers = on;            // 하나도 안 켜져 있으면 모두 켠다
  }
  if (s.goal && GOALS[s.goal.kind] && GOALS[s.goal.kind].includes(s.goal.value)) {
    out.goal = { kind: s.goal.kind, value: s.goal.value };
  }
  if (CUTS.includes(s.cut)) out.cut = s.cut;
  if (typeof s.gentle === 'boolean') out.gentle = s.gentle;
  if (typeof s.sound === 'boolean') out.sound = s.sound;
  return out;
}

export function open(storage) {
  const mem = new Map();
  const read = (name, fallback) => {
    try {
      const v = storage ? storage.getItem(KEY + name) : mem.get(name);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) {
      return mem.has(name) ? JSON.parse(mem.get(name)) : fallback;
    }
  };
  const write = (name, value) => {
    const v = JSON.stringify(value);
    mem.set(name, v);
    try { if (storage) storage.setItem(KEY + name, v); } catch (e) { /* 막혀 있으면 메모리로만 */ }
  };
  return {
    settings: (drawerIds) => clean(read('settings', null), drawerIds),
    saveSettings: (s) => write('settings', s),
    recent: () => { const r = read('recent', []); return Array.isArray(r) ? r.filter(Number.isInteger) : []; },
    saveRecent: (r) => write('recent', r),
    drawer: () => { const d = read('drawer', []); return Array.isArray(d) ? d : []; },
    keep: (piece) => {
      const d = read('drawer', []);
      const next = [piece, ...(Array.isArray(d) ? d : [])].slice(0, DRAWER_MAX);
      write('drawer', next);
      return next;
    },
    drop: (at) => {
      const d = read('drawer', []);
      const next = (Array.isArray(d) ? d : []).filter((p) => p.at !== at);
      write('drawer', next);
      return next;
    },
    clearDrawer: () => { write('drawer', []); return []; },
  };
}
