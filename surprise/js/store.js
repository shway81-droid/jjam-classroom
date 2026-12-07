/* —— localStorage 래퍼 ——
   짬짬이 사진(photo/js/store.js)을 그대로 본떴고 NS 만 깜짝사진 것으로 바꿨다.
   저장하는 것: 최근 출제 id·주제, 음소거, 마지막 설정. 학생 정보는 없다.

   backend 를 주입받는 이유는 시험 때문만이 아니다. 사파리 프라이빗 모드처럼
   setItem 이 예외를 던지는 환경이 실제로 있고, 그때 앱이 멈추면 안 된다. */

import { RECENT_LIMIT } from '../../photo/js/pick.js';

const NS = 'jjam-surprise:';

// 최근 주제는 "같은 주제 3연속 회피"에만 쓰므로 몇 개만 들고 있으면 된다.
const TOPIC_MEMORY = 4;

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

  const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

  /* recent = { ids: 최신이 앞, topics: 최신이 뒤 } — pickNext 가 받는 꼴 그대로다. */
  function recent() {
    const v = readJSON('recent', {});
    return { ids: strings(v && v.ids), topics: strings(v && v.topics) };
  }

  function recentIds() {
    return recent().ids;
  }

  function recentTopics() {
    return recent().topics;
  }

  function pushRecent(id, topic) {
    const r = recent();
    const ids = [id, ...r.ids.filter((x) => x !== id)].slice(0, RECENT_LIMIT);
    const topics = typeof topic === 'string' ? [...r.topics, topic].slice(-TOPIC_MEMORY) : r.topics;
    write('recent', JSON.stringify({ ids, topics }));
  }

  // 후보를 다 돌았을 때 — id 기록만 접는다. 주제 기록은 3연속 회피에 계속 쓴다.
  function clearRecent() {
    write('recent', JSON.stringify({ ids: [], topics: recent().topics }));
  }

  function isMuted() {
    return readJSON('muted', false) === true;
  }

  function setMuted(v) {
    write('muted', JSON.stringify(!!v));
  }

  /* 마지막 설정 — 다음 수업에서 같은 조건으로 바로 시작하게. 모양이 틀리면 버린다. */
  function loadSetup() {
    const v = readJSON('setup', null);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  }

  function saveSetup(setup) {
    write('setup', JSON.stringify(setup));
  }

  return { recentIds, recentTopics, pushRecent, clearRecent, isMuted, setMuted, loadSetup, saveSetup };
}

// 브라우저 기본 인스턴스. Node(테스트)에는 localStorage 가 없으므로 방어한다.
const browserBackend =
  typeof localStorage !== 'undefined'
    ? localStorage
    : { getItem: () => null, setItem: () => {} };

export const store = createStore(browserBackend);
