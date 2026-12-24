// 교과 퀴즈(game.json 의 course: true)의 index.html 과 style.css 를 만든다. 두 파일은 손으로 고치지 않는다.
//   node scripts/gen-course.mjs           만든다
//   node scripts/gen-course.mjs --check   어긋났는지만 본다 (npm test)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GAMES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'games');
const check = process.argv.includes('--check');
const GRADES = ['1-2', '3', '4', '5', '6'];

const page = (g) => `<!DOCTYPE html>
<html lang="ko">
<head>
  <!-- scripts/gen-course.mjs 가 만든 파일입니다. 손으로 고치지 마세요. -->
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
  <title>${g.name}</title>
  <link rel="stylesheet" href="../../shared/style.css?v=7">
  <link rel="stylesheet" href="../../shared/course-quiz.css?v=2">
</head>
<body class="cq" data-seconds="${g.seconds}">
  <section class="screen screen-intro active" id="introScreen">
    <header class="game-header">
      <button class="icon-btn" id="backBtn" aria-label="뒤로가기">←</button>
      <h1 class="game-title">${g.icon} ${g.name}</h1>
      <button class="sound-toggle" id="soundToggleIntro" aria-label="사운드 토글">🔊</button>
    </header>
    <div class="intro-body">
      <p class="intro-text">${g.how}</p>
      <p class="intro-subtext">한 문제에 ${g.seconds}초 · 10문제 · 틀리면 1점을 잃고 그 문제는 쉬어요</p>
      <div class="select-label">인원 선택</div>
      <div class="player-select-row">
        <button class="player-btn active" data-count="2">2명</button>
        <button class="player-btn" data-count="3">3명</button>
        <button class="player-btn" data-count="4">4명</button>
      </div>
    </div>
    <button class="btn btn-primary btn-play" id="playBtn">PLAY</button>
  </section>

  <section class="screen screen-countdown" id="countdownScreen">
    <div class="countdown-number" id="countdownNumber">3</div>
  </section>

  <section class="screen screen-game" id="gameScreen">
    <div class="cq-panel" aria-live="polite">
      <div class="cq-time" id="timeBar"></div>
      <div class="question-counter" id="questionCounter"></div>
      <div class="cq-body">
        <div id="problemFig"></div>
        <div class="cq-text">
          <div class="cq-q" id="problemExpr"></div>
          <div class="cq-why" id="problemWhy"></div>
          <button class="cq-next" id="nextBtn" hidden>다음 문제 ▶</button>
        </div>
      </div>
    </div>
    <div class="zones-wrap" id="zonesWrap"></div>
    <button class="icon-btn close-btn" id="closeBtn" aria-label="홈으로">✕</button>
  </section>

  <section class="screen screen-result" id="resultScreen">
    <h2 class="result-title" id="resultTitle"></h2>
    <div class="result-winner" id="resultWinner"></div>
    <div class="total-row" id="totalRow"></div>
    <div class="result-table-wrap">
      <table class="result-table"><thead id="resultTableHead"></thead><tbody id="resultTableBody"></tbody></table>
    </div>
    <div class="result-actions">
      <button class="btn btn-primary" id="retryBtn">다시하기</button>
      <button class="btn btn-secondary" id="homeBtn">홈으로</button>
    </div>
  </section>

  <script src="../../shared/engine.js?v=13"></script>
  <script src="../../shared/course-kit.js?v=1"></script>
  <script src="../../shared/course-quiz.js?v=2"></script>
  <script src="game.js"></script>
  <script src="view3d.js"></script>
</body>
</html>
`;
const css = '/* 교과 퀴즈는 모양을 shared/course-quiz.css 한 벌로 함께 씁니다. (scripts/gen-course.mjs 가 만든 파일) */\n';

let bad = 0, n = 0;
for (const f of JSON.parse(fs.readFileSync(path.join(GAMES, 'registry.json'), 'utf8'))) {
  const g = JSON.parse(fs.readFileSync(path.join(GAMES, f, 'game.json'), 'utf8'));
  if (!g.course) continue;
  n++;
  if (!Array.isArray(g.grade) || !g.grade.length || g.grade.some((x) => !GRADES.includes(x)) || !(g.seconds >= 10) || !g.how) {
    console.error(`✗ ${f}/game.json — grade(${GRADES.join('·')} 가운데)·seconds·how 를 확인하세요`); bad++; continue;
  }
  for (const [name, want] of [['index.html', page(g)], ['style.css', css]]) {
    const p = path.join(GAMES, f, name);
    if (fs.existsSync(p) && fs.readFileSync(p, 'utf8') === want) continue;
    if (check) { console.error(`✗ ${f}/${name} 가 낡았습니다 — npm run gen`); bad++; } else { fs.writeFileSync(p, want); console.log(`  ↻ ${f}/${name}`); }
  }
}
if (bad) process.exit(1);
console.log(`✅ 교과 퀴즈 ${n}종 화면 파일 ${check ? '확인' : '생성'}`);
