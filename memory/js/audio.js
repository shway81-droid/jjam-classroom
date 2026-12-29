/* —— 소리 받기와 재생 ——
   소리는 미리 녹음한 MP3 뿐이다. 브라우저 기본 음성 합성은 어디에서도 쓰지 않는다 —
   못 받으면 "소리를 불러오지 못했어요"와 [다시 시도]만 보인다.
   받아쓰기(dictation/js/audio.js)를 복사해 문장 하나·재생 속도 지정에 맞게 고쳤다. */

export const LOAD_ERROR = '소리를 불러오지 못했어요';

/** 문장의 소리 주소 — 없으면 null. voice.json: { clips: { [id]: { file } } } */
export function clipUrl(voice, id) {
  const c = voice && voice.clips && voice.clips[id];
  return (c && c.file) || null;
}

/** 소리 받기를 기다리는 한도. 망이 멈춰 응답이 끝내 안 오면 이만큼 뒤 실패로 보고 [다시 시도]를 띄운다. */
export const LOAD_TIMEOUT_MS = 15000;

/** 소리 하나를 끝까지 받아 본다. 실패하거나 timeoutMs 안에 못 받으면 reject(Error(LOAD_ERROR)).
    fetchFn(url, { signal }) 과 timeoutMs 는 시험용 주입. */
export async function loadClip(url, fetchFn = (u, init) => fetch(u, init), { timeoutMs = LOAD_TIMEOUT_MS } = {}) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      if (ctrl) ctrl.abort();
      reject(new Error(`${url}: ${timeoutMs}ms 안에 받지 못함`));
    }, timeoutMs);
  });
  const load = (async () => {
    const res = await fetchFn(url, ctrl ? { signal: ctrl.signal } : undefined);
    if (!res || !res.ok) throw new Error(`${url}: ${res ? res.status : '응답 없음'}`);
    if (typeof res.arrayBuffer === 'function') await res.arrayBuffer(); // 중간에 끊기면 여기서 실패한다
  })();
  try {
    await Promise.race([load, timeout]);
  } catch (err) {
    load.catch(() => {}); // 시간이 다 된 뒤 늦게 오는 실패(abort)는 버린다
    const e = new Error(LOAD_ERROR);
    e.cause = err;
    throw e;
  } finally {
    clearTimeout(timer);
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
   틀어 장치를 미리 깨우면, 첫 소리는 이미 따뜻해 안 잘린다. 소리 장치는 샘플레이트가 바뀔 때
   다시 켜지기도 하므로, 무음도 소리 클립과 같은 48kHz 로 맞춘다(audio/ 의 MP3 = 48kHz). 0.03초 8bit 무음. */
const SILENT = 'data:audio/wav;base64,UklGRsQFAABXQVZFZm10IBAAAAABAAEAgLsAAIC7AAABAAgAZGF0YaAFAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIA=';
export function warmUp(make = playAudio) {
  try { make(SILENT); } catch { /* 자동재생이 막혀도 조용히 — 소리가 아예 안 나는 것보다 낫다 */ }
}

/**
 * 재생기. 한 번에 소리 하나만 난다 — 새로 부르면 나던 소리를 멈추고(앞 약속도 풀린다) 이어 튼다.
 * play(url, rate) 는 소리가 끝나거나 오류가 나거나 멈추면 풀린다. 속도를 올려도 음높이는 그대로.
 * play(url, rate, fx) — fx(a) 는 소리에 효과를 입히고 { stop, tail } 을 돌려준다(못 입히면 null, 그때는 원래 소리).
 * tail 은 소리가 끝난 뒤 울림이 잦아들 때까지 기다리는 시간(ms).
 * make(url) 는 시험용 주입 — 기본은 Audio 요소.
 */
export function createPlayer({ make = (url) => new Audio(url) } = {}) {
  let current = null; // { a, finish }

  function stop() {
    const c = current;
    if (!c) return;
    current = null;
    try { c.a.pause(); } catch { /* 이미 멈춘 소리 */ }
    c.finish();
  }

  function play(url, rate = 1, fx = null) {
    stop();
    return new Promise((resolve) => {
      const a = make(url);
      let effect = null;
      const c = { a, finish: () => {
        if (current === c) current = null;
        if (effect) effect.stop();
        effect = null;
        resolve();
      } };
      current = c;
      a.playbackRate = rate;
      a.preservesPitch = true;
      a.addEventListener('ended', () => {
        if (effect && effect.tail) setTimeout(c.finish, effect.tail);
        else c.finish();
      });
      a.addEventListener('error', c.finish);
      if (fx) effect = fx(a);
      let p;
      try { p = a.play(); } catch { c.finish(); return; }
      if (p && typeof p.catch === 'function') p.catch(c.finish);
    });
  }

  return { play, stop };
}
