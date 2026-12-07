/* —— 소리 받기와 읽어 주기 ——
   소리는 미리 녹음한 MP3 뿐이다. 브라우저 기본 음성(speechSynthesis)은 어디에서도 쓰지 않는다 —
   못 받으면 "소리를 불러오지 못했어요"와 [다시 시도]만 보인다(스펙 2·5절).

   판이 시작될 때 그 판의 소리를 모두 받았는지 확인한 뒤에 첫 소리를 낸다. 같은 주소의 다른
   짬짬이 사이트가 캐시를 지울 수 있어 '전에 받아 둔 소리'를 믿지 않는다(스펙 9절). 받은 소리는
   서비스워커가 소리 캐시(SOUNDS)에 넣는다. */

import { AUTO_START_MS, SLOW_GAP_MS } from './topics.js';

export const LOAD_ERROR = '소리를 불러오지 못했어요';

/** 문항의 소리 주소 — 낱말은 보통만, 문장은 보통·천천히. */
export function clipUrls(voice, item) {
  const c = (voice && voice.clips && voice.clips[item.id]) || {};
  const out = {};
  if (c.normal && c.normal.file) out.normal = c.normal.file;
  if (c.slow && c.slow.file) out.slow = c.slow.file;
  return out;
}

/** 주소를 모두 끝까지 받아 본다. 하나라도 실패하면 reject(Error(LOAD_ERROR)). */
export async function loadRound(urls, fetchFn = (u) => fetch(u)) {
  try {
    await Promise.all(urls.map(async (u) => {
      const res = await fetchFn(u);
      if (!res || !res.ok) throw new Error(`${u}: ${res ? res.status : '응답 없음'}`);
      if (typeof res.arrayBuffer === 'function') await res.arrayBuffer(); // 중간에 끊기면 여기서 실패한다
    }));
  } catch (err) {
    const e = new Error(LOAD_ERROR);
    e.cause = err;
    throw e;
  }
}

/** 브라우저 기본 재생기 — 끝나거나(ended) 오류가 나거나 멈추면 done 이 풀린다. */
export function playAudio(url) {
  const a = new Audio(url);
  let finish;
  const done = new Promise((r) => { finish = r; });
  a.addEventListener('ended', () => finish());
  a.addEventListener('error', () => finish());
  const p = a.play();
  if (p && typeof p.catch === 'function') p.catch(() => finish());
  return { done, stop: () => { a.pause(); finish(); } };
}

/* 깨우는 무음 — 소리 출력 장치는 그 페이지의 첫 재생 때 잠깐 깨어나는 시간이 있어, 첫 소리 앞이
   소리 파일의 무음 여백(0.25초)을 넘어 잘린다. 준비 화면 [시작하기](사용자 조작)에서 이 무음을 한 번
   틀어 장치를 미리 깨우면, 1초 뒤 울리는 1번은 이미 따뜻해 안 잘린다. 소리 장치는 샘플레이트가 바뀔 때
   다시 켜지기도 하므로, 무음도 소리 클립과 같은 48kHz 로 맞춘다(audio/ 의 MP3 = 48kHz). 0.03초 8bit 무음. */
const SILENT = 'data:audio/wav;base64,UklGRsQFAABXQVZFZm10IBAAAAABAAEAgLsAAIC7AAABAAgAZGF0YaAFAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIA=';
export function warmUp(make = playAudio) {
  try { make(SILENT); } catch { /* 자동재생이 막혀도 조용히 — 소리가 아예 안 나는 것보다 낫다 */ }
}

/**
 * 읽어 주기. 한 번에 소리 하나만 난다 — 새로 부르면 나던 소리를 멈추고 예약된 것을 모두 취소한다
 * (저절로 읽기 도중에 [다시 듣기]·[다음]·[정답 보기]를 눌러도 두 소리가 겹치지 않게).
 */
export function createReader({ play = playAudio, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  let gen = 0;          // 부를 때마다 올린다 — 옛 예약·옛 재생 끝 알림을 무시하려고
  let current = null;   // 지금 나는 소리
  const timers = new Set();

  function cancel() {
    gen++;
    for (const id of timers) clearTimer(id);
    timers.clear();
    if (current) {
      const c = current;
      current = null;
      c.stop();
    }
    return gen;
  }

  function later(g, ms, fn) {
    const id = setTimer(() => {
      timers.delete(id);
      if (g === gen) fn();
    }, ms);
    timers.add(id);
  }

  function start(g, url, then) {
    const h = play(url);
    current = h;
    Promise.resolve(h.done).then(() => {
      if (g !== gen) return;
      if (current === h) current = null;
      if (then) then();
    });
  }

  /** 문항이 뜬 뒤: 1초 뒤 보통, (문장이면) 끝나고 1.5초 뒤 천천히. */
  function auto({ normal, slow }) {
    const g = cancel();
    if (!normal) return;
    later(g, AUTO_START_MS, () => start(g, normal, slow ? () => later(g, SLOW_GAP_MS, () => start(g, slow)) : null));
  }

  function once(url) {
    const g = cancel();
    if (url) start(g, url);
  }

  function stop() {
    cancel();
  }

  return { auto, once, stop };
}
