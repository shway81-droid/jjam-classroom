/* ===================================================================
   짬짬이 사이트 명부 — 사이트를 더하거나 뺄 때 **여기부터** 고친다
   ===================================================================
   사이트 목록은 이 저장소 열 몇 군데에 따로 적혀 있다(워크플로 넷, 루트 스크립트 넷,
   바로가기, 모아보기, CLAUDE.md …). 빌드 단계가 없고 워크플로는 이 파일을 읽을 수 없어서
   한 곳으로 모으지는 못한다. 대신 이 명부를 기준으로 삼고, `check-sites.mjs` 가 나머지
   목록이 명부와 같은지 본다 — 빠뜨린 곳이 있으면 CI(`공통 파일 일치 확인`)가 막는다.

   2026-12-02 에 만들었다. 사진을 더할 때 `gen-og.mjs` 에서만 빠져 공유 카드가 손으로
   만든 그림으로 남았고, 아홉 사이트의 서비스 워커가 같은 주소를 쓴다는 사실을 사이트마다
   따로 몰라 서로의 캐시를 지웠다. 둘 다 "새 사이트가 손댈 곳 하나를 몰랐다"는 같은 꼴이다.

   필드
     folder      저장소 안 폴더 = 사이트 하나
     repo        발행 저장소(주소 https://shway81-droid.github.io/<repo>/)
     name        사람이 읽는 이름
     cache       서비스 워커 캐시 이름의 접두어. 아홉 사이트가 한 주소라 캐시 저장소를 함께
                 쓰므로 activate 는 이 접두어로 시작하는 자기 캐시만 지운다. 서로의 앞부분이면 안 된다.
     listed      모아보기 카드(와 헤더 바로가기)에 거는가. 수업영상(1min)은 2026-11-24 화면에서만 뺐다
                 (발행·발행 확인·깨워 두기는 그대로).
     switcher    false 면 모아보기에만 걸고 헤더 바로가기에는 아직 없다. 바로가기(jjam-switcher.js)는 모든
                 사이트가 함께 쓰는 공통 파일이라 바뀌면 모든 사이트가 다시 발행되므로 따로 넣는다(받아쓰기는
                 2026-12-07 모아보기에 먼저 걸고 같은 날 PR 을 따로 내 바로가기에 넣었다). 넣으면 이 칸을 지운다.
     keepalive   false 면 아직 깨워 두기(publish-keepalive.yml)에 없다. 그 파일이 바뀌면 모든 사이트가 다시
                 발행되므로 새 사이트는 조용한 때 따로 넣는다(받아쓰기 계획서 E3). 넣으면 이 칸을 지운다.
     og          false 면 아직 공유 카드(og-image.*, gen-og.mjs)가 없다. 발행 1단계는 카드 없이 나가고
                 2단계(바로가기·모아보기와 함께)에서 만든다. 만들면 이 칸을 지운다(받아쓰기는 2026-12-07).
                 카드는 그 사이트 폴더에만 생기므로 그 사이트 하나만 다시 발행된다 — gen-og 가 다른 사이트
                 PNG 도 다시 굽지만 내용이 같으니 `git checkout --` 으로 되돌리고 그 사이트 것만 남긴다.
   =================================================================== */

export const SITES = [
  { folder: 'game',        repo: 'jjam',             name: '게임',     cache: 'gyosil-noriplan-',   listed: true },
  { folder: 'quiz',        repo: 'jjam-quiz',        name: '퀴즈',     cache: 'jjamquiz-',          listed: true },
  { folder: 'video',       repo: 'jjam-video',       name: '영상',     cache: 'jjamvideo-',         listed: true },
  { folder: 'story',       repo: 'jjam-story',       name: '이야기',   cache: 'jjam-story-',        listed: true },
  { folder: 'word',        repo: 'jjam-word',        name: '낱말',     cache: 'jjam-word-',         listed: true },
  { folder: '1min',        repo: 'jjam-1min',        name: '수업영상', cache: 'jjam1min-',          listed: false },
  { folder: 'draw',        repo: 'jjam-draw',        name: '그리기',   cache: 'jjam-draw-',         listed: true },
  { folder: 'picturebook', repo: 'jjam-picturebook', name: '그림책',   cache: 'jjam-picturebook-',  listed: true },
  { folder: 'photo',       repo: 'jjam-photo',       name: '사진',     cache: 'jjam-photo-',        listed: true },
  // 2026-12-03 발행 1단계 — 발행 신호·발행 확인·깨워 두기까지. 2026-12-07 모아보기 카드·헤더 바로가기·공유 카드.
  { folder: 'dictation',   repo: 'jjam-dictation',   name: '받아쓰기', cache: 'jjam-dictation-',    listed: true },
  // 2026-12-12 발행. 같은 날 모아보기 카드·공유 카드·헤더 바로가기·깨워 두기까지 모두 걸었다.
  { folder: 'fold',        repo: 'jjam-fold',        name: '종이접기', cache: 'jjam-fold-',         listed: true },
  // 2026-12-12 발행. 같은 날 모아보기 카드·공유 카드, 이어서 헤더 바로가기·깨워 두기까지 모두 걸었다.
  { folder: 'history',     repo: 'jjam-history',     name: '한국사',   cache: 'jjam-history-',      listed: true },
  // 2026-12-13 발행(옛 이름 짬짬이 듣기). 같은 날 모아보기 카드·공유 카드, 이어서 헤더 바로가기·깨워 두기까지 모두 걸었다.
  { folder: 'memory',      repo: 'jjam-memory',      name: '기억력',   cache: 'jjam-memory-',       listed: true },
  // 2026-12-23 발행, 같은 날 모아보기 카드·공유 카드, 이어서 헤더 바로가기·깨워 두기까지 모두 걸었다.
  { folder: 'writing',     repo: 'jjam-writing',     name: '글쓰기',   cache: 'jjam-writing-',      listed: true },
  // 2026-12-24 발행. 같은 날 모아보기 카드·공유 카드·바로가기·깨워 두기.
  { folder: 'game3d',      repo: 'jjam-game3d',      name: '게임(3D)', cache: 'jjam-game3d-',       listed: true },
  // 2026-12-25 발행. 같은 날 모아보기 카드·공유 카드. 바로가기·깨워 두기는 다음 PR.
  { folder: 'quiz3d',      repo: 'jjam-quiz3d',      name: '퀴즈(3D)', cache: 'jjam-quiz3d-',       listed: true, switcher: false, keepalive: false },
];

// 모아보기는 사이트 폴더와 따로 간다 — 이 저장소가 짬짬이.com 으로 직접 발행한다(home.yml).
export const HOME = { folder: 'home', repo: 'jjam-classroom', name: '모아보기', cache: 'jjam-classroom-' };

// 같은 주소(shway81-droid.github.io)를 쓰는 이 저장소 밖의 사이트들. 접두어가 겹치면 안 된다.
// (옛 교실은 2026-12-02 에 아직 남의 캐시를 모두 지운다 — 이 저장소 밖이라 여기서 고치지 못한다.)
// 쉼(jjam-rest)·스트레칭(jjam-stretch)은 2026-12-12 저장소째 지웠다. 교실 기기에 옛 캐시가 남아 있을 수 있어
// 접두어는 빼지 않는다 — 새 사이트가 이 이름을 쓰면 남은 옛 캐시와 섞인다.
export const OUTSIDE_CACHES = ['jjam-rest-', 'jjam-stretch-', 'jjamjjami-gyosil-', 'ttalkkak-bogyul-'];

// 만들고 있지만 아직 발행하지 않는 사이트. 공통 파일(sync-shared)은 미리 받고, 서비스 워커 캐시 규칙도
// 미리 지킨다 — 그래서 3번(캐시)·5번(sync-shared) 검사는 이 목록도 본다. 발행 신호·발행 확인·깨워 두기·
// 바로가기·모아보기·공유 카드에는 아직 없는 것이 정상이다. 발행할 때 이 줄을 SITES 로 옮기고
// check-sites 가 가리키는 자리를 채운다(받아쓰기 계획서 부분 E·스펙 10절 등록 점검표).
// (깜짝사진은 2026-12-07 하루 여기 있다가 사이트가 아니라 사진 안의 한 쪽 photo/surprise/ 가 되어 빠졌다.)
export const UPCOMING = [
];

// 사이트처럼 생겼지만(폴더 바로 아래 index.html 이나 sw.js) 사이트가 아닌 폴더.
export const NOT_SITES = ['intro', 'scripts', 'node_modules'];
