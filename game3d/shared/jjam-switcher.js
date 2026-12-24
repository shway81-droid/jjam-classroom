/* ===================================================================
   짬짬이 사이트 전환 — 헤더에 자매 사이트를 바로 놓는다
   ===================================================================
   짬짬이 게임·퀴즈·영상·이야기·낱말·수업영상·그리기·그림책은 발행 저장소가 여덟으로 갈라져 있지만
   선생님에게는 "자투리 시간에 쓰는 짬짬이" 하나다. 지금은 한 곳에 들어오면 나머지가
   있다는 걸 알 방법이 없어서, 헤더에서 곧바로 건너갈 수 있게 한다.

   모양은 [아이콘 + 그 아래 이름] 한 벌씩. 아이콘만 두는 안도 검토했지만,
   처음 보는 사람은 그 그림이 "다른 사이트로 가는 것"인 줄 모른다.
   (구글의 점 아홉 개처럼 이미 학습된 기호가 아니다.) 그래서 이름을 붙였다.

   쓰는 법 — 헤더 오른쪽 버튼 줄 안에 host 를 하나 놓고 이 파일을 불러온다.

     <div class="jjam-switch" data-site="game"></div>
     <script src="shared/jjam-switcher.js" defer></script>

   data-site 는 "지금 있는 곳"이다(game | quiz | video | story | word | 1min | draw | picturebook | photo | dictation | fold | history | memory | writing | game3d | quiz3d).
   그 항목은 빠지고 SITES 의 나머지가 그려진 뒤, 맨 끝에 '전체 보기'(모아보기)가 붙는다.

   이 파일은 여섯 저장소에서 글자 하나까지 같아야 한다.
   고칠 때는 jjam(상류)에서 고친 뒤 나머지 넷에서 `sync:shared` 를 돌린다.

   스타일·아이콘까지 이 파일 안에 들어 있다. 여섯 사이트의 CSS 가 서로 다른
   구조라서, 각 CSS 에 같은 규칙을 다섯 번 복사해 두면 또 어긋나기 때문이다.
   =================================================================== */

(function () {
  'use strict';

  // label — 화면에 보이는 이름. 폭을 맞추려고 띄어쓰기를 넣지 않았다.
  // go    — 화면 낭독기가 읽는 문장. 조사(으로/로)가 이름마다 달라 통째로 적는다.
  //
  // 헤더에 거는 것은 **열다섯**이다 — 게임·게임(3D)·퀴즈·퀴즈(3D)·영상·이야기·낱말·사진·그리기·그림책·받아쓰기·종이접기·한국사·기억력·글쓰기.
  // 수업영상(1min, 옛 1분사회)은 발행은 계속하지만 2026-11-24 바로가기·모아보기 카드에서 뺐다(사용자 요청).
  // 수업영상 사이트 안에서는 여전히 나머지 아홉 + '전체 보기'가 보인다. 되살릴 때는 아래 한 벌을 SITES 에 다시 넣는다
  // (아이콘은 ART['1min'] 에 그대로 있다).
  //   { key: '1min',  label: '짬짬이수업영상', go: '짬짬이 수업영상으로 가기',
  //     url: 'https://shway81-droid.github.io/jjam-1min/' },
  // (그리기는 2026-10-01, 그림책은 2026-11-14, 사진은 2026-12-01, 받아쓰기는 2026-12-07, 종이접기·한국사는 2026-12-12, 기억력은 2026-12-13, 글쓰기는 2026-12-23, 게임(3D)는 2026-12-24, 퀴즈(3D)는 2026-12-25 에 더했다.)
  var SITES = [
    { key: 'game',  label: '짬짬이게임',   go: '짬짬이 게임으로 가기',
      url: 'https://shway81-droid.github.io/jjam/' },
    // 게임(3D)는 짝인 게임 바로 옆에 둔다(2026-12-24 사용자 결정)
    { key: 'game3d', label: '짬짬이게임(3D)', go: '짬짬이 게임(3D)으로 가기',
      url: 'https://shway81-droid.github.io/jjam-game3d/' },
    { key: 'quiz',  label: '짬짬이퀴즈',   go: '짬짬이 퀴즈로 가기',
      url: 'https://shway81-droid.github.io/jjam-quiz/' },
    // 퀴즈(3D)도 짝인 퀴즈 바로 옆에 둔다(2026-12-25 사용자 결정)
    { key: 'quiz3d', label: '짬짬이퀴즈(3D)', go: '짬짬이 퀴즈(3D)로 가기',
      url: 'https://shway81-droid.github.io/jjam-quiz3d/' },
    { key: 'video', label: '짬짬이영상',   go: '짬짬이 영상으로 가기',
      url: 'https://shway81-droid.github.io/jjam-video/' },
    { key: 'story', label: '짬짬이이야기', go: '짬짬이 이야기로 가기',
      url: 'https://shway81-droid.github.io/jjam-story/' },
    { key: 'word',  label: '짬짬이낱말',   go: '짬짬이 낱말로 가기',
      url: 'https://shway81-droid.github.io/jjam-word/' },
    { key: 'photo', label: '짬짬이사진',   go: '짬짬이 사진으로 가기',
      url: 'https://shway81-droid.github.io/jjam-photo/' },
    { key: 'draw',  label: '짬짬이그리기', go: '짬짬이 그리기로 가기',
      url: 'https://shway81-droid.github.io/jjam-draw/' },
    { key: 'picturebook', label: '짬짬이그림책', go: '짬짬이 그림책으로 가기',
      url: 'https://shway81-droid.github.io/jjam-picturebook/' },
    { key: 'dictation', label: '짬짬이받아쓰기', go: '짬짬이 받아쓰기로 가기',
      url: 'https://shway81-droid.github.io/jjam-dictation/' },
    { key: 'fold', label: '짬짬이종이접기', go: '짬짬이 종이접기로 가기',
      url: 'https://shway81-droid.github.io/jjam-fold/' },
    { key: 'history', label: '짬짬이한국사', go: '짬짬이 한국사로 가기',
      url: 'https://shway81-droid.github.io/jjam-history/' },
    { key: 'memory', label: '짬짬이기억력', go: '짬짬이 기억력으로 가기',
      url: 'https://shway81-droid.github.io/jjam-memory/' },
    { key: 'writing', label: '짬짬이글쓰기', go: '짬짬이 글쓰기로 가기',
      url: 'https://shway81-droid.github.io/jjam-writing/' }
  ];

  // 맨 끝의 '전체 보기' — 짬짬이 사이트를 모두 모은 모아보기(짬짬이 교실, 2026-10-01).
  // 사이트가 더 늘어 헤더에 다 걸 수 없게 되어도 여기로 가면 전부 있다.
  var HOME = { key: 'home', label: '전체보기', go: '짬짬이 교실 전체 보기',
    url: 'https://shway81-droid.github.io/jjam-classroom/' };

  // 각 사이트의 favicon.svg 와 같은 그림 — 둥근 타일 + 우상단 "자투리 시간" 시계 배지.
  // 다른 사이트의 파일을 가져올 수는 없으므로(오프라인·교차 출처) 여기에 넣는다.
  var BADGE =
    '<circle cx="76" cy="24" r="14" fill="#FFFFFF"/>' +
    '<path d="M76 15.5 V24.5 L82.5 28.5" fill="none" stroke="#152447" ' +
    'stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>';

  var ART = {
    game:
      '<rect width="100" height="100" rx="24" fill="#FFB703"/>' +
      '<circle cx="44" cy="58" r="30" fill="#152447"/>' +
      '<path d="M37 44 L37 72 L61 58 Z" fill="#FFB703"/>' + BADGE,
    quiz:
      '<rect width="100" height="100" rx="24" fill="#12A57C"/>' +
      '<circle cx="44" cy="58" r="30" fill="#FFFFFF"/>' +
      '<path d="M34 49 A11 11 0 1 1 45 60 L45 64" fill="none" stroke="#12A57C" ' +
      'stroke-width="7.4" stroke-linecap="round"/>' +
      '<circle cx="45" cy="73.5" r="4.4" fill="#12A57C"/>' + BADGE,
    video:
      '<rect width="100" height="100" rx="24" fill="#4FA8E8"/>' +
      '<rect x="14" y="44" width="60" height="36" rx="7" fill="#FFFFFF"/>' +
      '<path d="M21 44 H67 A7 7 0 0 1 74 51 V58 H14 V51 A7 7 0 0 1 21 44 Z" fill="#152447"/>' +
      '<path d="M28 44 L22 58 M44 44 L38 58 M60 44 L54 58" fill="none" stroke="#FFFFFF" ' +
      'stroke-width="4.4" stroke-linecap="round"/>' + BADGE,
    story:
      '<rect width="100" height="100" rx="24" fill="#6145B5"/>' +
      '<path d="M17 43c8.5-4.5 17-4.5 26 0v37c-9-4.5-17.5-4.5-26 0z" fill="#FFFFFF"/>' +
      '<path d="M71 43c-8.5-4.5-17-4.5-26 0v37c9-4.5 17.5-4.5 26 0z" fill="#E8DEFF"/>' + BADGE,
    word:
      '<rect width="100" height="100" rx="24" fill="#E4576E"/>' +
      '<path d="M20 36h34a10 10 0 0 1 10 10v14a10 10 0 0 1-10 10H38L24 82V70h-4a10 10 0 0 1-10-10' +
      'V46a10 10 0 0 1 10-10z" fill="#FFFFFF"/>' +
      '<path d="M24 44h26v20h-7V51H24z" fill="#E4576E"/>' + BADGE,
    // 1min 은 SITES 에서 빠져(2026-11-24) 지금은 그려지지 않는다. 되살릴 때 바로 쓰도록 그림만 남겨 둔다.
    '1min':
      '<rect width="100" height="100" rx="24" fill="#E8590C"/>' +
      '<rect x="24" y="30" width="40" height="58" rx="8" fill="#FFFFFF"/>' +
      '<rect x="30" y="38" width="28" height="42" rx="4" fill="#152447"/>' +
      '<circle cx="44" cy="59" r="10.5" fill="none" stroke="#FFFFFF" stroke-width="3"/>' +
      '<ellipse cx="44" cy="59" rx="4.6" ry="10.5" fill="none" stroke="#FFFFFF" stroke-width="2.6"/>' +
      '<path d="M33.5 59 H54.5" fill="none" stroke="#FFFFFF" stroke-width="2.6"/>' + BADGE,
    // jjam-draw 의 favicon.svg 와 같은 연필(배지는 가족 공통 BADGE 로 맞췄다)
    draw:
      '<rect width="100" height="100" rx="24" fill="#E4572E"/>' +
      '<polygon points="71.6,86.4 32.1,46.9 44.9,34.1 84.4,73.6" fill="#FFFFFF"/>' +
      '<polygon points="32.1,46.9 24,26 44.9,34.1" fill="#152447"/>' +
      '<polygon points="71.6,86.4 65.4,80.2 78.2,67.4 84.4,73.6" fill="#152447"/>' +
      '<line x1="38.5" y1="40.5" x2="78" y2="80" stroke="#E4572E" stroke-width="2.4" stroke-opacity=".55"/>' + BADGE,
    // jjam-picturebook 의 favicon.svg 와 같은 펼친 그림책(풀빛, 2026-11-14)
    picturebook:
      '<rect width="100" height="100" rx="24" fill="#6A9A1F"/>' +
      '<path d="M48 45c-10-5.5-20-5.5-31 0v38c11-5.5 21-5.5 31 0z" fill="#FFFFFF"/>' +
      '<path d="M52 45c10-5.5 20-5.5 31 0v38c-11-5.5-21-5.5-31 0z" fill="#FFFFFF"/>' +
      '<circle cx="27" cy="55" r="5" fill="#FFB703"/>' +
      '<path d="M20 77Q31 60 45 73V77Z" fill="#6A9A1F"/>' +
      '<path d="M58 56H77M58 63H77M58 70H71" stroke="#B9C99E" stroke-width="3.2" stroke-linecap="round"/>' + BADGE,
    // jjam-photo 의 favicon.svg 와 같은 사진기(2026-12-01). 배지 자리를 비우려고 0.84배로 줄여 왼쪽 아래로 옮겼다.
    photo:
      '<rect width="100" height="100" rx="24" fill="#2B7BB9"/>' +
      '<g transform="translate(0.24 19.52) scale(0.84)">' +
      '<path d="M30 30l5-8h30l5 8h8a8 8 0 0 1 8 8v32a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8V38a8 8 0 0 1 8-8z" fill="#FFFFFF"/>' +
      '<circle cx="50" cy="54" r="15" fill="#2B7BB9"/>' +
      '<circle cx="50" cy="54" r="8" fill="#FFFFFF"/></g>' + BADGE,
    // jjam-dictation 의 favicon.svg 와 같은 줄 공책 + 연필(2026-12-07). 배지 자리를 비우려고 왼쪽 아래에 둔다.
    dictation:
      '<rect width="100" height="100" rx="24" fill="#0B7A75"/>' +
      '<rect x="14" y="30" width="50" height="56" rx="6" fill="#FFFFFF"/>' +
      '<path d="M22 46h34M22 58h34M22 70h22" fill="none" stroke="#0B7A75" stroke-width="4" stroke-linecap="round"/>' +
      '<g transform="rotate(40 66 66)">' +
      '<rect x="61" y="36" width="11" height="34" rx="2" fill="#FFD34D"/>' +
      '<path d="M61 70h11l-5.5 10z" fill="#F6E7C8"/>' +
      '<path d="M64.4 76.5h4.2l-2.1 3.5z" fill="#152447"/>' +
      '<rect x="61" y="33" width="11" height="5" rx="1.5" fill="#F28B82"/></g>' + BADGE,
    // jjam-fold 의 favicon.svg 와 같은 한 모서리를 접어 내린 색종이(2026-12-12). 배지 자리를 비우려고 왼쪽 아래에 둔다.
    fold:
      '<rect width="100" height="100" rx="24" fill="#3F8F3A"/>' +
      '<path d="M16 36 H64 V84 H16 Z" fill="#FFFFFF"/>' +
      '<path d="M16 36 L64 84 L16 84 Z" fill="#FFD34D"/>' +
      '<path d="M16 36 L64 84" stroke="#1F4D1C" stroke-width="3" stroke-dasharray="5 4" stroke-linecap="round"/>' + BADGE,
    // jjam-history 의 favicon.svg 와 같은 기와집(2026-12-12). 배지 자리를 비우려고 왼쪽 아래에 둔다.
    history:
      '<rect width="100" height="100" rx="24" fill="#0F5C63"/>' +
      '<path d="M8 52 Q20 50 28 40 L40 30 H50 L62 40 Q70 50 82 52 Q70 56 45 56 Q20 56 8 52 Z" fill="#FFFFFF"/>' +
      '<rect x="18" y="56" width="54" height="6" fill="#F3B51B"/>' +
      '<rect x="18" y="62" width="54" height="3" fill="#D9462B"/>' +
      '<rect x="22" y="65" width="6" height="21" fill="#FFFFFF"/>' +
      '<rect x="62" y="65" width="6" height="21" fill="#FFFFFF"/>' +
      '<rect x="34" y="68" width="22" height="18" rx="2" fill="#FFFFFF" opacity=".55"/>' +
      '<rect x="14" y="86" width="62" height="5" rx="2" fill="#FFFFFF"/>' + BADGE,
    // jjam-memory 의 favicon.svg 와 같은 귀와 소리 물결(2026-12-13). 배지 자리를 비우려고 왼쪽 아래에 둔다.
    memory:
      '<rect width="100" height="100" rx="24" fill="#B5179E"/>' +
      '<path d="M30 50c0-12 8.5-20 19-20s19 8 19 19c0 8-4.5 12-8.5 15.5S54 71 54 76c0 6-5 10-10.5 10S34 82 33 77" ' +
      'fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M41 51c0-5 3.5-8.5 8-8.5s8 3.5 8 8c0 4-3 6-6 8" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M19 44c-3 6-3 13 0 19M10 38c-5 10-5 21 0 31" fill="none" stroke="#FFD34D" stroke-width="5" stroke-linecap="round"/>' + BADGE,
    // jjam-writing 의 favicon.svg 와 같은 종이와 연필(2026-12-23). 배지 자리를 비우려고 왼쪽 아래에 둔다.
    writing:
      '<rect width="100" height="100" rx="24" fill="#9A6A00"/>' +
      '<rect x="14" y="34" width="50" height="52" rx="7" fill="#FFFFFF"/>' +
      '<path d="M23 48 H55 M23 60 H55" stroke="#6F4B00" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M23 72 H43" stroke="#6F4B00" stroke-width="5" stroke-linecap="round" opacity="0.3"/>' +
      '<path d="M50 84 L54 70 L78 46 L88 56 L64 80 Z" fill="#FFD34D" stroke="#3B2A05" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M50 84 L54 70 L64 80 Z" fill="#3B2A05"/>' + BADGE,
    // jjam-game3d 의 favicon.svg 와 같은 그림(2026-12-24) — 게임 로고에 3D 글자 판. 판이 배지보다 뒤에 그려진다.
    game3d:
      '<rect width="100" height="100" rx="24" fill="#FFB703"/>' +
      '<circle cx="37" cy="46" r="27" fill="#152447"/>' +
      '<path d="M30 33 L30 59 L52.5 46 Z" fill="#FFB703"/>' + BADGE +
      '<rect x="34" y="55" width="59" height="37" rx="13" fill="#FFFFFF" stroke="#FFB703" stroke-width="4"/>' +
      '<g transform="translate(44.3 62.2) scale(0.8)" fill="none" stroke="#E4572E" stroke-width="8.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M1 2 H17 L9 11.5 C15 11 19 14.5 19 19.5 C19 25 14.5 28 9.5 28 C5.5 28 2.5 26.5 0.5 23.5"/>' +
      '<path d="M28 2 V28 H34 C42.5 28 47 22.5 47 15 C47 7.5 42.5 2 34 2 Z"/></g>',
    // jjam-quiz3d 의 favicon.svg 와 같은 그림(2026-12-25) — 퀴즈 로고에 3D 글자 판.
    quiz3d:
      '<rect width="100" height="100" rx="24" fill="#12A57C"/>' +
      '<circle cx="37" cy="46" r="27" fill="#FFFFFF"/>' +
      '<path d="M26.4 34.4 A7.6 7.6 0 1 1 34 42 L34 44" fill="none" stroke="#12A57C" stroke-width="5.8" stroke-linecap="round"/>' +
      '<circle cx="34" cy="52" r="3.5" fill="#12A57C"/>' +
      BADGE +
      '<rect x="34" y="55" width="59" height="37" rx="13" fill="#FFFFFF" stroke="#12A57C" stroke-width="4"/>' +
      '<g transform="translate(44.3 62.2) scale(0.8)" fill="none" stroke="#E4572E" stroke-width="8.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 2 H17 L9 11.5 C15 11 19 14.5 19 19.5 C19 25 14.5 28 9.5 28 C5.5 28 2.5 26.5 0.5 23.5"/><path d="M28 2 V28 H34 C42.5 28 47 22.5 47 15 C47 7.5 42.5 2 34 2 Z"/></g>',
    // 모아보기(짬짬이 교실) 로고 — home/favicon.svg 와 같은 그림. 흰 타일이라 네이비 헤더 위에서 구분된다.
    home:
      '<rect width="100" height="100" rx="24" fill="#FFFFFF"/>' +
      '<circle cx="50" cy="52" r="28" fill="none" stroke="#152447" stroke-width="9"/>' +
      '<path d="M50 35 V53 L62 61" fill="none" stroke="#FFB703" stroke-width="9" ' +
      'stroke-linecap="round" stroke-linejoin="round"/>'
  };

  var CSS = [
    /* host 는 헤더 버튼 줄의 flex 자식 하나다. 안쪽 배치는 스스로 책임진다. */
    /* 간격은 2026-12-07 받아쓰기를 더하며 좁혔다(단추 사이 4→2px, 좌우 여백 6→4px, 구분선 여백 3→1px).
       영상 헤더는 막대 폭이 1200px 로 고정이라 화면이 넓어도 남는 자리가 없다 — 아이콘이 하나 늘자
       '전체 보기'가 막대 밖으로 45px 삐져나왔다. 좁힌 뒤 영상의 여유는 저장함 숫자가 한 자리일 때 19px,
       두 자리 10px, 세 자리 2px 다. 사이트를 또 더하면 영상부터 재 본다.
       2026-12-12 종이접기를 더하자 영상은 이름까지 두면 59~73px 넘쳐, 영상 쪽(video/style.css)에서
       어느 폭에서나 아이콘만 두게 했다. 다른 사이트는 1281px 에서 이름까지 들어간다(머리띠 폭이 화면 폭이다). */
    '.jjam-switch{position:relative;display:flex;align-items:center;gap:2px;flex:none}',
    '.jjam-switch[hidden]{display:none}',
    '.jjam-switch-sep{width:1px;height:30px;background:rgba(255,255,255,.28);margin:0 1px;flex:none}',
    '.jjam-switch-btn{display:inline-flex;flex-direction:column;align-items:center;gap:4px;',
    'padding:6px 4px 5px;border-radius:12px;background:transparent;border:1px solid transparent;',
    'text-decoration:none;cursor:pointer;font:inherit;transition:background .12s,transform .1s}',
    '.jjam-switch-btn svg{width:34px;height:34px;display:block;flex:none}',
    '.jjam-switch-btn span{font-size:11px;font-weight:700;line-height:1;white-space:nowrap;color:#fff}',
    '.jjam-switch-btn:hover{background:rgba(255,255,255,.14)}',
    '.jjam-switch-btn:active{transform:translateY(1px)}',
    '.jjam-switch-btn:focus-visible{outline:3px solid #FFD34D;outline-offset:2px}',
    /* 오프라인 — 다른 사이트는 저장소가 따로라 캐시가 없다. 눌러도 못 간다. */
    '.jjam-switch.is-offline .jjam-switch-btn{opacity:.45}',
    '.jjam-switch.is-offline .jjam-switch-btn:hover{background:transparent}',
    '.jjam-switch-note{position:absolute;top:100%;right:0;margin-top:6px;z-index:30;',
    'background:#1C2333;color:#fff;font-size:13px;font-weight:600;line-height:1.4;',
    'padding:8px 13px;border-radius:9px;white-space:nowrap;box-shadow:0 6px 16px rgba(8,14,32,.32)}',
    '.jjam-switch-note[hidden]{display:none}',
    '@media (prefers-reduced-motion:reduce){.jjam-switch-btn{transition:none}}',
    /* 좁은 화면(태블릿·휴대폰) — 자매 사이트 아이콘은 접고 '전체 보기' 하나만 남긴다.
       예전에는 이름만 숨기고 아이콘 줄을 남겼는데(720 → 820px), 그 줄이 헤더를 밀어
       영상(768~1024px)·1분사회(390px)의 제목과 버튼 글자가 세로로 눌려 있었다.
       모아보기에서 한 번 더 누르면 어디든 갈 수 있으니 여기서는 한 칸으로 줄인다(2026-10-01).
       2026-12-13 아이콘이 열둘이 되자 1101~1140px 에서 게임 부제가 두 줄로 눌리고 열려라 사진이 가로로 넘쳐 1100 → 1140 으로 올렸다.
       2026-12-23 글쓰기를 더해 아이콘이 열셋이 되자 1141px 에서 게임 부제가 두 줄로 눌려 1140 → 1160 으로 올렸다.
       2026-12-24 게임(3D)를 더해 아이콘이 열넷이 되자 1200px 에서 게임 부제가 두 줄, 영상이 가로로 넘쳐 1160 → 1239 로 올렸다. */
    '@media (max-width:1239px){.jjam-switch-btn:not(.is-home),.jjam-switch-sep{display:none}}',
    /* 중간 폭 — 아이콘은 두고 이름만 숨긴다(영상 960~1280px 에서 이름까지 두면 헤더가 눌렸다).
       '전체 보기'는 어느 폭에서나 이름을 단다 — 그림만으로는 무엇인지 모른다.
       2026-12-13 기억력을 더해 아이콘이 열둘이 되자, 이름까지 두면 1281px 에서 게임 부제가, 1599px 까지
       이야기·그리기 부제가(헤더 폭이 묶여 있다) 두 줄로 눌려 1280 → 1599 로 올렸다. 마우스를 올리면 이름 풍선이 뜬다.
       2026-12-25 퀴즈(3D)를 더해 아이콘이 열다섯이 되자 1600~1707px 에서 종이접기·글쓰기가 눌리거나 넘쳐 1599 → 1879 로 올리고,
       1240·1281px 에서 게임 부제가 두 줄로 눌려 이 폭에서는 아이콘을 34 → 32px 로 줄였다.
       스크롤 막대(17px)가 자리를 차지하는 컴퓨터에서는 1300px 까지도 눌려, 그 폭에서는 좌우 여백도 6 → 3px 로 줄인다. */
    '@media (max-width:1879px){.jjam-switch-btn:not(.is-home) span{display:none}',
    '.jjam-switch-btn:not(.is-home){padding:6px}.jjam-switch-btn:not(.is-home) svg{width:32px;height:32px}}',
    '@media (max-width:1319px){.jjam-switch-btn:not(.is-home){padding:6px 3px}}'
  ].join('');

  function injectStyle() {
    if (document.getElementById('jjam-switch-css')) return;
    var el = document.createElement('style');
    el.id = 'jjam-switch-css';
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  function iconSvg(key) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + ART[key] + '</svg>';
  }

  function render(host) {
    var current = host.getAttribute('data-site');
    var html = '<span class="jjam-switch-sep" aria-hidden="true"></span>';

    SITES.forEach(function (s) {
      if (s.key === current) return;
      html += '<a class="jjam-switch-btn" href="' + s.url + '" aria-label="' + s.go + '">' +
              iconSvg(s.key) + '<span>' + s.label + '</span></a>';
    });

    html += '<span class="jjam-switch-sep" aria-hidden="true"></span>' +
            '<a class="jjam-switch-btn is-home" href="' + HOME.url + '" aria-label="' + HOME.go + '">' +
            iconSvg(HOME.key) + '<span>' + HOME.label + '</span></a>';

    html += '<p class="jjam-switch-note" role="status" hidden></p>';
    host.innerHTML = html;

    host.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('.jjam-switch-btn') : null;
      if (!a || navigator.onLine !== false) return;
      // 오프라인이면 넘어가 봐야 빈 화면이다. 지금 쓰던 화면을 지키고 이유를 알린다.
      e.preventDefault();
      showNote(host, '인터넷에 연결되면 갈 수 있어요.');
    });
  }

  var noteTimer = null;
  function showNote(host, text) {
    var note = host.querySelector('.jjam-switch-note');
    if (!note) return;
    note.textContent = text;
    note.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { note.hidden = true; }, 3000);
  }

  function syncOnline() {
    var off = navigator.onLine === false;
    [].forEach.call(document.querySelectorAll('.jjam-switch'), function (host) {
      host.classList.toggle('is-offline', off);
      if (!off) {
        var note = host.querySelector('.jjam-switch-note');
        if (note) note.hidden = true;
      }
    });
  }

  function init() {
    var hosts = document.querySelectorAll('.jjam-switch[data-site]');
    if (!hosts.length) return;
    injectStyle();
    [].forEach.call(hosts, render);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
