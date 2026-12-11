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

// 왕관 옆 뿔: 양 끝을 세모의 빗변 밖으로 비스듬히 세운다(빗변에 닿으면 세모에 묻혀 안 보인다).
const CROWN_X = A - 16;
const CROWN_Y = 34;

// 종이비행기 날개: 반 접은 몸통(위 반쪽)을 접는 선 y = -PLANE_K 에서 앞뒤로 내린다. 잡을 점에는 앞쪽 두 겹·뒤쪽 두 겹이 겹쳐 있다.
const PLANE_K = 12;
const PLANE_FROM = [-50, -PLANE_K - 20];
const PLANE_TO = [-50, -PLANE_K + 20];
// 백조: 뒤집은 연의 모서리(오른쪽 뾰족한 끝에서 √(100² + (2A−100)²) 떨어짐)를 가운데 선 위 같은 거리에 맞춘다
const SWAN_C = [A - 100, -(2 * A - 100)]; // (-29.3, -41.4)
const SWAN_T = A - Math.hypot(100, 2 * A - 100); // -37.5
// 백조 목: 뾰족한 끝을 x = SWAN_NECK 에서 45° 로 세운다(끝이 그 바로 위로 간다)
const SWAN_NECK = 16;
// 투구 뿔: 날개 끝을 위 바깥으로. 앞자락 끝은 KABUTO_V 까지만 올려 위쪽 투구 몸이 보이게 한다.
const KABUTO_H = 22;
const KABUTO_V = 22;
// 여우 귀: 세모의 왼쪽 끝을, 윗변 (-45, 0) 과 왼쪽 빗변 (-20, A-20) 을 잇는 선으로 접어 올렸을 때 닿는 자리.
// 선이 아래 꼭짓점보다 왼쪽을 지나야 코끝이 귀에 딸려 가지 않는다.
const FOX_EAR = (() => {
  const a = [-45, 0], b = [-20, A - 20], p = [-A, 0];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return [2 * (a[0] + t * dx) - p[0], 2 * (a[1] + t * dy) - p[1]]; // (-29.3, -20.4)
})();
// 매미 날개 끝 가로 위치
const CICADA_W = 26;

// 난이도. 쉬움은 6번 이하·앞으로 접기만, 보통은 10번 이하·뒤로 접기·접었다 펴기까지(scripts/models.test.mjs 가 본다).
// 안으로 접어 넣기·벌려 눌러 접기는 '어려움'에서 넣는다(PRD 6장).
export const TIERS = [
  { id: 'easy', name: '쉬움', maxSteps: 6, say: '6번 안에 끝나는 쉬운 작품이에요.' },
  { id: 'medium', name: '보통', maxSteps: 10, say: '10번 안에 끝나요. 뒤로 접기·접었다 펴기가 나와요.' },
];

// 고르기 화면의 종류별 칸. 난이도마다 한 칸에 8개까지 — 1280×720 에서 4칸 × 2줄로 스크롤 없이 보인다(scripts/models.test.mjs 가 본다).
export const GROUPS = [
  { id: 'animal', name: '동물' },
  { id: 'nature', name: '자연·탈것' },
  { id: 'thing', name: '물건·선물' },
];

export const MODELS = [
  {
    id: 'dog',
    name: '강아지 얼굴',
    group: 'animal',
    tier: 'easy',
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
    group: 'animal',
    tier: 'easy',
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
    group: 'animal',
    tier: 'easy',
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
    id: 'frog',
    name: '개구리 얼굴',
    group: 'animal',
    tier: 'easy',
    level: 1,
    color: '#4CAF50',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, -A], to: [0, A], title: '반으로 접어 세모', say: '위 끝을 아래 끝에 맞춰 접어요.' },
      { from: [-A, 0], to: [-30, -14], title: '왼쪽 눈 접기', say: '왼쪽 끝을 위로 조금 접어 올려요.' },
      { from: [A, 0], to: [30, -14], title: '오른쪽 눈 접기', say: '오른쪽 끝도 위로 조금 접어 올려요.' },
      { from: [0, A], to: [0, 8], title: '턱 접기', say: '아래 끝을 크게 접어 올려요.' },
    ],
    finish: '눈동자와 웃는 입을 그려 주면 개구리 완성!',
    face: [
      { type: 'dot', at: [-37, -2], r: 6.5, fill: '#FFFFFF' }, { type: 'dot', at: [37, -2], r: 6.5, fill: '#FFFFFF' },
      { type: 'dot', at: [-36, -1], r: 3, fill: '#1B1B1B' }, { type: 'dot', at: [36, -1], r: 3, fill: '#1B1B1B' },
      { type: 'path', d: 'M-22 18 Q0 34 22 18', stroke: '#1B5E20', width: 2 },
      { type: 'dot', at: [-26, 12], r: 3.4, fill: '#F29BB0' }, { type: 'dot', at: [26, 12], r: 3.4, fill: '#F29BB0' },
    ],
  },
  {
    id: 'penguin',
    name: '펭귄',
    group: 'animal',
    tier: 'easy',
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
    group: 'animal',
    tier: 'easy',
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
    id: 'whale',
    name: '고래',
    group: 'animal',
    tier: 'easy',
    level: 2,
    color: '#3B7DD8',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, -A], to: [100 - A, 0], title: '위쪽 접기', say: '위 끝을 가로 가운데 선에 닿게 접어요.' },
      { from: [0, A], to: [100 - A, 0], title: '아래쪽 접기', say: '아래 끝도 가로 가운데 선에 닿게 접어요.' },
      { type: 'flip', title: '뒤집기', say: '종이를 옆으로 뒤집어요.' },
      { from: [-A, 0], to: [-A + 24, 0], title: '머리 접기', say: '왼쪽 끝을 조금 안으로 접어요.' },
      { from: [A, 0], to: [A - 26, -26], title: '꼬리 올리기', say: '오른쪽 끝을 위로 비스듬히 접어 올려요.' },
    ],
    finish: '눈과 물줄기를 그려 주면 고래 완성!',
    face: [
      { type: 'eye', at: [-38, -12] },
      { type: 'path', d: 'M-24 -40 L-24 -54 M-24 -40 q-2 -9 -11 -13 M-24 -40 q2 -9 11 -13', stroke: '#7FB8E6', width: 2.4, box: [-35, -54, -13, -40] },
    ],
  },
  {
    id: 'tulip',
    name: '튤립',
    group: 'nature',
    tier: 'easy',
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
    group: 'nature',
    tier: 'easy',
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
    id: 'house',
    name: '집',
    group: 'nature',
    tier: 'easy',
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
    id: 'boat',
    name: '돛단배',
    group: 'nature',
    tier: 'easy',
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
    id: 'rocket',
    name: '로켓',
    group: 'nature',
    tier: 'easy',
    level: 1,
    color: '#E5534B',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [-50, 0], to: [0, 0], title: '왼쪽 접기', say: '왼쪽 변을 가운데 선에 맞춰 접어요.' },
      { from: [50, 0], to: [0, 0], title: '오른쪽 접기', say: '오른쪽 변도 가운데 선에 맞춰 접어요.' },
      { from: [-25, -50], to: [0, -25], title: '왼쪽 뾰족 접기', say: '왼쪽 위 모서리를 가운데로 접어요.' },
      { from: [25, -50], to: [0, -25], title: '오른쪽 뾰족 접기', say: '오른쪽 위 모서리도 가운데로 접어요.' },
    ],
    finish: '창문과 불꽃을 그려 주면 로켓 완성!',
    face: [
      { type: 'path', d: 'M-8 -8 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0', fill: '#DDF1FF', stroke: '#3B3B36', width: 1.6 },
      { type: 'path', d: 'M-25 26 L-37 50 L-25 50 Z M25 26 L37 50 L25 50 Z', fill: '#B83A33', stroke: '#3B3B36', width: 1.2, box: [-37, 26, 37, 50] },
      { type: 'path', d: 'M-14 50 L-8 64 L-3 55 L0 70 L3 55 L8 64 L14 50 Z', fill: '#F2A93B', stroke: '#E5534B', width: 1.2, box: [-14, 50, 14, 70] },
    ],
  },
  {
    id: 'kite',
    name: '가오리연',
    group: 'nature',
    tier: 'easy',
    level: 1,
    color: '#E5476B',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [-A, 0], to: [0, -A + 100], title: '왼쪽 접기', say: '왼쪽 끝을 가운데 선에 닿게 접어요.' },
      { from: [A, 0], to: [0, -A + 100], title: '오른쪽 접기', say: '오른쪽 끝도 가운데 선에 닿게 접어요.' },
    ],
    finish: '꼬리를 그려 주면 가오리연 완성!',
    face: [
      { type: 'path', d: `M0 ${-A} L0 ${A} M-41.4 29.3 L41.4 29.3`, stroke: '#8A5A2B', width: 2.2 },
      { type: 'path', d: `M0 ${A} q12 10 0 20 t0 20 t0 20`, stroke: '#3B3B36', width: 1.8, box: [-12, A, 12, A + 60] },
      { type: 'path', d: `M-8 ${A + 15} L8 ${A + 25} L8 ${A + 15} L-8 ${A + 25} Z M-8 ${A + 35} L8 ${A + 45} L8 ${A + 35} L-8 ${A + 45} Z`, fill: '#F2A93B', stroke: '#B8741A', width: 1, box: [-8, A + 15, 8, A + 45] },
    ],
  },
  {
    id: 'icecream',
    name: '아이스크림',
    group: 'thing',
    tier: 'easy',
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
    id: 'heart',
    name: '하트',
    group: 'thing',
    tier: 'easy',
    level: 2,
    color: '#E5476B',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, -A], to: [0, 0], title: '위 접기', say: '위 끝을 한가운데에 맞춰 접어요.' },
      { from: [0, A], to: [0, -A / 2], title: '아래 접기', say: '아래 끝을 위 변에 맞춰 접어 올려요.' },
      { from: [-(A - A / 4), A / 4], to: [0, -A / 2], title: '왼쪽 올리기', say: '왼쪽 아래 모서리를 가운데 선으로 올려요.' },
      { from: [A - A / 4, A / 4], to: [0, -A / 2], title: '오른쪽 올리기', say: '오른쪽 아래 모서리도 가운데로 올려요.' },
    ],
    finish: '하트 완성! 마음을 담아 선물해요.',
    face: [
      { type: 'path', d: 'M-31 -36 Q-37 -28 -31 -20', stroke: '#FFFFFF', width: 3 },
    ],
  },
  {
    id: 'envelope',
    name: '편지봉투',
    group: 'thing',
    tier: 'easy',
    level: 1,
    color: '#5B9BD5',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [-A, 0], to: [0, 0], title: '왼쪽 접기', say: '왼쪽 끝을 한가운데에 맞춰 접어요.' },
      { from: [A, 0], to: [0, 0], title: '오른쪽 접기', say: '오른쪽 끝도 한가운데에 맞춰 접어요.' },
      { from: [0, A], to: [0, 0], title: '아래 접기', say: '아래 끝도 한가운데에 맞춰 접어 올려요.' },
      { from: [0, -A], to: [0, 14], title: '뚜껑 접기', say: '위 끝을 아래로 접어 뚜껑을 덮어요.' },
    ],
    finish: '하트 스티커를 그려 주면 편지봉투 완성!',
    face: [
      { type: 'path', d: 'M0 22 C -12 13, -9 3, 0 8 C 9 3, 12 13, 0 22 Z', fill: '#E5476B', stroke: '#B0304F', width: 1 },
    ],
  },
  {
    id: 'pencil',
    name: '연필',
    group: 'thing',
    tier: 'easy',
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
    id: 'crown',
    name: '왕관',
    group: 'thing',
    tier: 'easy',
    level: 2,
    color: '#E6B422',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, A], to: [0, -A], title: '반으로 접어 세모', say: '아래 끝을 위 끝에 맞춰 접어 올려요.' },
      { from: [-A, 0], to: [-CROWN_X, -CROWN_Y], title: '왼쪽 뿔 세우기', say: '왼쪽 끝을 위로 세워 접어요.' },
      { from: [A, 0], to: [CROWN_X, -CROWN_Y], title: '오른쪽 뿔 세우기', say: '오른쪽 끝도 위로 세워 접어요.' },
      { from: [0, 0], to: [0, -22], top: true, title: '띠 접기', say: '맨 앞 한 장의 아랫변을 위로 접어요.' },
    ],
    finish: '보석을 그려 주면 왕관 완성!',
    face: [
      { type: 'dot', at: [0, -60], r: 3.4, fill: '#E5476B' },
      { type: 'dot', at: [-52, -27], r: 2.8, fill: '#2F8FCE' }, { type: 'dot', at: [52, -27], r: 2.8, fill: '#2F8FCE' },
      { type: 'dot', at: [-22, -16.5], r: 3.4, fill: '#3F8F3A' }, { type: 'dot', at: [0, -16.5], r: 3.8, fill: '#E5476B' },
      { type: 'dot', at: [22, -16.5], r: 3.4, fill: '#2F8FCE' },
    ],
  },
  {
    id: 'tie',
    name: '넥타이',
    group: 'thing',
    tier: 'easy',
    level: 1,
    color: '#7B4FB8',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [-A, 0], to: [0, -A + 100], title: '왼쪽 접기', say: '왼쪽 끝을 가운데 선에 닿게 접어요.' },
      { from: [A, 0], to: [0, -A + 100], title: '오른쪽 접기', say: '오른쪽 끝도 가운데 선에 닿게 접어요.' },
      { type: 'flip', title: '뒤집기', say: '종이를 옆으로 뒤집어요.' },
      { from: [0, -A], to: [0, -A + 30], title: '매듭 접기', say: '위 끝을 조금 접어 내려 매듭을 만들어요.' },
    ],
    finish: '줄무늬를 그려 주면 넥타이 완성!',
    face: [
      { type: 'path', d: 'M-22 -10 L18 -21 M-31 14 L27 3 M-28 40 L36 28', stroke: '#B79BE0', width: 4 },
    ],
  },
  {
    id: 'cup',
    name: '컵',
    group: 'thing',
    tier: 'easy',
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
  // ---------------------------------------------------------------- 보통 (10번까지, 뒤로 접기·접었다 펴기)
  {
    id: 'plane',
    name: '종이비행기',
    group: 'nature',
    tier: 'medium',
    level: 2,
    color: '#3A7BD5',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [0, -50], to: [0, 50], crease: true, title: '가운데 선 만들기', say: '위아래를 반으로 접었다가 다시 펴요.' },
      { from: [50, -50], to: [0, 0], title: '위 모서리 접기', say: '오른쪽 위 모서리를 가운데 선에 맞춰 접어요.' },
      { from: [50, 50], to: [0, 0], title: '아래 모서리 접기', say: '오른쪽 아래 모서리도 가운데 선에 맞춰요.' },
      { from: [0, -50], to: [50 - 50 * Math.SQRT2, 0], title: '위 비탈 접기', say: '위쪽 비스듬한 변을 가운데 선에 맞춰 접어요.' },
      { from: [0, 50], to: [50 - 50 * Math.SQRT2, 0], title: '아래 비탈 접기', say: '아래쪽 비스듬한 변도 가운데 선에 맞춰요.' },
      { from: [-30, 20], to: [-30, -20], mountain: true, title: '뒤로 반 접기', say: '가운데 선을 따라 아래쪽을 뒤로 접어요.' },
      { from: PLANE_FROM, to: PLANE_TO, top: 2, chip: '앞쪽 반만', title: '앞 날개 접기', say: '앞쪽 반만 아래로 접어 날개를 만들어요.' },
      { from: PLANE_FROM, to: PLANE_TO, top: 2, mountain: true, chip: '뒤쪽 반만 뒤로', title: '뒤 날개 접기', say: '뒤쪽 반도 같은 선에서 뒤로 접어요.' },
    ],
    finish: '날개를 양쪽으로 펴서 날려 봐요!',
    face: [],
  },
  {
    id: 'swan',
    name: '백조',
    group: 'animal',
    tier: 'medium',
    level: 2,
    color: '#5DA9E9',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, -A], to: [0, A], crease: true, title: '가운데 선 만들기', say: '위아래를 반으로 접었다가 다시 펴요.' },
      { from: [0, -A], to: [100 - A, 0], title: '위쪽 접기', say: '위 끝을 가운데 선에 닿게 접어요.' },
      { from: [0, A], to: [100 - A, 0], title: '아래쪽 접기', say: '아래 끝도 가운데 선에 닿게 접어요.' },
      { type: 'flip', title: '뒤집기', say: '종이를 옆으로 뒤집어요.' },
      { from: SWAN_C, to: [SWAN_T, 0], title: '위쪽 한 번 더', say: '위쪽 변을 가운데 선에 맞춰 한 번 더 접어요.' },
      { from: [SWAN_C[0], -SWAN_C[1]], to: [SWAN_T, 0], title: '아래쪽 한 번 더', say: '아래쪽 변도 가운데 선에 맞춰 접어요.' },
      { from: [-40, 10], to: [-40, -10], mountain: true, title: '뒤로 반 접기', say: '가운데 선을 따라 아래쪽을 뒤로 접어요.' },
      { from: [A, 0], to: [SWAN_NECK, -(A - SWAN_NECK)], title: '목 세우기', say: '뾰족한 끝을 위로 세워 접어요.' },
      { from: [SWAN_NECK, -(A - SWAN_NECK)], to: [SWAN_NECK + 6, -(A - SWAN_NECK) + 13], title: '머리 접기', say: '목 끝을 조금 앞으로 접어 내려요.' },
    ],
    finish: '눈을 그려 주면 백조 완성!',
    face: [],
  },
  {
    id: 'kabuto',
    name: '투구',
    group: 'thing',
    tier: 'medium',
    level: 2,
    color: '#C0392B',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, -A], to: [0, A], title: '반으로 접어 세모', say: '위 끝을 아래 끝에 맞춰 접어요.' },
      { from: [-A, 0], to: [0, A], title: '왼쪽 끝 내리기', say: '왼쪽 끝을 아래 끝에 맞춰 접어요.' },
      { from: [A, 0], to: [0, A], title: '오른쪽 끝 내리기', say: '오른쪽 끝도 아래 끝에 맞춰 접어요.' },
      { from: [0, A], to: [0, 0], top: 4, title: '날개 올리기', say: '앞쪽 두 날개의 아래 끝을 위 끝에 맞춰 올려요.' },
      { from: [0, 0], to: [-KABUTO_H, -6], top: 2, title: '왼쪽 뿔 접기', say: '앞쪽 날개 끝을 왼쪽 위 밖으로 접어요.' },
      { from: [0, 0], to: [KABUTO_H, -6], top: 2, title: '오른쪽 뿔 접기', say: '다음 날개 끝을 오른쪽 위 밖으로 접어요.' },
      { from: [0, A], to: [0, KABUTO_V], top: true, title: '앞자락 올리기', say: '맨 앞 한 장의 아래 끝을 위로 올려요.' },
      { from: [0, (A + KABUTO_V) / 2], to: [0, (A + KABUTO_V) / 2 - 18], top: 2, title: '한 번 더 올리기', say: '올린 자락의 아랫변을 한 번 더 접어 올려요.' },
      { from: [0, A], to: [0, KABUTO_V + 10], mountain: true, title: '뒷자락 뒤로', say: '남은 뒤쪽 끝을 뒤로 접어 올려요.' },
    ],
    finish: '머리에 쓰면 장군 투구 완성!',
    face: [],
  },
  {
    id: 'cicada',
    name: '매미',
    group: 'animal',
    tier: 'medium',
    level: 2,
    color: '#7A8B3A',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, A], to: [0, -A], title: '반으로 접어 세모', say: '아래 끝을 위 끝에 맞춰 접어 올려요.' },
      { from: [-A, 0], to: [0, -A], title: '왼쪽 끝 올리기', say: '왼쪽 끝을 위 끝에 맞춰 접어요.' },
      { from: [A, 0], to: [0, -A], title: '오른쪽 끝 올리기', say: '오른쪽 끝도 위 끝에 맞춰 접어요.' },
      { from: [0, -A], to: [CICADA_W, 8], top: 2, title: '오른쪽 날개', say: '오른쪽 날개 끝을 아래 밖으로 접어 내려요.' },
      { from: [0, -A], to: [-CICADA_W, 8], top: 2, title: '왼쪽 날개', say: '왼쪽 날개 끝도 아래 밖으로 접어 내려요.' },
      { from: [0, -A], to: [0, -A + 26], top: true, title: '머리 접기 1', say: '맨 앞 한 장의 위 끝을 접어 내려요.' },
      { from: [0, -A], to: [0, -A + 18], top: true, title: '머리 접기 2', say: '다음 한 장도 조금 덜 접어 내려요.' },
      { from: [-A / 2, -A / 2], to: [-A / 2 + 16, -A / 2], mountain: true, title: '왼쪽 뒤로 접기', say: '왼쪽 끝을 조금 뒤로 접어요.' },
      { from: [A / 2, -A / 2], to: [A / 2 - 16, -A / 2], mountain: true, title: '오른쪽 뒤로 접기', say: '오른쪽 끝도 조금 뒤로 접어요.' },
    ],
    finish: '눈을 그려 주면 매미 완성!',
    face: [],
  },
  {
    id: 'fox',
    name: '여우 얼굴',
    group: 'animal',
    tier: 'medium',
    level: 2,
    color: '#E5734B',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [-A, 0], to: [A, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, -A], to: [0, A], title: '반으로 접어 세모', say: '위 끝을 아래 끝에 맞춰 접어요.' },
      { from: [-A, 0], to: FOX_EAR, title: '왼쪽 귀 세우기', say: '왼쪽 끝을 가운데 선 옆으로 세워 접어요.' },
      { from: [A, 0], to: [-FOX_EAR[0], FOX_EAR[1]], title: '오른쪽 귀 세우기', say: '오른쪽 끝도 똑같이 세워 접어요.' },
      { from: [0, A], to: [0, A - 22], top: true, title: '코끝 접기', say: '맨 앞 한 장의 아래 끝을 조금 접어 올려요.' },
    ],
    finish: '눈과 코를 그려 주면 여우 완성!',
    face: [
      { type: 'eye', at: [-12, 14] }, { type: 'eye', at: [12, 14] },
      { type: 'nose', at: [0, A - 20] },
    ],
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
