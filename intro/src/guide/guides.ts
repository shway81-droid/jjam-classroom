// 사이트별 1분 사용법 영상의 **자막과 장면 순서**.
//
// 화면은 scripts/capture-guides.mjs 가 찍은 것(public/guides/<사이트>/<화면>.png)이고,
// 장면은 화면 이름(home, intro …)으로 그 사진과 이어진다.
//
// 손으로 적는 것은 장면을 잇는 말과 "~하기" 같은 안내뿐이다.
//  · 사이트 이름 · 한 줄 소개 · 시간 · 개수 → 모아보기에서 읽은 public/sites.json
//  · 단추 이름 → 찍을 때 실제 단추에서 읽은 글자. 자막에 `{btn}` 으로 쓴다.
//    (예: "[{btn}] 누르기" → "[PLAY] 누르기". 단추 글자가 바뀌면 다시 찍기만 하면 자막도 바뀐다)
//  · `{btn}` 뒤에는 조사를 붙이지 않는다 — 단추 이름에 따라 을/를이 갈리기 때문이다.

export type Scene = {
  shot: string; // 화면 이름 (public/guides/<사이트>/<shot>.png)
  title: string; // 큰 자막
  sub: string; // 작은 자막(존댓말)
};

export type Guide = {
  hook: [string, string]; // 첫 장면 두 줄: 작은 줄 · 큰 줄
  steps: Scene[]; // 사용 순서 — ① ② ③ 번호가 붙는다
  tips: Scene[]; // 쓸 만한 기능 — '꿀팁' 이 붙는다
};

export const GUIDES: Record<string, Guide> = {
  game: {
    hook: ["수업이 5분 남았어요", "반 전체가 함께 놀고 싶다면"],
    steps: [
      { shot: "home", title: "게임 고르기", sub: "종류 탭이나 검색으로도 찾을 수 있어요" },
      { shot: "intro", title: "인원 고르고 [{btn}]", sub: "2~4명이 화면을 나눠 겨뤄요" },
      { shot: "play", title: "전자칠판에서 겨루기", sub: "3·2·1 소리가 끝나면 바로 시작해요" },
      { shot: "result", title: "결과 보고 [{btn}]", sub: "한 판 더 하거나 다른 게임으로 넘어가요" },
    ],
    tips: [
      { shot: "roulette", title: "고르기 어려우면 룰렛", sub: "위쪽의 [{btn}] 단추를 눌러요" },
      { shot: "picked", title: "골라 준 게임 바로 시작", sub: "마음에 안 들면 [다시 돌리기]로 또 골라요" },
      { shot: "student", title: "학생 뽑기", sub: "번호만으로 발표할 학생을 뽑아요 · 이름은 적지 않아요" },
    ],
  },

  quiz: {
    hook: ["쉬는 시간 전 5분", "문제 풀며 머리도 깨우고 싶다면"],
    steps: [
      { shot: "home", title: "퀴즈 고르기", sub: "국어·수학·과학·우리나라… 종류별로 모여 있어요" },
      { shot: "intro", title: "인원 고르기 · [{btn}]", sub: "2~4명이 겨루거나, 혼자서 로봇과 겨뤄요" },
      { shot: "bot", title: "[{btn}] 누르기", sub: "로봇 빠르기도 고를 수 있어요" },
      { shot: "play", title: "보기를 눌러 맞히기", sub: "먼저 맞힌 쪽이 점수를 얻어요" },
      { shot: "result", title: "결과 보고 [{btn}]", sub: "문제마다 누가 맞혔는지 한눈에 보여요" },
    ],
    tips: [
      { shot: "tabs", title: "과목별로 골라 보기", sub: "위쪽 탭을 누르면 그 과목 퀴즈만 모여요" },
      { shot: "search", title: "초성으로도 찾기", sub: "ㄱㄱ 처럼 첫소리만 쳐도 찾아 줘요" },
    ],
  },

  word: {
    hook: ["준비물 없이 3분", "반 전체가 입으로 외치는 말놀이"],
    steps: [
      { shot: "home", title: "말놀이 고르기", sub: "초성퀴즈·속담·인물퀴즈·끝말잇기…" },
      { shot: "setup", title: "난이도·주제 고르고 [{btn}]", sub: "고른 조건에 맞는 문제만 나와요" },
      { shot: "prompt", title: "문제 보고 다 함께 외치기", sub: "막히면 [{btn}] — 키보드 H 도 돼요" },
      { shot: "hint", title: "[{btn}]", sub: "스페이스 바로도 정답을 열어요" },
      { shot: "answer", title: "[{btn}]", sub: "스페이스 바를 누를 때마다 한 단계씩 넘어가요" },
    ],
    tips: [{ shot: "live", title: "실시간 정답 창", sub: "정답이 새 창에 떠요 — 노트북 화면에 띄워 두세요" }],
  },

  story: {
    hook: ["이야기 한 편으로 5분", "아이들 생각을 꺼내고 싶다면"],
    steps: [
      { shot: "home", title: "활동 고르기", sub: "다음 이야기·마음 읽기·선택 이야기…" },
      { shot: "setup", title: "학년·시간 고르고 [{btn}]", sub: "이야기는 학년에 맞춰 골라져요" },
      { shot: "read", title: "이야기 함께 읽기", sub: "다 읽으면 [{btn}]" },
      { shot: "think", title: "혼자 생각하기", sub: "막히면 힌트를 열어 보세요" },
      { shot: "pick", title: "[{btn}]", sub: "우리 반 인원에 맞춰 번호를 뽑아요" },
      { shot: "done", title: "마치기", sub: "같은 조건으로 한 편 더 — [{btn}]" },
    ],
    tips: [],
  },

  video: {
    hook: ["오늘이 무슨 날인지", "영상 한 편으로 이야기하고 싶다면"],
    steps: [
      { shot: "home", title: "주제·학년·시간 고르기", sub: "검색 칸에 낱말을 쳐도 돼요" },
      { shot: "list", title: "영상 고르기", sub: "영상마다 길이와 학년이 적혀 있어요" },
      { shot: "player", title: "바로 보기 · [{btn}]", sub: "이렇게 써 보세요 — 수업 아이디어도 함께 나와요" },
      { shot: "saved", title: "저장함에서 다시 보기", sub: "저장한 영상은 이 컴퓨터에 남아요" },
    ],
    tips: [{ shot: "calendar", title: "계기교육 달력", sub: "기념일마다 맞는 영상을 골라 두었어요" }],
  },

  "1min": {
    hook: ["오늘 사회 수업", "차시에 딱 맞는 영상이 필요하다면"],
    steps: [
      { shot: "pick", title: "출판사·학년 고르고 단원", sub: "고른 것은 다음에 열 때도 그대로예요" },
      { shot: "list", title: "차시 찾아 이어 보기", sub: "설명 영상과 낱말 영상을 차례로 이어 봐요" },
      { shot: "player", title: "영상 보며 [{btn}]", sub: "키보드 ← → 로도 넘길 수 있어요" },
    ],
    tips: [{ shot: "words", title: "[{btn}]", sub: "고인돌·석굴암… 낱말 하나를 1분 영상으로" }],
  },

  draw: {
    hook: ["종이 한 장만 있으면", "반 전체가 같은 그림을 완성해요"],
    steps: [
      { shot: "home", title: "그림 고르기", sub: "쉬움·보통·도전, 동물·음식·탈것…" },
      { shot: "ready", title: "[{btn}]", sub: "빠르기·목소리·자동 넘기기를 고를 수 있어요" },
      { shot: "step", title: "한 획씩 따라 그리기", sub: "목소리가 읽어 주고 저절로 넘어가요" },
      { shot: "step2", title: "그린 획은 흐리게 남아요", sub: "어디까지 왔는지 한눈에 보여요" },
      { shot: "done", title: "완성 · 색칠 시간", sub: "색칠 시간도 재 줘요" },
    ],
    tips: [],
  },

  picturebook: {
    hook: ["그림책 한 권", "화면 가득 넘기며 읽어 주고 싶다면"],
    steps: [
      { shot: "shelf", title: "책 고르기", sub: "날마다 오늘의 그림책도 골라 줘요" },
      { shot: "cover", title: "읽기 방법 고르고 [{btn}]", sub: "목소리가 읽어 주거나, 선생님이 읽거나" },
      { shot: "page", title: "그림 보며 듣기", sub: "읽는 줄이 굵게 바뀌고 저절로 넘어가요" },
      { shot: "controls", title: "마우스를 움직이면 조작 줄", sub: "앞 장·멈춤·다시 듣기·전체화면" },
      { shot: "question", title: "생각해 볼까요?", sub: "정답이 없는 질문으로 이야기를 나눠요" },
    ],
    tips: [],
  },

  photo: {
    hook: ["쉬는 시간 전 3분", "사진 보고 다 함께 외치고 싶다면"],
    steps: [
      { shot: "home", title: "주제 고르기", sub: "먹을거리·장소·물건·사람 — 여러 주제를 섞어도 돼요" },
      { shot: "setup", title: "난이도·문항 수 고르고 [{btn}]", sub: "고른 것은 다음에 열 때도 그대로예요" },
      { shot: "prompt", title: "사진 보고 다 함께 외치기", sub: "막히면 [{btn}] — 키보드 H 도 돼요" },
      { shot: "hint", title: "[{btn}]", sub: "스페이스 바로도 정답을 열어요" },
      { shot: "answer", title: "[{btn}]", sub: "← → 키로 앞뒤 사진을 오가요" },
    ],
    tips: [{ shot: "team", title: "모둠 대항", sub: "차례 모둠이 맞히면 별 하나 — 반 전체 별로 목표를 채워요" }],
  },

  // 단추 글자에 키 안내(<kbd>Enter</kbd>·R)가 붙어 있어 {btn} 대신 단추 이름을 글자로 적는다.
  dictation: {
    hook: ["종이와 연필만 있으면", "목소리가 불러 주는 받아쓰기 놀이"],
    steps: [
      { shot: "home", title: "단계 고르기", sub: "쉬운 1단계부터 5단계까지 — 한 판 5·10문제" },
      { shot: "ready", title: "종이 꺼내고 [시작하기]", sub: "소리를 다 받은 뒤에 시작해요" },
      { shot: "quiz", title: "번호 듣고 종이에 받아쓰기", sub: "글자는 안 보여요 — 못 들었으면 [다시 듣기]·키보드 R" },
      { shot: "check", title: "다 썼으면 [정답 공개!]", sub: "못 들은 번호는 앞 번호로 돌아가 다시 들어요" },
      { shot: "reveal", title: "맞은 문제에 ○", sub: "틀린 것은 옆에 바르게 고쳐 써요 · 점수는 사이트에 남지 않아요" },
    ],
    tips: [{ shot: "onebyone", title: "정답 하나씩 공개", sub: "한 줄씩 열며 반 전체가 함께 맞춰 봐요" }],
  },

  // 시작 단추 글자에 키 안내(<kbd>Space</kbd>)가 붙어 있어 그 단추만 이름을 글자로 적는다.
  fold: {
    hook: ["색종이 한 장만 있으면", "반 전체가 같은 작품을 접어요"],
    steps: [
      { shot: "home", title: "난이도 고르기", sub: "쉬움은 6번, 보통은 10번, 어려움은 15번 안에 끝나요" },
      { shot: "cards", title: "작품 고르기", sub: "동물·자연·탈것·물건·선물 — 칸마다 모여 있어요" },
      { shot: "ready", title: "색종이 놓고 [시작]", sub: "어느 면이 위로, 어떤 모양으로 놓을지 먼저 알려 줘요" },
      { shot: "play", title: "잡고 → 여기에 맞춰 접기", sub: "접히는 모습을 한 번씩 되풀이해 보여 줘요" },
      { shot: "next", title: "다 접었으면 [{btn}]", sub: "키보드 → · Space 로도 넘어가요 · 아래 줄에 다음 모습이 보여요" },
      { shot: "done", title: "완성!", sub: "눈·코를 그려 꾸미고 — [{btn}]으로 또 접어요" },
    ],
    tips: [{ shot: "controls", title: "다시 · 멈춤 · 느리게", sub: "칠판 앞에서 손가락으로 — 키보드 R · P · S 도 돼요" }],
  },

  // 본보기는 주제 4 '조선 시대의 유교 문화' · 3명. 정답은 찍을 때 데이터에서 찾아 누른다.
  history: {
    hook: ["번호 뽑힌 친구들이 나와서", "교과서 한국사로 겨뤄요"],
    steps: [
      { shot: "home", title: "주제 고르기", sub: "사회 5-2 교과서 단원 순서대로 모여 있어요" },
      { shot: "topic", title: "게임 고르기", sub: "말판 놀이 · 방탈출 · 기차 경주 — 세 가지 중에 골라요" },
      { shot: "draw", title: "번호 뽑고 [{btn}]", sub: "2~4명 · 반 인원과 결석 번호는 오른쪽에서 정해요" },
      { shot: "board", title: "주사위 굴리기", sub: "지름길·미끄럼 칸도 있어요 — 나머지 친구들은 함께 지켜봐요" },
      { shot: "answer", title: "보기 누르고 풀이 읽기", sub: "맞히면 한 칸 더, 틀리면 제자리로 돌아가요" },
    ],
    tips: [
      { shot: "escape", title: "방탈출 — 자물쇠마다 열쇠 글자", sub: "글자 넷을 바른 순서로 맞추면 궤짝이 열려요" },
      { shot: "race", title: "기차 경주 — 화면 나눠 동시에", sub: "자기 칸만 터치 · 틀리면 5초 쉬며 힌트를 읽어요" },
    ],
  },

  // 본보기는 1단계를 맞히고 2단계에서 두 번 틀려 끝나는 판. 문장은 찍을 때 받은 소리 파일로 찾아 실제 키 자리로 친다.
  memory: {
    hook: ["딱 한 번만 들려줄게요", "엉뚱한 문장, 기억할 수 있을까?"],
    steps: [
      { shot: "home", title: "[{btn}] 누르기", sub: "목숨 둘 · 다시 듣기는 문장마다 한 번" },
      { shot: "listen", title: "딱 한 번 잘 듣기", sub: "듣는 동안에는 자판이 잠겨 있어요" },
      { shot: "type", title: "자판으로 쓰고 [{btn}]", sub: "실제 키보드를 꽂아도 돼요 · 한/영 상관없이" },
      { shot: "correct", title: "맞히면 다음 단계로", sub: "단계가 오를수록 문장이 길어지고 조금 빨라져요 · 15단계까지" },
      { shot: "wrong", title: "틀리면 목숨 하나", sub: "다른 곳만 색으로 보여 주고, 같은 단계의 다른 문장으로 다시 해요" },
      { shot: "name", title: "순위표에 이름 남기기", sub: "우리 반 순위표 열 줄 · 이 기기에만 남아요" },
    ],
    tips: [
      { shot: "replay", title: "다시 듣기는 한 번", sub: "놓쳤으면 쓰는 중에 한 번 더 들을 수 있어요" },
      { shot: "caret", title: "◀ ▶ 로 커서 옮겨 고치기", sub: "쓴 칸의 글자를 눌러도 그 자리로 커서가 가요" },
    ],
  },

  // 앞 셋은 칠판에서 다 같이, 뒤 셋은 학생 기기에서 혼자. 흐려지는 글은 찍을 때 실제로 5초 멈춰서 만든 화면이다.
  writing: {
    hook: ["무엇을 쓸지 모르겠다면", "주제는 뽑고, 글은 멈추지 않고"],
    steps: [
      { shot: "home", title: "[주제 뽑기] 누르기", sub: "반 전체가 함께 쓸 주제를 정해요" },
      { shot: "claw", title: "뽑기 기계로 주제 뽑기", sub: "◀ ▶ 로 집게를 옮겨 주제 색을 고를 수도 있어요" },
      { shot: "class", title: "[다 같이 쓰기]로 공책에 쓰기", sub: "칠판 시계가 끝날 때까지 연필을 멈추지 않아요" },
      { shot: "list", title: "혼자 쓸 때는 [나만의 글쓰기]", sub: "학생 기기에서 마음에 드는 주제를 골라요" },
      { shot: "fade", title: "멈추면 글이 흐려져요", sub: "사라지기 전에 한 글자라도 쓰면 다시 살아나요" },
      { shot: "done", title: "목표를 채우면 글을 지켜요", sub: "복사하거나 파일로 받을 수 있어요 · 이 기기에만 남아요" },
    ],
    tips: [
      { shot: "number", title: "칠판의 번호로 찾기", sub: "주제 번호를 넣으면 반 전체가 같은 주제로 써요" },
      { shot: "options", title: "학년·목표·멈춰도 되는 시간", sub: "처음이라면 '편하게 쓰기'로 사라짐을 꺼 두어도 돼요" },
    ],
  },

  // 순서는 게임 편과 같다. 화면은 펭귄 빙판길(게임 편은 풍선 터트리기).
  game3d: {
    hook: ["늘 하던 미니게임도", "입체로 움직이면 더 신나요"],
    steps: [
      { shot: "home", title: "게임 고르기", sub: "종류 탭이나 검색으로도 찾을 수 있어요" },
      { shot: "intro", title: "인원 고르고 [{btn}]", sub: "2~4명이 화면을 나눠 겨뤄요 · 2명 게임도 있어요" },
      { shot: "play", title: "입체 화면에서 겨루기", sub: "펭귄을 밀어 물고기까지 — 화살표를 누르거나 빙판을 밀어요" },
      { shot: "result", title: "결과 보고 [{btn}]", sub: "한 판 더 하거나 다른 게임으로 넘어가요" },
    ],
    tips: [
      { shot: "other", title: "다른 게임도 모두 입체로", sub: "규칙과 점수는 짬짬이 게임과 같아서 바로 할 수 있어요" },
      { shot: "roulette", title: "고르기 어려우면 룰렛", sub: "위쪽의 [{btn}] 단추를 눌러요" },
      { shot: "picked", title: "골라 준 게임 바로 시작", sub: "마음에 안 들면 [다시 돌리기]로 또 골라요" },
      { shot: "student", title: "학생 뽑기", sub: "번호만으로 겨룰 학생을 뽑아요 · 이름은 적지 않아요" },
    ],
  },
  quiz3d: {
    hook: ["전개도를 접으면 어떤 모양일까?", "말로 설명하기 어려웠다면"],
    steps: [
      { shot: "home", title: "퀴즈 고르기", sub: "그림을 보고 골라요 · 교과 퀴즈에는 학년도 적혀 있어요" },
      { shot: "intro", title: "인원 고르고 [{btn}]", sub: "2~4명이 화면을 나눠 함께 풀어요" },
      { shot: "play", title: "입체 도형 보고 먼저 누르기", sub: "가장 먼저 맞힌 사람이 점수를 얻어요" },
      { shot: "reveal", title: "정답은 움직여서 보여 줘요", sub: "전개도가 접히는 모습을 보고 까닭도 함께 읽어요" },
      { shot: "result", title: "결과 보고 [{btn}]", sub: "한 판 더 하거나 다른 퀴즈로 넘어가요" },
    ],
    tips: [
      { shot: "other", title: "저울이 답을 보여 주는 퀴즈도", sub: "식이 맞는지 ⭕❌로 고르면 양팔저울이 기울어요" },
      { shot: "roulette", title: "고르기 어려우면 룰렛", sub: "위쪽의 [{btn}] 단추를 눌러요" },
      { shot: "picked", title: "골라 준 퀴즈 바로 시작", sub: "마음에 안 들면 [다시 돌리기]로 또 골라요" },
    ],
  },

  // 사이트가 아니라 모아보기 맨 앞 찾기 칸(home/standards.html). 본보기는 5학년 수학 '직육면체'.
  // 활동 칸의 글자는 "짬짬이 퀴즈 직육면체와 정육면체 열기 →" 처럼 길어서 그 장면은 {btn} 을 쓰지 않는다.
  standards: {
    hook: ["오늘 배우는 단원에", "딱 맞는 짬짬이를 찾고 싶다면"],
    steps: [
      { shot: "grade", title: "학년 고르기", sub: "2022 개정 교육과정 성취기준으로 나눠 두었어요" },
      { shot: "subject", title: "과목 고르기", sub: "과목마다 수업 주제가 몇 개인지 보여요" },
      { shot: "topic", title: "오늘 배우는 주제 누르기", sub: "'딱 맞아요' 표시는 꼭 맞는 활동이 있다는 뜻이에요" },
      { shot: "fit", title: "딱 맞는 활동 열기", sub: "'함께 하면 좋아요'에는 곁들이기 좋은 활동이 있어요" },
      { shot: "open", title: "그 활동이 바로 열려요", sub: "사이트 첫 화면을 거치지 않고 곧장 — [{btn}]만 누르면 시작" },
    ],
    tips: [
      { shot: "search", title: "낱말로 바로 찾기", sub: "분수·독도처럼 낱말만 쳐도 학년·과목을 넘나들며 찾아요" },
      { shot: "recent", title: "최근에 찾은 낱말", sub: "찾았던 낱말은 첫 화면에 카드로 모여요 · 이 기기에만 남아요" },
    ],
  },
};
