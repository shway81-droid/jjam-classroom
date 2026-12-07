/* —— 사진 데이터 로더 ——
   짬짬이 사진의 `photo/data/photos.json` 을 단일 출처로 그대로 쓴다(복제하지 않는다).
   열려라 사진 쪽은 photo/surprise/ 에 있으므로 한 칸 위(../data/)다.
   fetch 를 선택적 인자로 받아 테스트에서 주입할 수 있게 한다(기본은 전역 fetch). */

export async function loadItems(fetchImpl, url = '../data/photos.json') {
  const f = fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
  if (!f) throw new Error('fetch 를 쓸 수 없습니다');
  const res = await f(url);
  if (!res.ok) throw new Error('photos.json 불러오기 실패: ' + res.status);
  const data = await res.json();
  return Array.isArray(data.items) ? data.items : [];
}
