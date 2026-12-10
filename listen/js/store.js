/* —— localStorage 래퍼 ——
   받아쓰기(dictation/js/store.js)를 본떴다. 저장하는 것: 순위표, 단계마다 최근에 낸 문장 id.
   backend 를 주입받는 이유는 시험 때문만이 아니다. 사파리 프라이빗 모드처럼
   setItem 이 예외를 던지는 환경이 실제로 있고, 그때 앱이 멈추면 안 된다. */

import { normalizeBoard } from './board.js';

// 같은 주소의 자매 사이트와 겹치지 않는 이름표
const NS = 'jjam-listen:';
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
  const recentKey = (stage) => `recent:${stage}`;

  function board() {
    return normalizeBoard(readJSON('board', []));
  }

  function setBoard(entries) {
    write('board', JSON.stringify(normalizeBoard(entries)));
  }

  function recent(stage) {
    const v = readJSON(recentKey(stage), []);
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  }

  // 최신이 앞 — 방금 낸 것을 앞에 붙이고 겹치는 옛 기록은 뺀다
  function pushRecent(stage, id) {
    if (typeof id !== 'string') return;
    const old = recent(stage).filter((x) => x !== id);
    write(recentKey(stage), JSON.stringify([id, ...old].slice(0, RECENT_LIMIT)));
  }

  function clearRecent(stage) {
    write(recentKey(stage), '[]');
  }

  return { board, setBoard, recent, pushRecent, clearRecent };
}

// 브라우저 기본 인스턴스. Node(테스트)에는 localStorage 가 없으므로 방어한다.
const browserBackend =
  typeof localStorage !== 'undefined'
    ? localStorage
    : { getItem: () => null, setItem: () => {} };

export const store = createStore(browserBackend);
