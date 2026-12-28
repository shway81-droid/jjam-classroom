// 사이트별 1분 사용법 영상에 쓸 **진짜 화면**을 찍는다 → intro/public/guides/<사이트>/*.png
//
//   cd intro && node scripts/capture-guides.mjs            (여덟 곳 모두)
//   cd intro && node scripts/capture-guides.mjs game draw  (몇 곳만)
//
// 전체 소개 영상의 capture.mjs 와 같은 원칙이다.
//  · 그리지 않는다 — 저장소를 띄워 선생님이 누르는 순서 그대로 눌러 들어가며 찍는다.
//  · 누를 단추의 **자리와 이름도 찍을 때 잰다**(guides.json). 영상은 그 자리에 동그라미를
//    띄우고, 자막의 [단추 이름]도 거기서 가져온다. 사이트가 바뀌면 다시 찍기만 하면 된다.
//  · 누를 곳을 못 찾거나 자바스크립트 오류가 나면 **조용히 넘어가지 않고 멈춘다.**
//
// 찍는 순서(어느 화면에서 무엇을 누르는지)는 아래 FLOWS 에 사이트마다 적는다.
// 영상 쪽 자막은 src/guide/guides.ts 에 있고, 둘은 화면 이름(home, intro …)으로 이어진다.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  throw new Error('playwright 를 찾지 못했습니다. intro/ 에서 `npm install` 을 먼저 하세요.');
}

const PUB = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const OUT = join(PUB, 'guides');
const W = 1920;
const H = 1080;
// 1280×720 기준으로 짜여 1920 창에서 아래가 비는 사이트 — 그 크기 창을 3배 해상도로 찍는다(그림은 다른 사이트와 같은 3840×2160).
// 누를 곳의 자리는 창에 대한 비율로 남으므로 영상 쪽은 바꿀 것이 없다.
const VIEW = { memory: { width: 1280, height: 720, scale: 3 }, writing: { width: 1280, height: 720, scale: 3 } };

// ── 도우미 ─────────────────────────────────────────────────────────────

/** 사이트 하나를 찍는 동안 쓰는 도구 묶음 */
function kit(ctx, base, key, record, problems) {
  const dir = join(OUT, key);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });

  const g = {
    /** 새 탭으로 연다. 자바스크립트 오류는 모아 두었다가 끝에 멈춘다. */
    async open(url, { wait = 1200 } = {}) {
      const page = await ctx.newPage();
      page.on('pageerror', (e) => problems.push(`${key} ${url}: 자바스크립트 오류 ${e}`));
      page.on('dialog', (d) => d.dismiss().catch(() => {}));
      await page.goto(base + url, { waitUntil: 'networkidle', timeout: 45000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(wait);
      return page;
    },

    /** 보여야 할 것이 없으면 멈춘다 — 빈 화면이 영상에 박히는 것보다 낫다 */
    async must(page, selector, what, timeout = 10000) {
      const el = page.locator(selector).first();
      try {
        await el.waitFor({ state: 'visible', timeout });
      } catch {
        throw new Error(`[${key}] ${what}: '${selector}' 를 찾지 못했습니다 — 사이트가 바뀌었으면 scripts/capture-guides.mjs 를 고쳐야 합니다.`);
      }
      return el;
    },

    /**
     * 한 장 찍는다.
     *  target — 이 화면에서 **누를 곳**. 자리(화면 비율)와 글자를 재어 남긴다.
     *  click  — true 면 찍은 뒤 실제로 누른다(다음 화면으로 넘어간다).
     *  mark   — 누르지는 않고 테두리만 칠할 곳(꿀팁 장면용).
     */
    async shot(page, name, { target, click = false, mark, wait = 900 } = {}) {
      const entry = { file: `${name}.png` };
      const { width: W, height: H } = page.viewportSize(); // 사이트마다 창 크기가 다를 수 있다(VIEW)
      const measure = async (sel, what) => {
        const el = await g.must(page, sel, what);
        await el.scrollIntoViewIfNeeded().catch(() => {});
        const b = await el.boundingBox();
        if (!b) throw new Error(`[${key}] ${what}: '${sel}' 의 자리를 재지 못했습니다.`);
        const text = (await el.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
        // 창 밖으로 넘친 부분은 잘라 낸다(학생 뽑기 판처럼 화면보다 긴 것) — 영상 테두리가 화면 밖으로 나가지 않게
        const x0 = Math.max(0, b.x), y0 = Math.max(0, b.y);
        const x1 = Math.min(W, b.x + b.width), y1 = Math.min(H, b.y + b.height);
        if (x1 <= x0 || y1 <= y0) throw new Error(`[${key}] ${what}: '${sel}' 이 화면 밖에 있습니다.`);
        return { x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H, text };
      };
      if (target) entry.target = await measure(target, `${name} 의 누를 곳`);
      if (mark) entry.mark = await measure(mark, `${name} 의 표시할 곳`);
      await page.mouse.move(W - 4, H - 4); // 마우스가 단추 위에 있으면 hover 색이 찍힌다
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(dir, entry.file) });
      record.push({ name, ...entry });
      console.log(`  · ${key}/${entry.file}${entry.target ? `  → [${entry.target.text}]` : ''}${entry.mark ? `  ◇ [${entry.mark.text}]` : ''}`);
      if (click && target) {
        await page.locator(target).first().click();
        await page.waitForTimeout(wait);
      }
      return entry;
    },
  };
  return g;
}

// ── 사이트별 순서 ──────────────────────────────────────────────────────
// 화면 이름을 바꾸면 src/guide/guides.ts 도 같이 바꾼다.

const FLOWS = {
  // 짬짬이 게임: 고르기 → PLAY → 겨루기 → 결과 / 꿀팁: 룰렛 · 학생 뽑기
  async game(g) {
    const p = await g.open('game/');
    await g.must(p, 'a.game-card', '게임 카드');
    await g.shot(p, 'home', { target: 'a.game-card[data-name="풍선 터트리기"]', click: true, wait: 1500 });
    await g.must(p, '#introScreen.active', '게임 첫 화면');
    await g.shot(p, 'intro', { target: '#playBtn', click: true, wait: 400 });
    await g.must(p, '#gameScreen.active', '게임 화면', 8000);
    // 풍선이 화면에 여럿 떠오를 때까지 둔다(터뜨리면 텅 빈 화면이 찍힌다). 점수는 둘째 장면에서 오른다.
    await p.waitForTimeout(3500);
    await g.shot(p, 'play');
    // 남은 시간 동안 양쪽 풍선을 터뜨린다 — 0:0 무승부가 결과로 찍히지 않게(왼쪽을 조금 더)
    for (let i = 0; i < 60; i++) {
      if (await p.locator('#resultScreen.active').count()) break;
      const zone = i % 3 === 2 ? 1 : 0;
      await p.locator(`.player-zone:nth-child(${zone + 1}) .balloon:not(.popping):not(.missing)`).first().click({ timeout: 600, force: true }).catch(() => {});
      await p.waitForTimeout(250);
    }
    await g.must(p, '#resultScreen.active', '결과 화면', 45000);
    await p.waitForTimeout(1200);
    await g.shot(p, 'result', { target: '#retryBtn' });
    await p.close();

    const h = await g.open('game/');
    await g.must(h, 'a.game-card', '게임 카드');
    // 여는 단추를 먼저 보여 준다 — 다 돈 뒤의 [시작!]만 보여 주면 설명(룰렛)과 화면이 어긋난다
    await g.shot(h, 'roulette', { target: '#rouletteCta', click: true });
    await g.must(h, '#rouletteWindow.landed', '룰렛 멈춤', 8000);
    await h.waitForTimeout(700);
    await g.shot(h, 'picked', { target: '#rouletteStart' });
    await (await g.must(h, '#rouletteClose', '룰렛 닫기')).click();
    await h.waitForTimeout(500);
    // 학생 뽑기: 오른쪽에 붙어 있는 판
    const confirm = h.locator('#totalConfirm');
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    await h.waitForTimeout(300);
    await (await g.must(h, '#drawBtn', '학생 [뽑기!] 단추')).click();
    await h.waitForTimeout(1800);
    await g.shot(h, 'student', { mark: '#studentPanel' });
    await h.close();
  },

  // 짬짬이 게임(3D): 고르기 → PLAY → 빙판 위 겨루기 → 결과 / 꿀팁: 다른 게임도 입체 · 룰렛 · 학생 뽑기
  // 게임 편이 풍선이라 여기서는 펭귄 빙판길을 쓴다. 3D 가 안 열리면 2D 로 돌아가는 사이트라, 2D 가 찍히지 않게 먼저 확인한다.
  async game3d(g) {
    const p = await g.open('game3d/', { wait: 2000 });
    await g.must(p, 'a.game-card', '게임 카드');
    await g.shot(p, 'home', { target: 'a.game-card[data-name="펭귄 빙판길"]', click: true, wait: 2500 });
    await g.must(p, '#introScreen.active', '게임 첫 화면');
    if (!(await p.evaluate(() => document.body.classList.contains('ice3d')))) throw new Error('[game3d] 펭귄 빙판길이 3D 로 열리지 않았습니다(WebGL 확인).');
    await g.shot(p, 'intro', { target: '#playBtn', click: true, wait: 400 });
    await g.must(p, '#gameScreen.active', '게임 화면', 8000);
    // 물고기까지 가장 짧은 길을 찾아 한 번 민다(0 = 왼쪽, 1 = 오른쪽)
    await p.evaluate(() => {
      /* global iceCurLevelDef, iceSlideTo, icePhase, iceMoving, icePenguinPos, iceRoundIdx */
      const path = ({ row, col }) => {
        const goal = iceCurLevelDef.fish, q = [[row, col, []]], seen = new Set([`${row},${col}`]);
        while (q.length) {
          const [r, c, way] = q.shift();
          if (r === goal.row && c === goal.col) return way;
          for (const [name, dr, dc] of [['up', -1, 0], ['down', 1, 0], ['left', 0, -1], ['right', 0, 1]]) {
            const d = iceSlideTo(r, c, dr, dc), k = `${d.row},${d.col}`;
            if (!seen.has(k)) { seen.add(k); q.push([d.row, d.col, [...way, name]]); }
          }
        }
        return [];
      };
      window.guidePush = (i) => {
        if (icePhase !== 'active' || iceMoving[i]) return;
        const [next] = path(icePenguinPos[i]);
        if (next) document.getElementById(`ice-${next}-${i}`).click();
      };
    });
    // 둘째 판은 오른쪽이 이긴다. 셋째 판(바위가 많다)에서 둘 다 한 번씩 민 뒤에 겨루는 화면을 찍는다.
    let shot = false;
    for (let i = 0; i < 160; i++) {
      if (await p.locator('#resultScreen.active').count()) break;
      const [round, active] = await p.evaluate(() => [iceRoundIdx, icePhase === 'active']);
      if (active && round === 2 && !shot) {
        await p.waitForTimeout(600);
        await p.evaluate(() => { window.guidePush(0); window.guidePush(1); });
        await p.waitForTimeout(900);
        await g.shot(p, 'play');
        shot = true;
      }
      await p.evaluate((n) => window.guidePush(n), round === 1 ? 1 : 0);
      await p.waitForTimeout(500);
    }
    if (!shot) throw new Error('[game3d] 셋째 판을 찍지 못했습니다.');
    await g.must(p, '#resultScreen.active', '결과 화면', 45000);
    await p.waitForTimeout(1500);
    await g.shot(p, 'result', { target: '#retryBtn' });
    await p.close();

    // 다른 게임도 입체 — 뭉치 터트리기(네 명 판이 색이 많아 잘 보인다)
    const o = await g.open('game3d/games/block-pop/', { wait: 2000 });
    if (!(await o.evaluate(() => document.body.classList.contains('k3d')))) throw new Error('[game3d] 뭉치 터트리기가 3D 로 열리지 않았습니다(WebGL 확인).');
    await (await g.must(o, '.player-btn[data-count="4"]', '[4명] 단추')).click();
    await (await g.must(o, '#playBtn', '[PLAY] 단추')).click();
    await g.must(o, '#gameScreen.active', '뭉치 터트리기 게임 화면', 8000);
    await o.waitForTimeout(2500);
    await g.shot(o, 'other');
    await o.close();

    const h = await g.open('game3d/', { wait: 2000 });
    // 여는 단추를 먼저 보여 준다 — 다 돈 뒤의 [시작!]만 보여 주면 설명(룰렛)과 화면이 어긋난다
    await g.shot(h, 'roulette', { target: '#rouletteCta', click: true });
    await g.must(h, '#rouletteWindow.landed', '룰렛 멈춤', 8000);
    await h.waitForTimeout(700);
    await g.shot(h, 'picked', { target: '#rouletteStart' });
    await (await g.must(h, '#rouletteClose', '룰렛 닫기')).click();
    await h.waitForTimeout(500);
    const confirm = h.locator('#totalConfirm');
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    await h.waitForTimeout(300);
    await (await g.must(h, '#drawBtn', '학생 [뽑기!] 단추')).click();
    await h.waitForTimeout(1800);
    await g.shot(h, 'student', { mark: '#studentPanel' });
    await h.close();
  },

  // 짬짬이 퀴즈(3D): 고르기 → PLAY → 전개도 문제 → 접히는 정답 → 결과 / 꿀팁: 저울 퀴즈 · 룰렛
  // 3D 가 안 열리면 2D 로 돌아가는 사이트라, 2D 가 찍히지 않게 먼저 확인한다.
  async quiz3d(g) {
    const p = await g.open('quiz3d/', { wait: 2000 });
    await g.must(p, 'a.game-card', '퀴즈 카드');
    await g.shot(p, 'home', { target: 'a.game-card[data-name="각기둥과 원기둥의 전개도"]', click: true, wait: 2500 });
    await g.must(p, '#introScreen.active', '퀴즈 첫 화면');
    if (!(await p.evaluate(() => document.body.classList.contains('k3d')))) throw new Error('[quiz3d] 전개도 퀴즈가 3D 로 열리지 않았습니다(WebGL 확인).');
    await g.shot(p, 'intro', { target: '#playBtn', click: true, wait: 400 });
    await g.must(p, '#gameScreen.active', '퀴즈 화면', 8000);
    // '접으면 어떤 도형' 문제가 나오면 찍고 P1 이 맞힌다(옆면 수로 답을 안다). 다른 문제는 P1·P2 가 번갈아 아무거나 누른다.
    let shot = false;
    for (let i = 0; i < 60; i++) {
      if (await p.locator('#resultScreen.active').count()) break;
      await p.waitForFunction(() => { const b = document.querySelector('.answer-btn'); return document.querySelector('#resultScreen.active') || (b && !b.disabled && b.textContent !== '?' && !document.querySelector('.state-correct, .state-reveal')); }, null, { timeout: 40000 });
      if (await p.locator('#resultScreen.active').count()) break;
      const fold = (await p.locator('#problemExpr').innerText()).includes('접으면');
      if (fold && !shot) { await p.waitForTimeout(2200); await g.shot(p, 'play'); }
      await p.evaluate(([isFold, k]) => {
        const zones = document.querySelectorAll('#zonesWrap > *');
        const hit = (b) => { for (const t of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1 })); b.click(); };
        const n = document.querySelectorAll('#problemFig .side').length;
        const name = { 3: '삼각기둥', 4: '사각기둥', 5: '오각기둥', 6: '육각기둥' }[n];
        const btns = [...zones[k % 2].querySelectorAll('.answer-btn')];
        if (isFold && name) hit([...zones[0].querySelectorAll('.answer-btn')].find((b) => b.textContent.trim() === name));
        else { hit(btns[k % 4]); const other = [...zones[(k + 1) % 2].querySelectorAll('.answer-btn')]; setTimeout(() => hit(other[(k + 1) % 4]), 500); }
      }, [fold, i]);
      if (fold && !shot) {
        await g.must(p, '#nextBtn', '정답 까닭', 8000);
        if (!(await p.locator('.answer-btn.state-correct').count())) throw new Error('[quiz3d] 전개도 문제를 맞히지 못했습니다 — 답 고르는 방법을 고쳐야 합니다.');
        await p.waitForTimeout(1500);
        await g.shot(p, 'reveal');
        shot = true;
      }
      await (await g.must(p, '#nextBtn', '[다음 문제] 단추', 8000)).click({ timeout: 3000 }).catch(() => {});
      await p.waitForTimeout(700);
    }
    if (!shot) throw new Error('[quiz3d] 전개도를 접는 문제가 나오지 않았습니다.');
    await g.must(p, '#resultScreen.active', '결과 화면', 45000);
    await p.waitForTimeout(1500);
    await g.shot(p, 'result', { target: '#retryBtn' });
    await p.close();

    // 저울이 답을 보여 주는 퀴즈 — 맞나 틀리나. 둘 다 고른 뒤 저울이 기운 모습을 찍는다
    const o = await g.open('quiz3d/games/compare-tf/', { wait: 3000 });
    await (await g.must(o, '#playBtn', '[PLAY] 단추')).click();
    await g.must(o, '#gameScreen.active', '맞나 틀리나 화면', 20000);
    if (!(await o.evaluate(() => window.pickState.is3D))) throw new Error('[quiz3d] 맞나 틀리나가 3D 로 열리지 않았습니다(WebGL 확인).');
    await o.waitForTimeout(700);
    // 4K 로 느리게 그리는 컴퓨터에서도 다 기운 모습이 찍히게, 움직임을 끝까지 돌리고 다음 문제로 넘어가는 시계를 멈춘다
    await o.evaluate(() => {
      window.pickState.people.forEach((r) => r.btns[window.pickState.question.a].click());
      for (let i = setTimeout(() => {}); i > 0; i--) clearTimeout(i);
      for (let i = 0; i < 180; i++) window.game3Dslots[0].step(1 / 60);
    });
    await o.waitForTimeout(1500);
    await g.shot(o, 'other');
    await o.close();

    const h = await g.open('quiz3d/', { wait: 2000 });
    await g.shot(h, 'roulette', { target: '#rouletteCta', click: true });
    await g.must(h, '#rouletteWindow.landed', '룰렛 멈춤', 8000);
    await h.waitForTimeout(700);
    await g.shot(h, 'picked', { target: '#rouletteStart' });
    await h.close();
  },

  // 짬짬이 퀴즈: 고르기 → 혼자(로봇)·PLAY → 문제 풀기 → 결과 / 꿀팁: 종류 탭 · 초성 검색
  async quiz(g) {
    const p = await g.open('quiz/');
    await g.must(p, 'a.game-card', '퀴즈 카드');
    await g.shot(p, 'home', { target: 'a.game-card[data-name="국기 맞히기"]', click: true, wait: 1500 });
    await g.must(p, '#introScreen.active', '퀴즈 첫 화면');
    await g.shot(p, 'intro', { target: '.player-btn[data-bot="1"]', click: true, wait: 600 });
    await g.shot(p, 'bot', { target: '#playBtn', click: true, wait: 400 });
    await g.must(p, '#gameScreen.active', '퀴즈 화면', 8000);
    await p.waitForTimeout(1600);
    await g.shot(p, 'play');
    // 끝까지: 왼쪽 칸의 보기를 차례로 누른다
    for (let i = 0; i < 80; i++) {
      if (await p.locator('#resultScreen.active').count()) break;
      await p.locator('.zone[data-player="0"] .answer-btn:not([disabled])').first().click({ timeout: 800 }).catch(() => {});
      await p.waitForTimeout(900);
    }
    await g.must(p, '#resultScreen.active', '결과 화면', 60000);
    await p.waitForTimeout(1200);
    await g.shot(p, 'result', { target: '#retryBtn' });
    await p.close();

    const h = await g.open('quiz/');
    await g.must(h, 'a.game-card', '퀴즈 카드');
    const tab = h.locator('#catFilter .cat-btn').nth(4);
    await tab.click();
    await h.waitForTimeout(600);
    await g.shot(h, 'tabs', { mark: '#catFilter' });
    await h.locator('#catFilter .cat-btn').first().click();
    await h.fill('#searchInput', 'ㄱㄱ');
    await h.waitForTimeout(700);
    await g.shot(h, 'search', { mark: '#searchInput' });
    await h.close();
  },

  // 짬짬이 낱말: 말놀이 고르기 → 조건·시작 → 문제 → 힌트 → 정답 / 꿀팁: 실시간 정답 창
  // (수업 타이머 꿀팁은 2026-12-02 사이트에서 타이머를 지우면서 바꿨다)
  async word(g) {
    const p = await g.open('word/');
    await g.must(p, '.type-card', '말놀이 카드');
    await g.shot(p, 'home', { target: '#type-grid-quiz > :nth-child(1)', click: true });
    await g.must(p, '#btn-start', '[시작] 단추');
    await p.locator('#opt-level .option-btn', { hasText: '쉬움' }).first().click();
    const animal = p.locator('#opt-topic .option-btn', { hasText: '동물' }).first();
    if (await animal.count()) await animal.click();
    await p.waitForTimeout(400);
    await g.shot(p, 'setup', { target: '#btn-start', click: true, wait: 1000 });
    await g.must(p, '#quiz-prompt', '문제');
    await g.shot(p, 'prompt', { target: '#btn-hint', click: true, wait: 700 });
    await g.shot(p, 'hint', { target: '#btn-reveal', click: true, wait: 800 });
    await g.shot(p, 'answer', { target: '#btn-next' });
    await p.close();

    const h = await g.open('word/');
    await g.must(h, '.type-card', '말놀이 카드');
    await h.locator('#type-grid-quiz > :nth-child(1)').click();
    await g.must(h, '#btn-live-setup', '[실시간 정답 창 열기] 단추');
    await h.waitForTimeout(400);
    await g.shot(h, 'live', { mark: '#group-live' });
    await h.close();
  },

  // 짬짬이 이야기: 활동 고르기 → 학년·시간·시작 → 이야기 읽기 → 생각하기(힌트) → 발표자 뽑기 → 마침
  async story(g) {
    const p = await g.open('story/');
    await g.must(p, '.type-card', '활동 카드');
    await g.shot(p, 'home', { target: '#type-grid > :nth-child(3)', click: true });
    await g.must(p, '#btn-start', '[이야기 시작] 단추');
    await p.locator('#opt-grade .opt-btn').nth(1).click();
    await p.locator('#opt-duration .opt-btn', { hasText: '5분' }).first().click();
    await p.waitForTimeout(400);
    await g.shot(p, 'setup', { target: '#btn-start', click: true, wait: 1200 });
    await g.must(p, '#stage-body', '이야기 본문');
    await p.keyboard.press('Space'); // 타이머를 멈춰 두면 숫자가 흔들리지 않는다
    await p.waitForTimeout(400);
    await g.shot(p, 'read', { target: '#btn-next', click: true, wait: 900 });
    const hint = p.locator('#btn-hint');
    if (await hint.isVisible().catch(() => false)) {
      await hint.click();
      await p.waitForTimeout(700);
    }
    await g.shot(p, 'think', { target: '#btn-next' });
    // 발표하기 단계까지
    for (let i = 0; i < 4; i++) {
      if (await p.locator('#btn-pick').isVisible().catch(() => false)) break;
      await p.locator('#btn-next').click();
      await p.waitForTimeout(900);
    }
    await (await g.must(p, '#btn-pick', '[발표자 뽑기] 단추')).click();
    await p.waitForTimeout(1600);
    await g.shot(p, 'pick', { mark: '#btn-pick' });
    for (let i = 0; i < 4; i++) {
      if (await p.locator('#screen-done').isVisible().catch(() => false)) break;
      await p.locator('#btn-next').click();
      await p.waitForTimeout(900);
    }
    await g.must(p, '#screen-done', '마침 화면');
    await p.waitForTimeout(800);
    await g.shot(p, 'done', { target: '#btn-again' });
    await p.close();
  },

  // 짬짬이 영상: 주제 고르기 → 영상 고르기 → 보기·저장 → 저장함 / 꿀팁: 룰렛 · 계기 달력
  async video(g) {
    const p = await g.open('video/', { wait: 2500 });
    await g.must(p, '#grid .card', '영상 카드');
    await g.shot(p, 'home', { target: '#topicChips .chip:text-is("독도")', click: true, wait: 1500 });
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.locator('#grid').scrollIntoViewIfNeeded();
    await p.evaluate(() => window.scrollBy(0, -160));
    await p.waitForTimeout(2000);
    await g.shot(p, 'list', { target: '#grid .card', click: true, wait: 2500 });
    await g.must(p, '#modal', '영상 창');
    await g.shot(p, 'player', { target: '#mSaveBtn', click: true, wait: 800 });
    await p.keyboard.press('Escape');
    await p.waitForTimeout(600);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(400);
    await (await g.must(p, '#savedBtn', '[저장함] 단추')).click();
    await p.waitForTimeout(1500);
    await g.shot(p, 'saved', { mark: '#savedBtn' });
    await p.close();

    const h = await g.open('video/', { wait: 2500 });
    await (await g.must(h, '#calBtn', '[달력] 단추')).click();
    await g.must(h, '#calModal', '계기 달력');
    await h.waitForTimeout(1200);
    await g.shot(h, 'calendar');
    await h.close();
  },

  // 짬짬이 수업영상: 출판사·학년 → 단원 → 차시 영상 → 이어 보기 / 꿀팁: 낱말 사전
  async '1min'(g) {
    const p = await g.open('1min/', { wait: 2500 });
    await g.must(p, '#pubSelect', '출판사 고르기');
    // 고르기 칸의 글자는 '비상교육 (123차시)' 꼴이라, 앞부분으로 찾는다
    const pick = async (sel, starts) => {
      const v = await p.$eval(sel, (s, st) => [...s.options].find((o) => o.textContent.startsWith(st))?.value, starts);
      if (v == null) throw new Error(`[1min] '${sel}' 에 '${starts}' 로 시작하는 항목이 없습니다.`);
      await p.selectOption(sel, v);
      await p.waitForTimeout(500);
    };
    await pick('#pubSelect', '비상교육');
    await pick('#gradeSelect', '5');
    await p.waitForTimeout(1200);
    await g.shot(p, 'pick', { target: '#unitChips .chip:has-text("1단원")', click: true, wait: 1500 });
    await p.locator('#units').scrollIntoViewIfNeeded();
    await p.evaluate(() => window.scrollBy(0, -330));
    await p.waitForTimeout(2000);
    const row = '#units .row:has-text("청동기를 바탕으로") .go-btn';
    await g.shot(p, 'list', { target: row, click: true, wait: 3000 });
    await g.must(p, '#modal', '영상 창');
    await g.shot(p, 'player', { target: '#mNext' });
    await p.close();

    const h = await g.open('1min/#words', { wait: 2500 });
    await g.must(h, '.wcard', '낱말 카드');
    await g.shot(h, 'words', { mark: '#tabWords' });
    await h.close();
  },

  // 짬짬이 그리기: 그림 고르기 → 설정·시작 → 한 획씩 → 완성·색칠 / 꿀팁: 수동 넘기기 · 완성본
  async draw(g) {
    const p = await g.open('draw/');
    await g.must(p, '#cardGrid button.card', '그림 카드');
    await g.shot(p, 'home', { target: '#cardGrid button.card:has(.name:text-is("고양이"))', click: true, wait: 1200 });
    await g.must(p, '[data-act="start"]', '[시작] 단추');
    await g.shot(p, 'ready', { target: '[data-act="start"]', click: true, wait: 1800 });
    await g.must(p, '#canvas', '그리는 화면');
    // 셋째 획까지 넘긴다(자동으로 넘어가기 전에)
    for (let i = 0; i < 2; i++) {
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(400);
    }
    await p.waitForTimeout(1900);
    await g.shot(p, 'step'); // 그림이 보이게 — 단추를 당겨 보이면 그림이 화면 밖으로 밀린다
    for (let i = 0; i < 4; i++) {
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(400);
    }
    await p.waitForTimeout(1900);
    await g.shot(p, 'step2');
    for (let i = 0; i < 12; i++) {
      if (await p.locator('#s-done').isVisible().catch(() => false)) break;
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(700);
    }
    await g.must(p, '#s-done', '완성 화면');
    await p.waitForTimeout(1200);
    await g.shot(p, 'done', { mark: '#colorTime' });
    await p.close();
  },

  // 짬짬이 그림책: 책 고르기 → 읽기 방법·시작 → 넘겨 읽기 → 생각해 볼까요 → 다 읽었어요
  async picturebook(g) {
    const p = await g.open('picturebook/');
    await g.must(p, '#shelfGrid button.book', '그림책');
    await g.shot(p, 'shelf', { target: '#shelfGrid button.book:has(.name:text-is("금도끼 은도끼"))', click: true, wait: 1500 });
    await g.must(p, '#startBtn', '[읽어 주기 시작] 단추');
    await g.shot(p, 'cover', { target: '#startBtn', click: true, wait: 1500 });
    for (let i = 0; i < 2; i++) {
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(500);
    }
    await p.waitForTimeout(1800);
    await g.shot(p, 'page');
    await p.mouse.move(960, 600);
    await p.mouse.move(980, 620);
    await p.waitForTimeout(500);
    const bar = await g.must(p, '#controls', '아래 조작 줄');
    const b = await bar.boundingBox();
    const entry = { file: 'controls.png', mark: { x: b.x / W, y: b.y / H, w: b.width / W, h: b.height / H, text: '' } };
    await p.screenshot({ path: join(OUT, 'picturebook', entry.file) });
    g.record.push({ name: 'controls', ...entry });
    console.log('  · picturebook/controls.png');
    for (let i = 0; i < 14; i++) {
      if (await p.locator('#questionCard').isVisible().catch(() => false)) break;
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(500);
    }
    await g.must(p, '#questionCard', '생각해 볼까요 카드');
    await p.waitForTimeout(1000);
    await g.shot(p, 'question', { target: '#questionCard [data-act="next"]' });
    await p.close();
  },

  // 짬짬이 사진: 주제 고르기 → 난이도·문항 수·시작 → 사진 → 힌트 → 정답 / 꿀팁: 모둠 대항
  async photo(g) {
    const topic = '#home-groups .type-card:has(.type-label:text-is("세계 랜드마크"))';
    // 사진이 다 뜰 때까지 — 빈 액자가 찍히지 않게
    const loaded = (p) => p.waitForFunction(() => {
      const img = document.getElementById('quiz-photo');
      return img && img.complete && img.naturalWidth > 0;
    }, null, { timeout: 15000 });
    const p = await g.open('photo/', { wait: 2000 });
    await g.must(p, topic, '주제 카드');
    await g.shot(p, 'home', { target: topic, click: true, wait: 900 });
    await g.must(p, '#btn-start', '[시작] 단추');
    await g.shot(p, 'setup', { target: '#btn-start', click: true, wait: 1200 });
    await g.must(p, '#quiz-photo', '사진');
    await loaded(p);
    await p.waitForTimeout(600);
    await g.shot(p, 'prompt', { target: '#btn-hint', click: true, wait: 800 });
    await g.shot(p, 'hint', { target: '#btn-reveal', click: true, wait: 900 });
    await g.shot(p, 'answer', { target: '#btn-next' });
    await p.close();

    // 꿀팁: 모둠 대항 — 4모둠으로 시작해 첫 사진은 1모둠이 맞히고, 둘째 사진은 2모둠 차례
    const t = await g.open('photo/', { wait: 2000 });
    await (await g.must(t, topic, '주제 카드')).click();
    await t.waitForTimeout(700);
    await (await g.must(t, '#opt-team .option-btn:text-is("4모둠")', '[4모둠] 단추')).click();
    await t.waitForTimeout(300);
    await (await g.must(t, '#btn-start', '[시작] 단추')).click();
    await t.waitForTimeout(1200);
    await loaded(t);
    await (await g.must(t, '#btn-award', '[맞혔어요] 단추')).click();
    await t.waitForTimeout(1600); // 축하가 끝나고
    await (await g.must(t, '#btn-next', '[다음 사진] 단추')).click();
    await t.waitForTimeout(1200);
    await loaded(t);
    await t.waitForTimeout(500);
    await g.shot(t, 'team', { mark: '#team-list' });
    await t.close();
  },

  // 짬짬이 받아쓰기: 단계 → (소리 받기) → 준비 [시작하기] → 번호 듣기 → … → 다 썼나요 → 정답 공개
  // 꿀팁: 정답 하나씩 공개. 화면은 섹션의 hidden 으로 바뀐다(js/app.js show()).
  async dictation(g) {
    const on = (name) => `#screen-${name}:not([hidden])`;
    const p = await g.open('dictation/', { wait: 1500 });
    await g.must(p, '#level-grid .level-card', '단계 카드');
    await g.shot(p, 'home', { target: '#level-grid .level-card', click: true, wait: 400 });
    // 그 판의 소리를 모두 받아야 준비 화면이 뜬다
    await g.must(p, on('ready'), '준비 화면', 30000);
    await p.waitForTimeout(500);
    // 누르면 1초 뒤 첫 소리 — 스피커가 움직이는 모습이 찍히게 조금 더 둔다
    await g.shot(p, 'ready', { target: '#btn-start', click: true, wait: 1800 });
    await g.must(p, on('quiz'), '문제 화면');
    await g.shot(p, 'quiz', { target: '#btn-replay' });
    for (let i = 0; i < 12; i++) {
      if (await p.locator(on('check')).count()) break;
      await p.locator('#btn-next').click();
      await p.waitForTimeout(300);
    }
    await g.must(p, on('check'), '다 썼나요 화면');
    await g.shot(p, 'check', { target: '#btn-open', click: true, wait: 1500 });
    await g.must(p, on('reveal'), '정답 공개 화면');
    await g.shot(p, 'reveal', { mark: '#reveal-list' });
    await p.close();

    // 꿀팁: 첫 화면의 [정답 공개]에서 하나씩을 골라 둔다
    const t = await g.open('dictation/', { wait: 1500 });
    await (await g.must(t, '#opt-reveal .option-btn:text-is("하나씩")', '[하나씩] 단추')).click();
    await t.waitForTimeout(400);
    await g.shot(t, 'onebyone', { mark: '#opt-reveal' });
    await t.close();
  },

  // 짬짬이 종이접기: 난이도 → 작품 카드 → 준비 [시작] → 따라 접기(잡고 → 여기에) → [다음 ▶] → 완성
  // 꿀팁: 다시·멈춤·느리게. 1280×720 보다 큰 창은 <html> 의 zoom 으로 통째로 키운다(1920 이면 1.5배) —
  // 단추 자리는 boundingBox 가 zoom 을 넣어 잰다. 접는 움직임은 0.9초 멈춤 → 1.7초 접기 → 1.7초 머묾을 되풀이한다.
  async fold(g) {
    const dog = '#cards .card:has(.card-name:text-is("강아지 얼굴"))';
    const p = await g.open('fold/');
    await g.must(p, dog, '강아지 얼굴 카드');
    await g.shot(p, 'home', { target: '#tiers .tier:has-text("쉬움")' });
    await g.shot(p, 'cards', { target: dog, click: true, wait: 900 });
    await g.must(p, '#ready:not([hidden])', '준비 화면');
    await g.shot(p, 'ready', { target: '#start-btn', click: true, wait: 600 });
    await g.must(p, '#play:not([hidden])', '따라 접기 화면');
    // 둘째 단계(왼쪽 귀). 움직이기 전 0.9초 동안만 '잡고 → 여기에' 화살표가 보이므로 바로 찍는다
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(60);
    // 단추가 아니라 무대를 짚는다 — 단추 쪽으로 당기면 '잡고' 화살표가 화면 밖으로 밀린다
    await g.shot(p, 'play', { mark: '#stage-svg' });
    // 셋째 단계(오른쪽 귀)가 반쯤 접힌 모습 — 접히는 움직임이 보이게
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(1500);
    await g.shot(p, 'next', { target: '#next-btn' });
    for (let i = 0; i < 6; i++) {
      if (await p.locator('#done:not([hidden])').count()) break;
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(400);
    }
    await g.must(p, '#done:not([hidden])', '완성 화면');
    await p.waitForTimeout(600);
    await g.shot(p, 'done', { target: '#other-btn' });
    await p.close();

    // 꿀팁: 무대 위 다시·멈춤·느리게 — [느리게]를 눌러 둔 모습
    const t = await g.open('fold/');
    await (await g.must(t, dog, '강아지 얼굴 카드')).click();
    await t.waitForTimeout(600);
    await (await g.must(t, '#start-btn', '[시작] 단추')).click();
    await t.waitForTimeout(300);
    await t.keyboard.press('ArrowRight');
    await (await g.must(t, '#slow-btn', '[느리게] 단추')).click();
    await t.waitForTimeout(2600);
    await g.shot(t, 'controls', { mark: '.stage-ctl' });
    await t.close();
  },

  // 짬짬이 한국사: 주제 → 게임 → 인원·[번호 뽑기] → [게임 시작] → 주사위 → 문제·풀이
  // 꿀팁: 방탈출(열쇠 글자) · 기차 경주(화면 나눠 동시에). 화면은 #app 을 통째로 바꿔 그린다(js/app.js).
  // 정답은 데이터(window.TOPICS)에서 문제 글로 찾아 누른다 — 화면에 정답 표시가 없어서다.
  async history(g) {
    const topic = '.tcard[data-t="4"]'; // 조선 시대의 유교 문화
    const answerOf = (p, sel) => p.evaluate((s) => {
      const text = document.querySelector(s)?.innerText.trim();
      for (const t of window.TOPICS) for (const q of t.quiz) if (q.q === text) return q.c;
      throw new Error(`정답을 찾지 못한 문제: ${text}`);
    }, sel);
    // 주제 → 게임 → 3명 뽑기까지(본 흐름과 꿀팁이 같이 쓴다)
    const toDrawn = async (p, game, shoot) => {
      await g.must(p, topic, '주제 4 카드');
      if (shoot) await g.shot(p, 'home', { target: topic, click: true, wait: 700 });
      else { await p.locator(topic).click(); await p.waitForTimeout(500); }
      const card = `.gcard[data-g="${game}"]`;
      await g.must(p, card, `${game} 게임 카드`);
      if (shoot) await g.shot(p, 'topic', { target: card, click: true, wait: 700 });
      else { await p.locator(card).click(); await p.waitForTimeout(500); }
      await (await g.must(p, '#seg button[data-n="3"]', '[3명] 단추')).click();
      await (await g.must(p, '#drawBtn', '[번호 뽑기] 단추')).click();
      await p.waitForFunction(() => !document.getElementById('goBtn').disabled && document.querySelectorAll('#drawn .pchip').length === 3, null, { timeout: 8000 });
      await p.waitForTimeout(700); // 번호 칩이 튀어나오는 움직임이 끝나게
    };

    const p = await g.open('history/');
    await toDrawn(p, 'board', true);
    await g.shot(p, 'draw', { target: '#goBtn', click: true, wait: 1200 });
    await g.must(p, '#dice', '주사위');
    await g.shot(p, 'board', { target: '#dice', click: true, wait: 300 });
    // 주사위 → 말이 걸어가고 → 문제 창
    await g.must(p, '#modal:not([hidden]) .opt', '문제 창', 15000);
    await p.waitForTimeout(500);
    const c = await answerOf(p, '#mbox .q h2');
    await p.locator(`#mbox .opt[data-i="${c}"]`).click();
    await p.waitForTimeout(700);
    await g.shot(p, 'answer', { mark: '#mbox' });
    await p.close();

    // 꿀팁 1: 방탈출 — 첫 자물쇠를 열어 열쇠 글자가 나온 모습
    const e = await g.open('history/');
    await toDrawn(e, 'escape', false);
    await (await g.must(e, '#goBtn', '[게임 시작] 단추')).click();
    await (await g.must(e, '#go', '[궤짝 열기 도전] 단추')).click();
    for (let i = 0; i < 3; i++) {
      await g.must(e, '#sheet .opt', `방탈출 ${i + 1}번째 문제`);
      const k = await answerOf(e, '#sheet h2.vq');
      await e.locator(`#sheet .opt[data-i="${k}"]`).click();
      await e.waitForTimeout(400);
      if (i < 2) await (await g.must(e, '#nx', '[다음 문제] 단추')).click();
    }
    await (await g.must(e, '#key', '[자물쇠 열기] 단추')).click();
    await g.must(e, '.kchar', '열쇠 글자');
    await e.waitForTimeout(900);
    await e.evaluate(() => window.scrollTo(0, 0));
    await g.shot(e, 'escape', { mark: '#chest' });
    await e.close();

    // 꿀팁 2: 기차 경주 — 셋이 동시에. 1번은 두 역, 2번은 한 역, 3번은 틀려서 석탄 보충(힌트) 중
    const r = await g.open('history/');
    await toDrawn(r, 'race', false);
    await (await g.must(r, '#goBtn', '[게임 시작] 단추')).click();
    await g.must(r, '#pp0 [data-k]:not([disabled])', '기차 경주 문제', 8000);
    const pressLane = async (i, right) => {
      const ans = await r.evaluate((i) => {
        const text = document.querySelector(`#pp${i} .pq`).innerText.trim();
        for (const t of window.TOPICS) for (const q of t.quiz) if (q.q === text) return q.a[q.c];
        throw new Error(`정답을 찾지 못한 문제: ${text}`);
      }, i);
      const btns = r.locator(`#pp${i} [data-k]`);
      for (let k = 0; k < (await btns.count()); k++) {
        if (((await btns.nth(k).innerText()).trim() === ans) === right) { await btns.nth(k).click(); break; }
      }
      await r.waitForTimeout(350);
    };
    await pressLane(0, true);
    await pressLane(1, true);
    await pressLane(0, true);
    await pressLane(2, false);
    await r.waitForTimeout(900);
    await g.shot(r, 'race', { mark: '.lanes' });
    await r.close();
  },

  // 짬짬이 기억력: [시작] → 3·2·1 → 딱 한 번 듣기 → 화면 자판으로 쓰기·[제출] → 맞음 → (2단계에서 일부러 틀림) → 결과·순위표 이름
  // 꿀팁: 다시 듣기 한 번 · ◀ ▶ 커서. 정답은 화면에 없으므로 받은 소리 파일 이름(audio/<id>-….mp3)으로 문장을 찾아
  // 두벌식 키 자리(KeyboardEvent.code)로 바꿔 누른다 — 실제 키보드를 꽂은 것과 같다(js/keyboard.js).
  async memory(g) {
    const p = await g.open('memory/', { wait: 1500 });
    const { sentences } = await p.evaluate(() => fetch('data/sentences.json').then((r) => r.json()));
    const heard = []; // 받은 소리 순서 — 쓸 차례의 문장은 늘 마지막에 받은 것이다(다음 문장은 제출한 뒤에 받는다)
    p.on('request', (r) => {
      const m = r.url().match(/\/audio\/(.+)-[0-9a-f]{10}\.mp3$/);
      if (m) heard.push(m[1]);
    });
    const now = () => {
      const s = sentences.find((x) => x.id === heard.at(-1));
      if (!s) throw new Error(`[memory] 지금 문장을 찾지 못했습니다 (${heard.at(-1)})`);
      return s.text;
    };
    const typing = () => g.must(p, '#panel-type:not([hidden]) #answer-box.is-typing', '쓰기 차례', 30000);
    const type = async (text) => {
      for (const k of keysFor(text)) {
        await p.keyboard.press(k);
        await p.waitForTimeout(25);
      }
    };

    await g.must(p, '#btn-start:not([disabled])', '[시작] 단추');
    await g.shot(p, 'home', { target: '#btn-start', click: true, wait: 300 });
    // 카운트다운(3초) 뒤 소리 — 스피커가 움직이는 모습
    await g.must(p, '#answer-box.is-listening', '듣는 중', 15000);
    await p.waitForTimeout(700);
    await g.shot(p, 'listen', { mark: '#answer-box' });
    await typing();
    // 반쯤 쓴 모습에서 [제출] 자리를 잰다
    const first = now();
    const words = first.split(' ');
    await type(words.slice(0, Math.ceil(words.length / 2)).join(' ') + ' ');
    await p.waitForTimeout(300);
    await g.shot(p, 'type', { target: '#kb [data-act="submit"]' });
    await type(words.slice(Math.ceil(words.length / 2)).join(' '));
    await p.keyboard.press('Enter');
    await g.must(p, '#panel-correct:not([hidden])', '맞음 화면');
    await p.waitForTimeout(500);
    await g.shot(p, 'correct', { mark: '#correct-text' });

    // 2단계: 꿀팁 둘을 찍고 일부러 틀린다(마지막 낱말을 빼고 낸다)
    await typing();
    await p.waitForTimeout(300);
    await g.shot(p, 'replay', { mark: '#btn-replay' });
    const second = now().split(' ');
    await type(second.slice(0, -1).join(' '));
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowLeft');
    await p.waitForTimeout(300);
    await g.shot(p, 'caret', { mark: '#answer-box' });
    await p.keyboard.press('Enter');
    await g.must(p, '#panel-wrong:not([hidden])', '틀림 화면');
    await p.waitForTimeout(600);
    await g.shot(p, 'wrong', { target: '#btn-continue', click: true, wait: 300 });
    // 목숨 하나 남음 — 한 번 더 틀려 판을 끝낸다(찍지 않음)
    await typing();
    await type(now().split(' ')[0]);
    await p.keyboard.press('Enter');
    await g.must(p, '#btn-continue:text-is("결과 보기")', '[결과 보기] 단추');
    await p.locator('#btn-continue').click();
    await g.must(p, '#name-entry:not([hidden])', '순위표 이름 쓰기', 8000);
    await type('하늘반');
    await p.waitForTimeout(4500); // 꽃가루가 다 내려앉게
    await g.shot(p, 'name', { target: '#kb [data-act="submit"]', click: true, wait: 900 });
    await g.must(p, '#screen-home:not([hidden]) #board li', '순위표 첫 줄');
    await p.close();
  },

  // 짬짬이 글쓰기: [주제 뽑기] → 뽑기 → 주제 카드 → 다 같이 쓰기(시계) → 나만의 글쓰기(목록) → 멈춰서 흐려지는 글 → 지켜 낸 글
  // 꿀팁: 번호로 찾기 · 처음 화면 설정. 목표는 100자로 두어 짧은 글 하나로 끝까지 간다.
  async writing(g) {
    const p = await g.open('writing/', { wait: 1500 });
    await g.must(p, '#home:not([inert]) .chip', '처음 화면 설정');
    await g.shot(p, 'home', { target: '#go-claw', click: true });
    await g.must(p, '#claw-svg *', '뽑기 기계');
    await g.shot(p, 'claw', { target: '#draw-btn', click: true });
    // 주제 카드는 찍지 않고 지나간다(배경음악 55초 안에 들게)
    await (await g.must(p, '#card:not([hidden]) #class-btn', '[다 같이 쓰기] 단추', 20000)).click();
    await p.waitForTimeout(1200);
    await g.shot(p, 'class', { mark: '#class-clock' });
    await p.locator('#exit-btn').click();
    await g.must(p, '#home:not([hidden])', '처음 화면');

    // 혼자 쓰기 — 목표 100자, 상상 서랍의 10번
    await p.locator('.chip', { hasText: '100자' }).first().click();
    await p.waitForTimeout(300);
    await g.shot(p, 'options', { mark: '.chip:has-text("편하게 쓰기")' });
    await p.locator('#go-list').click();
    await p.locator('#list-drawers .chip', { hasText: '상상' }).click();
    await p.waitForTimeout(400);
    await g.shot(p, 'number', { mark: '#no-form' });
    await g.shot(p, 'list', { target: '.topic-btn:has(b:text-is("10"))', click: true });
    await (await g.must(p, '#write-btn', '[이 화면에서 쓰기] 단추')).click();
    const type = (text) => p.keyboard.type(text, { delay: 40 });
    await type('아침에 교실 문을 열었더니 창밖이 온통 파란 바다였다. 커다란 거북이가 유리창에 코를 대고 우리를 구경했다. 짝꿍이 손을 흔들자 거북이도 지느러미를 흔들었다.');
    await g.must(p, '#editor.fade .fading', '흐려지는 글', 12000);
    await p.waitForTimeout(700);
    await g.shot(p, 'fade', { mark: '#editor .fading' });
    await type(' 쉬는 시간에는 모두 잠수복을 입고 운동장으로 헤엄쳐 나갔다. 물고기 떼와 함께 술래잡기를 하니 숨이 찼지만 정말 신났다.');
    await (await g.must(p, '#finish-btn', '[다 썼어요] 단추')).click();
    await g.must(p, '#done:not([hidden])', '지켜 낸 글');
    const stats = await p.locator('#done-stats').innerText();
    if (!stats.includes('한 번도 사라지지 않았어요')) throw new Error(`[writing] 찍는 사이에 글이 사라졌습니다 (${stats})`);
    await p.waitForTimeout(500);
    await g.shot(p, 'done', { mark: '#file-btn' });
    await p.close();
  },

  // 수업 주제로 찾기(home/standards.html): 학년 → 과목 → 주제 → 딱 맞는 활동 → 그 활동이 열린 화면
  // 꿀팁: 낱말로 찾기 · 최근에 찾은 낱말. 본보기는 5학년 수학 '직육면체'.
  // 활동 칸은 발행 주소(https://shway81-droid.github.io/jjam-…/)로 걸려 있어 저장소의 같은 폴더로 바꿔 연다.
  // 사이트가 아니라 모아보기 <symbol> 아이콘이 없다 — 찾기 칸의 그림(.finder .tile)을 480px 로 다시 그려
  // public/shots/icon-standards.png 로 찍는다(영상의 이름·마무리 장면이 쓴다).
  async standards(g) {
    const p = await g.open('home/standards.html');
    const grade = '#list a.pc[href="#5"]';
    await g.must(p, grade, '학년 카드');
    await g.shot(p, 'grade', { target: grade, click: true });
    const subject = '#list a.pc:has-text("수학")';
    await g.must(p, subject, '과목 카드');
    await g.shot(p, 'subject', { target: subject, click: true });
    const topic = '#list button.chip:has-text("직육면체")';
    await g.must(p, topic, '주제 카드');
    await g.shot(p, 'topic', { target: topic, click: true });
    const act = '#list .card.detail .box.fit a.act';
    await g.must(p, act, '딱 맞아요 활동');
    await p.waitForTimeout(500);
    await g.shot(p, 'fit', { target: act });
    const href = await p.locator(act).first().getAttribute('href');
    await p.close();

    const DIR = {
      jjam: 'game', 'jjam-game3d': 'game3d', 'jjam-quiz': 'quiz', 'jjam-quiz3d': 'quiz3d', 'jjam-word': 'word',
      'jjam-photo': 'photo', 'jjam-story': 'story', 'jjam-video': 'video', 'jjam-draw': 'draw', 'jjam-picturebook': 'picturebook',
      'jjam-dictation': 'dictation', 'jjam-fold': 'fold', 'jjam-history': 'history', 'jjam-memory': 'memory', 'jjam-writing': 'writing',
    };
    const m = href?.match(/^https:\/\/shway81-droid\.github\.io\/([^/]+)\/(.*)$/);
    if (!m || !DIR[m[1]]) throw new Error(`[standards] 활동 주소를 저장소 폴더로 바꾸지 못했습니다: ${href}`);
    const q = await g.open(`${DIR[m[1]]}/${m[2]}`, { wait: 1800 });
    await g.shot(q, 'open', { target: '#playBtn' });
    await q.close();

    const s = await g.open('home/standards.html');
    await s.locator('#find').fill('독도');
    await s.waitForTimeout(900);
    await g.shot(s, 'search', { mark: '#list .cards' });
    await (await g.must(s, 'button:has-text("찾기 그만두기")', '찾기 그만두기')).click();
    await s.waitForTimeout(700);
    await g.shot(s, 'recent', { mark: '#list .words' });
    await s.close();

    const h = await g.open('home/');
    const ok = await h.evaluate((size) => {
      const tile = document.querySelector('.card.finder .tile');
      if (!tile) return false;
      const cs = getComputedStyle(tile);
      document.documentElement.style.background = 'transparent';
      document.body.style.background = 'transparent';
      for (const el of document.body.children) el.style.visibility = 'hidden';
      const box = document.createElement('div');
      box.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;z-index:9999;visibility:visible;border-radius:22%;background:${cs.backgroundColor};color:${cs.color};display:grid;place-items:center`;
      box.innerHTML = tile.innerHTML;
      const svg = box.querySelector('svg');
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      svg.style.width = '58%';
      svg.style.height = '58%';
      document.body.appendChild(box);
      return true;
    }, 480);
    if (!ok) throw new Error('[standards] 모아보기에서 찾기 칸 그림(.card.finder .tile)을 찾지 못했습니다.');
    mkdirSync(join(PUB, 'shots'), { recursive: true });
    await h.screenshot({ path: join(PUB, 'shots', 'icon-standards.png'), clip: { x: 0, y: 0, width: 480, height: 480 }, omitBackground: true });
    console.log('  · shots/icon-standards.png');
    await h.close();
  },
};

// 한글 글 → 두벌식 키 자리(Shift+… 포함). 겹모음·겹받침은 두 번 누른다. 문장부호는 판정에서 빠지므로 건너뛴다.
function keysFor(text) {
  const CODE = {
    ㅂ: 'KeyQ', ㅈ: 'KeyW', ㄷ: 'KeyE', ㄱ: 'KeyR', ㅅ: 'KeyT', ㅛ: 'KeyY', ㅕ: 'KeyU', ㅑ: 'KeyI', ㅐ: 'KeyO', ㅔ: 'KeyP',
    ㅁ: 'KeyA', ㄴ: 'KeyS', ㅇ: 'KeyD', ㄹ: 'KeyF', ㅎ: 'KeyG', ㅗ: 'KeyH', ㅓ: 'KeyJ', ㅏ: 'KeyK', ㅣ: 'KeyL',
    ㅋ: 'KeyZ', ㅌ: 'KeyX', ㅊ: 'KeyC', ㅍ: 'KeyV', ㅠ: 'KeyB', ㅜ: 'KeyN', ㅡ: 'KeyM',
    ㅃ: 'Shift+KeyQ', ㅉ: 'Shift+KeyW', ㄸ: 'Shift+KeyE', ㄲ: 'Shift+KeyR', ㅆ: 'Shift+KeyT', ㅒ: 'Shift+KeyO', ㅖ: 'Shift+KeyP',
  };
  const SPLIT = {
    ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ',
    ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ',
  };
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  const out = [];
  for (const ch of text) {
    const c = ch.codePointAt(0) - 0xac00;
    if (ch === ' ') { out.push('Space'); continue; }
    if (c < 0 || c > 11171) continue;
    const jamo = CHO[Math.floor(c / 588)] + JUNG[Math.floor((c % 588) / 28)] + JONG[c % 28];
    for (const j of jamo) for (const k of SPLIT[j] ?? j) {
      if (!CODE[k]) throw new Error(`[memory] '${k}' 의 키 자리가 없습니다`);
      out.push(CODE[k]);
    }
  }
  return out;
}

// ── 실행 ───────────────────────────────────────────────────────────────

const want = process.argv.slice(2);
const keys = want.length ? want : Object.keys(FLOWS);
for (const k of keys) if (!FLOWS[k]) throw new Error(`'${k}' 사이트의 찍는 순서가 없습니다. (${Object.keys(FLOWS).join(', ')})`);

mkdirSync(OUT, { recursive: true });
const manifestPath = join(OUT, 'guides.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  // 맥에서는 그래픽 장치로 그린다 — 게임(3D)를 4K 로 찍을 때 소프트웨어로 그리면 몹시 느리다
  args: ['--autoplay-policy=no-user-gesture-required', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
});

const problems = [];
try {
  for (const key of keys) {
    console.log(`${key}:`);
    // 사이트마다 깨끗한 창 — 즐겨찾기·최근·이어서 하기 같은 기억이 섞이지 않게.
    // 서비스 워커는 막는다(옛 캐시가 찍히거나 수백 개 파일을 미리 받느라 느려진다).
    const view = VIEW[key];
    const ctx = await browser.newContext({
      viewport: view ? { width: view.width, height: view.height } : { width: W, height: H },
      deviceScaleFactor: view ? view.scale : 2,
      reducedMotion: 'no-preference',
      serviceWorkers: 'block',
      locale: 'ko-KR',
    });
    // 무작위(오늘의 추천·문제 고르기)를 고정한다 — 다시 찍어도 같은 화면이 나오게
    await ctx.addInitScript(() => {
      let s = 20261124;
      Math.random = () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    });
    const record = [];
    const g = kit(ctx, base, key, record, problems);
    g.record = record;
    await FLOWS[key](g);
    await ctx.close();
    manifest[key] = record;
  }
} finally {
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  await browser.close();
  server.close();
}

if (problems.length) {
  console.error('\n⚠ 찍는 중에 걸린 것:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`\n찍음: ${OUT}`);
