/* 짬짬이 한국사 — 주제 고르기·학생 뽑기·게임 셋(말판 놀이·방탈출·기차 경주).
   문제 자료는 data/topic1~7.js 가 TOPICS 에 넣는다(이 파일보다 먼저 읽는다). */
{
TOPICS.sort((a,b)=>a.id-b.id);
const TC=["#8a5a3b","#b8860b","#2f8f83","#2f5fa8","#c8452c","#4d5966","#2b7bb9"];
const PC=["#d9462b","#1f6fd1","#d18e00","#7a3fc4"];
const SUBC=["#bfe3dc","#fbe1a6","#f8c9bd","#c9dbf6","#dccaf2","#cfe9c2"];
const GAMES=[
 {id:"board",name:"말판 놀이",sub:"지름길과 미끄럼길",desc:"주사위를 굴려 구불구불 길을 따라가요! 문제를 맞히며 나아가고, 지름길 칸에 멈추면 올라가고 미끄럼 칸에 멈추면 미끄러져요."},
 {id:"escape",name:"방탈출",sub:"비밀 궤짝 · 글자 맞추기",desc:"돌아가며 문제를 맞혀 자물쇠 4개를 열면 열쇠 글자가 나와요. 글자를 바른 순서로 맞춰 궤짝을 열어요."},
 {id:"race",name:"기차 경주",sub:"화면 나눠 동시에",desc:"화면을 나눠 각자 자기 칸의 문제를 터치해 풀어요. 맞히면 기차가 한 역 앞으로, 먼저 10역 도착!"}
];
const $=s=>document.querySelector(s);
const app=$("#app"),modal=$("#modal"),mbox=$("#mbox");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const S={topic:null,game:null,n:2,players:[],timers:[]};
function clearTimers(){S.timers.forEach(clearInterval);S.timers=[];if(S.ro){S.ro.disconnect();S.ro=null}}

/* ── 소리 ── */
let AC=null;
function tone(f,d,type="sine",v=.15,t0=0){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime+t0,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}catch(e){}}
const SND={
 tick:()=>tone(880,.05,"square",.05),
 ok:()=>{tone(660,.15,"triangle",.2);tone(880,.15,"triangle",.2,.12);tone(1320,.3,"triangle",.2,.24)},
 no:()=>{tone(200,.35,"sawtooth",.12);tone(150,.4,"sawtooth",.1,.15)},
 dice:()=>{for(let i=0;i<6;i++)tone(300+Math.random()*400,.04,"square",.05,i*.07)},
 step:()=>tone(520,.06,"triangle",.1),
 win:()=>{[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,.25,"triangle",.2,i*.14))},
 open:()=>{tone(400,.1,"square",.1);tone(800,.3,"triangle",.2,.1)}
};

/* ── 번호 뽑기 상태 (짬짬이 퀴즈 방식: 번호만 · 비복원 · 소진 시 자동 리셋) ── */
// 반 인원·결석(제외 번호)은 짬짬이 퀴즈와 함께 쓴다 — 같은 주소(shway81-droid.github.io)라 저장소가 같다.
// 뽑힌 번호는 한국사만 따로 돈다(퀴즈에서 뽑힌 학생도 여기서 다시 뽑힐 수 있다).
const K={total:"student-total",picked:"jjam-history-picked",ex:"student-excluded"};
const D={total:25,picked:new Set(),ex:new Set()};
try{const t=parseInt(localStorage.getItem(K.total),10);if(t>=2)D.total=t;
 D.picked=new Set((JSON.parse(localStorage.getItem(K.picked)||"[]")).filter(n=>n>=1&&n<=D.total));
 D.ex=new Set((JSON.parse(localStorage.getItem(K.ex)||"[]")).filter(n=>n>=1&&n<=D.total))}catch(e){}
function saveD(){try{localStorage.setItem(K.total,String(D.total));localStorage.setItem(K.picked,JSON.stringify([...D.picked]));localStorage.setItem(K.ex,JSON.stringify([...D.ex]))}catch(e){}}
const remain=()=>{const r=[];for(let i=1;i<=D.total;i++)if(!D.picked.has(i)&&!D.ex.has(i))r.push(i);return r};
const active=()=>D.total-D.ex.size;

/* ── 화면 이동 ── */
function crumb(){
 const c=[`<button data-go="home">주제 고르기</button>`];
 if(S.topic)c.push(`<button data-go="topic">${S.topic.id}. ${esc(S.topic.title)}</button>`);
 if(S.game)c.push(`<button data-go="setup">${esc(GAMES.find(g=>g.id===S.game).name)}</button>`);
 // 첫 화면에서는 '주제 고르기' 하나뿐이라 숨긴다
 $("#crumb").hidden=!S.topic;
 $("#crumb").innerHTML=c.join(`<span aria-hidden="true">›</span>`);
}
$("#crumb").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const g=b.dataset.go;
 if(g==="home")home();else if(g==="topic")topicView(S.topic);else if(g==="setup")setup()});
$("#fsBtn").addEventListener("click",()=>{try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>toast("이 화면에서는 전체 화면을 쓸 수 없어요"))}catch(e){toast("이 화면에서는 전체 화면을 쓸 수 없어요")}});
function toast(t){const x=$("#toast");x.textContent=t;x.hidden=false;clearTimeout(x._t);x._t=setTimeout(()=>x.hidden=true,2200)}
function setTC(t){document.documentElement.style.setProperty("--tc",TC[t.id-1])}
function closeModal(){modal.hidden=true;modal.classList.remove("mini");mbox.innerHTML=""}

/* ── 홈 ── */
const UNITS=[["1단원","유적과 유물로 살펴본 옛 사람들의 생활"],["2단원","달라지는 시대, 변화하는 생활 모습"],["3단원","식민 통치와 저항, 전쟁이 바꾼 사회와 생활"]];
function home(){
 clearTimers();closeModal();S.topic=null;S.game=null;crumb();
 const vars=TC.map((c,i)=>`--c${i+1}:${c}`).join(";");
 app.innerHTML=`
 <section class="hero">
  <svg class="dan" viewBox="0 0 260 260" aria-hidden="true"><g transform="translate(170 90)"><circle r="70" fill="#d9462b"/><circle r="52" fill="#f3b51b"/><circle r="34" fill="#0b4248"/><circle r="16" fill="#fff"/>${[...Array(8)].map((_,i)=>`<ellipse rx="10" ry="22" cy="-60" fill="#fff" opacity=".85" transform="rotate(${i*45})"/>`).join("")}</g></svg>
  <h1>짬짬이 한국사</h1>
  <p>천재교과서 사회 5-2. 주제를 고르고, 게임을 고르고, 번호를 뽑아요. 뽑힌 친구 2~4명이 겨루고 나머지는 함께 지켜봐요.</p>
  <div class="line" style="${vars}"><div class="rail"></div>
   <div class="stations">${TOPICS.map(t=>`<button class="st" data-t="${t.id}" style="--tc:${TC[t.id-1]}"><b>${t.id}</b><span>${esc(t.title)}</span></button>`).join("")}</div>
  </div>
 </section>
 <div class="units">${UNITS.map(([u,name])=>`<section class="unit"><h2>${u} <small>${esc(name)}</small></h2><div class="tgrid">${
  TOPICS.filter(t=>t.unit===u).map(t=>`<button class="tcard" data-t="${t.id}" style="--tc:${TC[t.id-1]}">
   <span class="no">주제 ${t.id} · ${esc(t.pages)}</span><h3>${esc(t.title)}</h3>
   <div class="chips">${t.subs.map(s=>`<span class="chip">${esc(s)}</span>`).join("")}</div>
   <span class="muted">문제 ${t.quiz.length}개</span></button>`).join("")}</div></section>`).join("")}
 </div>
 <p class="note">문제는 천재교과서(박기범) 사회 5-2 본문 내용으로만 만들었어요. 학생 번호 기록은 이 브라우저에만 저장돼요.</p>`;
 app.querySelectorAll("[data-t]").forEach(b=>b.addEventListener("click",()=>topicView(TOPICS.find(t=>t.id==b.dataset.t))));
 window.scrollTo(0,0);
}

/* ── 게임 그림 ── */
const ART={
 board:c=>`<svg viewBox="0 0 240 120"><rect width="240" height="120" rx="14" fill="${c}" opacity=".12"/>${[0,1,2].map(r=>[0,1,2,3,4,5].map(i=>`<rect x="${14+i*36}" y="${10+r*34}" width="32" height="30" rx="6" fill="${(r+i)%2?c:"#fff"}" opacity="${(r+i)%2?.35:.9}"/>`).join("")).join("")}<g stroke="#8a5a3b" stroke-width="5"><line x1="50" y1="100" x2="90" y2="22"/><line x1="64" y1="104" x2="104" y2="26"/></g><g stroke="#8a5a3b" stroke-width="4">${[0,1,2,3].map(k=>`<line x1="${56+k*10}" y1="${88-k*20}" x2="${70+k*10}" y2="${92-k*20}"/>`).join("")}</g><path d="M190 24 C150 40 210 70 160 100" stroke="#1a8a4c" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="190" cy="24" r="9" fill="#1a8a4c"/></svg>`,
 escape:c=>`<svg viewBox="0 0 240 120"><rect width="240" height="120" rx="14" fill="${c}" opacity=".12"/><rect x="62" y="40" width="116" height="66" rx="10" fill="#7a4b2a"/><rect x="62" y="40" width="116" height="20" fill="#5e3920"/><rect x="62" y="60" width="116" height="6" fill="#f3b51b"/><path d="M104 46 v-14 a16 16 0 0 1 32 0 v14" stroke="#4d5966" stroke-width="8" fill="none"/><rect x="98" y="46" width="44" height="38" rx="8" fill="#f3b51b"/><circle cx="120" cy="62" r="6" fill="#5e3920"/><rect x="117" y="64" width="6" height="12" fill="#5e3920"/></svg>`,
 race:c=>`<svg viewBox="0 0 240 120"><rect width="240" height="120" rx="14" fill="${c}" opacity=".12"/><line x1="10" y1="96" x2="230" y2="96" stroke="#8b8f8f" stroke-width="5" stroke-dasharray="12 6"/>${train(c,60,48,1)}<circle cx="200" cy="40" r="10" fill="#fff" opacity=".8"/><circle cx="216" cy="30" r="14" fill="#fff" opacity=".6"/></svg>`,
};
function train(c,x,y,s){return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="10" width="64" height="34" rx="6" fill="${c}"/><rect x="40" y="0" width="28" height="26" rx="4" fill="${c}"/><rect x="45" y="5" width="18" height="12" rx="2" fill="#fff" opacity=".85"/><rect x="8" y="18" width="12" height="10" rx="2" fill="#fff" opacity=".85"/><rect x="24" y="18" width="12" height="10" rx="2" fill="#fff" opacity=".85"/><rect x="-6" y="2" width="12" height="14" rx="2" fill="#1b2426"/><path d="M68 44 L80 44 L68 30 Z" fill="#1b2426"/><circle cx="14" cy="46" r="7" fill="#1b2426"/><circle cx="34" cy="46" r="7" fill="#1b2426"/><circle cx="54" cy="46" r="7" fill="#1b2426"/></g>`}

/* ── 주제 화면 ── */
function topicView(t){
 clearTimers();closeModal();S.topic=t;S.game=null;setTC(t);crumb();
 app.innerHTML=`<section class="tband"><span>${t.unit} · 주제 ${t.id} · 교과서 ${esc(t.pages)}</span><h1>${esc(t.title)}</h1>
  <div class="steps">${t.subs.map(s=>`<span>${esc(s)}</span>`).join("")}</div></section>
  <div class="ggrid">${GAMES.map(g=>`<button class="gcard" data-g="${g.id}">${ART[g.id](TC[t.id-1])}<h3>${g.name}</h3><b>${g.sub}</b><span class="muted">${g.desc}</span></button>`).join("")}</div>`;
 app.querySelectorAll("[data-g]").forEach(b=>b.addEventListener("click",()=>{S.game=b.dataset.g;S.players=[];setup()}));
 window.scrollTo(0,0);
}

/* ── 번호 뽑기 ── */
function setup(){
 clearTimers();closeModal();crumb();const g=GAMES.find(x=>x.id===S.game);
 app.innerHTML=`<div class="gtop"><h1>${g.name}</h1><span class="muted">${esc(S.topic.title)}</span></div>
 <div class="setup">
  <section class="card pane"><h2>오늘의 선수 뽑기</h2>
   <div class="row"><b>몇 명이 할까요?</b><div class="seg" id="seg">${[2,3,4].map(n=>`<button data-n="${n}" class="${S.n===n?"on":""}">${n}명</button>`).join("")}</div></div>
   <div class="drawn" id="drawn">${S.players.length?chips(S.players):`<span class="muted">번호 뽑기를 누르면 선수가 정해져요</span>`}</div>
   <div class="row"><button class="btn ju big" id="drawBtn">번호 뽑기</button>
    <button class="btn hw big" id="goBtn" ${S.players.length?"":"disabled"}>게임 시작</button></div>
   <p class="muted" id="remain"></p>
  </section>
  <section class="card pane"><h2>우리 반 번호</h2>
   <div class="row"><span>전체 인원</span><div class="stepper"><button id="tm" aria-label="한 명 줄이기">−</button><input id="tot" type="number" inputmode="numeric" min="2" max="60" value="${D.total}"><button id="tp" aria-label="한 명 늘리기">+</button></div><button class="btn ghost" id="tset">적용</button></div>
   <p class="muted">번호를 누르면 결석으로 빼거나 다시 넣어요. 한 번 뽑힌 번호는 모두 한 번씩 뽑힐 때까지 다시 나오지 않아요.</p>
   <div class="nums" id="nums"></div>
   <div class="row" style="margin-top:12px"><button class="btn ghost" id="resetP">뽑힌 기록 지우기</button></div>
  </section>
 </div>`;
 const paint=()=>{
  $("#nums").innerHTML=Array.from({length:D.total},(_,i)=>i+1).map(n=>`<button data-n="${n}" class="${D.ex.has(n)?"x":D.picked.has(n)?"p":""}">${n}</button>`).join("");
  $("#remain").textContent=`아직 안 뽑힌 ${remain().length}명 · 뽑기 대상 ${active()}명${D.ex.size?` · 결석 ${D.ex.size}명`:""}`;
  $("#seg").querySelectorAll("button").forEach(b=>b.disabled=+b.dataset.n>active());
 };
 paint();
 $("#seg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;S.n=+b.dataset.n;$("#seg").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b))});
 $("#nums").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const n=+b.dataset.n;if(D.ex.has(n))D.ex.delete(n);else{D.ex.add(n);D.picked.delete(n)}saveD();paint()});
 $("#tm").onclick=()=>$("#tot").value=Math.max(2,(+$("#tot").value||0)-1);
 $("#tp").onclick=()=>$("#tot").value=Math.min(60,(+$("#tot").value||0)+1);
 $("#tset").onclick=()=>{const n=Math.max(2,Math.min(60,+$("#tot").value||25));D.total=n;D.picked=new Set([...D.picked].filter(x=>x<=n));D.ex=new Set([...D.ex].filter(x=>x<=n));saveD();$("#tot").value=n;paint();toast(`전체 ${n}명으로 바꿨어요`)};
 $("#resetP").onclick=()=>{D.picked=new Set();saveD();paint();toast("뽑힌 기록을 지웠어요")};
 $("#goBtn").onclick=()=>startGame();
 $("#drawBtn").onclick=async()=>{
  if(active()<S.n){toast("뽑을 수 있는 번호가 모자라요");return}
  let rem=remain();
  // 이번에 뽑을 수만큼 남지 않았으면: 남은 번호 먼저 뽑고, 나머지는 새 바퀴에서 뽑음
  const chosen=[];
  while(chosen.length<S.n){
   if(!rem.length){D.picked=new Set(chosen);rem=remain()}
   const n=rem.splice(Math.random()*rem.length|0,1)[0];chosen.push(n);D.picked.add(n);
  }
  saveD();
  $("#drawBtn").disabled=true;$("#goBtn").disabled=true;
  const box=$("#drawn");
  for(let k=0;k<14;k++){box.innerHTML=chosen.map((_,i)=>`<div class="pchip roll" style="--pc:${PC[i]}">${1+Math.random()*D.total|0}</div>`).join("");SND.tick();await wait(50+k*12)}
  S.players=chosen.map((n,i)=>({num:n,c:PC[i]}));
  box.innerHTML=chips(S.players,true);SND.ok();
  if(!remain().length){D.picked=new Set();saveD();toast("모두 한 번씩 뽑혔어요! 다음부터 새로 뽑아요")}
  $("#drawBtn").disabled=false;$("#goBtn").disabled=false;paint();
 };
}
const chips=(ps,pop)=>ps.map((p,i)=>`<div class="pchip ${pop?"pop":""}" style="--pc:${p.c}">${p.num}<small>${i+1}번째 선수</small></div>`).join("");
const pTag=p=>`${p.num}번`;
function playersBar(cur,extra){return `<div class="players">${S.players.map((p,i)=>`<div class="pl ${i===cur?"turn":""}" style="--pc:${p.c}"><i>${p.num}</i>${pTag(p)}${extra?` <em>${extra(p,i)}</em>`:""}</div>`).join("")}</div>`}
function startGame(){
 clearTimers();closeModal();
 S.players.forEach(p=>{p.score=0;p.ok=0;p.pos=0});
 ({board:boardGame,escape:escapeGame,race:raceGame})[S.game]();
 window.scrollTo(0,0);
}

/* ── 문제 뽑기 (주제 안에서 겹치지 않게) ── */
function makePool(t){
 const by=t.subs.map((_,i)=>shuffle(t.quiz.filter(q=>q.s===i)));
 const used=new Set();
 return {
  from(subs){for(const s of shuffle(subs)){const q=by[s].find(x=>!used.has(x));if(q){used.add(q);return q}}
   const left=t.quiz.filter(x=>!used.has(x));if(!left.length){used.clear();return this.from(subs)}
   const q=left[Math.random()*left.length|0];used.add(q);return q},
  any(){return this.from(t.subs.map((_,i)=>i))}
 };
}
function qHTML(q,tag){return `<div class="q"><span class="tag">${esc(tag)}</span><h2>${esc(q.q)}</h2>
 <div class="opts">${q.a.map((a,i)=>`<button class="opt" data-i="${i}"><b>${i+1}</b>${esc(a)}</button>`).join("")}</div><div id="qres"></div></div>`}
function markOpts(root,q,picked){root.querySelectorAll(".opt").forEach(b=>{const i=+b.dataset.i;b.disabled=true;if(i===q.c)b.classList.add("ok");else if(i===picked)b.classList.add("no")})}
/* 현재 선수가 답하는 문제 창 */
function askModal({q,head,tag,p,onDone,retry}){
 modal.hidden=false;mbox.style.setProperty("--hc",p?p.c:"var(--cheong)");
 mbox.innerHTML=`<div class="head">${p?`<span class="pchip" style="--pc:rgba(255,255,255,.2);width:44px;height:44px;font-size:22px;border-radius:50%">${p.num}</span>`:""}<span>${head}</span></div>${qHTML(q,tag)}<div class="foot" id="mfoot"></div>`;
 mbox.querySelectorAll(".opt").forEach(b=>b.addEventListener("click",()=>{
  const i=+b.dataset.i,ok=i===q.c;markOpts(mbox,q,i);(ok?SND.ok:SND.no)();
  $("#qres").innerHTML=`<p class="verdict ${ok?"ok":"no"}">${ok?"정답이에요!":"아쉬워요!"}</p><div class="exp">${esc(q.e)}</div>`;
  $("#mfoot").innerHTML=`<button class="btn big" id="mnext">확인</button>`;
  $("#mnext").onclick=()=>{closeModal();onDone(ok,i)};$("#mnext").focus();
 }));
}
function confetti(){const c=document.createElement("div");c.className="conf";c.innerHTML=Array.from({length:90},()=>`<i style="left:${Math.random()*100}%;background:${[...PC,"#f3b51b","#0f5c63"][Math.random()*6|0]};animation-duration:${2+Math.random()*2.5}s;animation-delay:${Math.random()*.8}s"></i>`).join("");document.body.appendChild(c);setTimeout(()=>c.remove(),5200)}
function finish(title,rows){
 SND.win();confetti();modal.hidden=false;mbox.style.setProperty("--hc","var(--ju)");
 mbox.innerHTML=`<div class="head">게임 끝</div><div class="q"><p class="crown">${title}</p><div class="rank">${rows.map(r=>`<div style="--pc:${r.p.c}"><i>${r.p.num}</i>${pTag(r.p)}<em>${r.t}</em></div>`).join("")}</div></div>
 <div class="foot"><button class="btn ghost" id="fTopic">다른 게임 고르기</button><button class="btn ju" id="fNew">새로 뽑아서 하기</button><button class="btn big" id="fAgain">같은 선수로 다시</button></div>`;
 $("#fAgain").onclick=()=>startGame();$("#fNew").onclick=()=>{S.players=[];setup()};$("#fTopic").onclick=()=>topicView(S.topic);
}

/* ══ 1. 말판 놀이 (지름길과 미끄럼길) : 기존 「조선 역사 게임방」 말판 디자인 ══ */
const LAD={3:13,14:19,22:28,31:35},SNK={11:5,21:12,30:20,37:29},GOAL=40;
const WP=[[150,588],[320,598],[520,578],[720,598],[870,575],[948,520],[895,462],[700,452],[500,472],[300,447],[150,462],[60,402],[112,334],
 [320,322],[520,342],[720,318],[870,332],[950,270],[892,205],[700,195],[520,212],[360,190],[220,172],[128,122],[200,72],[420,78],[640,60],[830,76]];
const BSTART={x:72,y:578},BFIN={x:918,y:78};
const SHADES=[["#2fae6e","#22917f"],["#f2b01e","#ee8a24"],["#e8505b","#c94a86"],["#2f80ed","#3bb3e6"],["#13a89e","#0b8f86"],["#7a5bd6","#5f46c0"]];
const UPC="#36b3ea",DNC="#ec4f9c";
const RM=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}};
const pips=n=>{const on={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[n];return `<span class="pips">${Array.from({length:9},(_,k)=>`<i class="${on.includes(k)?"on":""}"></i>`).join("")}</span>`};
function boardGame(){
 const t=S.topic,pool=makePool(t),ns=t.subs.length;
 const subOf=c=>Math.min(ns-1,Math.floor((c-1)*ns/(GOAL-1)));
 let cur=0,busy=false;
 /* 구불구불 길 만들기 (viewBox 1000×650) */
 let POS=[],ANG=[],SEG=0,TRACK="";const CURVES={};
 (function build(){
  const cs=[];let d=`M${WP[0][0]} ${WP[0][1]}`;
  for(let i=0;i<WP.length-1;i++){const p0=WP[i-1]||WP[i],p1=WP[i],p2=WP[i+1],p3=WP[i+2]||p2;
   const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
   cs.push([p1,c1,c2,p2]);d+=` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`}
  TRACK=d;const pts=[];
  cs.forEach(([a,b,c,e],si)=>{for(let k=si?1:0;k<=60;k++){const u=k/60,v=1-u;pts.push([v*v*v*a[0]+3*v*v*u*b[0]+3*v*u*u*c[0]+u*u*u*e[0],v*v*v*a[1]+3*v*v*u*b[1]+3*v*u*u*c[1]+u*u*u*e[1]])}});
  const cum=[0];for(let k=1;k<pts.length;k++)cum.push(cum[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));
  const L=cum[cum.length-1],N=GOAL-1;SEG=L/N;
  const at=l=>{let k=1;while(k<cum.length-1&&cum[k]<l)k++;const f=(l-cum[k-1])/((cum[k]-cum[k-1])||1);return [pts[k-1][0]+(pts[k][0]-pts[k-1][0])*f,pts[k-1][1]+(pts[k][1]-pts[k-1][1])*f]};
  POS=[BSTART];ANG=[0];
  for(let i=1;i<=N;i++){const l=SEG*(i-.5),p=at(l),a=at(Math.max(0,l-3)),b=at(Math.min(L,l+3));POS.push({x:p[0],y:p[1]});ANG.push(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)}
  POS.push(BFIN);ANG.push(0);
 })();
 function arrow(from,to,up,flip){
  const A=POS[from],B=POS[to],mx=(A.x+B.x)/2,my=(A.y+B.y)/2,dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy);
  const k=(flip?-1:1)*Math.min(28,len*.16),C={x:mx-dy/len*k,y:my+dx/len*k};CURVES[from]={A,C,B};
  const sx=A.x+(C.x-A.x)*.3,sy=A.y+(C.y-A.y)*.3,ex=B.x+(C.x-B.x)*.3,ey=B.y+(C.y-B.y)*.3;
  const d=`M${sx.toFixed(1)} ${sy.toFixed(1)} Q${C.x.toFixed(1)} ${C.y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,col=up?UPC:DNC;
  const lx=.25*sx+.5*C.x+.25*ex,ly=.25*sy+.5*C.y+.25*ey,label=`${up?"▲ 지름길":"▼ 미끄럼"} ${to}`,w=[...label].reduce((s,ch)=>s+(/[0-9 ▲▼]/.test(ch)?10:16.5),0)+30;
  return `<path d="${d}" class="arw-o"/><path d="${d}" stroke="${col}" class="arw" marker-end="url(#${up?"mu":"md"})"/>
   <g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)})"><rect x="${-w/2}" y="-13" width="${w}" height="26" rx="13" fill="${col}" stroke="#fff" stroke-width="2"/><text class="alab" y="5">${label}</text></g>`;
 }
 let cells="";
 for(let i=1;i<GOAL;i++){const p=POS[i],col=SHADES[subOf(i)][i%2],L=LAD[i],Sn=SNK[i];
  cells+=`<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ANG[i].toFixed(1)})"><rect x="${(-SEG/2+1.5).toFixed(1)}" y="-31" width="${(SEG-3).toFixed(1)}" height="62" rx="7" fill="${col}"/>${L||Sn?`<rect x="${(-SEG/2+5).toFixed(1)}" y="-27" width="${(SEG-10).toFixed(1)}" height="54" rx="5" fill="none" stroke="${L?UPC:DNC}" stroke-width="5"/>`:""}</g>
   <text class="cnum" x="${p.x.toFixed(1)}" y="${(p.y+8).toFixed(1)}">${i}</text>`}
 const arrows=Object.keys(LAD).map((f,k)=>arrow(+f,LAD[f],true,k%2)).join("")+Object.keys(SNK).map((f,k)=>arrow(+f,SNK[f],false,k%2===0)).join("");
 const disc=(c,big,small,ring)=>`<g transform="translate(${c.x} ${c.y})"><circle r="66" fill="${ring}"/><circle r="56" fill="#1d6a58" stroke="#fff" stroke-width="4"/>
  ${Array.from({length:12},(_,k)=>`<line x1="0" y1="-30" x2="0" y2="-52" stroke="rgba(255,255,255,.18)" stroke-width="8" transform="rotate(${k*30})"/>`).join("")}
  <text class="dbig" y="16">${big}</text><text class="dsm" y="38">${small}</text></g>`;
 app.innerHTML=`<div class="gtop"><h1>말판 놀이</h1><span class="muted">${esc(t.title)}</span><span class="sp"></span><button class="btn ghost" id="quit">그만하기</button></div>
 <div class="bwrap"><div class="board" id="board"><svg id="bsvg" class="bsvg" viewBox="0 0 1000 650" role="img" aria-label="${esc(t.title)} 말판">
  <defs><marker id="mu" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${UPC}" stroke="#fff" stroke-width="1"/></marker>
  <marker id="md" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${DNC}" stroke="#fff" stroke-width="1"/></marker></defs>
  <path d="${TRACK}" class="trk-o"/><path d="${TRACK}" class="trk-i"/>${cells}${arrows}
  ${disc(BSTART,"출발",`주제 ${t.id}`,"#f6d36b")}${disc(BFIN,"도착","40칸",DNC)}</svg>
  <div class="dstage" id="dstage" hidden><div class="dshadow"></div><div class="dtoss" id="dtoss"><div class="cube" id="cube">${[1,2,3,4,5,6].map(f=>`<div class="face f${f}">${pips(f)}</div>`).join("")}</div></div><div class="dres" id="dres"></div></div>
  <span class="stepb" id="stepb" hidden></span><span class="landfx" id="landfx" hidden></span>
  ${S.players.map((p,i)=>`<span class="tok" id="tok${i}" style="--pc:${p.c}">${p.num}</span>`).join("")}</div>
 <aside class="bside"><div class="card pane" style="text-align:center"><div class="bturn" id="bturn"></div>
  <button class="dicebtn" id="dice" aria-label="주사위 굴리기">${pips(1)}</button><span class="muted">주사위를 눌러 굴려요</span>
  <p class="bmsg" id="bmsg"></p><div class="bplayers" id="bplayers"></div></div>
  <div class="card pane legend"><b>칸 색 = 소주제</b>${t.subs.map((s,i)=>`<div><span style="--sc:${SHADES[i][0]}"></span>${esc(s)}</div>`).join("")}
  <p class="muted" style="margin:6px 0 0">멈춘 칸의 문제를 풀어요. 맞히면 한 칸 더! 틀리면 주사위 굴리기 전 자리로 돌아가요. <span class="lu">파란 테두리 칸</span>에 멈추면 지름길을 타고 올라가고, <span class="ld">분홍 테두리 칸</span>에 멈추면 미끄러져요.</p></div></aside></div>`;
 $("#quit").onclick=()=>topicView(t);
 const board=$("#board"),alive=()=>document.body.contains(board);
 const sleep=ms=>wait(RM()?0:ms);
 const px=(x,y,sz)=>{const svg=$("#bsvg"),br=board.getBoundingClientRect(),sr=svg.getBoundingClientRect(),sc=sr.width/1000;
  return {left:sr.left-br.left-board.clientLeft+x*sc-(sz||0)/2,top:sr.top-br.top-board.clientTop+y*sc-(sz||0)/2,sc}};
 function place(i){
  const p=S.players[i],tk=$("#tok"+i);if(!tk)return;const n=S.players.length,pos=Math.max(0,Math.min(GOAL,p.pos)),c=POS[pos];
  const sc=$("#bsvg").getBoundingClientRect().width/1000,sz=Math.max(22,Math.round(Math.min(42,46*sc)));let x,y;
  const off=[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]][i],sp=(pos===0||pos===GOAL?24:15)*sc,q=px(c.x,c.y,sz);x=q.left+off[0]*sp*2;y=q.top+off[1]*sp*2;
  tk.style.width=tk.style.height=sz+"px";tk.style.fontSize=Math.round(sz*.46)+"px";tk.style.left=x+"px";tk.style.top=y+"px";
 }
 const placeAll=()=>S.players.forEach((_,i)=>place(i));
 const hop=i=>{const tk=$("#tok"+i);if(tk){tk.classList.remove("hop");void tk.offsetWidth;tk.classList.add("hop")}};
 function turnUI(msg){
  const p=S.players[cur];
  $("#bturn").innerHTML=`<span class="tok big" style="--pc:${p.c}">${p.num}</span><span style="color:${p.c}">${p.num}번 차례</span>`;
  $("#bmsg").textContent=msg||"";
  $("#bplayers").innerHTML=S.players.map((q,i)=>`<span class="bgp${i===cur?" now":""}" style="--pc:${q.c}"><i>${q.num}</i>${q.pos>=GOAL?"도착":q.pos?q.pos+"칸":"출발"}</span>`).join("");
  $("#dice").disabled=busy;
 }
 const FACE={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]};
 async function throwDice(n){
  const st=$("#dstage"),cube=$("#cube"),toss=$("#dtoss"),res=$("#dres");if(RM())return;
  st.hidden=false;res.textContent="";res.classList.remove("pop");
  cube.style.transition="none";cube.style.transform=`rotateX(${Math.random()*360|0}deg) rotateY(${Math.random()*360|0}deg)`;void cube.offsetWidth;
  const [rx,ry]=FACE[n],sx=360*(2+(Math.random()*2|0)),sy=360*(2+(Math.random()*2|0));
  cube.style.transition="transform 1.6s cubic-bezier(.12,.7,.25,1)";cube.style.transform=`rotateX(${rx+sx}deg) rotateY(${ry+sy}deg)`;
  toss.classList.remove("go");st.classList.remove("go");void toss.offsetWidth;toss.classList.add("go");st.classList.add("go");
  SND.dice();setTimeout(SND.dice,500);[720,1150,1450].forEach(ms=>setTimeout(()=>tone(110,.12,"sine",.3),ms));
  await sleep(1700);if(!alive())return;res.textContent=n;res.classList.add("pop");tone(1200,.12,"triangle",.15);
  await sleep(750);st.hidden=true;
 }
 function showStep(i,left){const sb=$("#stepb"),tk=$("#tok"+i);if(!sb||!tk)return;if(left<=0){sb.hidden=true;return}
  sb.hidden=false;sb.textContent=left;sb.style.left=(parseFloat(tk.style.left)+tk.offsetWidth/2)+"px";sb.style.top=(parseFloat(tk.style.top)-6)+"px";
  sb.classList.remove("pop");void sb.offsetWidth;sb.classList.add("pop")}
 function landGlow(pos){const f=$("#landfx");if(!f||RM())return;const c=POS[pos],q=px(c.x,c.y,0);f.style.left=q.left+"px";f.style.top=q.top+"px";f.hidden=false;
  f.classList.remove("go");void f.offsetWidth;f.classList.add("go");setTimeout(()=>{f.hidden=true},800)}
 async function walk(i,to){
  const p=S.players[i],step=to>p.pos?1:-1,back=step<0;let left=Math.abs(to-p.pos);const tk=$("#tok"+i);tk&&tk.classList.add("moving");
  while(p.pos!==to){p.pos+=step;left--;place(i);hop(i);SND.step();await sleep(back?110:180);if(!alive())return;showStep(i,left);await sleep(back?110:220);if(!alive())return}
  tk&&tk.classList.remove("moving");showStep(i,0);landGlow(p.pos);tone(110,.12,"sine",.3);await sleep(300);
 }
 async function ride(i,to,up){
  const p=S.players[i],tk=$("#tok"+i),cv=CURVES[p.pos];
  if(up)SND.ok();else{tone(600,.9,"sawtooth",.06);SND.no()}
  if(tk&&cv&&tk.animate&&!RM()){const sz=tk.offsetWidth,fr=[];
   for(let k=0;k<=24;k++){const u=k/24,e=1-u,x=e*e*cv.A.x+2*e*u*cv.C.x+u*u*cv.B.x,y=e*e*cv.A.y+2*e*u*cv.C.y+u*u*cv.B.y,q=px(x,y,sz),lift=Math.sin(u*Math.PI);
    fr.push({left:q.left+"px",top:q.top+"px",transform:up?`translateY(${-30*lift}px) scale(${1+.5*lift})`:`rotate(${Math.sin(u*Math.PI*4)*30}deg) scale(${1+.25*lift})`})}
   tk.classList.add("ride");const an=tk.animate(fr,{duration:up?1500:1700,easing:"ease-in-out"});await new Promise(r=>{an.onfinish=r;an.oncancel=r});tk.classList.remove("ride")}
  p.pos=to;place(i);if(alive())landGlow(to);await sleep(300);
 }
 async function jump(){
  const p=S.players[cur],c=p.pos;
  if(LAD[c]){turnUI(`${p.num}번 지름길! ${LAD[c]}칸으로 올라가요`);await ride(cur,LAD[c],true);return true}
  if(SNK[c]){turnUI(`${p.num}번 미끄럼! ${SNK[c]}칸으로 미끄러져요`);await ride(cur,SNK[c],false);return true}
  return false;
 }
 S.ro=new ResizeObserver(placeAll);S.ro.observe(board);
 turnUI(`${S.players[0].num}번부터 시작해요. 주사위를 눌러 굴리세요!`);placeAll();
 const end=()=>{const p=S.players[cur];
  if(p.pos>=GOAL)return finish(`${p.num}번 도착!`,rankBy(x=>x.pos>=GOAL?1e3:x.pos,x=>`${Math.min(x.pos,GOAL)}칸 · 정답 ${x.ok}개`));
  cur=(cur+1)%S.players.length;busy=false;turnUI(`${S.players[cur].num}번 차례예요. 주사위를 굴리세요!`)};
 $("#dice").onclick=async()=>{
  if(busy)return;busy=true;const p=S.players[cur];turnUI(`${p.num}번이 주사위를 던졌어요!`);
  const v=1+Math.random()*6|0;await throwDice(v);if(!alive())return;
  $("#dice").innerHTML=pips(v);turnUI(`주사위 ${v}! ${v}칸 이동해요.`);await sleep(250);
  const from=p.pos,fromT=from?from+"칸":"출발점";
  await walk(cur,Math.min(GOAL,p.pos+v));if(!alive())return;
  if(p.pos>=GOAL)return end();
  /* 지름길·미끄럼 칸에 멈추면 어떻게 들어왔든(주사위·정답 한 칸 더) 문제 없이 바로 타고 이동한다 (2026-12-13) */
  if(await jump()){if(alive())end();return}
  const c=p.pos,q=pool.from([subOf(c)]),tag=`${c}칸 · ${t.subs[subOf(c)]}`;
  const head=`${p.num}번 문제! 맞히면 한 칸 더 앞으로, 틀리면 ${fromT}으로 돌아가요`;
  const res=async ok=>{if(ok){p.ok++;await walk(cur,Math.min(GOAL,p.pos+1));if(!alive())return;if(p.pos<GOAL)await jump()}else{turnUI(`${p.num}번 땡! ${fromT}으로 돌아가요`);await walk(cur,from)}if(alive())end()};
  turnUI(`${c}칸 문제예요!`);askModal({q,head,tag,p,onDone:res});
 };
}
function rankBy(key,txt){return [...S.players].sort((a,b)=>key(b)-key(a)).map(p=>({p,t:txt(p)}))}

/* ══ 2. 방탈출 (비밀 궤짝) : 기존 「조선 역사 게임방」 방식 — 자물쇠마다 열쇠 글자, 마지막에 낱말 맞추기 ══ */
const WORDS={
 1:[{w:"주먹도끼",d:"구석기 사람들이 큰 돌을 깨뜨리거나 떼어 내어 만든 대표적인 뗀석기",e:"구석기 사람들은 뗀석기로 사냥을 하고 먹을거리를 손질했어요."},
    {w:"빗살무늬",d:"신석기 사람들이 만든, 바닥이 뾰족한 토기에 새겨진 무늬",e:"신석기 시대 움집터 주변에서 이 무늬가 새겨진 토기가 발견되었어요."},
    {w:"반달돌칼",d:"청동기 사람들이 곡식을 수확할 때 쓴 간석기",e:"청동기 시대 사람들은 농사를 짓고 이 도구로 곡식을 거두었어요."},
    {w:"단군왕검",d:"《삼국유사》에 고조선을 세웠다고 전해지는 인물",e:"일연은 이 인물이 세운 고조선을 우리 역사의 출발점으로 보았어요."}],
 2:[{w:"근초고왕",d:"4세기에 영토를 크게 넓혀 백제의 전성기를 이끈 왕",e:"백제는 이 왕 때 황해와 남해를 이용해 주변 나라와 활발히 교류했어요."},
    {w:"무령왕릉",d:"공주에 있는 백제 왕과 왕비의 무덤",e:"무덤 안에서 일본(왜)의 소나무로 만든 관 등 다양한 유물이 나왔어요."},
    {w:"삼국통일",d:"신라가 676년에 이룩한 일",e:"신라는 당나라와 손잡고 백제와 고구려를 무너뜨린 뒤 당나라 군대까지 몰아냈어요."},
    {w:"해동성국",d:"당나라가 발해를 부른 이름, '바다 동쪽의 융성한 나라'",e:"발해는 고구려 문화를 바탕으로 독자적인 문화를 발전시켰어요."}],
 3:[{w:"고려청자",d:"고려 사람들이 만든 푸른빛의 아름다운 도자기",e:"태안 앞바다에서는 이 도자기를 끌어안은 주꾸미가 그물에 걸려 올라왔어요."},
    {w:"상감청자",d:"무늬를 파내고 다른 흙을 메워 구운 고려의 도자기",e:"고려 사람들은 청자에 국화, 모란, 구름, 학 같은 무늬를 새겨 넣었어요."},
    {w:"대장경판",d:"몽골군이 물러나길 바라며 팔만여 장의 목판에 새긴 것",e:"오늘날 합천 해인사 장경판전에 보관되어 있어요."},
    {w:"귀주대첩",d:"1019년 강감찬이 이끈 고려군이 거란군을 크게 물리친 싸움",e:"이후 오랫동안 고려와 거란, 송나라 사이에 평화로운 관계가 이어졌어요."}],
 4:[{w:"훈민정음",d:"세종이 글자를 몰라 어려움을 겪는 백성을 위해 만든 글자",e:"세종은 백성이 쉽게 익혀 편하게 쓰기를 바랐어요."},
    {w:"경국대전",d:"'나라를 다스리는 큰 법전'이라는 뜻의 조선의 법전",e:"정치 제도, 사회, 경제활동 등에 관한 규칙을 담았어요."},
    {w:"앙부일구",d:"세종이 큰길에 설치해 해의 그림자로 시간을 알게 한 해시계",e:"백성들이 오가며 시간을 알 수 있었어요."},
    {w:"병산서원",d:"경상북도 안동에 있는, 유학자들이 세운 교육 기관",e:"서원은 유교를 가르치고 덕이 높은 유학자의 제사를 지내던 곳이에요."}],
 5:[{w:"세도정치",d:"정조가 죽은 뒤 몇몇 가문이 권력을 잡고 나랏일을 마음대로 한 정치",e:"이 시기에 관리들의 부정부패로 백성들이 큰 고통을 겪었어요."},
    {w:"한글소설",d:"조선 후기 서민들이 즐겨 읽은 우리 글자로 쓴 이야기책",e:"판소리, 탈놀이, 풍속화, 민화와 함께 서민 문화로 인기를 끌었어요."},
    {w:"갑오개혁",d:"1894년 조선 정부가 정치·경제·사회 분야에서 실시한 개혁",e:"동학 농민군의 요구가 일부 반영되었지만 일본의 간섭이 있었어요."},
    {w:"대한제국",d:"고종이 자주독립 국가임을 알리며 새로 정한 나라 이름",e:"고종은 황제의 자리에 올라 나라의 힘을 키우려 했어요."}],
 6:[{w:"을사늑약",d:"1905년 일본이 고종의 동의 없이 맺어 대한 제국의 외교권을 빼앗은 조약",e:"늑약 소식이 알려지자 한국인들은 거세게 저항했어요."},
    {w:"애국계몽",d:"안창호 등이 민족의 실력을 키워 나라를 지키려 한 운동",e:"의병 운동과 함께 나라를 지키려는 노력이었어요."},
    {w:"독립선언",d:"1919년 3월 1일, 조선이 독립한 나라임을 세상에 알린 일",e:"서울 종로를 비롯해 전국에서 만세 시위가 일어났어요."},
    {w:"임시정부",d:"3·1 운동 뒤 중국 상하이에 세운 대한민국의 정부",e:"헌법을 만들어 주권이 국민에게 있음을 밝혔어요."}],
 7:[{w:"제헌국회",d:"5·10 총선거로 뽑힌 의원들이 모여 헌법을 만든 국회",e:"나라 이름을 '대한민국'으로 정하고 헌법을 만들었어요."},
    {w:"정전협정",d:"1953년 7월 27일 6·25 전쟁을 멈추기로 맺은 협정",e:"이때 만들어진 휴전선으로 남과 북이 오늘날까지 분단되어 있어요."},
    {w:"이산가족",d:"6·25 전쟁으로 피란을 가거나 동원되어 서로 헤어진 가족",e:"전쟁이 끝난 뒤에도 고향으로 돌아가지 못한 사람들이 있었어요."},
    {w:"전쟁고아",d:"6·25 전쟁으로 부모를 잃은 아이들",e:"전쟁 이후 보호 시설로 옮겨지거나 해외로 입양되기도 했어요."}]
};
function escapeGame(){
 const t=S.topic,pool=makePool(t),LIMIT=600,PER=3,PEN=30;
 const WORD=shuffle(WORDS[t.id]||WORDS[1])[0];let CODE;do{CODE=shuffle([...WORD.w])}while(CODE.join("")===WORD.w);
 const QS=t.locks.map(l=>Array.from({length:PER},()=>pool.from(l.subs)));
 let room=-1,step=0,setN=0,got=0,left=LIMIT,turn=0,picked=[],gone=new Set(),over=false,tk=null;
 const d4=()=>["↑","→","↓","←"][Math.random()*4|0];
 const marks=[shuffle([..."ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅎ"]).slice(0,3),Array.from({length:3},()=>String(Math.random()*10|0)),[d4(),d4(),d4()],shuffle(["#2b6cb0","#c4432b","#e0a91a","#fbf6ea","#1c2a25"]).slice(0,3)];
 const fmt=s=>`${String(Math.max(s,0)/60|0).padStart(2,"0")}:${String(Math.max(s,0)%60).padStart(2,"0")}`;
 const P=()=>S.players[turn%S.players.length];
 function tumbler(i,j,flip){const on=i===room&&j<setN,cls=`tb${on?" set":""}${on&&j===flip?" flip":""}`;
  if(!on)return `<span class="${cls}">?</span>`;if(i===3)return `<span class="${cls}"><i class="cdot" style="background:${marks[3][j]}"></i></span>`;return `<span class="${cls}">${marks[i][j]}</span>`}
 function chestHtml({flip=-1,opening=-1,land=-1}={}){
  return `<div class="chest" id="chest"><div class="lid"></div><div class="cbody"><span class="band l"></span><span class="band r"></span><div class="locks">${t.locks.map((L,i)=>{
   const st=i<got?"open":i===room?"now":"locked";
   const inner=st==="open"?`<span class="kl${i===land?" land":""}">${CODE[i]}</span><small>열림</small>`:`<span class="tbs">${[0,1,2].map(j=>tumbler(i,j,flip)).join("")}</span>`;
   return `<div class="lock ${st}${i===opening?" opening":""}" id="lock${i}"><div class="shackle"></div><div class="lbody">${inner}</div><span class="lname">${esc(L.name)}${st==="now"?" · 지금":""}</span></div>`}).join("")}</div></div></div>`}
 const head=title=>`<div class="vhead"><h2>${title}</h2>${playersBar(-1,p=>`정답 ${p.ok}`)}<span class="vstat">자물쇠 ${got}개 열림</span><span class="timer${left<=60?" low":""}" id="tm">${fmt(left)}</span><button class="btn ghost" id="quit">그만하기</button></div>`;
 function vault(inner){app.innerHTML=`<div class="vault">${inner}</div>`;const q=$("#quit");if(q)q.onclick=()=>{over=true;topicView(t)}}
 const paintTimer=()=>{const el=$("#tm");if(el){el.textContent=fmt(left);el.classList.toggle("low",left<=60)}};
 function penalty(){left=Math.max(0,left-PEN);paintTimer();if(left<=0)fail()}
 function swapChest(o){const c=$("#chest");if(c)c.outerHTML=chestHtml(o);const v=app.querySelector(".vstat");if(v)v.textContent=`자물쇠 ${got}개 열림`}
 function startScreen(){
  vault(`<div class="vhead"><h2>${esc(t.title)} · 비밀 궤짝</h2>${playersBar(-1)}<button class="btn ghost" id="quit">그만하기</button></div>${chestHtml()}
  <div class="sheet"><p class="vq" style="font-size:clamp(20px,2.4vw,26px)">${esc(t.escapeStory)}</p>
   <ul><li>선수들이 <b>돌아가며</b> 문제를 풀어요. 맞힐 때마다 자물쇠 다이얼이 <b>딸깍</b> 한 칸씩 돌아가요.</li>
   <li>다이얼 3칸을 맞추면 자물쇠가 열리고 <b>열쇠 글자</b>가 하나 나와요.</li>
   <li>자물쇠 4개를 모두 열면, 열쇠 글자 4개를 <b>바른 순서</b>로 맞춰 낱말을 완성해야 궤짝이 열려요.</li>
   <li>제한 시간은 <b>10분</b>이에요. 틀리면 <b>30초</b>가 줄고, 오답 하나가 지워진 채로 다음 선수가 도전해요.</li>
   <li>지켜보는 친구들도 함께 생각해 봐요. 답은 선수가 골라요!</li></ul>
   <div class="row"><button class="btn ju big" id="go">궤짝 열기 도전</button></div></div>`);
  $("#go").onclick=begin;
 }
 function begin(){
  room=0;step=0;setN=0;got=0;left=LIMIT;turn=0;
  tk=setInterval(()=>{if(over){clearInterval(tk);return}left--;paintTimer();if(left<=10&&left>0)SND.tick();if(left<=0)fail()},1000);S.timers.push(tk);
  SND.open();render();
 }
 function render(msg=""){
  if(over)return;if(room>=4)return drawLid();
  const L=t.locks[room],q=QS[room][step],p=P();
  vault(head(`${room+1}번째 · ${esc(L.name)}`)+chestHtml()+`<div class="sheet" id="sheet">
   <div class="row"><span class="pl turn" style="--pc:${p.c}"><i>${p.num}</i>${p.num}번이 풀어요</span><span class="muted" style="flex:1">${esc(t.subs[q.s])} · 다이얼 3칸 중 ${step+1}번째</span><span class="vtag">맞히면 다이얼이 딸깍!</span></div>
   <h2 class="vq">${esc(q.q)}</h2>
   <div class="opts">${q.a.map((a,i)=>`<button class="opt${gone.has(i)?" gone":""}" data-i="${i}" ${gone.has(i)?"disabled":""}><b>${i+1}</b>${esc(a)}</button>`).join("")}</div><div id="fb">${msg}</div></div>`);
  app.querySelectorAll("#sheet .opt").forEach(b=>b.onclick=()=>{
   const i=+b.dataset.i,fb=$("#fb");
   if(i!==q.c){
    SND.no();$("#sheet").classList.add("shakeX");gone.add(i);
    const rest=[0,1,2,3].filter(k=>k!==q.c&&!gone.has(k));let clue=false;if(rest.length>1){gone.add(rest[Math.random()*rest.length|0]);clue=true}
    turn++;penalty();if(over)return;
    return render(`<div class="fbk bad"><b>${p.num}번 땡! ${PEN}초가 줄었어요.</b> ${clue?"단서: 오답 하나를 더 지웠어요.":""} 이제 <b>${P().num}번</b>이 도전해요.</div>`);
   }
   p.ok++;SND.ok();markOpts($("#sheet"),q,i);setN=step+1;swapChest({flip:step});setTimeout(SND.tick,160);
   fb.innerHTML=`<div class="fbk ok"><b>${p.num}번 정답!</b> ${esc(q.e)}</div>`;
   turn++;gone=new Set();
   if(step<PER-1){fb.insertAdjacentHTML("beforeend",`<div class="row" style="margin-top:10px;justify-content:flex-end"><button class="btn big" id="nx">다음 문제 (${P().num}번)</button></div>`);$("#nx").onclick=()=>{step++;render()};$("#nx").focus();return}
   fb.insertAdjacentHTML("beforeend",`<div class="keystrip"><span><b>다이얼 3칸 완성!</b> 자물쇠를 열어 보세요.</span><button class="btn ju big" id="key">자물쇠 열기</button></div>`);
   const kb=$("#key");kb.focus();
   kb.onclick=()=>{kb.disabled=true;const idx=room;swapChest({opening:idx});tone(180,.2,"square",.15);
    setTimeout(()=>{if(over)return;got=idx+1;swapChest({land:idx});SND.open();
     const strip=app.querySelector(".keystrip");
     strip.innerHTML=`<span>철컥! 자물쇠가 열리고 열쇠 글자 <b class="kchar">${CODE[idx]}</b> 가 나왔어요!</span><button class="btn big" id="nr">${idx<3?"다음 자물쇠로":"궤짝 뚜껑 열기"}</button>`;
     $("#nr").onclick=()=>{room++;step=0;setN=0;render()};$("#nr").focus()},RM()?0:520)};
  });
 }
 function drawLid(msg=""){
  vault(head("마지막 · 궤짝 뚜껑")+chestHtml()+`<div class="sheet" id="door" style="align-items:center;text-align:center">
   <p class="vq" style="font-size:clamp(20px,2.4vw,26px)">자물쇠 4개가 모두 열렸어요! 열쇠 글자를 바른 순서로 눌러 뚜껑을 여세요.</p>
   <div class="fbk hint" style="width:100%;text-align:left"><b>뜻 힌트</b> · ${esc(WORD.d)}</div>
   <div class="wslots">${[0,1,2,3].map(i=>`<button class="wslot ${picked[i]!=null?"on":""}" data-k="${i}" ${picked[i]==null?"disabled":""} aria-label="${i+1}번째 칸">${picked[i]!=null?CODE[picked[i]]:""}</button>`).join("")}</div>
   <p class="muted">모두 함께 의논해요. 잘못 놓은 글자는 위 칸을 누르면 빠져요.</p>
   <div class="wtiles">${CODE.map((c,i)=>`<button class="wtile" data-t="${i}" ${picked.includes(i)?"disabled":""}>${c}</button>`).join("")}</div>
   <div style="width:100%">${msg}</div></div>`);
  app.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{
   picked.push(+b.dataset.t);SND.tick();
   if(picked.length===4){
    if(picked.map(i=>CODE[i]).join("")===WORD.w)return win();
    picked=[];SND.no();penalty();if(over)return;
    drawLid(`<div class="fbk bad"><b>뚜껑이 꿈쩍도 안 해요. ${PEN}초가 줄었어요.</b> 뜻 힌트를 다시 읽고 순서를 바꿔 보세요.</div>`);$("#chest").classList.add("shakeX");return}
   drawLid()});
  app.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{picked.splice(+b.dataset.k,1);SND.tick();drawLid()});
 }
 function result(ok){
  over=true;clearInterval(tk);
  const rows=[...S.players].sort((a,b)=>b.ok-a.ok);
  vault(`<div class="vhead"><h2>${ok?"탈출 성공!":"시간 초과!"}</h2><span class="timer">${fmt(left)}</span></div>${chestHtml()}<div class="sheet" style="align-items:center;text-align:center">
   <div class="bigstamp">${ok?"탈출":"실패"}</div>
   <p class="vq">${ok?`${fmt(LIMIT-left)} 만에 비밀 궤짝을 열었어요!`:"아쉽게도 시간이 다 되었어요."}</p>
   <div class="fbk ${ok?"ok":"hint"}" style="width:100%;text-align:left"><b>궤짝 속 두루마리: ${esc(WORD.w)}</b> · ${esc(WORD.d)}. ${esc(WORD.e)}</div>
   <div class="rank" style="width:100%">${rows.map(p=>`<div style="--pc:${p.c}"><i>${p.num}</i>${p.num}번<em>정답 ${p.ok}개</em></div>`).join("")}</div>
   <div class="row" style="justify-content:center"><button class="btn ghost" id="fTopic">다른 게임 고르기</button><button class="btn ju" id="fNew">새로 뽑아서 하기</button><button class="btn big" id="fAgain">같은 선수로 다시</button></div></div>`);
  $("#fAgain").onclick=()=>startGame();$("#fNew").onclick=()=>{S.players=[];setup()};$("#fTopic").onclick=()=>topicView(t);
 }
 function win(){
  result(true);SND.win();confetti();if(RM())return;
  const o=document.createElement("div");o.className="opening";
  o.innerHTML=`<div class="bigchest"><div class="glow"></div><div class="scroll">${esc(WORD.w)}</div><div class="blid"></div><div class="bbody"><span class="bk"></span></div></div>`;
  document.body.appendChild(o);setTimeout(()=>{o.classList.add("go");SND.open()},350);
  setTimeout(()=>o.classList.add("fade"),2600);setTimeout(()=>o.remove(),3100);o.onclick=()=>o.remove();
 }
 function fail(){if(over)return;SND.no();result(false)}
 startScreen();
}

/* ══ 3. 기차 경주 : 기존 「조선 역사 게임방」 경인선 레이스 — 화면을 나눠 각자 자기 칸을 터치해 답해요 ══ */
const RGOAL=10,FREEZE=5;
function raceGame(){
 const t=S.topic;let over=true,alive=true;
 const PD=["#8f2d1c","#1d4e85","#a67812","#55298f"];
 const loco=p=>`<span class="loco"><i class="cab"></i><i class="boiler"></i><i class="chim"></i><i class="wh w1"></i><i class="wh w2"></i><i class="wh w3"></i><i class="num">${p.num}</i></span>`;
 const ps=S.players.map((p,i)=>({p,d:PD[i],pos:0,pool:shuffle(t.quiz),qi:0,q:null,opts:null,frozen:false}));
 const nextQ=r=>{if(r.qi>=r.pool.length){r.pool=shuffle(t.quiz);r.qi=0}r.q=r.pool[r.qi++];r.opts=shuffle(r.q.a.map((a,k)=>({t:a,right:k===r.q.c,dis:false})))};
 ps.forEach(nextQ);
 app.innerHTML=`<div class="gtop"><h1>기차 경주</h1><span class="muted">${esc(t.title)} · 먼저 ${RGOAL}역에 닿으면 우승</span><span class="sp"></span><button class="btn ghost" id="quit">그만하기</button></div>
 <div class="race"><div class="track">${ps.map((r,i)=>`<div class="rail" style="--c:${r.p.c};--d:${r.d}"><span class="lname2">${r.p.num}번 기차</span>
  <div class="rails"></div><span class="stn s">출발</span><span class="stn e">도착</span><div class="train" id="tr${i}" style="--p:0">${loco(r.p)}</div></div>`).join("")}</div>
 <div class="lanes" style="--n:${ps.length}">${ps.map((r,i)=>`<div class="pp" id="pp${i}" style="--c:${r.p.c}"></div>`).join("")}</div>
 <p class="muted" style="margin:0">각자 자기 칸의 문제만 풀어요. 문제는 사람마다 달라요. 틀리면 ${FREEZE}초 동안 석탄을 보충하느라 멈추고, 그동안 힌트를 읽고 다시 풀어요.</p></div>`;
 $("#quit").onclick=()=>{alive=false;topicView(t)};
 const live=()=>alive&&document.getElementById("pp0");
 function paint(i){
  const r=ps[i],el=$("#pp"+i);if(!el)return;
  el.innerHTML=`<div class="ph"><span class="pbadge">${r.p.num}번</span><span class="pcnt">${r.pos} / ${RGOAL}역</span></div>
   <p class="pq">${esc(r.q.q)}</p>
   <div class="pwrap"><div class="pch">${r.opts.map((o,k)=>`<button data-k="${k}" ${o.dis||over?"disabled":""} class="${o.dis?"wrong":""}">${esc(o.t)}</button>`).join("")}</div>
   <div class="frz"><div class="frzin"><span class="frzt">석탄 보충 중! <b id="fz${i}">${FREEZE}</b>초</span><p class="frzh"><b>힌트</b>${esc(r.q.e)}</p></div></div></div>`;
  el.classList.toggle("frozen",r.frozen);
  el.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>answer(i,+b.dataset.k));
 }
 function floatText(el,txt,col){if(RM()||!el)return;const rc=el.getBoundingClientRect(),f=document.createElement("span");f.className="float";f.textContent=txt;f.style.color=col;f.style.left=(rc.left+rc.width/2)+"px";f.style.top=(rc.top+rc.height/3)+"px";document.body.appendChild(f);setTimeout(()=>f.remove(),1050)}
 function puff(tr){if(RM())return;const rc=tr.getBoundingClientRect();for(let j=0;j<3;j++){const s=document.createElement("span");s.className="puff";s.style.left=(rc.left+rc.width*.78)+"px";s.style.top=rc.top+"px";s.style.animationDelay=(j*.12)+"s";document.body.appendChild(s);setTimeout(()=>s.remove(),1300)}}
 function answer(i,k){
  const r=ps[i];if(over||r.frozen)return;const o=r.opts[k],el=$("#pp"+i);
  if(o.right){
   r.pos++;r.p.ok++;r.p.pos=r.pos;SND.ok();const tr=$("#tr"+i);if(tr){tr.style.setProperty("--p",Math.min(1,r.pos/RGOAL));puff(tr)}
   if(r.pos>=RGOAL)return win(i);
   floatText(el,"+1역","#2f8a4f");nextQ(r);paint(i);
  }else{
   o.dis=true;r.frozen=true;SND.no();paint(i);el.classList.remove("shakeX");void el.offsetWidth;el.classList.add("shakeX");
   let n=FREEZE;const tm=setInterval(()=>{n--;const f=$("#fz"+i);if(f)f.textContent=n;
    if(n<=0||!live()||over){clearInterval(tm);if(!live())return;r.frozen=false;paint(i)}},1000);S.timers.push(tm);
  }
 }
 function countdown(){
  const o=document.createElement("div");o.className="count";document.body.appendChild(o);let n=3;
  const show=()=>{if(!live()){o.remove();return}
   if(n>0){o.innerHTML=`<span>${n}</span>`;SND.tick();n--;setTimeout(show,800)}
   else{o.innerHTML=`<span>출발!</span>`;tone(880,.4,"square",.12);over=false;ps.forEach((_,i)=>paint(i));setTimeout(()=>o.remove(),600)}};
  show();
 }
 function win(w){
  over=true;ps.forEach((_,i)=>{const el=$("#pp"+i);if(el){el.classList.remove("frozen");el.querySelectorAll("button").forEach(b=>b.disabled=true)}});
  const wp=ps[w].p;setTimeout(()=>{if(live())finish(`${wp.num}번 기차 도착!`,rankBy(x=>x.pos,x=>`${Math.min(x.pos,RGOAL)} / ${RGOAL}역`))},900);
 }
 ps.forEach((_,i)=>paint(i));countdown();
}

home();
}
