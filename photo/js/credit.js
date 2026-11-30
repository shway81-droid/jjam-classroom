const MAKER_LICENSE = '제조사 상품 이미지';

/** 정답 화면 출처 줄. 자유 사진은 작가와 라이선스, 포장지는 제조사만 밝힌다. */
export function creditLine(photo) {
  if (photo.license === MAKER_LICENSE) return `사진: ${photo.author} 상품 이미지(이름을 가림)`;
  const base = `사진: ${photo.author} · ${photo.license}`;
  return photo.modified ? `${base} · ${photo.modified}` : base;
}
