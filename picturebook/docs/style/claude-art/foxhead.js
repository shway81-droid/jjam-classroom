// 여우·늑대 머리와 팔다리
let OR=[24,92,56];let OO={shc:[15,85,42],ol:[14,65,15],lw:6,len:15,sp:16,v:7};let WH=[38,70,95];let WO={shc:[28,48,80],ol:[14,65,15],lw:6,len:13,sp:16,v:3};let DK=[16,42,24];let DO={shc:[14,45,14],ol:[14,50,9],lw:6,len:10,sp:14,v:6};const INK=[14,60,11];
function limb(P,W,sock,joint){fill(tube(P,W),OR,OO);fill(tube(P,W.map(w=>w+1),sock,1),DK,DO);if(joint)fill(ell(P[0][0],P[0][1],W[0]*.98),OR,{...OO,sh:0,ol:0})}
function leg(h,k,f,a=0,j){limb([h,k,f],[33,27,20],.6,j);const c=[f[0]+13*Math.cos(a),f[1]+13*Math.sin(a)+3];fill(ell(...c,33,18,a),DK,DO);for(const d of[14,24])L([[c[0]+d*Math.cos(a)+3*Math.sin(a),c[1]+d*Math.sin(a)-1],[c[0]+(d+2)*Math.cos(a)-10*Math.sin(a),c[1]+d*Math.sin(a)+10*Math.cos(a)]],[20,30,46],3)}
function arm(s,e,h,j){limb([s,e,h],[21,18,16],.58,j);const a=Math.atan2(h[1]-e[1],h[0]-e[0]);fill(ell(h[0]+8*Math.cos(a),h[1]+8*Math.sin(a),22,19,a),DK,DO);for(const d of[-6,5])L([[h[0]+17*Math.cos(a)-d*Math.sin(a),h[1]+17*Math.sin(a)+d*Math.cos(a)],[h[0]+27*Math.cos(a)-d*Math.sin(a),h[1]+27*Math.sin(a)+d*Math.cos(a)]],[20,30,46],3)}
function tail(P){const W=[15,36,54,56,38,6],T=tube(P,W);fill(T,OR,OO);g.save();g.clip(T);const t=tube(P,W.map(w=>w+14),.66,1);fill(t,WH,{...WO,ol:0});g.restore();const n=tube(P,W,.655,.665);const a=n.box,cx=(a[0]+a[2])/2,cy=(a[1]+a[3])/2;line(T,OO.ol,6)}
function head(o={}){const e=o.eye||'open',m=o.mouth||'smile',gx=o.gx||0,gy=o.gy||0,ear=o.ear||0;
 const E=(P,I,c,r)=>{g.save();g.translate(...c);g.rotate(r);g.translate(-c[0],-c[1]);const p=curve(P);fill(p,OR,OO);g.save();g.clip(p);fill(curve([[P[2][0]-60,P[2][1]-30],[P[2][0]+60,P[2][1]-30],[P[2][0]+50,P[2][1]+44],[P[2][0],P[2][1]+56],[P[2][0]-50,P[2][1]+42]]),DK,{...DO,ol:0});g.restore();fill(curve(I),[18,62,82],{shc:[14,55,64],ol:0,len:10,sp:12});line(p,OO.ol,6);g.restore()};
 E([[24,-70],[40,-132],[66,-178],[90,-134],[98,-50]],[[46,-78],[54,-122],[67,-146],[80,-118],[82,-64]],[60,-70],ear*.6);
 E([[-84,-48],[-92,-122],[-80,-186],[-38,-142],[2,-80]],[[-66,-62],[-74,-118],[-70,-152],[-46,-122],[-22,-80]],[-40,-70],-ear);
 const H=curve([[-26,-94],[34,-94],[78,-66],[98,-26],[116,4],[146,20],[150,44],[122,66],[78,86],[20,98],[-44,94],[-86,78],[-132,76],[-112,48],[-130,24],[-104,4],[-96,-36],[-72,-74]]);
 fill(H,OR,OO);g.save();g.clip(H);fill(curve([[-150,70],[-112,44],[-70,28],[-34,34],[4,40],[42,28],[66,6],[92,4],[120,8],[160,16],[165,60],[90,110],[0,120],[-90,110]]),WH,{...WO,ol:0});fill(curve([[78,-6],[104,-4],[90,-40],[70,-92],[46,-92],[58,-40]]),[OR[0]+5,OR[1],OR[2]+8],{...OO,ol:0,sh:0});g.restore();line(H,OO.ol,6.5);
 soft(-40,48,32,21,[6,95,66],.75);soft(96,40,17,13,[6,95,66],.5);
 const eyes=[[4,-10,17,24],[77,-14,14,22]];
 for(const[x,y,a,b]of eyes){if(e=='open'||e=='shine'||e=='side'){fill(ell(x,y,a+5,b+4),[45,40,98],{sh:0,v:1,ol:INK,lw:4.5});const X=x+gx*5,Y=y+gy*6;g.fillStyle=hsl(18,55,10);g.beginPath();g.ellipse(X,Y,a*.86,b*.8,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(X+a*.24,Y-b*.3,a*.34,b*.28,0,0,7);g.fill();g.beginPath();g.arc(X-a*.3,Y+b*.32,a*(e=='shine'?.24:.15),0,7);g.fill()}
  else if(e=='happy')L([[x-a-2,y+8],[x,y-12],[x+a+2,y+8]],INK,7);
  else if(e=='shut'){L([[x-a-4,y-2],[x,y+10],[x+a+4,y-4]],INK,7);L([[x-a-4,y-2],[x-a-11,y+6]],INK,4)}
  else if(e=='squeeze'){const d=x<40?1:-1;L([[x-14*d,y-14],[x+13*d,y]],INK,7);L([[x+13*d,y],[x-14*d,y+13]],INK,7)}}
 const br={up:[[-20,-52],[2,-64],[26,-56]],sad:[[-22,-44],[0,-56],[24,-64]],mad:[[-22,-62],[4,-56],[26,-42]]}[o.brow||'up'],b2={up:[[62,-54],[80,-62],[96,-50]],sad:[[58,-64],[78,-58],[95,-44]],mad:[[60,-42],[78,-56],[96,-62]]}[o.brow||'up'];L(br,INK,6);L(b2,INK,6);
 fill(ell(141,20,17,13,.25),[340,25,14],{sh:0,ol:[340,40,7],lw:4});g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(145,14,5,3,.3,0,7);g.fill();
 const mo=(P,t)=>{const p=curve(P);fill(p,[356,62,34],{sh:0,ol:INK,lw:5});g.save();g.clip(p);fill(ell(...t),[354,82,70],{sh:0,ol:0});g.restore();line(p,INK,5)};
 if(m=='smile'){L([[134,34],[124,54],[98,66],[66,62],[50,48]],INK,6)}
 if(m=='open'){mo([[128,46],[100,56],[62,48],[66,72],[88,90],[114,78]],[90,86,20,14]);L([[136,32],[130,46]],INK,5);L([[52,42],[62,49]],INK,5)}
 if(m=='pant'){mo([[126,46],[98,54],[64,50],[68,76],[92,90],[116,76]],[92,84,20,14]);fill(curve([[78,72],[106,70],[110,100],[96,116],[82,102]]),[354,82,72],{ol:[352,55,30],lw:4,sh:.5});L([[95,76],[96,98]],[352,60,50],3)}
 if(m=='sad')L([[134,34],[118,62],[96,58],[76,68]],INK,6);
 if(m=='wavy')L([[134,34],[122,58],[108,52],[94,62],[80,54],[64,62]],INK,6);
 if(m=='pout')L([[134,34],[126,54],[108,50],[90,56]],INK,6);
 if(o.drool)fill(curve([[116,72],[124,90],[122,104],[112,106],[106,94]]),[198,85,80],{sh:0,ol:[205,70,45],lw:3.5});
 if(o.sweat)for(const[x,y]of[[-128,-52],[-150,-14]])fill(curve([[x+8,y-18],[x+12,y+4],[x,y+13],[x-11,y+3]]),[198,85,78],{sh:0,ol:[205,70,42],lw:4})}
