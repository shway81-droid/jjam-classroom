/* —— localStorage 래퍼 ——
   사진(photo/js/store.js)을 본떴다. 저장하는 것: 주제·종류마다 최근에 낸 문항 id, 판 크기. 그게 전부다.
   학생 정보는 없다.

   backend 를 주입받는 이유는 시험 때문만이 아니다. 사파리 프라이빗 모드처럼
   setItem 이 예외를 던지는 환경이 실제로 있고, 그때 앱이 멈추면 안 된다. */

import { ROUND_SIZES, DEFAULT_ROUND } from './topics.js';

// 같은 주소의 자매 사이트(낱말·사진…)와 겹치지 않는 이름표
const NS = 'jjam-dictation:';
export const RECENT_LIMIT = 50;

export function createStore(backend) {
  const read = (key) => {
    try {
      return backend.getItem(NS + key);
    } catch {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      backend.setItem(NS + key, value);
    } catch {
      /* 저장에 실패해도 이번 수업은 굴러가야 한다 */
    }
  };
  const readJSON = (key, fallback) => {
    const raw = read(key);
    if (raw === null) return fallback;
    try {
      const v = JSON.parse(raw);
      return v === null || v === undefined ? fallback : v;
    } catch {
      return fallback;
    }
  };
  const key = (topic, kind) => `recent:${topic}:${kind}`;

  function recentIds(topic, kind) {
    const v = readJSON(key(topic, kind), []);
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  }

  // 최신이 앞 — 이번 판에 낸 것을 앞에 붙이고 겹치는 옛 기록은 뺀다
  function pushRecent(topic, kind, ids) {
    const fresh = ids.filter((x) => typeof x === 'string');
    const old = recentIds(topic, kind).filter((x) => !fresh.includes(x));
    write(key(topic, kind), JSON.stringify([...fresh, ...old].slice(0, RECENT_LIMIT)));
  }

  function clearRecent(topic, kind) {
    write(key(topic, kind), '[]');
  }

  function roundSize() {
    const v = readJSON('roundSize', DEFAULT_ROUND);
    return ROUND_SIZES.includes(v) ? v : DEFAULT_ROUND;
  }

  function setRoundSize(n) {
    if (ROUND_SIZES.includes(n)) write('roundSize', JSON.stringify(n));
  }

  return { recentIds, pushRecent, clearRecent, roundSize, setRoundSize };
}

// 브라우저 기본 인스턴스. Node(테스트)에는 localStorage 가 없으므로 방어한다.
const browserBackend =
  typeof localStorage !== 'undefined'
    ? localStorage
    : { getItem: () => null, setItem: () => {} };

export const store = createStore(browserBackend);
