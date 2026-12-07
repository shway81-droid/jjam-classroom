/* —— 공개 오버레이 ——
   reveal.js 의 "계산"을 실제 사진 DOM 에 입힌다. 두 가지 방식:
   · 블러: 이미지에 CSS filter blur 를 건다(가장자리가 비치지 않게 살짝 키운다).
   · 타일: 사진 위 격자 레이어를 덮고, 공개 순서(order)대로 앞에서부터 걷어낸다.
   계산은 reveal.js, 색·격자 모양은 css/app.css, 연결은 app.js. 이 모듈은 DOM 입력만 책임진다. */

// 타일 격자 — 6단계 공개에 4타일/단계가 떨어지게 24칸(4×6). 바꾸면 app.js 도 같은 값을 쓴다.
export const TILE_ROWS = 4;
export const TILE_COLS = 6;

export function applyBlur(imgEl, px) {
  imgEl.style.filter = px > 0 ? `blur(${px}px)` : '';
  // 블러는 가장자리를 투명하게 번지게 한다 — 살짝 키워 사진틀을 넘겨 덮는다.
  imgEl.style.transform = px > 0 ? 'scale(1.06)' : '';
}

/* 격자 레이어를 다시 그린다. order 는 걷어낼 순서(0..rows*cols-1), removedCount 는 지금까지 걷어낸 수.
   걷어낸 칸은 .is-off(투명), 나머지는 사진을 덮는다. */
export function renderTiles(container, order, removedCount) {
  const n = TILE_ROWS * TILE_COLS;
  container.style.setProperty('--tile-rows', String(TILE_ROWS));
  container.style.setProperty('--tile-cols', String(TILE_COLS));
  const removed = new Set(order.slice(0, Math.max(0, removedCount)));
  container.textContent = '';
  for (let i = 0; i < n; i++) {
    const tile = document.createElement('span');
    tile.className = removed.has(i) ? 'tile is-off' : 'tile';
    container.appendChild(tile);
  }
}
