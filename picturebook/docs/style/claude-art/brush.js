// 크레파스 붓과 풀·꽃·나무 — 여우와 신 포도(art.html)에서 옮긴 것
let seed=7;const R=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},rr=(a,b)=>a+(b-a)*R();
const cv=document.getElementById('c'),g=cv.getContext('2d',{willReadFrequently:true});g.lineCap=g.lineJoin='round';
const hsl=(h,s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
/* ---------- 크레파스 도구 ---------- */
function curve(p,closed=true){const q=new Path2D(),n=p.length,at=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];q.moveTo(...p[0]);
 for(let i=0;i<(closed?n:n-1);i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);q.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1])}
 if(closed)q.closePath();const X=p.map(a=>a[0]),Y=p.map(a=>a[1]);q.box=[Math.min(...X)-15,Math.min(...Y)-15,Math.max(...X)+15,Math.max(...Y)+15];return q}
function ell(x,y,a,b=a,rot=0){const p=[];for(let i=0;i<12;i++){const t=i/12*Math.PI*2,u=Math.cos(t)*a,v=Math.sin(t)*b;p.push([x+u*Math.cos(rot)-v*Math.sin(rot),y+u*Math.sin(rot)+v*Math.cos(rot)])}return curve(p)}
// 굵기가 변하는 관(팔·다리·꼬리·나뭇가지)
function tube(P,W,t0=0,t1=1,c0=.9){const n=P.length,at=i=>P[Math.max(0,Math.min(n-1,i))],C=t=>{const u=t*(n-1),i=Math.min(n-2,Math.floor(u)),f=u-i,a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
  return[0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(3*b[k]-a[k]-3*c[k]+d[k])*f*f*f))},wd=t=>{const u=t*(W.length-1),i=Math.min(W.length-2,Math.floor(u));return W[i]+(W[i+1]-W[i])*(u-i)};
 const l=[],r=[],N=12;let e0,e1;for(let i=0;i<=N;i++){const t=t0+(t1-t0)*i/N,p=C(t),q=C(Math.min(1,t+.01)),o=C(Math.max(0,t-.01)),dx=q[0]-o[0],dy=q[1]-o[1],m=Math.hypot(dx,dy)||1,w=wd(t);l.push([p[0]-dy/m*w,p[1]+dx/m*w]);r.push([p[0]+dy/m*w,p[1]-dx/m*w]);if(!i)e0=[p[0]-dx/m*w*c0,p[1]-dy/m*w*c0];if(i==N)e1=[p[0]+dx/m*w*.9,p[1]+dy/m*w*.9]}
 return curve([e0,...l,e1,...r.reverse()])}
function hatch([x0,y0,x1,y1],[h,s,l],o){const n=(x1-x0)*(y1-y0)/(o.sp||30),K=Math.min(28,Math.ceil(n/10));
 for(let k=0;k<K;k++){g.strokeStyle=hsl(h+rr(-6,6),s,Math.max(4,Math.min(99,l+rr(-1,1)*(o.v??9))),rr(.25,.55));g.lineWidth=rr(1,o.w||3.4);g.beginPath();
  for(let i=0;i<n/K;i++){const x=rr(x0,x1),y=rr(y0,y1),a=(o.ang??-.75)+rr(-.2,.2),L=rr(.5,1)*(o.len||20),c=Math.cos(a)*L/2,q=Math.sin(a)*L/2;g.moveTo(x-c,y-q);g.lineTo(x+rr(-1.5,1.5),y+rr(-1.5,1.5));g.lineTo(x+c,y+q)}g.stroke()}}
function fill(p,c,o={}){const b=p.box,w=b[2]-b[0],h=b[3]-b[1],sc=o.shc||[c[0]-6,c[1],c[2]*.72];g.save();g.clip(p);g.fillStyle=hsl(...c);g.fillRect(b[0],b[1],w,h);hatch(b,c,o);
 if(o.sh!==0){const F=o.flat?0:1,k=o.sh||1;if(F){const G=g.createLinearGradient(b[2]-w*.1,b[1],b[0]+w*.2,b[3]);G.addColorStop(0,hsl(c[0]+4,c[1],Math.min(98,c[2]+16),.55));G.addColorStop(.45,hsl(c[0],c[1],c[2],0));G.addColorStop(1,hsl(...sc,.6*Math.min(1,k)));g.fillStyle=G;g.fillRect(b[0],b[1],w,h)}
  for(let m=0;m<10;m++){g.strokeStyle=hsl(...sc,rr(.2,.45));g.lineWidth=rr(1.2,3.2);g.beginPath();for(let i=0;i<w*h/300*k;i++){const x=rr(b[0],b[2]),y=rr(b[1],b[3]),q=(1-(x-b[0])/w)*.45+(y-b[1])/h*.8-.5;if(R()>q*1.3)continue;const a=(o.ang??-.75)+rr(-.2,.2),L=rr(7,18),u=Math.cos(a)*L/2,v=Math.sin(a)*L/2;g.moveTo(x-u,y-v);g.lineTo(x+u,y+v)}g.stroke()}}
 g.restore();if(o.ol!==0)line(p,o.ol||[c[0]-6,60,16],o.lw||5)}
function line(p,c=[20,50,13],w=5){for(let i=0;i<4;i++){g.save();g.translate(rr(-1,1),rr(-1,1));g.strokeStyle=hsl(...c,.55);g.lineWidth=w*rr(.6,1);g.stroke(p);g.restore()}}
const L=(P,c,w)=>line(curve(P,false),c,w);
function soft(x,y,a,b,c,al){g.save();g.translate(x,y);g.scale(a,b);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,hsl(...c,al));q.addColorStop(1,hsl(...c,0));g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()}
function shadow(x,y,a,b=13){g.lineWidth=2.6;for(let k=0;k<3;k++){g.strokeStyle=hsl(120,60,14,.3);g.beginPath();for(let i=0;i<a*.9;i++){const t=rr(0,6.28),r=Math.sqrt(R()),X=x+Math.cos(t)*r*a,Y=y+Math.sin(t)*r*b;g.moveTo(X-11,Y+2);g.lineTo(X+11,Y-2)}g.stroke()}}
/* ---------- 자연 ---------- */
function clump(x,y,a,b,h=112,l=40){const q=new Path2D(),e=(X,Y,A,B)=>{q.moveTo(X+A,Y);q.ellipse(X,Y,A,B,0,0,6.2832)};q.box=[x-a*1.25,y-b*1.25,x+a*1.25,y+b*1.25];e(x,y,a*.88,b*.88);const m=Math.max(7,Math.round((a+b)/19)),o=rr(0,1);
 for(let i=0;i<m;i++){const t=o+i/m*6.283,r=(a+b)/m*rr(1.15,1.6);e(x+Math.cos(t)*a*.82,y+Math.sin(t)*b*.82,r,r*.9)}
 line(q,[132,60,15],9);fill(q,[h,58,l],{v:11,w:4,sp:20,shc:[142,62,20],ol:0});g.save();g.clip(q);
 for(let k=0;k<2;k++)for(let i=0;i<a*b/420;i++){const t=rr(0,6.28),r=Math.sqrt(R())*.95,X=x+Math.cos(t)*a*r,Y=y+Math.sin(t)*b*r;g.strokeStyle=k?hsl(rr(74,95),70,rr(52,64),.75):hsl(142,60,18,.5);if(k&&(Y-y)/b-(X-x)/a*.5>.25)continue;g.lineWidth=rr(2,4);g.beginPath();g.arc(X,Y,rr(6,13),3.6,5.8);g.stroke()}g.restore()}
function flower(x,y,r,h,s=88,l=62){L([[x,y],[x+rr(-5,5),y+r*2.4]],[125,55,24],4.5);fill(ell(x+r*.5,y+r*1.7,r*.5,r*.2,-.6),[110,55,40],{sh:0,lw:3});const o=rr(0,1);for(let i=0;i<5;i++){const t=o+i*1.2566;fill(ell(x+Math.cos(t)*r*.6,y+Math.sin(t)*r*.6,r*.5,r*.38,t),[h,s,l],{len:8,sp:12,lw:3,ol:[h-6,65,30],sh:.5})}fill(ell(x,y,r*.34),[45,95,56],{len:6,sp:12,lw:3,ol:[28,70,28],sh:0})}
function tuft(x,y,k=1){for(let j=-2;j<3;j++)L([[x+j*5*k,y],[x+j*11*k,y-rr(14,27)*k]],[122,58,27],3.2)}
function fringe(x0,x1,y,h=20){for(let k=0;k<14;k++){g.strokeStyle=hsl(rr(84,122),62,rr(28,50),.85);g.lineWidth=rr(2.5,4.5);g.beginPath();for(let i=0;i<(x1-x0)/28;i++){const x=rr(x0,x1),Y=y+rr(-5,10);g.moveTo(x,Y+8);g.quadraticCurveTo(x+rr(-3,3),Y-h*.5,x+rr(-11,11),Y-rr(.5,1.3)*h)}g.stroke()}}
function cloud(x,y,k){fill(curve([[-120,30],[-112,-2],[-78,-16],[-58,-46],[-18,-60],[24,-50],[46,-24],[88,-22],[118,6],[110,36],[0,42]].map(a=>[x+a[0]*k,y+a[1]*k])),[205,40,98],{v:2,shc:[206,62,84],sh:.8,ol:[206,55,72],lw:3})}
function sun(x,y){soft(x,y,190,190,[50,100,78],.85);for(let i=0;i<16;i++){const t=i*.3927;L([[x+Math.cos(t)*70,y+Math.sin(t)*70],[x+Math.cos(t)*rr(94,118),y+Math.sin(t)*rr(94,118)]],[45,98,60],6)}fill(ell(x,y,53),[50,98,65],{ol:[40,88,48],shc:[38,98,58]})}
function trail(P,W){fill(tube(P,W),[38,62,72],{len:26,v:8,shc:[30,55,55],sh:.7,ol:[30,48,42],lw:4,ang:-.3})}
function tufts(n){for(let i=0;i<n;i++)tuft(rr(20,1580),rr(740,885))}
const BARK=[26,48,42],BO={ang:1.5,len:42,v:11,sp:16,shc:[18,52,22],ol:[18,55,14],lw:6};
function trunk(P,W,c0){fill(tube(P,W,0,1,c0),BARK,BO)}
function wood(x,k=1){trunk([[x,672],[x-3*k,560],[x-6*k,400],[x+8*k,180],[x,-90]],[84*k,52*k,45*k,42*k,40*k],.12);for(let i=0;i<5;i++){const X=x+rr(-28,28)*k;L([[X,rr(200,400)],[X+rr(-5,5),rr(430,480)],[X+rr(-5,5),rr(520,600)]],[18,52,20],3)}fringe(x-95*k,x+95*k,664,24)}
