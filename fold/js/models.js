// 짬짬이 종이접기 — 작품 데이터
// 좌표: 한 변 100인 색종이, 가운데가 (0,0), 아래로 갈수록 y 가 커진다.
// 마름모로 놓으면 꼭짓점은 위 (0,-A) · 오른쪽 (A,0) · 아래 (0,A) · 왼쪽 (-A,0).
// 네모로 놓으면 꼭짓점은 (-50,-50) · (50,-50) · (50,50) · (-50,50).
// 접기 한 단계: { from: 잡을 점, to: 갖다 댈 점, top: 맨 위 한 장만?(숫자면 앞 n 겹), mountain: 뒤로 접기?, crease: 접었다 펴기?,
//                reverse: 안으로 접어 넣기? }
// 벌려 눌러 접기: { from, to(화면의 화살표), parts: [작은 접기, …] } — 작은 접기를 차례로 적용한 모습이 끝 모습이다.
// 뒤집기: { type: 'flip' }
// start: { diamond: 마름모로 놓나, up: 위로 오는 면 'white' | 'color' }
// face: 완성 화면에 덧그리는 꾸미기(눈·코·문 등). 종이 계산과는 상관없다.
// 단계 이름(title)은 12자 이내, 단계 수는 난이도별 한도(TIERS) 이하 — scripts/models.test.mjs 가 본다.

const A = 50 * Math.SQRT2; // 70.71

/** 점 p 를 a·b 를 지나는 선에 대해 뒤집은 자리 — "이 선으로 접으면 모서리가 어디에 닿나"를 계산할 때 쓴다. */
function reflect(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return [2 * (a[0] + t * dx) - p[0], 2 * (a[1] + t * dy) - p[1]];
}
/** 오른쪽으로 거울처럼 뒤집은 점(좌우 같은 접기에 쓴다) */
const mirror = ([x, y]) => [-x, y];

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
const FOX_EAR = reflect([-A, 0], [-45, 0], [-20, A - 20]); // (-29.3, -20.4)
// 토끼 귀: 위 끝에 모은 날개(두 겹)의 끝을, 가운데 선 (0, -RABBIT_Y) 와 날개 변 (RABBIT_E, -A + RABBIT_E) 을 잇는 선으로 바깥 위로 접는다.
// 두 겹을 함께 접어야 귀가 색 면으로 나온다.
const RABBIT_Y = 16;
const RABBIT_E = 6;
const RABBIT_EAR = reflect([0, -A], [0, -RABBIT_Y], [RABBIT_E, -A + RABBIT_E]);
// 곰·판다 귀: 고양이와 같은 자리
const BEAR_EAR = [-38, -16];
// 자동차: 위 모서리를 (-50, CAR_Y) – (CAR_X, 0) 선으로 뒤로 접어 지붕을 만든다
const CAR_Y = 24;
const CAR_X = -24;
const CAR_ROOF = reflect([-50, 0], [-50, CAR_Y], [CAR_X, 0]);
const CAR_FRONT = reflect([50, 0], [50, CAR_Y], [-CAR_X - 8, 0]);
// 해님: 네 모서리를 가운데에 모은 뒤, 네 꼭짓점을 SUN_K 만큼 뒤로 접어 팔각형으로
const SUN_K = 14;
// 부엉이: 위 끝을 OWL_Y 까지 접어 내려 흰 얼굴을 만든다
const OWL_Y = 10;
// 나뭇잎: 양 끝을 x = ±LEAF_X 에서 뒤로 접고, 남은 모서리(±LEAF_X, ±(A − LEAF_X))를 한 번 더 다듬는다
const LEAF_X = A - 20;
const LEAF_CUT = reflect([-LEAF_X, -(A - LEAF_X)], [-LEAF_X, -(A - LEAF_X) + 12], [-LEAF_X + 9, -(A - LEAF_X + 9)]);
const LEAF_CUT2 = reflect([-LEAF_X, A - LEAF_X], [-LEAF_X, A - LEAF_X - 12], [-LEAF_X + 9, A - LEAF_X + 9]);
// 텐트: 양옆을 가운데로 모은 뒤(문 두 짝), 옆을 (0,-50)–(-25,50) 선으로 뒤로 접어 세모로.
// 문은 왼쪽 짝의 아래 안쪽 모서리 (−TENT_G, 50) 를 (0, TENT_D) – (−TENT_W, 50) 선으로 바깥으로 젖힌다.
const TENT_SIDE = reflect([-25, -50], [0, -50], [-25, 50]);
const TENT_D = 4;
const TENT_W = 16;
const TENT_G = 2;
const TENT_DOOR = reflect([-TENT_G, 50], [0, TENT_D], [-TENT_W, 50]);
// 물풍선 밑접기(세모): 반으로 접은 직사각형의 양 끝을 벌려 눌러 세모로 — 앞 장 두 모서리는 앞으로, 뒤 장 두 모서리는 뒤로
// 아래 가운데 (0, 50) 에 맞춘다. 세모의 꼭짓점은 (0, 0), 밑변은 y = 50.
const WATERBOMB = [
  { from: [-50, 0], to: [0, 50], top: true },
  { from: [50, 0], to: [0, 50], top: true },
  { from: [-50, 0], to: [0, 50], top: true, mountain: true },
  { from: [50, 0], to: [0, 50], top: true, mountain: true },
];
// 공룡·비둘기 몸: 연 모양(가운데 선에 위·아래 끝을 맞춤)을 뒤로 반 접은 옆모습. 오른쪽 끝이 뾰족하다.
const KITE = [
  { from: [0, -A], to: [0, A], crease: true, title: '가운데 선 만들기', say: '위아래를 반으로 접었다가 다시 펴요.' },
  { from: [0, -A], to: [100 - A, 0], title: '위쪽 접기', say: '위 끝을 가운데 선에 닿게 접어요.' },
  { from: [0, A], to: [100 - A, 0], title: '아래쪽 접기', say: '아래 끝도 가운데 선에 닿게 접어요.' },
];
// 공룡: 연 모양을 반 접은 몸(뾰족한 끝이 왼쪽). 목은 선 y = x + DINO_NECK 으로 안으로 접어 넣어 세우고,
// 머리는 목 끝을 선 y = x + DINO_HEAD 로 다시 안으로 접어 넣어 왼쪽으로 꺾는다. 기울기 1 인 선이라 끝이 정확히 직각으로 돈다.
const DINO_NECK = 20;
const DINO_TIP = [-DINO_NECK, DINO_NECK - A]; // 목 끝: (−A, 0) 을 선에 비춘 자리
const DINO_HEAD = 2 * DINO_NECK - A + 13; // 목 끝(y − x = 2·NECK − A)에서 13 만큼 — 머리 길이
// 뛰는 개구리: 반으로 접은 긴 종이(x −50~0)의 위 네모(y −50~0)를 벌려 눌러 세모로. 세모 꼭짓점 (−25, −25), 밑변 y = 0.
const FROG_BOMB = [
  { from: [-25, -50], to: [-25, 0] },
  { from: [-50, -25], to: [-25, 0], top: 2 },
  { from: [0, -25], to: [-25, 0], top: 2 },
  { from: [-50, -25], to: [-25, 0], top: 2, mountain: true },
  { from: [0, -25], to: [-25, 0], top: 2, mountain: true },
];
// 바람개비: 양옆을 가운데로 접은 뒤(x −25~25) 위·아래를 벌려 눌러 날개 네 개를 만든다(풍차 밑접기).
// 한 번 벌려 눌러 접을 때: 띠 전체를 가운데로 내리고, 사이에 낀 날개를 밖으로 꺼내 대각선으로 접어 세모로.
const MILL_TOP = [
  { from: [0, -50], to: [0, 0] },
  { from: [-12.5, -12.5], to: [-37.5, -12.5], layer: 2, name: 'tl' },
  { from: [-50, 0], to: [-25, -25], piece: 'tl' },
  { from: [12.5, -12.5], to: [37.5, -12.5], layer: 2, name: 'tr' },
  { from: [50, 0], to: [25, -25], piece: 'tr' },
];
const MILL_BOTTOM = MILL_TOP.map((q) => ({
  ...q, from: [q.from[0], -q.from[1]], to: [q.to[0], -q.to[1]],
  ...(q.name ? { name: 'b' + q.name[1] } : {}), ...(q.piece ? { piece: 'b' + q.piece[1] } : {}),
}));
// 바람개비·요트가 함께 쓰는 풍차 밑접기 (7단계)
const MILL_BASE = [
  { from: [-50, 0], to: [50, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
  { from: [-50, 0], to: [0, 0], title: '왼쪽 접기', say: '왼쪽 변을 가운데 선에 맞춰 접어요.' },
  { from: [50, 0], to: [0, 0], title: '오른쪽 접기', say: '오른쪽 변도 가운데 선에 맞춰 접어요.' },
  { from: [0, -50], to: [0, 0], crease: true, title: '위쪽 선 만들기', say: '위쪽 변을 가운데에 맞춰 접었다가 펴요.' },
  { from: [0, 50], to: [0, 0], crease: true, title: '아래쪽 선 만들기', say: '아래쪽 변도 가운데에 맞춰 접었다가 펴요.' },
  { from: [0, -50], to: [0, 0], title: '위쪽 벌려 누르기', say: '위쪽 안 모서리를 양옆으로 빼며 위를 내려 눌러요.', parts: MILL_TOP },
  { from: [0, 50], to: [0, 0], title: '아래쪽 벌려 누르기', say: '아래쪽도 안 모서리를 양옆으로 빼며 올려 눌러요.', parts: MILL_BOTTOM },
];
// 매미 날개 끝 가로 위치
const CICADA_W = 26;
// 종이 모자: 지붕은 위 가운데 (0,0) 에서 옆변 (-50, 30) 으로 접는다. 챙은 아랫변을 HAT_B 까지 올린다.
const HAT_ROOF = reflect([-50, 0], [0, 0], [-50, 30]); // (-23.5, 44.1)
const HAT_B = 34;
// 치마: 윗변의 (-DRESS_TOP, 위) 에서 아랫변 (-50, 50) 으로 이어지는 선으로 옆을 뒤로 접는다
const DRESS_Y = -42; // 목둘레를 접어 내린 뒤 윗변
const DRESS_TOP = 22;
const DRESS_SIDE = reflect([-50, DRESS_Y], [-DRESS_TOP, DRESS_Y], [-50, 50]);
// 버섯: 갓은 위를 접어 내린 색 면, 기둥은 그 아래 흰 면. 기둥 옆은 뒤 한 장만 (-20, 16)–(-16, 50) 선으로 뒤로 접는다.
const MUSH_CAP = 16; // 갓 아랫변
const MUSH_STEM = reflect([-50, 50], [-20, MUSH_CAP], [-16, 50]);
const MUSH_ROUND = reflect([-50, -17], [-50, 3], [-30, -17]); // 갓 위 모서리를 둥글게
// 보석: 위 끝과 양 끝을 뒤로 접어 윗면이 평평한 보석 모양으로
const GEM_TOP = 34; // 위 끝에서 접어 내리는 거리의 두 배
const GEM_SIDE = 10;
const GEM_Y = -A + GEM_TOP; // 평평한 윗면의 높이. 윗면은 x = ±GEM_TOP 까지
const GEM_X = A - GEM_SIDE; // 옆 세로 변의 자리. 세로 변은 y = ±GEM_SIDE

// 난이도. 쉬움은 6번 이하·앞으로 접기만, 보통은 10번 이하·뒤로 접기·접었다 펴기까지,
// 어려움은 15번 이하·안으로 접어 넣기(reverse)·벌려 눌러 접기(parts)까지(scripts/models.test.mjs 가 본다).
// ---------------------------------------------------------------- 어려움 둘째 묶음
// 연 모양을 다 색 면으로: 넓은 쪽 끝을 양 모서리를 잇는 선(x = 100 − A)에서 접어 넘긴 뒤 뒤로 반 접는다.
// 반 접은 몸: 뾰족한 끝 (−A, 0), 뒤 윗모서리 KITE_C = (100 − A, 100 − 2A), 뒤 아랫모서리 (100 − A, 0).
const KITE_C = [100 - A, 100 - 2 * A];
const KITE_TOP = (x) => ((100 - 2 * A) / 100) * (x + A); // 반 접은 몸 윗변의 높이
const KITE_BODY = [
  ...KITE,
  { from: [A, 0], to: [200 - 3 * A, 0], title: '넓은 끝 접기', say: '넓은 쪽 끝을 양 모서리를 잇는 선에서 접어 넘겨요.' },
  { from: [-20, 20], to: [-20, -20], mountain: true, title: '뒤로 반 접기', say: '가운데 선을 따라 아래쪽을 뒤로 접어요.' },
];
// 목 세우기·머리 만들기: 뾰족한 끝을 선 y = x + c 로 안으로 접어 넣어 세우고(끝은 (−c, c − A)),
// 목 끝을 선 y = x + h 로 다시 넣어 앞으로 꺾는다(h = 2c − A + 머리 길이). 기울기 1 이라 끝이 정확히 직각으로 돈다.
function neckSteps(c, len, say) {
  const tip = [-c, c - A];
  const h = 2 * c - A + len;
  return [
    { from: [-A, 0], to: tip, reverse: true, name: 'neck', title: '목 세우기', say: say[0] },
    { from: tip, to: [tip[1] - h, tip[0] + h], reverse: true, piece: 'neck', chip: '목 끝만 안으로', title: '머리 만들기', say: say[1] },
  ];
}
// 돌고래 머리: 뒤 윗모서리를 윗변의 (12, …) 와 뒤 변의 (…, −14) 를 잇는 선으로 안으로 접어 넣는다
const DOLPHIN_P = [12, KITE_TOP(12)];
const DOLPHIN_Q = [100 - A, -14];
// 꽃게 집게: 왼쪽 위 날개 끝 (−50, −25) 을 날개 뿌리 (−25, −25) 를 축으로 45° 올린다
const CLAW = [-25 - 25 / Math.SQRT2, -25 - 25 / Math.SQRT2];
// 나팔꽃·공주 왕관: 물풍선 밑접기를 거꾸로(꼭짓점이 아래 (0, 0), 윗변 y = −50)
const BOMB_UP = WATERBOMB.map((q) => ({ ...q, from: [q.from[0], -q.from[1]], to: [q.to[0], -q.to[1]] }));
const BOMB_UP_STEPS = [
  { from: [0, 50], to: [0, -50], title: '반으로 접기', say: '아래쪽 변을 위쪽 변에 맞춰 올려 접어요.' },
  { from: [-50, 0], to: [0, -50], title: '벌려 눌러 세모', say: '양 끝을 벌려서 눌러 거꾸로 된 세모를 만들어요.', parts: BOMB_UP },
];

// 긴 종이 위 세모(뛰는 개구리·크리스마스 트리·우주 로켓·우산): 반으로 접은 긴 종이(x −50~0)의 위 네모를 벌려 눌러 세모로
const FROG_HEAD = [
      { from: [50, 0], to: [-50, 0], title: '반으로 접기', say: '오른쪽 변을 왼쪽 변에 맞춰 접어 길쭉하게 만들어요.' },
      { from: [-25, 50], to: [-25, -50], crease: true, title: '가로 선 만들기', say: '아래쪽 변을 위쪽 변에 맞춰 접었다가 펴요.' },
      { from: [0, -50], to: [-50, 0], crease: true, title: '대각선 만들기', say: '위쪽 네모에 대각선을 접었다가 펴요.' },
      { from: [-50, -50], to: [0, 0], crease: true, title: '반대 대각선', say: '반대쪽 대각선도 접었다가 펴요.' },
      { from: [-50, -25], to: [-25, 0], title: '벌려 눌러 세모', say: '위쪽을 벌려서 눌러 세모 모자를 만들어요.', parts: FROG_BOMB },
];
// 몸통 옆을 가운데(x = −25)로 — 세모 머리는 두고 몸통(y > 0)만 접는다. w 는 지금 몸통 반폭.
const BODY = [-60, 0, 10, 60];
function bodySides(w, say) {
  return [
    { from: [-25 - w, 25], to: [-25, 25], within: BODY, chip: '몸통만', title: say[0], say: say[1] },
    { from: [-25 + w, 25], to: [-25, 25], within: BODY, chip: '몸통만', title: say[2], say: say[3] },
  ];
}
// 의자·책상: 세 번 반으로 접은 긴 띠(y 37.5~50, 여덟 겹). 다리·등받이는 띠를 45° 선으로 안으로 접어 넣어 꺾는다.
const STRIP = [
  { from: [0, -50], to: [0, 50], title: '반으로 접기', say: '위쪽 변을 아래쪽 변에 맞춰 접어요.' },
  { from: [0, 0], to: [0, 50], title: '또 반으로', say: '접힌 위쪽을 아래쪽 변에 맞춰 한 번 더 접어요.' },
  { from: [0, 25], to: [0, 50], title: '한 번 더 반으로', say: '한 번 더 반으로 접어 가늘고 긴 띠를 만들어요.' },
];
// 원피스: 치마는 앞 날개 아래를 (−25, 0)~(0, 50) 선으로 바깥으로 펼친다
const SKIRT_FROM = [-2, 10];
const SKIRT_TO = reflect(SKIRT_FROM, [-25, 0], [0, 50]);

export const TIERS = [
  { id: 'easy', name: '쉬움', maxSteps: 6, say: '색종이 한 장으로 6번 안에 끝나요.' },
  { id: 'medium', name: '보통', maxSteps: 10, say: '10번까지, 뒤로 접기·접었다 펴기' },
  { id: 'hard', name: '어려움', maxSteps: 15, say: '15번까지, 넣어 접기·벌려 눌러 접기' },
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
  {
    id: 'hat',
    name: '종이 모자',
    group: 'thing',
    tier: 'medium',
    level: 2,
    color: '#2F80ED',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [-50, 0], to: [50, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, -50], to: [0, 50], title: '반으로 접기', say: '위쪽 변을 아래쪽 변에 맞춰 접어요.' },
      { from: [-50, 0], to: HAT_ROOF, title: '왼쪽 지붕 접기', say: '왼쪽 위 모서리를 가운데 쪽으로 비스듬히 접어요.' },
      { from: [50, 0], to: mirror(HAT_ROOF), title: '오른쪽 지붕 접기', say: '오른쪽 위 모서리도 똑같이 접어요.' },
      { from: [0, 50], to: [0, HAT_B], top: true, title: '앞 챙 올리기', say: '맨 앞 한 장의 아래쪽을 위로 접어 올려요.' },
      { from: [0, 50], to: [0, HAT_B], top: true, mountain: true, title: '뒤 챙 올리기', say: '남은 뒤쪽 한 장은 뒤로 접어 올려요.' },
    ],
    finish: '머리에 쓰면 종이 모자 완성!',
    face: [],
  },
  {
    id: 'frame',
    name: '액자',
    group: 'thing',
    tier: 'medium',
    level: 2,
    color: '#C2185B',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [-50, -50], to: [0, 0], title: '왼쪽 위 모서리', say: '왼쪽 위 모서리를 가운데에 맞춰 접어요.' },
      { from: [50, -50], to: [0, 0], title: '오른쪽 위 모서리', say: '오른쪽 위 모서리도 가운데에 맞춰요.' },
      { from: [50, 50], to: [0, 0], title: '오른쪽 아래 모서리', say: '오른쪽 아래 모서리도 가운데에 맞춰요.' },
      { from: [-50, 50], to: [0, 0], title: '왼쪽 아래 모서리', say: '마지막 모서리도 가운데에 맞춰요.' },
      { from: [0, 0], to: [-25, 25], top: true, title: '끝 접어 내기 1', say: '맨 위 한 장의 끝을 바깥 변 가운데로 접어요.' },
      { from: [0, 0], to: [25, 25], top: true, title: '끝 접어 내기 2', say: '다음 한 장의 끝도 바깥으로 접어요.' },
      { from: [0, 0], to: [25, -25], top: true, title: '끝 접어 내기 3', say: '다음 한 장의 끝도 바깥으로 접어요.' },
      { from: [0, 0], to: [-25, -25], top: true, title: '끝 접어 내기 4', say: '마지막 한 장의 끝도 바깥으로 접어요.' },
    ],
    finish: '가운데에 그림을 그려 넣으면 액자 완성!',
    face: [],
  },
  {
    id: 'skirt',
    name: '치마',
    group: 'thing',
    tier: 'medium',
    level: 2,
    color: '#E5568A',
    start: { diamond: false, up: 'color' },
    steps: [
      { from: [-50, 0], to: [50, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, -50], to: [0, 2 * DRESS_Y + 50], title: '허리띠 접기', say: '위쪽 변을 조금만 접어 내려 허리띠를 만들어요.' },
      { from: [-50, DRESS_Y], to: DRESS_SIDE, mountain: true, title: '왼쪽 뒤로 접기', say: '왼쪽을 비스듬히 뒤로 접어 치마 모양을 만들어요.' },
      { from: [50, DRESS_Y], to: mirror(DRESS_SIDE), mountain: true, title: '오른쪽 뒤로 접기', say: '오른쪽도 똑같이 뒤로 접어요.' },
    ],
    finish: '무늬를 그려 주면 치마 완성!',
    face: [],
  },
  {
    id: 'gem',
    name: '보석',
    group: 'thing',
    tier: 'medium',
    level: 2,
    color: '#7E57C2',
    start: { diamond: true, up: 'color' },
    steps: [
      { from: [-A, 0], to: [A, 0], crease: true, title: '세로 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, -A], to: [0, A], crease: true, title: '가로 선 만들기', say: '위와 아래를 반으로 접었다가 다시 펴요.' },
      { from: [0, -A], to: [0, -A + GEM_TOP * 2], mountain: true, title: '위 끝 뒤로', say: '위 끝을 뒤로 접어 윗면을 평평하게 해요.' },
      { from: [-A, 0], to: [-A + GEM_SIDE * 2, 0], mountain: true, title: '왼쪽 끝 뒤로', say: '왼쪽 끝을 조금 뒤로 접어요.' },
      { from: [A, 0], to: [A - GEM_SIDE * 2, 0], mountain: true, title: '오른쪽 끝 뒤로', say: '오른쪽 끝도 조금 뒤로 접어요.' },
    ],
    finish: '반짝이는 선을 그려 주면 보석 완성!',
    face: [
      {
        type: 'path', stroke: 'rgba(255,255,255,0.75)', width: 1.6,
        d: `M${-GEM_X} ${-GEM_SIDE} L${GEM_X} ${-GEM_SIDE} M${-GEM_TOP} ${GEM_Y} L${-GEM_TOP / 2} ${-GEM_SIDE} L0 ${GEM_Y} L${GEM_TOP / 2} ${-GEM_SIDE} L${GEM_TOP} ${GEM_Y}` +
          ` M${-GEM_TOP / 2} ${-GEM_SIDE} L0 ${A} L${GEM_TOP / 2} ${-GEM_SIDE}`,
      },
    ],
  },
  {
    id: 'mushroom',
    name: '버섯',
    group: 'nature',
    tier: 'medium',
    level: 2,
    color: '#D84315',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [0, -50], to: [0, MUSH_CAP], title: '갓 접기', say: '위쪽 변을 아래로 많이 접어 내려요.' },
      { from: [-50, 50], to: MUSH_STEM, top: true, mountain: true, title: '기둥 왼쪽', say: '뒤쪽 한 장의 왼쪽 아래를 비스듬히 뒤로 접어요.' },
      { from: [50, 50], to: mirror(MUSH_STEM), top: true, mountain: true, title: '기둥 오른쪽', say: '오른쪽 아래도 똑같이 뒤로 접어요.' },
      { from: [-50, -17], to: MUSH_ROUND, mountain: true, title: '갓 왼쪽 둥글게', say: '갓의 왼쪽 위 모서리를 뒤로 접어요.' },
      { from: [50, -17], to: mirror(MUSH_ROUND), mountain: true, title: '갓 오른쪽 둥글게', say: '오른쪽 위 모서리도 뒤로 접어요.' },
    ],
    finish: '갓에 하얀 점을 그려 주면 버섯 완성!',
    face: [
      { type: 'dot', at: [-22, -4], r: 5, fill: '#fff' }, { type: 'dot', at: [6, -10], r: 6, fill: '#fff' },
      { type: 'dot', at: [28, 2], r: 4, fill: '#fff' },
    ],
  },
  {
    id: 'rabbit',
    name: '토끼 얼굴',
    group: 'animal',
    tier: 'medium',
    level: 2,
    color: '#F28DB2',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [0, A], to: [0, -A], title: '반으로 접어 세모', say: '아래 끝을 위 끝에 맞춰 접어 올려요.' },
      { from: [-A, 0], to: [0, -A], title: '왼쪽 끝 올리기', say: '왼쪽 끝을 위 끝에 맞춰 접어요.' },
      { from: [A, 0], to: [0, -A], title: '오른쪽 끝 올리기', say: '오른쪽 끝도 위 끝에 맞춰 접어요.' },
      { from: [0, -A], to: RABBIT_EAR, top: 2, chip: '앞 날개만', title: '오른쪽 귀 세우기', say: '앞 날개의 끝을 오른쪽 위로 비스듬히 접어 귀를 만들어요.' },
      { from: [0, -A], to: mirror(RABBIT_EAR), top: 2, chip: '다음 날개만', title: '왼쪽 귀 세우기', say: '다른 날개의 끝도 왼쪽 위로 접어요.' },
      { from: [0, -A], to: [0, -A + 52], top: 2, mountain: true, chip: '귀 사이만 뒤로', title: '머리 뒤로 접기', say: '귀 사이의 뾰족한 끝을 뒤로 접어요.' },
      { from: [0, 0], to: [0, -12], mountain: true, title: '턱 뒤로 접기', say: '아래 끝을 조금 뒤로 접어요.' },
    ],
    finish: '눈과 코를 그려 주면 토끼 완성!',
    face: [
      { type: 'eye', at: [-11, -30] }, { type: 'eye', at: [11, -30] },
      { type: 'nose', at: [0, -17] },
    ],
  },
  {
    id: 'bear',
    name: '곰 얼굴',
    group: 'animal',
    tier: 'medium',
    level: 2,
    color: '#8D5A3B',
    start: { diamond: true, up: 'white' },
    steps: [
      { from: [-A, 0], to: [A, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, -A], to: [0, A], title: '반으로 접어 세모', say: '위 끝을 아래 끝에 맞춰 접어요.' },
      { from: [-A, 0], to: BEAR_EAR, title: '왼쪽 귀 접기', say: '왼쪽 끝을 위로 올려 접어요.' },
      { from: [A, 0], to: mirror(BEAR_EAR), title: '오른쪽 귀 접기', say: '오른쪽 끝도 똑같이 올려 접어요.' },
      { from: BEAR_EAR, to: [BEAR_EAR[0], 0], mountain: true, title: '귀 끝 뒤로', say: '두 귀의 뾰족한 끝을 한꺼번에 뒤로 접어요.' },
      { from: [0, A], to: [0, A - 26], mountain: true, title: '턱 뒤로 접기', say: '아래 끝을 뒤로 접어 턱을 둥글게 해요.' },
    ],
    finish: '눈과 코를 그려 주면 곰 완성!',
    face: [
      { type: 'eye', at: [-12, 14] }, { type: 'eye', at: [12, 14] },
      { type: 'nose', at: [0, 28] },
    ],
  },
  {
    id: 'panda',
    name: '판다 얼굴',
    group: 'animal',
    tier: 'medium',
    level: 2,
    color: '#2E2E2E',
    start: { diamond: true, up: 'color' },
    steps: [
      { from: [-A, 0], to: [A, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, -A], to: [0, A], title: '반으로 접어 세모', say: '위 끝을 아래 끝에 맞춰 접어요. 흰 면이 보여요.' },
      { from: [-A, 0], to: BEAR_EAR, top: true, title: '왼쪽 귀 접기', say: '맨 앞 한 장의 왼쪽 끝만 위로 올려 접어요.' },
      { from: [A, 0], to: mirror(BEAR_EAR), top: true, title: '오른쪽 귀 접기', say: '맨 앞 한 장의 오른쪽 끝도 올려 접어요.' },
      { from: [-A, 0], to: BEAR_EAR, top: true, mountain: true, title: '왼쪽 뒤 장 접기', say: '남은 뒤쪽 왼쪽 끝은 뒤로 접어 숨겨요.' },
      { from: [A, 0], to: mirror(BEAR_EAR), top: true, mountain: true, title: '오른쪽 뒤 장 접기', say: '오른쪽 끝도 뒤로 접어 숨겨요.' },
      { from: BEAR_EAR, to: [BEAR_EAR[0], 0], mountain: true, title: '귀 끝 뒤로', say: '두 귀의 뾰족한 끝을 한꺼번에 뒤로 접어요.' },
    ],
    finish: '눈 둘레를 검게 칠하면 판다 완성!',
    face: [
      { type: 'path', fill: '#2E2E2E', d: 'M-22 16 a8 6 -30 1 0 14 -6 a8 6 -30 1 0 -14 6 Z M22 16 a8 6 30 1 1 -14 -6 a8 6 30 1 1 14 6 Z' },
      { type: 'dot', at: [-14, 12], r: 2.4, fill: '#fff' }, { type: 'dot', at: [14, 12], r: 2.4, fill: '#fff' },
      { type: 'nose', at: [0, 28] },
    ],
  },
  {
    id: 'car',
    name: '자동차',
    group: 'nature',
    tier: 'medium',
    level: 2,
    color: '#E53935',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [0, -50], to: [0, 50], title: '반으로 접기', say: '위쪽 변을 아래쪽 변에 맞춰 접어요.' },
      { from: [-50, 0], to: CAR_ROOF, mountain: true, title: '뒤쪽 지붕', say: '왼쪽 위 모서리를 비스듬히 뒤로 접어요.' },
      { from: [50, 0], to: CAR_FRONT, mountain: true, title: '앞쪽 창', say: '오른쪽 위 모서리도 비스듬히 뒤로 접어요.' },
      { from: [0, 50], to: [0, 40], top: true, title: '범퍼 접기', say: '맨 앞 한 장의 아래쪽을 조금 접어 올려요.' },
      { from: [50, 50], to: [42, 50], mountain: true, title: '앞 끝 다듬기', say: '오른쪽 아래 끝을 조금 뒤로 접어요.' },
    ],
    finish: '창문과 바퀴를 그려 주면 자동차 완성!',
    face: [
      { type: 'rect', x: -24, y: 5, w: 20, h: 13, fill: '#CFE8FF', stroke: '#1B1B1B' },
      { type: 'rect', x: 0, y: 5, w: 18, h: 13, fill: '#CFE8FF', stroke: '#1B1B1B' },
      // 바퀴는 종이 아래로 조금 나간다 — box 로 자리를 알린다
      { type: 'dot', at: [-28, 47], r: 9, fill: '#1B1B1B', box: [-50, 0, 50, 56] }, { type: 'dot', at: [-28, 47], r: 3.5, fill: '#BDBDBD' },
      { type: 'dot', at: [28, 47], r: 9, fill: '#1B1B1B' }, { type: 'dot', at: [28, 47], r: 3.5, fill: '#BDBDBD' },
    ],
  },
  {
    id: 'sun',
    name: '해님',
    group: 'nature',
    tier: 'medium',
    level: 2,
    color: '#F5A623',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [-50, -50], to: [0, 0], title: '왼쪽 위 모서리', say: '왼쪽 위 모서리를 가운데에 맞춰 접어요.' },
      { from: [50, -50], to: [0, 0], title: '오른쪽 위 모서리', say: '오른쪽 위 모서리도 가운데에 맞춰요.' },
      { from: [50, 50], to: [0, 0], title: '오른쪽 아래 모서리', say: '오른쪽 아래 모서리도 가운데에 맞춰요.' },
      { from: [-50, 50], to: [0, 0], title: '왼쪽 아래 모서리', say: '마지막 모서리도 가운데에 맞춰요.' },
      { from: [0, -50], to: [0, -50 + SUN_K], mountain: true, title: '위 끝 뒤로', say: '위 끝을 조금 뒤로 접어요.' },
      { from: [50, 0], to: [50 - SUN_K, 0], mountain: true, title: '오른쪽 끝 뒤로', say: '오른쪽 끝도 조금 뒤로 접어요.' },
      { from: [0, 50], to: [0, 50 - SUN_K], mountain: true, title: '아래 끝 뒤로', say: '아래 끝도 조금 뒤로 접어요.' },
      { from: [-50, 0], to: [-50 + SUN_K, 0], mountain: true, title: '왼쪽 끝 뒤로', say: '왼쪽 끝도 조금 뒤로 접어요.' },
    ],
    finish: '눈과 웃는 입을 그려 주면 해님 완성!',
    face: [
      { type: 'eye', at: [-12, -6] }, { type: 'eye', at: [12, -6] },
      { type: 'path', stroke: '#1B1B1B', width: 2.4, d: 'M-12 10 Q0 20 12 10' },
      { type: 'dot', at: [-20, 6], r: 4, fill: 'rgba(229,57,53,0.45)' }, { type: 'dot', at: [20, 6], r: 4, fill: 'rgba(229,57,53,0.45)' },
    ],
  },
  {
    id: 'owl',
    name: '부엉이',
    group: 'animal',
    tier: 'medium',
    level: 2,
    color: '#8D6E63',
    start: { diamond: true, up: 'color' },
    steps: [
      { from: [-A, 0], to: [A, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, -A], to: [0, OWL_Y], title: '얼굴 접기', say: '위 끝을 가운데보다 조금 아래까지 접어 내려요.' },
      { from: [0, OWL_Y], to: [0, -6], top: true, title: '부리 접기', say: '접은 끝을 조금 접어 올려 부리를 만들어요.' },
      { from: [-A, 0], to: [-A + 36, 0], mountain: true, title: '왼쪽 날개 뒤로', say: '왼쪽 끝을 뒤로 접어요.' },
      { from: [A, 0], to: [A - 36, 0], mountain: true, title: '오른쪽 날개 뒤로', say: '오른쪽 끝도 뒤로 접어요.' },
      { from: [0, A], to: [0, A - 30], mountain: true, title: '아래 끝 뒤로', say: '아래 끝을 뒤로 접어 발 쪽을 평평하게 해요.' },
    ],
    finish: '동그란 눈을 그려 주면 부엉이 완성!',
    face: [
      { type: 'dot', at: [-14, -16], r: 7.5, fill: '#F5C518' }, { type: 'dot', at: [14, -16], r: 7.5, fill: '#F5C518' },
      { type: 'eye', at: [-14, -16] }, { type: 'eye', at: [14, -16] },
    ],
  },
  {
    id: 'leaf',
    name: '나뭇잎',
    group: 'nature',
    tier: 'medium',
    level: 2,
    color: '#43A047',
    start: { diamond: true, up: 'color' },
    steps: [
      { from: [-A, 0], to: [A, 0], crease: true, title: '잎맥 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [-A, 0], to: [-2 * LEAF_X + A, 0], mountain: true, title: '왼쪽 뒤로 접기', say: '왼쪽 끝을 뒤로 접어요.' },
      { from: [A, 0], to: [2 * LEAF_X - A, 0], mountain: true, title: '오른쪽 뒤로 접기', say: '오른쪽 끝도 뒤로 접어요.' },
      { from: [-LEAF_X, -(A - LEAF_X)], to: LEAF_CUT, mountain: true, title: '왼쪽 위 다듬기', say: '왼쪽 위 모서리를 조금 뒤로 접어요.' },
      { from: [LEAF_X, -(A - LEAF_X)], to: mirror(LEAF_CUT), mountain: true, title: '오른쪽 위 다듬기', say: '오른쪽 위 모서리도 뒤로 접어요.' },
      { from: [-LEAF_X, A - LEAF_X], to: LEAF_CUT2, mountain: true, title: '왼쪽 아래 다듬기', say: '왼쪽 아래 모서리도 뒤로 접어요.' },
      { from: [LEAF_X, A - LEAF_X], to: mirror(LEAF_CUT2), mountain: true, title: '오른쪽 아래 다듬기', say: '오른쪽 아래 모서리도 뒤로 접어요.' },
    ],
    finish: '잎맥을 그려 주면 나뭇잎 완성!',
    face: [
      {
        type: 'path', stroke: 'rgba(255,255,255,0.6)', width: 1.6,
        d: 'M0 -30 L-18 -44 M0 -6 L-24 -22 M0 18 L-22 4 M0 -30 L18 -44 M0 -6 L24 -22 M0 18 L22 4',
      },
      { type: 'path', stroke: '#6D4C41', width: 3, d: `M0 ${A - 2} L4 ${A + 12}`, box: [-10, 0, 10, A + 14] },
    ],
  },
  {
    id: 'tent',
    name: '텐트',
    group: 'nature',
    tier: 'medium',
    level: 2,
    color: '#FB8C00',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [-50, 0], to: [50, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [-50, 0], to: [0, 0], title: '왼쪽 문 접기', say: '왼쪽 변을 가운데 선에 맞춰 접어요.' },
      { from: [50, 0], to: [0, 0], title: '오른쪽 문 접기', say: '오른쪽 변도 가운데 선에 맞춰 접어요.' },
      { from: [-25, -50], to: TENT_SIDE, mountain: true, title: '왼쪽 뒤로 접기', say: '위 가운데에서 왼쪽 아래로 비스듬히 뒤로 접어요.' },
      { from: [25, -50], to: mirror(TENT_SIDE), mountain: true, title: '오른쪽 뒤로 접기', say: '오른쪽도 똑같이 뒤로 접어 세모를 만들어요.' },
      { from: [-TENT_G, 50], to: TENT_DOOR, top: true, chip: '왼쪽 문만', title: '왼쪽 문 젖히기', say: '왼쪽 문의 아래 안쪽 모서리를 바깥으로 젖혀요.' },
      { from: [TENT_G, 50], to: mirror(TENT_DOOR), top: true, chip: '오른쪽 문만', title: '오른쪽 문 젖히기', say: '오른쪽 문도 똑같이 젖혀요.' },
    ],
    finish: '깃발을 그려 주면 텐트 완성!',
    face: [
      { type: 'path', stroke: '#5D4037', width: 2.4, d: 'M0 -50 L0 -70', box: [-4, -72, 20, 0] },
      { type: 'path', fill: '#E53935', d: 'M0 -70 L16 -65 L0 -60 Z' },
    ],
  },
  {
    id: 'bag',
    name: '가방',
    group: 'thing',
    tier: 'medium',
    level: 2,
    color: '#1E88E5',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [-50, 0], to: [50, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, 50], to: [0, -30], title: '주머니 접기', say: '아래쪽 변을 위로 많이 접어 올려요.' },
      { from: [0, -50], to: [0, -6], title: '뚜껑 접기', say: '위쪽 변을 접어 내려 주머니를 덮어요.' },
      { from: [-50, -6], to: [-38, -18], top: true, title: '뚜껑 왼쪽 접기', say: '뚜껑의 왼쪽 아래 모서리를 조금 접어 올려요.' },
      { from: [50, -6], to: [38, -18], top: true, title: '뚜껑 오른쪽 접기', say: '뚜껑의 오른쪽 아래 모서리도 접어 올려요.' },
      { from: [-50, 0], to: [-38, 0], mountain: true, title: '왼쪽 뒤로 접기', say: '왼쪽 끝을 조금 뒤로 접어요.' },
      { from: [50, 0], to: [38, 0], mountain: true, title: '오른쪽 뒤로 접기', say: '오른쪽 끝도 조금 뒤로 접어요.' },
    ],
    finish: '손잡이를 그려 주면 가방 완성!',
    face: [
      { type: 'path', stroke: '#1B1B1B', width: 3, d: 'M-16 -28 C -16 -46, 16 -46, 16 -28', box: [-20, -46, 20, 0] },
      { type: 'dot', at: [0, -8], r: 3.2, fill: '#F5C518' },
    ],
  },
  {
    id: 'book',
    name: '펼친 책',
    group: 'thing',
    tier: 'medium',
    level: 2,
    color: '#6D4C41',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [-50, 0], to: [50, 0], crease: true, title: '책등 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, -50], to: [0, -38], title: '위 표지 접기', say: '위쪽 변을 조금 접어 내려요.' },
      { from: [0, 50], to: [0, 38], title: '아래 표지 접기', say: '아래쪽 변도 조금 접어 올려요.' },
      { from: [-50, 0], to: [-38, 0], title: '왼쪽 표지 접기', say: '왼쪽 변도 조금 접어요.' },
      { from: [50, 0], to: [38, 0], title: '오른쪽 표지 접기', say: '오른쪽 변도 조금 접어요.' },
    ],
    finish: '글씨를 써 넣으면 펼친 책 완성!',
    face: [
      {
        type: 'path', stroke: '#9E9E9E', width: 1.8,
        d: 'M-34 -24 L-8 -24 M-34 -14 L-8 -14 M-34 -4 L-12 -4 M-34 6 L-8 6 M-34 16 L-14 16 M8 -24 L34 -24 M8 -14 L34 -14 M8 -4 L30 -4 M8 6 L34 6 M8 16 L28 16',
      },
    ],
  },
  // ---------------------------------------------------------------- 어려움 (15번까지, 안으로 접어 넣기·벌려 눌러 접기)
  {
    id: 'house2',
    name: '지붕 있는 집',
    group: 'nature',
    tier: 'hard',
    level: 3,
    color: '#C0392B',
    start: { diamond: false, up: 'color' },
    steps: [
      { from: [0, -50], to: [0, 50], title: '반으로 접기', say: '위쪽 변을 아래쪽 변에 맞춰 접어요.' },
      { from: [-50, 25], to: [50, 25], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [-50, 25], to: [0, 25], title: '왼쪽 접기', say: '왼쪽 변을 가운데 선에 맞춰 접어요.' },
      { from: [50, 25], to: [0, 25], title: '오른쪽 접기', say: '오른쪽 변도 가운데 선에 맞춰 접어요.' },
      {
        from: [-4, 4], to: [-37.5, 12.5], title: '왼쪽 지붕 만들기', say: '왼쪽 날개 위를 벌려서 세모 지붕으로 눌러요.',
        parts: [
          { from: [-10, 40], to: [-40, 40], layer: 2 },
          { from: [-4, 0], to: [-25, 21], top: true },
          { from: [-50, 0], to: [-25, 25], top: true },
        ],
      },
      {
        from: [4, 4], to: [37.5, 12.5], title: '오른쪽 지붕 만들기', say: '오른쪽 날개 위도 벌려서 세모 지붕으로 눌러요.',
        parts: [
          { from: [10, 40], to: [40, 40], layer: 2 },
          { from: [4, 0], to: [25, 21], top: true },
          { from: [50, 0], to: [25, 25], top: true },
        ],
      },
    ],
    finish: '문과 창문을 그려 주면 집 완성!',
    face: [
      { type: 'rect', x: -34, y: 32, w: 14, h: 18, fill: '#8D5A3B' },
      { type: 'rect', x: 20, y: 32, w: 14, h: 18, fill: '#8D5A3B' },
      { type: 'rect', x: -8, y: 30, w: 16, h: 12, fill: '#CFE8FF', stroke: '#1B1B1B' },
    ],
  },
  {
    id: 'dino',
    name: '공룡',
    group: 'animal',
    tier: 'hard',
    level: 3,
    color: '#4CAF50',
    start: { diamond: true, up: 'white' },
    steps: [
      ...KITE,
      { from: [-20, 20], to: [-20, -20], mountain: true, title: '뒤로 반 접기', say: '가운데 선을 따라 아래쪽을 뒤로 접어요.' },
      { from: [-A, 0], to: DINO_TIP, reverse: true, name: 'neck', title: '목 세우기', say: '뾰족한 끝을 두 겹 사이로 밀어 넣으며 세워요.' },
      { from: DINO_TIP, to: [DINO_TIP[1] - DINO_HEAD, DINO_TIP[0] + DINO_HEAD], reverse: true, piece: 'neck', chip: '목 끝만 안으로', title: '머리 만들기', say: '목 끝을 안으로 밀어 넣어 앞으로 꺾어요.' },
    ],
    finish: '다리를 그려 주면 목이 긴 공룡 완성!',
    face: [
      { type: 'rect', x: -6, y: 0, w: 9, h: 16, fill: '#4CAF50', stroke: '#1B1B1B' },
      { type: 'rect', x: 32, y: 0, w: 9, h: 16, fill: '#4CAF50', stroke: '#1B1B1B' },
      { type: 'dot', at: [-26, -41], r: 2.4, fill: '#1B1B1B' },
    ],
  },
  {
    id: 'pinwheel',
    name: '바람개비',
    group: 'thing',
    tier: 'hard',
    level: 3,
    color: '#2E86DE',
    start: { diamond: false, up: 'white' },
    steps: [
      ...MILL_BASE,
      { from: [50, -25], to: [25, -50], piece: 'tr', chip: '날개 하나만', title: '오른쪽 날개 올리기', say: '오른쪽 위 날개를 위로 올려 접어요.' },
      { from: [-50, 25], to: [-25, 50], piece: 'bl', chip: '날개 하나만', title: '왼쪽 날개 내리기', say: '왼쪽 아래 날개를 아래로 내려 접어요.' },
    ],
    finish: '가운데에 핀을 꽂으면 빙글빙글 바람개비!',
    face: [
      { type: 'path', d: 'M0 0 L0 96', stroke: '#8D5A3B', width: 4, box: [-4, 0, 4, 96] },
      { type: 'dot', at: [0, 0], r: 4, fill: '#F2C230' },
    ],
  },
  {
    id: 'yacht',
    name: '요트',
    group: 'nature',
    tier: 'hard',
    level: 3,
    color: '#1F7A8C',
    start: { diamond: false, up: 'white' },
    steps: [
      ...MILL_BASE,
      { from: [0, 20], to: [0, -20], mountain: true, title: '뒤로 반 접기', say: '아래쪽 반을 뒤로 접어 배 모양을 만들어요.' },
      { from: [50, -25], to: [25, -50], piece: 'tr', chip: '날개 하나만', title: '돛 올리기', say: '오른쪽 날개를 위로 올려 돛을 세워요.' },
    ],
    finish: '물결을 그려 주면 요트 완성!',
    face: [{ type: 'path', d: 'M-56 8 q7 -6 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0', stroke: '#3B8ED0', width: 3, fill: 'none', box: [-56, 0, 56, 10] }],
  },
  {
    id: 'jumpfrog',
    name: '뛰는 개구리',
    group: 'animal',
    tier: 'hard',
    level: 3,
    color: '#5DAE3C',
    start: { diamond: false, up: 'white' },
    steps: [
      ...FROG_HEAD,
      { from: [-50, 0], to: [-25, -25], top: 2, title: '왼쪽 앞다리', say: '세모의 왼쪽 아래 끝을 꼭짓점에 맞춰 올려요.' },
      { from: [0, 0], to: [-25, -25], top: 2, title: '오른쪽 앞다리', say: '세모의 오른쪽 아래 끝도 꼭짓점에 맞춰요.' },
      { from: [-50, 25], to: [-25, 25], within: [-60, 0, 10, 60], chip: '몸통만', title: '몸통 왼쪽 접기', say: '몸통 왼쪽 변을 가운데에 맞춰 세모 밑으로 접어요.' },
      { from: [0, 25], to: [-25, 25], within: [-60, 0, 10, 60], chip: '몸통만', title: '몸통 오른쪽 접기', say: '몸통 오른쪽 변도 가운데에 맞춰 접어요.' },
      { from: [-25, 50], to: [-25, 0], name: 'legs', title: '뒷몸 올리기', say: '아래쪽 변을 세모 밑변에 맞춰 올려 접어요.' },
      { from: [-25, 0], to: [-25, 25], piece: 'legs', chip: '올린 부분만', title: '용수철 만들기', say: '올린 부분을 반만 다시 내려 접어요.' },
    ],
    finish: '눈을 그리고 엉덩이를 톡 누르면 폴짝!',
    face: [{ type: 'eye', at: [-31, -10] }, { type: 'eye', at: [-19, -10] }],
  },
  {
    id: 'giraffe',
    name: '기린',
    group: 'animal',
    tier: 'hard',
    level: 3,
    color: '#E8B04A',
    start: { diamond: true, up: 'white' },
    steps: [
      ...KITE_BODY,
      ...neckSteps(10, 16, ['뾰족한 끝을 두 겹 사이로 밀어 넣으며 높이 세워요.', '목 끝을 안으로 밀어 넣어 앞으로 꺾어요.']),
    ],
    finish: '무늬와 다리를 그려 주면 기린 완성!',
    face: [
      { type: 'rect', x: -9, y: 0, w: 4, h: 30, fill: '#E8B04A', stroke: '#1B1B1B' },
      { type: 'rect', x: -1, y: 0, w: 4, h: 30, fill: '#E8B04A', stroke: '#1B1B1B' },
      { type: 'rect', x: 16, y: 0, w: 4, h: 30, fill: '#E8B04A', stroke: '#1B1B1B' },
      { type: 'rect', x: 23, y: 0, w: 4, h: 30, fill: '#E8B04A', stroke: '#1B1B1B' },
      { type: 'dot', at: [4, -11], r: 3.4, fill: '#9A5B2E' },
      { type: 'dot', at: [15, -22], r: 3.4, fill: '#9A5B2E' },
      { type: 'dot', at: [21, -8], r: 2.8, fill: '#9A5B2E' },
      { type: 'dot', at: [-4, -21], r: 2.8, fill: '#9A5B2E' },
      { type: 'dot', at: [-14, -28], r: 2.4, fill: '#9A5B2E' },
      { type: 'dot', at: [-13, -39], r: 2.2, fill: '#9A5B2E' },
      { type: 'path', d: 'M-13 -49 L-13 -55', stroke: '#9A5B2E', width: 2, box: [-15, -57, -11, -49] },
      { type: 'dot', at: [-17, -46.5], r: 1.6, fill: '#1B1B1B' },
    ],
  },
  {
    id: 'rooster',
    name: '닭',
    group: 'animal',
    tier: 'hard',
    level: 3,
    color: '#C8642B',
    start: { diamond: true, up: 'white' },
    steps: [
      ...KITE_BODY,
      ...neckSteps(40, 12, ['뾰족한 끝을 두 겹 사이로 밀어 넣어 목을 세워요.', '목 끝을 안으로 밀어 넣어 부리를 만들어요.']),
    ],
    finish: '벼슬과 다리를 그려 주면 꼬끼오 닭 완성!',
    face: [
      { type: 'path', d: 'M-45 -22 q1 -6 4 -3 q2 -5 4 -1 q3 -3 2 3 Z', fill: '#E53935', stroke: '#B71C1C', width: 1, box: [-46, -29, -34, -20] },
      { type: 'dot', at: [-49, -16], r: 2.4, fill: '#E53935' },
      { type: 'dot', at: [-43, -20.5], r: 1.6, fill: '#1B1B1B' },
      { type: 'rect', x: -10, y: 0, w: 3, h: 15, fill: '#F2C230' },
      { type: 'rect', x: 6, y: 0, w: 3, h: 15, fill: '#F2C230' },
    ],
  },
  {
    id: 'dolphin',
    name: '돌고래',
    group: 'animal',
    tier: 'hard',
    level: 3,
    color: '#5B8DB8',
    start: { diamond: true, up: 'white' },
    steps: [
      ...KITE_BODY,
      { from: [-A, 0], to: [-45, 45 - A], reverse: true, title: '꼬리 세우기', say: '뾰족한 끝을 두 겹 사이로 밀어 넣어 꼬리를 세워요.' },
      { from: KITE_C, to: reflect(KITE_C, DOLPHIN_P, DOLPHIN_Q), reverse: true, title: '머리 만들기', say: '뒤 위 모서리를 안으로 밀어 넣어 둥근 머리를 만들어요.' },
    ],
    finish: '눈과 입을 그려 주면 돌고래 완성!',
    face: [
      { type: 'eye', at: [19, -16] },
      { type: 'path', d: 'M22 -6 q4 2 7 0', stroke: '#1B1B1B', width: 1.6 },
    ],
  },
  {
    id: 'crab',
    name: '꽃게',
    group: 'animal',
    tier: 'hard',
    level: 3,
    color: '#E2453C',
    start: { diamond: false, up: 'white' },
    steps: [
      ...MILL_BASE,
      { from: [-50, -25], to: CLAW, piece: 'tl', chip: '날개 하나만', title: '왼쪽 집게 세우기', say: '왼쪽 위 날개를 비스듬히 올려 집게를 만들어요.' },
      { from: [50, -25], to: mirror(CLAW), piece: 'tr', chip: '날개 하나만', title: '오른쪽 집게 세우기', say: '오른쪽 위 날개도 비스듬히 올려요.' },
    ],
    finish: '눈을 그려 주면 옆으로 걷는 꽃게 완성!',
    face: [
      { type: 'path', d: 'M-8 -25 L-8 -34 M8 -25 L8 -34', stroke: '#1B1B1B', width: 2, box: [-12, -40, 12, -25] },
      { type: 'eye', at: [-8, -36] }, { type: 'eye', at: [8, -36] },
      { type: 'path', d: 'M-6 8 q6 5 12 0', stroke: '#1B1B1B', width: 1.8 },
    ],
  },
  {
    id: 'candy',
    name: '사탕',
    group: 'thing',
    tier: 'hard',
    level: 3,
    color: '#F28AB2',
    start: { diamond: false, up: 'white' },
    steps: [...MILL_BASE],
    finish: '줄무늬를 그려 주면 달콤한 사탕 완성!',
    face: [
      { type: 'path', d: 'M-20 -25 L-25 -20 M-5 -25 L-25 -5 M10 -25 L-25 10 M25 -25 L-20 20 M25 -10 L-5 25 M25 5 L10 25', stroke: '#FFFFFF', width: 3 },
    ],
  },
  {
    id: 'twinboat',
    name: '쌍돛배',
    group: 'nature',
    tier: 'hard',
    level: 3,
    color: '#D9822B',
    start: { diamond: false, up: 'white' },
    steps: [
      ...MILL_BASE,
      { from: [0, 20], to: [0, -20], mountain: true, title: '뒤로 반 접기', say: '아래쪽 반을 뒤로 접어 배 모양을 만들어요.' },
      { from: [-50, -25], to: [-25, -50], piece: 'tl', chip: '날개 하나만', title: '앞 돛 올리기', say: '왼쪽 날개를 위로 올려 돛을 세워요.' },
      { from: [50, -25], to: [25, -50], piece: 'tr', chip: '날개 하나만', title: '뒤 돛 올리기', say: '오른쪽 날개도 위로 올려 돛을 하나 더 세워요.' },
    ],
    finish: '물결을 그려 주면 쌍돛배 완성!',
    face: [{ type: 'path', d: 'M-56 8 q7 -6 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0', stroke: '#3B8ED0', width: 3, box: [-56, 0, 56, 10] }],
  },
  {
    id: 'morningglory',
    name: '나팔꽃',
    group: 'nature',
    tier: 'hard',
    level: 3,
    color: '#7B5BD6',
    start: { diamond: false, up: 'color' },
    steps: [
      ...BOMB_UP_STEPS,
      { from: [-50, -50], to: [-38, -38], top: 2, title: '왼쪽 모서리 접기', say: '앞쪽 왼쪽 위 모서리를 조금 접어 둥글게 해요.' },
      { from: [50, -50], to: [38, -38], top: 2, title: '오른쪽 모서리 접기', say: '앞쪽 오른쪽 위 모서리도 조금 접어요.' },
      { from: [-50, -50], to: [-38, -38], top: 2, mountain: true, title: '뒤 왼쪽 모서리', say: '뒤쪽 왼쪽 위 모서리는 뒤로 조금 접어요.' },
      { from: [50, -50], to: [38, -38], top: 2, mountain: true, title: '뒤 오른쪽 모서리', say: '뒤쪽 오른쪽 위 모서리도 뒤로 조금 접어요.' },
    ],
    finish: '줄기와 잎을 그려 주면 나팔꽃 완성!',
    face: [{ type: 'stem', at: [0, 0] }],
  },
  {
    id: 'crown2',
    name: '공주 왕관',
    group: 'thing',
    tier: 'hard',
    level: 3,
    color: '#F2C230',
    start: { diamond: false, up: 'color' },
    steps: [
      { from: [-50, 0], to: [50, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      ...BOMB_UP_STEPS,
      { from: [0, 0], to: [0, -64], title: '아래 끝 올리기', say: '아래 끝을 윗변 위로 나오게 모두 올려 접어요.' },
    ],
    finish: '보석을 그려 주면 반짝반짝 공주 왕관 완성!',
    face: [
      { type: 'dot', at: [0, -50], r: 3.4, fill: '#E53935' },
      { type: 'dot', at: [-24, -40], r: 2.6, fill: '#3B8ED0' },
      { type: 'dot', at: [24, -40], r: 2.6, fill: '#3B8ED0' },
    ],
  },
  {
    id: 'xmastree',
    name: '크리스마스 트리',
    group: 'nature',
    tier: 'hard',
    level: 3,
    color: '#2E7D32',
    start: { diamond: false, up: 'white' },
    steps: [
      ...FROG_HEAD,
      { from: [-50, 0], to: [-25, -25], top: 2, title: '왼쪽 가지', say: '세모의 왼쪽 아래 끝을 꼭짓점에 맞춰 올려요.' },
      { from: [0, 0], to: [-25, -25], top: 2, title: '오른쪽 가지', say: '세모의 오른쪽 아래 끝도 꼭짓점에 맞춰요.' },
      ...bodySides(25, ['줄기 왼쪽 접기', '아래 몸통 왼쪽 변을 가운데에 맞춰 접어요.', '줄기 오른쪽 접기', '아래 몸통 오른쪽 변도 가운데에 맞춰요.']),
      ...bodySides(12.5, ['줄기 더 가늘게', '왼쪽을 한 번 더 가운데에 맞춰 접어요.', '오른쪽도 가늘게', '오른쪽도 한 번 더 가운데에 맞춰 접어요.']),
      { from: [-25, 50], to: [-25, 20], within: BODY, title: '줄기 짧게', say: '아래 끝을 올려 접어 줄기를 짧게 해요.' },
    ],
    finish: '별과 장식을 그려 주면 크리스마스 트리 완성!',
    face: [
      { type: 'rect', x: -31.25, y: 0, w: 12.5, h: 35, fill: '#8D5A3B', stroke: '#5D3A22' },
      { type: 'path', d: 'M-25 -36 L-22.4 -29.6 L-15.5 -29.1 L-20.8 -24.7 L-19.1 -18 L-25 -21.7 L-30.9 -18 L-29.2 -24.7 L-34.5 -29.1 L-27.6 -29.6 Z', fill: '#F2C230', stroke: '#C99A12', width: 1, box: [-35, -36, -15, -18] },
      { type: 'dot', at: [-33, -6], r: 2.6, fill: '#E53935' },
      { type: 'dot', at: [-17, -8], r: 2.6, fill: '#3B8ED0' },
      { type: 'dot', at: [-25, -12], r: 2.6, fill: '#F2C230' },
    ],
  },
  {
    id: 'spaceship',
    name: '우주 로켓',
    group: 'nature',
    tier: 'hard',
    level: 3,
    color: '#5C6BC0',
    start: { diamond: false, up: 'white' },
    steps: [
      ...FROG_HEAD,
      { from: [-50, 0], to: [-25, -25], top: 2, title: '왼쪽 코 접기', say: '세모의 왼쪽 아래 끝을 꼭짓점에 맞춰 올려요.' },
      { from: [0, 0], to: [-25, -25], top: 2, title: '오른쪽 코 접기', say: '세모의 오른쪽 아래 끝도 꼭짓점에 맞춰요.' },
      { from: [-50, 0], to: [-25, -25], mountain: true, within: [-60, -30, 10, 0], chip: '세모만 뒤로', title: '왼쪽 뒤로 접기', say: '남은 세모 왼쪽 끝은 뒤로 접어 꼭짓점에 맞춰요.' },
      { from: [0, 0], to: [-25, -25], mountain: true, within: [-60, -30, 10, 0], chip: '세모만 뒤로', title: '오른쪽 뒤로 접기', say: '남은 세모 오른쪽 끝도 뒤로 접어요.' },
      ...bodySides(25, ['몸통 왼쪽 접기', '아래 몸통 왼쪽 변을 가운데에 맞춰 접어요.', '몸통 오른쪽 접기', '아래 몸통 오른쪽 변도 가운데에 맞춰요.']),
      { from: [-25, 50], to: [-25, 30], within: BODY, title: '아래 끝 올리기', say: '아래 끝을 조금 올려 접어요.' },
    ],
    finish: '창문과 날개, 불꽃을 그려 주면 우주 로켓 완성!',
    face: [
      { type: 'path', d: 'M-37.5 18 L-47 40 L-37.5 40 Z M-12.5 18 L-3 40 L-12.5 40 Z', fill: '#E53935', stroke: '#B71C1C', width: 1, box: [-48, 18, -2, 40] },
      { type: 'dot', at: [-25, 6], r: 6, fill: '#FFFFFF' },
      { type: 'dot', at: [-25, 6], r: 4.2, fill: '#90CAF9' },
      { type: 'path', d: 'M-32 40 Q-25 60 -18 40 Z', fill: '#FF9800', stroke: '#F57C00', width: 1, box: [-32, 40, -18, 56] },
    ],
  },
  {
    id: 'umbrella',
    name: '우산',
    group: 'thing',
    tier: 'hard',
    level: 3,
    color: '#E53935',
    start: { diamond: false, up: 'white' },
    steps: [
      ...FROG_HEAD,
      ...bodySides(25, ['손잡이 왼쪽 접기', '아래 몸통 왼쪽 변을 가운데에 맞춰 접어요.', '손잡이 오른쪽 접기', '아래 몸통 오른쪽 변도 가운데에 맞춰요.']),
      ...bodySides(12.5, ['한 번 더 왼쪽', '왼쪽을 한 번 더 가운데에 맞춰 접어요.', '한 번 더 오른쪽', '오른쪽도 한 번 더 가운데에 맞춰요.']),
      ...bodySides(6.25, ['아주 가늘게 왼쪽', '왼쪽을 마지막으로 가운데에 맞춰 접어요.', '아주 가늘게 오른쪽', '오른쪽도 마지막으로 접어 가늘게 해요.']),
    ],
    finish: '손잡이를 그려 주면 비 오는 날 우산 완성!',
    face: [
      { type: 'path', d: 'M-25 50 L-25 58 Q-25 66 -32 66 Q-38 66 -38 59', stroke: '#5D3A22', width: 3, box: [-40, 50, -22, 68] },
      { type: 'path', d: 'M-25 -25 L-25 0 M-25 -25 L-37.5 0 M-25 -25 L-12.5 0', stroke: '#FFFFFF', width: 1.2 },
    ],
  },
  {
    id: 'chair',
    name: '의자',
    group: 'thing',
    tier: 'hard',
    level: 3,
    color: '#A0522D',
    start: { diamond: false, up: 'white' },
    steps: [
      ...STRIP,
      { from: [-19, 47], to: [-13, 41], crease: true, title: '등받이 선 만들기', say: '왼쪽을 비스듬히 위로 접었다가 다시 펴요.' },
      { from: [-50, 50], to: [-10, 10], reverse: true, title: '등받이 세우기', say: '왼쪽을 접힌 사이로 밀어 넣으며 위로 세워요.' },
      { from: [22, 41], to: [16, 47], crease: true, within: [2, 30, 60, 60], title: '다리 선 만들기', say: '오른쪽을 비스듬히 아래로 접었다가 다시 펴요.' },
      { from: [50, 50], to: [25, 75], reverse: true, within: [2, 30, 60, 60], chip: '오른쪽만 안으로', title: '다리 내리기', say: '오른쪽을 접힌 사이로 밀어 넣으며 아래로 내려요.' },
    ],
    finish: '뒷다리를 그려 주면 의자 완성!',
    face: [{ type: 'rect', x: -22.5, y: 50, w: 6, h: 25, fill: '#A0522D', stroke: '#1B1B1B' }],
  },
  {
    id: 'desk',
    name: '책상',
    group: 'thing',
    tier: 'hard',
    level: 3,
    color: '#8D6E63',
    start: { diamond: false, up: 'white' },
    steps: [
      ...STRIP,
      { from: [-27, 41], to: [-21, 47], crease: true, title: '왼쪽 선 만들기', say: '왼쪽 끝을 비스듬히 아래로 접었다가 다시 펴요.' },
      { from: [-50, 50], to: [-30, 70], reverse: true, title: '왼쪽 다리 내리기', say: '왼쪽을 접힌 사이로 밀어 넣으며 아래로 내려요.' },
      { from: [27, 41], to: [21, 47], crease: true, title: '오른쪽 선 만들기', say: '오른쪽 끝도 비스듬히 접었다가 다시 펴요.' },
      { from: [50, 50], to: [30, 70], reverse: true, title: '오른쪽 다리 내리기', say: '오른쪽도 밀어 넣으며 아래로 내려요.' },
    ],
    finish: '책과 연필을 그려 올려도 좋아요. 책상 완성!',
    face: [],
  },
  {
    id: 'dress',
    name: '원피스',
    group: 'thing',
    tier: 'hard',
    level: 3,
    color: '#E91E63',
    start: { diamond: false, up: 'white' },
    steps: [
      { from: [-50, 0], to: [50, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [-50, 0], to: [0, 0], title: '왼쪽 접기', say: '왼쪽 변을 가운데 선에 맞춰 접어요.' },
      { from: [50, 0], to: [0, 0], title: '오른쪽 접기', say: '오른쪽 변도 가운데 선에 맞춰 접어요.' },
      { from: [0, -50], to: [0, 50], crease: true, title: '허리 선 만들기', say: '위아래를 반으로 접었다가 다시 펴요.' },
      { from: SKIRT_FROM, to: SKIRT_TO, top: true, within: [-26, 0, 0, 51], chip: '앞 날개 아래만', title: '왼쪽 치마 펼치기', say: '왼쪽 날개 아래 안쪽 끝을 바깥으로 비스듬히 펼쳐요.' },
      { from: mirror(SKIRT_FROM), to: mirror(SKIRT_TO), top: true, within: [0, 0, 26, 51], chip: '앞 날개 아래만', title: '오른쪽 치마 펼치기', say: '오른쪽 날개 아래도 바깥으로 펼쳐요.' },
      { from: [-25, -50], to: [-17, -42], mountain: true, title: '왼쪽 어깨', say: '왼쪽 위 모서리를 조금 뒤로 접어요.' },
      { from: [25, -50], to: [17, -42], mountain: true, title: '오른쪽 어깨', say: '오른쪽 위 모서리도 조금 뒤로 접어요.' },
      { from: [-1, -50], to: [-8, -43], top: true, within: [-26, -51, 0, 0], chip: '앞 날개 위만', title: '왼쪽 목둘레', say: '가운데 위 왼쪽 끝을 바깥으로 조금 접어요.' },
      { from: [1, -50], to: [8, -43], top: true, within: [0, -51, 26, 0], chip: '앞 날개 위만', title: '오른쪽 목둘레', say: '가운데 위 오른쪽 끝도 바깥으로 접어요.' },
    ],
    finish: '리본을 그려 주면 예쁜 원피스 완성!',
    face: [
      { type: 'path', d: 'M-25 -2 L25 -2', stroke: '#F2C230', width: 3 },
      { type: 'path', d: 'M0 -2 L-7 -7 L-7 3 Z M0 -2 L7 -7 L7 3 Z', fill: '#F2C230', stroke: '#C99A12', width: 1 },
    ],
  },
  {
    id: 'jellyfish',
    name: '해파리',
    group: 'animal',
    tier: 'hard',
    level: 3,
    color: '#E58BC5',
    start: { diamond: false, up: 'color' },
    steps: [
      { from: [-50, 0], to: [50, 0], crease: true, title: '가운데 선 만들기', say: '왼쪽과 오른쪽을 반으로 접었다가 다시 펴요.' },
      { from: [0, -50], to: [0, 50], title: '반으로 접기', say: '위쪽 변을 아래쪽 변에 맞춰 접어요.' },
      { from: [-50, 0], to: [0, 50], title: '벌려 눌러 세모', say: '양 끝을 벌려서 눌러 세모를 만들어요.', parts: WATERBOMB },
      { from: [0, 0], to: [0, 14], mountain: true, title: '머리 둥글게', say: '위 끝을 조금 뒤로 접어 둥글게 해요.' },
      { from: [-50, 50], to: [-40, 40], mountain: true, title: '왼쪽 끝 접기', say: '왼쪽 아래 끝을 조금 뒤로 접어요.' },
      { from: [50, 50], to: [40, 40], mountain: true, title: '오른쪽 끝 접기', say: '오른쪽 아래 끝도 조금 뒤로 접어요.' },
    ],
    finish: '긴 다리를 그려 주면 둥실둥실 해파리 완성!',
    face: [
      { type: 'path', d: 'M-24 50 q-4 8 0 16 t0 16 M-8 50 q-4 8 0 16 t0 16 M8 50 q4 8 0 16 t0 16 M24 50 q4 8 0 16 t0 16', stroke: '#E58BC5', width: 3, box: [-30, 50, 30, 84] },
      { type: 'eye', at: [-9, 30] }, { type: 'eye', at: [9, 30] },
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
