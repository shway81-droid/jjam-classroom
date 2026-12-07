/* —— 짬짬이 깜짝사진 ——
   화면에 닿는 코드는 여기 모은다. 공개 연출(reveal.js)·점수(score.js)·주제/데이터(topics·data·store)·
   출처(credit)·소리(sound)는 DOM 을 모르는 모듈로 뺀다. 흐름·키·용어는 사진(photo/js/app.js)과 같게 둔다.

   지금은 Task 1 스캐폴드다 — 화면 전환(show)과 임시 네비게이션만 있다.
   Task 2·4·6·7 에서 홈 카드·공개 UI·판정·정답창을 채운다. */

const SCREENS = { home: 'screen-home', setup: 'screen-setup', quiz: 'screen-quiz', end: 'screen-end' };

const $ = (id) => document.getElementById(id);

let screen = 'home';

export function show(name) {
  if (!SCREENS[name]) return;
  screen = name;
  for (const [key, id] of Object.entries(SCREENS)) {
    const el = $(id);
    if (el) el.hidden = key !== name;
  }
  // 공개(퀴즈) 화면은 창 높이에 맞춘다 — 사진과 같은 body 훅.
  document.body.classList.toggle('on-quiz', name === 'quiz');
  window.scrollTo(0, 0);
}

export function currentScreen() {
  return screen;
}

function wire() {
  // 임시 네비게이션 — Task 4·6·7 에서 실제 UI 로 교체한다.
  const nav = {
    'go-setup': 'setup',
    'go-quiz': 'quiz',
    'go-end': 'end',
    'go-home': 'home',
    'go-setup-back': 'home',
    'go-quiz-back': 'setup',
  };
  for (const [id, target] of Object.entries(nav)) {
    const btn = $(id);
    if (btn) btn.addEventListener('click', () => show(target));
  }
  const brand = $('brand-home');
  if (brand) brand.addEventListener('click', (e) => { e.preventDefault(); show('home'); });

  show('home');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', wire);
} else {
  wire();
}
