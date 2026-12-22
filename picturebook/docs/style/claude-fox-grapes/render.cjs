// node render.cjs [표지·장면 이름…] — art.html 을 그려 이 폴더에 webp(1600×900)로 저장한다. 크롬 필요.
const path=require('path'),fs=require('fs');const {chromium}=require(path.join(__dirname,'../../../../game/node_modules/playwright'));
const all=['cover','p01','p02','p03','p04','p05','p06','p07','p08','char'],want=process.argv.slice(2).length?process.argv.slice(2):all;
(async()=>{const b=await chromium.launch({channel:'chrome'});const q=[...want];
await Promise.all([1,2,3].map(async()=>{for(let s;s=q.shift();){const p=await b.newPage({viewport:{width:1600,height:900}});p.on('pageerror',e=>console.log(s,'오류',e.message));
 try{await p.goto('file:///'+path.join(__dirname,'art.html').replace(/\\/g,'/')+'?s='+s,{waitUntil:'commit'});await p.waitForFunction(()=>document.title=='done',null,{timeout:25000});
 const u=await p.evaluate(()=>document.getElementById('c').toDataURL('image/webp',.72));const f=Buffer.from(u.split(',')[1],'base64');fs.writeFileSync(path.join(__dirname,s+'.webp'),f);console.log(s,Math.round(f.length/1024)+'KB')}catch(e){console.log(s,'실패',e.message.split('\n')[0])}await p.close()}}));
// 한눈에 보기
const p=await b.newPage({viewport:{width:1600,height:Math.ceil(want.length/2)*450}});await p.setContent('<body style="margin:0;display:grid;grid-template-columns:1fr 1fr">'+want.map(s=>`<img style="width:100%;display:block" src="data:image/webp;base64,${fs.readFileSync(path.join(__dirname,s+'.webp')).toString('base64')}">`).join(''));await p.waitForTimeout(400);await p.screenshot({path:process.env.SHEET||path.join(__dirname,'한눈에.png')});await b.close()})()
