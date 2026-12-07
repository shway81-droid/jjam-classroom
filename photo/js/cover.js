/* —— 홈 칠판 폴라로이드의 대표 사진 ——
   짬짬이 사진(js/app.js)과 열려라 사진(surprise/js/app.js)이 같은 규칙을 쓴다. DOM 을 모르는 순수 모듈.
   정해 둔 사진이 없는 주제는 그 주제의 첫 사진을 쓴다. */

export const COVER = {
  과자: 'snack-08', 아이스크림: 'icecream-05', 음식: 'food-01',
  '국내 랜드마크': 'korea-03', '세계 랜드마크': 'world-03', 악기: 'instrument-02',
};

export function coverItem(items, topic) {
  return items.find((it) => it.id === COVER[topic]) || items.find((it) => it.topic === topic) || null;
}
