// 짬짬이 종이접기 — 완성 화면의 꾸미기(눈·코·문·토핑 등)
// 종이 계산과는 상관없다. 작품의 face 목록을 SVG 로 그린다. 좌표는 작품 좌표(한 변 100)와 같다.

export function faceSVG(m) {
  return (m.face || []).map((f) => {
    const [x, y] = f.at || [0, 0];
    if (f.type === 'eye') return `<circle cx="${x}" cy="${y}" r="3.6" fill="#1B1B1B"/><circle cx="${x + 1.2}" cy="${y - 1.2}" r="1.1" fill="#fff"/>`;
    if (f.type === 'nose') return `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="3.2" fill="#1B1B1B"/>`;
    if (f.type === 'whisker') {
      const d = f.dir;
      return `<path d="M${x} ${y - 2} l${14 * d} -4 M${x} ${y + 1} l${15 * d} 1 M${x} ${y + 4} l${14 * d} 5" stroke="#1B1B1B" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
    }
    if (f.type === 'stem') {
      return `<path d="M${x} ${y} C ${x - 2} ${y + 18}, ${x + 2} ${y + 30}, ${x} ${y + 46}" stroke="#3F8F3A" stroke-width="4" fill="none" stroke-linecap="round"/>` +
        `<path d="M${x} ${y + 32} C ${x + 8} ${y + 18}, ${x + 22} ${y + 16}, ${x + 26} ${y + 14} C ${x + 22} ${y + 26}, ${x + 12} ${y + 32}, ${x} ${y + 36} Z" fill="#5FAE56" stroke="#2C6B28" stroke-width="1.2"/>`;
    }
    if (f.type === 'rect') {
      return `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" rx="1.2" fill="${f.fill}"` +
        (f.stroke ? ` stroke="${f.stroke}" stroke-width="1.4"` : '') + '/>';
    }
    if (f.type === 'dot') return `<circle cx="${x}" cy="${y}" r="${f.r}" fill="${f.fill}"/>`;
    if (f.type === 'path') {
      return `<path d="${f.d}" fill="${f.fill || 'none'}" stroke="${f.stroke || 'none'}" stroke-width="${f.width || 0}"` +
        ' stroke-linecap="round" stroke-linejoin="round"/>';
    }
    return '';
  }).join('');
}

export function faceBox(m) {
  const pts = [];
  for (const f of m.face || []) {
    if (f.type === 'stem') pts.push([f.at[0] - 4, f.at[1]], [f.at[0] + 28, f.at[1] + 48]);
    else if (f.type === 'whisker') pts.push([f.at[0] + 16 * f.dir, f.at[1]]);
    else if (f.type === 'rect') pts.push([f.x, f.y], [f.x + f.w, f.y + f.h]);
    else if (f.box) pts.push([f.box[0], f.box[1]], [f.box[2], f.box[3]]); // 종이 밖으로 나가는 꾸미기(깃발·별)는 box 로 자리를 알린다
  }
  return pts.length ? { polys: [{ pts }] } : null;
}
