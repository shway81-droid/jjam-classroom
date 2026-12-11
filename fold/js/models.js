// 짬짬이 종이접기 — 작품 데이터
// 좌표: 한 변 100인 색종이, 가운데가 (0,0), 아래로 갈수록 y 가 커진다.
// 마름모로 놓으면 꼭짓점은 위 (0,-A) · 오른쪽 (A,0) · 아래 (0,A) · 왼쪽 (-A,0).
// 네모로 놓으면 꼭짓점은 (-50,-50) · (50,-50) · (50,50) · (-50,50).
// 접기 한 단계: { from: 잡을 점, to: 갖다 댈 점, top: 맨 위 한 장만? } · 뒤집기: { type: 'flip' }
// start: { diamond: 마름모로 놓나, up: 위로 오는 면 'white' | 'color' }
// face: 완성 화면에 덧그리는 꾸미기(눈·코·문 등). 종이 계산과는 상관없다.
// 단계 이름(title)은 12자 이내, 한 작품은 6단계 이하 — scripts/models.test.mjs 가 본다.

const A = 50 * Math.SQRT2; // 70.71

// 컵: 오른쪽 끝을 왼쪽 비탈에 대되, 접힌 윗변이 바닥과 나란하도록 — 계산하면 t = 2 - √2
const CUP_T = 2 - Math.SQRT2;
const CUP_L = [-A + A * CUP_T, -A * CUP_T]; // (-29.3, -41.4)

// 튤립: 꽃잎 접는 선이 아래 끝을 지나도록 — 끝점이 아래 꼭짓점에서 100(한 변) 떨어진 곳에 닿는다
const TULIP_X = 24;
const TULIP_Y = A - Math.sqrt(100 * 100 - TULIP_X * TULIP_X); // -26.4

// 펭귄: 양쪽을 아래 끝을 지나는 선으로 접되, 가운데에 흰 배가 남도록 가운데 선보다 조금 덜 접는다
const PENGUIN_X = 12;
const PENGUIN_Y = A - Math.sqrt(100 * 100 - PENGUIN_X * PENGUIN_X);

export const MODELS = [
  {
    id: 'dog',
    name: '강아지 얼굴',
    level: 1,
    color: '#C98A4B',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, -A], to: [0, A], title: '반으로 접어 세모', say: '위 끝을 아래 끝에 맞춰 접어요.' },
      { from: [-A, 0], to: [-40, 46], title: '왼쪽 귀 접기', say: '왼쪽 끝을 아래로 비스듬히 내려 접어요.' },
      { from: [A, 0], to: [40, 46], title: '오른쪽 귀 접기', say: '오른쪽 끝도 똑같이 내려 접어요.' },
      { from: [0, A], to: [0, A - 26], title: '턱 접기', say: '아래 끝을 조금만 위로 접어 올려요.' },
    ],
    finish: '눈과 코를 그려 주면 강아지 완성!',
    face: [
      { type: 'eye', at: [-13, 16] }, { type: 'eye', at: [13, 16] },
      { type: 'nose', at: [0, 34] },
    ],
  },
  {
    id: 'cat',
    name: '고양이 얼굴',
    level: 1,
    color: '#E58A2E',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, -A], to: [0, A], title: '반으로 접어 세모', say: '위 끝을 아래 끝에 맞춰 접어요.' },
      { from: [-A, 0], to: [-38, -16], title: '왼쪽 귀 접기', say: '왼쪽 끝을 위로 올려 접어요.' },
      { from: [A, 0], to: [38, -16], title: '오른쪽 귀 접기', say: '오른쪽 끝도 똑같이 올려 접어요.' },
    ],
    finish: '눈·코·수염을 그려 주면 고양이 완성!',
    face: [
      { type: 'eye', at: [-12, 14] }, { type: 'eye', at: [12, 14] },
      { type: 'nose', at: [0, 26] },
      { type: 'whisker', at: [-12, 30], dir: -1 }, { type: 'whisker', at: [12, 30], dir: 1 },
    ],
  },


  {
    id: 'pig',
    name: '돼지 얼굴',
    level: 1,
    color: '#F29BB0',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, -A], to: [0, A], title: '반으로 접어 세모', say: '위 끝을 아래 끝에 맞춰 접어요.' },
      { from: [-A, 0], to: [-46, 24], title: '왼쪽 귀 접기', say: '왼쪽 끝을 조금 아래로 접어요.' },
      { from: [A, 0], to: [46, 24], title: '오른쪽 귀 접기', say: '오른쪽 끝도 조금 아래로 접어요.' },
      { from: [0, A], to: [0, 18], title: '코 접기', say: '아래 끝을 크게 접어 올려 코를 만들어요.' },
    ],
    finish: '눈과 콧구멍을 그려 주면 돼지 완성!',
    face: [
      { type: 'eye', at: [-15, 12] }, { type: 'eye', at: [15, 12] },
      { type: 'path', d: 'M-10 34 a10 6.5 0 1 0 20 0 a10 6.5 0 1 0 -20 0', fill: '#E07A93', stroke: '#B04F68', width: 1.2 },
      { type: 'dot', at: [-3.5, 34], r: 1.8, fill: '#7A2E40' }, { type: 'dot', at: [3.5, 34], r: 1.8, fill: '#7A2E40' },
    ],
  },

  {
    id: 'penguin',
    name: '펭귄',
    level: 2,
    color: '#2D3A55',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [-A, 0], to: [-PENGUIN_X, PENGUIN_Y], title: '왼쪽 접기', say: '왼쪽 끝을 가운데 가까이 접어요. 흰 배를 남겨요!' },
      { from: [A, 0], to: [PENGUIN_X, PENGUIN_Y], title: '오른쪽 접기', say: '오른쪽 끝도 똑같이 접어요.' },
      { from: [0, -A], to: [0, -A + 34], title: '머리 접기', say: '위 끝을 아래로 접어 머리를 만들어요.' },
      { from: [0, A], to: [0, A - 18], title: '발 접기', say: '아래 끝을 조금 접어 올려 발을 만들어요.' },
    ],
    finish: '눈과 부리를 그려 주면 펭귄 완성!',
    face: [
      { type: 'dot', at: [-6, -46], r: 3.4, fill: '#FFFFFF' }, { type: 'dot', at: [6, -46], r: 3.4, fill: '#FFFFFF' },
      { type: 'dot', at: [-5.4, -45.6], r: 1.6, fill: '#1B1B1B' }, { type: 'dot', at: [6.6, -45.6], r: 1.6, fill: '#1B1B1B' },
      { type: 'path', d: 'M-4 -39 L4 -39 L0 -33 Z', fill: '#F2A93B', stroke: '#B8741A', width: 1 },
    ],
  },
  {
    id: 'fish',
    name: '물고기',
    level: 1,
    color: '#2F8FCE',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [A, 0], to: [-A, 0], title: '반으로 접어 세모', say: '오른쪽 끝을 왼쪽 끝에 맞춰 접어요.' },
      { from: [0, -A], to: [26, -30], title: '위 꼬리 접기', say: '위 끝을 오른쪽 밖으로 비스듬히 접어요.' },
      { from: [0, A], to: [26, 30], title: '아래 꼬리 접기', say: '아래 끝도 오른쪽 밖으로 접어요.' },
    ],
    finish: '눈과 비늘을 그려 주면 물고기 완성!',
    face: [
      { type: 'eye', at: [-44, -4] },
      { type: 'path', d: 'M-30 -8 q4 8 0 16 M-20 -12 q5 12 0 24 M-10 -16 q6 16 0 32', stroke: '#1F5E8C', width: 1.4 },
    ],
  },
  {
    id: 'tulip',
    name: '튤립',
    level: 1,
    color: '#E5476B',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, -A], to: [0, A], title: '반으로 접어 세모', say: '위 끝을 아래 끝에 맞춰 접어요.' },
      { from: [-A, 0], to: [-TULIP_X, TULIP_Y], title: '왼쪽 꽃잎 접기', say: '왼쪽 끝을 위로 비스듬히 세워 접어요.' },
      { from: [A, 0], to: [TULIP_X, TULIP_Y], title: '오른쪽 꽃잎 접기', say: '오른쪽 끝도 똑같이 세워 접어요.' },
    ],
    finish: '초록색으로 줄기와 잎을 그려 주면 튤립 완성!',
    face: [{ type: 'stem', at: [0, A] }],
  },
  {
    id: 'tree',
    name: '전나무',
    level: 1,
    color: '#2E8B57',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [-A, 0], to: [0, 100 - A], title: '왼쪽 접기', say: '왼쪽 끝을 가운데 선에 닿게 접어요.' },
      { from: [A, 0], to: [0, 100 - A], title: '오른쪽 접기', say: '오른쪽 끝도 가운데 선에 닿게 접어요.' },
      { from: [0, A], to: [0, 100 - A - 4], title: '밑동 접기', say: '아래 끝을 위로 접어 올려요.' },
    ],
    finish: '나무줄기와 장식을 그려 주면 전나무 완성!',
    face: [
      { type: 'rect', x: -7, y: 48, w: 14, h: 14, fill: '#8A5A2B' },
      { type: 'path', d: 'M0 -84 L3.5 -76 L12 -75.5 L5.5 -70 L7.5 -61.5 L0 -66 L-7.5 -61.5 L-5.5 -70 L-12 -75.5 L-3.5 -76 Z', fill: '#FFD34D', stroke: '#C99A00', width: 1, box: [-12, -84, 12, -61] },
      { type: 'dot', at: [-6, -20], r: 2.6, fill: '#E5476B' }, { type: 'dot', at: [8, 0], r: 2.6, fill: '#2F8FCE' },
      { type: 'dot', at: [-12, 18], r: 2.6, fill: '#F2A93B' }, { type: 'dot', at: [14, 30], r: 2.6, fill: '#E5476B' },
    ],
  },
  {
    id: 'pencil',
    name: '연필',
    level: 2,
    color: '#F2C230',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [0, -50], to: [0, -36], title: '지우개 접기', say: '위 변을 조금만 아래로 접어요.' },
      { from: [-50, 0], to: [0, 0], title: '왼쪽 접기', say: '왼쪽 변을 가운데 선에 맞춰 접어요.' },
      { from: [50, 0], to: [0, 0], title: '오른쪽 접기', say: '오른쪽 변도 가운데 선에 맞춰 접어요.' },
      { from: [-25, 50], to: [0, 25], title: '왼쪽 연필심 접기', say: '왼쪽 아래 모서리를 가운데로 접어요.' },
      { from: [25, 50], to: [0, 25], title: '오른쪽 연필심 접기', say: '오른쪽 아래 모서리도 가운데로 접어요.' },
    ],
    finish: '연필심을 까맣게 칠하면 연필 완성!',
    face: [
      { type: 'rect', x: -25, y: -36, w: 50, h: 9, fill: '#F29BB0', stroke: '#3B3B36' },
      { type: 'path', d: 'M-6 44 L6 44 L0 50 Z', fill: '#2B2B2B' },
    ],
  },
  {
    id: 'house',
    name: '집',
    level: 1,
    color: '#F2A93B',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [-50, 0], to: [50, 0], title: '반으로 접어 네모', say: '왼쪽 끝을 오른쪽 끝에 맞춰 접어요.' },
      { from: [0, -50], to: [25, -25], title: '왼쪽 지붕 접기', say: '왼쪽 위 모서리를 가운데로 내려 접어요.' },
      { from: [50, -50], to: [25, -25], title: '오른쪽 지붕 접기', say: '오른쪽 위 모서리도 가운데로 내려 접어요.' },
    ],
    finish: '문과 창문을 그려 주면 우리 집 완성!',
    face: [
      { type: 'rect', x: 18, y: 22, w: 14, h: 28, fill: '#8A5A2B' },
      { type: 'dot', at: [29, 37], r: 1.4, fill: '#FFD34D' },
      { type: 'rect', x: 5, y: -12, w: 13, h: 13, fill: '#BFE3FF', stroke: '#3B3B36' },
      { type: 'rect', x: 32, y: -12, w: 13, h: 13, fill: '#BFE3FF', stroke: '#3B3B36' },
    ],
  },
  {
    id: 'icecream',
    name: '아이스크림',
    level: 1,
    color: '#D9A066',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [-A, 0], to: [0, A - 100], title: '왼쪽 접기', say: '왼쪽 끝을 가운데 선에 닿게 접어요.' },
      { from: [A, 0], to: [0, A - 100], title: '오른쪽 접기', say: '오른쪽 끝도 가운데 선에 닿게 접어요.' },
    ],
    finish: '알록달록 토핑을 그려 주면 아이스크림 완성!',
    face: [
      { type: 'dot', at: [-12, -38], r: 2.4, fill: '#E5476B' }, { type: 'dot', at: [4, -50], r: 2.4, fill: '#2F8FCE' },
      { type: 'dot', at: [12, -37], r: 2.4, fill: '#3F8F3A' }, { type: 'dot', at: [-3, -42], r: 2.4, fill: '#F2A93B' },
      { type: 'dot', at: [22, -33], r: 2.4, fill: '#B5179E' }, { type: 'dot', at: [-24, -33], r: 2.4, fill: '#2F8FCE' },
      { type: 'path', d: 'M-16 -6 L10 30 M16 -6 L-10 30 M-21 8 L4 44 M21 8 L-4 44', stroke: '#8A5A2B', width: 1.4 },
    ],
  },
  {
    id: 'boat',
    name: '돛단배',
    level: 2,
    color: '#2F6FCE',
    start: { diamond: true, up: 'color' },
    steps: [
      { from: [0, A], to: [0, -A], title: '반으로 접어 세모', say: '아래 끝을 위 끝에 맞춰 접어 올려요.' },
      { from: [0, 0], to: [0, -30], top: true, title: '배 바닥 접기', say: '아랫변을 맨 앞 한 장만 위로 접어요.' },
      { from: [-A, 0], to: [-A + 22, -22], title: '왼쪽 뱃머리', say: '왼쪽 끝을 안으로 조금 접어요.' },
      { from: [A, 0], to: [A - 22, -22], title: '오른쪽 뱃머리', say: '오른쪽 끝도 안으로 조금 접어요.' },
    ],
    finish: '깃발을 그려 주면 돛단배 완성!',
    face: [
      { type: 'path', d: `M0 ${-A} L0 ${-A - 16}`, stroke: '#3B3B36', width: 1.6, box: [0, -A - 16, 12, -A] },
      { type: 'path', d: `M0 ${-A - 16} L12 ${-A - 12} L0 ${-A - 8} Z`, fill: '#E5476B' },
      { type: 'path', d: 'M-50 8 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0', stroke: '#7FB8E6', width: 2, box: [-50, 2, 50, 10] },
    ],
  },
  {
    id: 'cup',
    name: '컵',
    level: 2,
    color: '#2F8FCE',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, A], to: [0, -A], title: '반으로 접어 세모', say: '아래 끝을 위 끝에 맞춰 접어 올려요.' },
      { from: [A, 0], to: CUP_L, title: '오른쪽 끝 접기', say: '오른쪽 끝을 왼쪽 가장자리에 닿게 접어요. 윗변이 평평하게!' },
      { from: [-A, 0], to: [-CUP_L[0], CUP_L[1]], title: '왼쪽 끝 접기', say: '왼쪽 끝도 오른쪽 가장자리에 닿게 접어요.' },
      { from: [0, -A], to: [0, 2 * CUP_L[1] + A], top: true, title: '앞 세모 내리기', say: '위 세모를 맨 앞 한 장만 앞으로 내려 접어요.' },
      { type: 'flip', title: '뒤집기', say: '종이를 옆으로 뒤집어요.' },
      { from: [0, -A], to: [0, 2 * CUP_L[1] + A], top: true, title: '남은 세모 내리기', say: '남은 세모도 내려 접으면 끝!' },
    ],
    finish: '벌어진 입구를 살짝 벌리면 컵 완성!',
    face: [],
  },
];

/** 준비 안내 문장 — 작품의 출발(start)에서 만든다 */
export function startWords(start) {
  const face = start.up === 'white' ? '흰 면' : '색깔 면';
  return {
    face,
    shape: start.diamond ? '뾰족한 끝이 위로 (마름모)' : '반듯한 네모로',
    say: start.diamond
      ? `${face}이 위로, 뾰족한 끝이 위로 오게 놓아요.`
      : `${face}이 위로 오게 반듯하게 놓아요.`,
  };
}
