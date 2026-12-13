/* AUBE — moteur de carte isométrique
   Repris de la « Carte d'Aube » : îles, ponts, déplacement au toucher (BFS), tri par profondeur.
   Nouveau : rendu net haute définition, villa moderne sur falaises, ciel calculé pour Paris, éclairage de nuit, armure. */
(function(){
'use strict';
const T=14,H=7,Z=14,N=28,IS=7;
const LAT=48.8566,LON=2.3522;
let OX=410,OY=110,Wl=820,Hl=570,Wv=820,K=1,S=1,DPR=1;const EXTRA=520;
const cam={x:0,y:0,z:1};let touching=0,camT=null;
const W=window.W={onArrive:null,onMove:null,state:{gold:{},armor:false},forceTime:null,ready:false};
W.camMoved=()=>Math.abs(cam.x)>2||Math.abs(cam.y)>2||Math.abs(cam.z-1)>.01;
W.resetCam=()=>{camT={x:0,y:0,z:1}};W.cam=cam;W.camT=()=>camT;

/* ---------- canvas ---------- */
let cv,main,ctx,sky,ground;
const P=(x,y,z=0)=>[OX+(x-y)*T,OY+(x+y)*H-z*Z];

/* ---------- lumière (ciel, nuit) ---------- */
const L={dk:0,warm:0,elev:30,am:true,top:'#4f7fb6',hor:'#b9d0e3',sea:'#3f6680'};
const hex=h=>{if(h[0]!=='#')return h.match(/[\d.]+/g).slice(0,3).map(Number);const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]};
const mixA=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rgb=a=>`rgb(${a.map(v=>Math.max(0,Math.min(255,Math.round(v)))).join(',')})`;
const NIGHT=hex('#141c30'),WARM=hex('#ff9a5a');
const cache=new Map();
function C(h,k=1){/* couleur éclairée selon l'heure */
 const key=h+k;let v=cache.get(key);if(v)return v;
 let a=hex(h).map(x=>x*k);
 a=mixA(a,WARM,L.warm*.13);
 a=mixA(a,NIGHT,L.dk*.58);
 v=rgb(a);cache.set(key,v);return v}
const sh=C;

/* ---------- soleil (Paris) ---------- */
function sunElev(date){const r=Math.PI/180,d=date.getTime()/864e5-10957.5;
 const g=(357.529+.98560028*d)*r,q=280.459+.98564736*d,Lm=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*r,e=(23.439-3.6e-7*d)*r;
 const ra=Math.atan2(Math.cos(e)*Math.sin(Lm),Math.cos(Lm)),dec=Math.asin(Math.sin(e)*Math.sin(Lm));
 let gmst=(18.697374558+24.06570982441908*d)%24;if(gmst<0)gmst+=24;
 const ha=(gmst*15+LON)*r-ra,la=LAT*r;
 return Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha))/r}
function sunTimes(day){/* lever / coucher du jour (heure locale de l'appareil) */
 const d0=new Date(day.getFullYear(),day.getMonth(),day.getDate()).getTime();let rise=null,set=null,prev=sunElev(new Date(d0));
 for(let m=2;m<=1440;m+=2){const t=new Date(d0+m*6e4),e=sunElev(t);
  if(prev<-.833&&e>=-.833&&!rise)rise=t;if(prev>=-.833&&e<-.833&&!set)set=t;prev=e}
 return{rise,set}}
W.sunTimes=sunTimes;
const NOW=()=>W.forceTime?new Date(W.forceTime):new Date();
const KEYS={/* [élévation, haut du ciel, horizon, mer] */
 am:[[-18,'#0a0f1c','#1a2436','#0b1520'],[-6,'#1b2440','#43466a','#17212f'],[0,'#3d4a72','#e7a37e','#33445a'],[8,'#5f7fae','#f2cfa6','#425b72'],[20,'#4f7fb6','#bcd2e4','#3a6280']],
 pm:[[-18,'#0a0f1c','#1a2436','#0b1520'],[-6,'#1c1f3d','#6a4462','#1a2031'],[0,'#3b3d6e','#e77d4f','#3a3c56'],[8,'#56709f','#f0a868','#465a72'],[20,'#4f7fb6','#bcd2e4','#3a6280']]};
function light(){const now=NOW(),e=sunElev(now),e2=sunElev(new Date(now.getTime()+6e5));
 const ks=KEYS[e2>=e?'am':'pm'];let a=ks[0],b=ks[ks.length-1],t=0;
 if(e<=ks[0][0]){a=b=ks[0]}else if(e>=b[0]){a=b}else for(let i=0;i<ks.length-1;i++)if(e>=ks[i][0]&&e<ks[i+1][0]){a=ks[i];b=ks[i+1];t=(e-a[0])/(b[0]-a[0]);break}
 const m=i=>rgb(mixA(hex(a[i]),hex(b[i]),t));
 const dk=Math.max(0,Math.min(1,(4-e)/14)),warm=Math.max(0,1-Math.abs(e-2)/9)*(e2>=e?.7:1);
 const changed=Math.abs(dk-L.dk)>.02||Math.abs(warm-L.warm)>.03||L.top!==m(1);
 Object.assign(L,{elev:e,am:e2>=e,top:m(1),hor:m(2),sea:m(3),dk,warm});
 return changed}
W.light=L;

/* ---------- primitives ---------- */
function poly(pts,c,stroke=true){ctx.beginPath();pts.forEach(([x,y,z],i)=>{const[a,b]=P(x,y,z);i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.closePath();ctx.fillStyle=c;ctx.fill();if(stroke){ctx.strokeStyle=c;ctx.lineWidth=.5;ctx.stroke()}}
function box(x,y,z,w,d,h,c){poly([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],sh(c,.74));poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],sh(c,.88));poly([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],sh(c,1.06))}
function sides(x,y,w,d,zt,zb,cl,cr){poly([[x,y+d,zt],[x+w,y+d,zt],[x+w,y+d,zb],[x,y+d,zb]],cl);poly([[x+w,y,zt],[x+w,y+d,zt],[x+w,y+d,zb],[x+w,y,zb]],cr)}
function ell(cx,cy,rx,ry,c){ctx.beginPath();ctx.ellipse(cx,cy,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function tile(i,j,c,z=0){poly([[i,j,z],[i+1,j,z],[i+1,j+1,z],[i,j+1,z]],c)}
function glow(cx,cy,r,col,a){if(a<=.01)return;const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,col.replace('A',a));g.addColorStop(1,col.replace('A',0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill()}
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

/* ---------- monde ---------- */
const ISL={biblio:[0,20],bureau:[0,10],sport:[10,0],place:[10,10],maison:[10,20],coffre:[20,10],cuisine:[20,0]};
W.ISL=ISL;
const ROOMS={/* sol (2 tons), murs arrière gauche / droit : c béton, g verre, w bois */
 sport:{floor:['#4b5058','#51565e'],wl:'cgwwc',wr:'cgwwc'},
 cuisine:{floor:['#a4a7ab','#9da0a4'],wl:'cggcw',wr:'cwwwg'},
 bureau:{floor:['#9b7653','#94704e'],wl:'cggww',wr:'cwwgg'},
 biblio:{floor:['#7c5a40','#76553b'],wl:'wwwwg',wr:'cwwwg'},
 maison:{floor:['#b08a63','#a98460'],wl:'cwwwg',wr:'gcccg'},
 coffre:{floor:['#5c6068','#565a62'],wl:'ccccc',wr:'cccgc'}};
const BR=[[7,13,'x'],[13,7,'y'],[17,13,'x'],[13,17,'y'],[3,17,'y'],[7,23,'x'],[17,3,'x'],[23,7,'y']];
const walk=[...Array(N)].map(()=>Array(N).fill(false)),edges=new Set(),objs=[];
for(const k in ISL){const[x0,y0]=ISL[k];for(let i=0;i<IS;i++)for(let j=0;j<IS;j++)walk[x0+i][y0+j]=true}
BR.forEach(([x,y,d])=>{for(let a=0;a<3;a++)for(let b=0;b<2;b++){const i=d==='x'?x+a:x+b,j=d==='x'?y+b:y+a;walk[i][j]=true}});
const block=(x,y)=>{walk[x][y]=false};
const cut=(a,b,c,d)=>{edges.add(`${a},${b},${c},${d}`);edges.add(`${c},${d},${a},${b}`)};
const add=(k,d)=>objs.push({k,d});
const HW=1.75;/* hauteur des murs */

/* ---------- fond : ciel, horizon, mer ---------- */
function drawSky(){const hz=OY+95;
 let g=ctx.createLinearGradient(0,0,0,hz);g.addColorStop(0,L.top);g.addColorStop(1,L.hor);ctx.fillStyle=g;ctx.fillRect(0,0,Wl,hz+1);
 seed=11;if(L.dk>.05)for(let i=0;i<140;i++){const x=rnd()*Wl,y=rnd()*hz*.92,r=rnd()<.1?1.1:.6;ctx.fillStyle=`rgba(235,240,255,${(L.dk*(.35+rnd()*.6)).toFixed(2)})`;ctx.fillRect(x,y,r,r)}
 const now=NOW(),st=sunTimes(now);
 if(L.elev>-8&&st.rise&&st.set){const f=(now-st.rise)/(st.set-st.rise),sx=Wv*(.08+.84*Math.min(1,Math.max(0,f))),sy=hz-Math.max(-12,L.elev)*7.5;
  glow(sx,sy,90,'rgba(255,190,120,A)',.35*(1-L.dk*.6));ell(sx,sy,9,9,L.elev<6?'#ffc58a':'#fff3d6')}
 else{const mx=Wv*.78,my=hz*.32;glow(mx,my,50,'rgba(190,210,255,A)',.18);ell(mx,my,7,7,'#e9eefb');ell(mx+3,my-2,6.2,6.2,L.top)}
 /* falaises lointaines */
 const range=(base,amp,c,sd)=>{seed=sd;ctx.beginPath();ctx.moveTo(0,hz);let x=0;while(x<Wl+30){ctx.lineTo(x,base-amp*(.3+rnd()*.7));x+=18+rnd()*26}ctx.lineTo(Wl,hz);ctx.closePath();ctx.fillStyle=c;ctx.fill()};
 range(hz,16,rgb(mixA(hex(L.hor),hex('#2a3140'),.55)),5);range(hz,8,rgb(mixA(hex(L.hor),hex('#1f252f'),.7)),9);
 /* mer */
 const yb=Math.max(hz+40,Hl-BOT/S-60/S),pb=(yb-hz)/(Hl-hz);/* sous yb : couleur unie, identique au fond de la page */
 g=ctx.createLinearGradient(0,hz,0,Hl);g.addColorStop(0,rgb(mixA(hex(L.sea),hex(L.hor),.25)));g.addColorStop(.25*pb,L.sea);g.addColorStop(pb,rgb(hex(L.sea).map(v=>v*.62)));g.addColorStop(1,rgb(hex(L.sea).map(v=>v*.62)));ctx.fillStyle=g;ctx.fillRect(0,hz,Wl,Hl-hz);
 seed=3;for(let i=0;i<150;i++){const y=hz+3+rnd()*(yb-hz-12),w=3+rnd()*14*(.4+(y-hz)/(yb-hz));ctx.fillStyle=`rgba(255,255,255,${(.05+.1*rnd()).toFixed(2)})`;ctx.fillRect(rnd()*Wl,y,w,.7)}
 if(L.elev>-6&&st.rise&&st.set){const f=(now-st.rise)/(st.set-st.rise),sx=Wv*(.08+.84*Math.min(1,Math.max(0,f)));
  for(let i=0;i<26;i++){const y=hz+2+i*4.5,w=(26-i*.6)*(.5+rnd());ctx.fillStyle=`rgba(255,200,140,${(.22*(1-i/26)*(1-L.dk)).toFixed(2)})`;ctx.fillRect(sx-w/2+(rnd()-.5)*8,y,w,1.2)}}}

/* ---------- îles en falaise ---------- */
function island(k){const[x0,y0]=ISL[k],S=IS;seed=x0*31+y0*17+5;
 const c=P(x0+S/2,y0+S/2);ell(c[0],c[1]+88,S*T*1.1,S*H*.8,'rgba(5,15,25,.28)');
 sides(x0+1.3,y0+1.3,S-2.6,S-2.6,-3.6,-5.6,C('#2f3339'),C('#272b30'));
 sides(x0+.6,y0+.6,S-1.2,S-1.2,-2,-3.6,C('#3c4047'),C('#33373d'));
 sides(x0,y0,S,S,-.35,-2,C('#4d5159'),C('#42464d'));
 /* strates et éclats de roche */
 for(let i=0;i<70;i++){const u=rnd()*S,v=-.5-rnd()*1.4,left=rnd()<.5;const[p,q]=left?P(x0+u,y0+S,v):P(x0+S,y0+u,v);ctx.fillStyle=rnd()<.55?'rgba(0,0,0,.22)':'rgba(255,255,255,.07)';ctx.fillRect(p,q,1.5+rnd()*4,1)}
 for(let i=0;i<40;i++){const u=.6+rnd()*(S-1.2),v=-2.1-rnd()*1.4,left=rnd()<.5;const[p,q]=left?P(x0+u,y0+S-.6,v):P(x0+S-.6,y0+u,v);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(p,q,1,2+rnd()*5)}
 /* écume au pied */
 const[fx,fy]=P(x0+S/2+.65,y0+S/2+.65,-5.6);ctx.strokeStyle='rgba(235,245,250,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(fx,fy-4,(S-2.6)*T*.98,(S-2.6)*H*.98,0,.05,Math.PI-.05);ctx.stroke();
 /* dalle béton */
 sides(x0,y0,S,S,0,-.35,C('#9a9ea4'),C('#8a8e94'));
 const isRoom=!!ROOMS[k];
 for(let i=0;i<S;i++)for(let j=0;j<S;j++){
  const inner=isRoom&&i>=1&&i<=5&&j>=1&&j<=5;if(inner)continue;
  if(k==='place')tile(x0+i,y0+j,C((i+j)%2?'#b3ada3':'#aaa59b'));
  else tile(x0+i,y0+j,C((i*3+j)%5===0?'#5b7553':(i+j)%2?'#56704f':'#5d7756'))}
 if(!isRoom){/* place : dalles + bassin */
  ctx.strokeStyle='rgba(0,0,0,.08)';ctx.lineWidth=.5;
  const[a,b]=P(x0+3.5,y0+3.5);ell(a,b,2.6*T*1.414,2.6*H*1.414,C('#c3bdb2'));ell(a,b,2.1*T*1.414,2.1*H*1.414,C('#a59f95'));
  poly([[x0+5.9,y0+.3,.01],[x0+6.85,y0+.3,.01],[x0+6.85,y0+2.7,.01],[x0+5.9,y0+2.7,.01]],C('#2a6683'));
  poly([[x0+6,y0+.4,.02],[x0+6.75,y0+.4,.02],[x0+6.75,y0+2.6,.02],[x0+6,y0+2.6,.02]],C(L.dk>.4?'#2f8fbf':'#3f8fb0'));return}
 const R=ROOMS[k],rx=x0+1,ry=y0+1;
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)tile(rx+i,ry+j,C(R.floor[(i+j)%2]));
 if(k==='bureau'||k==='maison'||k==='biblio'){/* lames de parquet */ctx.strokeStyle='rgba(0,0,0,.12)';ctx.lineWidth=.4;for(let s=0;s<=10;s++){const[a,b]=P(rx+s*.5,ry),[c2,d]=P(rx+s*.5,ry+5);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c2,d);ctx.stroke()}}
 if(k==='maison'||k==='biblio'){const[a,b]=P(rx+2.6,ry+2.6);ell(a,b,26,13,C(k==='maison'?'#8a8f96':'#6e3f34'));ell(a,b,22,11,C(k==='maison'?'#a0a5ac':'#7f4a3c'))}
 if(k==='sport')poly([[rx+1.2,ry+1.4,.01],[rx+3.8,ry+1.4,.01],[rx+3.8,ry+3.6,.01],[rx+1.2,ry+3.6,.01]],C('#3b4048'));}
function bridge(x,y,d){const L3=3;
 if(d==='x'){box(x-.2,y+.2,-.55,L3+.4,.22,.3,'#4a4f57');box(x-.2,y+1.58,-.55,L3+.4,.22,.3,'#4a4f57');for(let a=0;a<L3*3;a++)box(x+a/3+.02,y,-.14,.3,2,.14,a%2?'#7d5f45':'#735740')}
 else{box(x+.2,y-.2,-.55,.22,L3+.4,.3,'#4a4f57');box(x+1.58,y-.2,-.55,.22,L3+.4,.3,'#4a4f57');for(let a=0;a<L3*3;a++)box(x,y+a/3+.02,-.14,2,.3,.14,a%2?'#7d5f45':'#735740')}}

/* ---------- objets ---------- */
function post(x,y,h,c,w=.1){box(x-w/2,y-w/2,0,w,w,h,c)}
function rail(a,b,c,d){add((a+c)/2+(b+d)/2,()=>{post(a,b,.62,'#5d636b',.07);post(c,d,.62,'#5d636b',.07);poly([[a,b,.1],[c,d,.1],[c,d,.58],[a,b,.58]],'rgba(190,215,235,.16)',false);poly([[a,b,.56],[c,d,.56],[c,d,.62],[a,b,.62]],C('#6b7179'))})}
function fenceSeg(a,b,c,d){add((a+c)/2+(b+d)/2,()=>{poly([[a,b,0],[c,d,0],[c,d,.6],[a,b,.6]],'rgba(190,215,235,.2)',false);poly([[a,b,.58],[c,d,.58],[c,d,.65],[a,b,.65]],C('#5d636b'));post(a,b,.66,'#4a4f57',.06)})}
function ledLine(x1,y1,z1,x2,y2,z2,a){if(a<=.02)return;const[p,q]=P(x1,y1,z1),[r,s]=P(x2,y2,z2);ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(255,196,120,${(a*.9).toFixed(2)})`;ctx.lineWidth=1.1;ctx.shadowColor='rgba(255,180,100,.9)';ctx.shadowBlur=8*K;ctx.beginPath();ctx.moveTo(p,q);ctx.lineTo(r,s);ctx.stroke();ctx.restore()}
function wallSeg(side,rx,ry,j,type){/* side 'l' : plan x=rx ; 'r' : plan y=ry */
 const key=side==='l'?rx+ry+j+.5:rx+j+ry+.5;
 add(key,()=>{const g=type==='g',wd=type==='w',col=wd?'#6f523a':'#8e9196';
  const bx=(z,h,c)=>side==='l'?box(rx-.14,ry+j,z,.14,1,h,c):box(rx+j,ry-.14,z,1,.14,h,c);
  const face=(z1,z2,c)=>side==='l'?poly([[rx,ry+j,z1],[rx,ry+j+1,z1],[rx,ry+j+1,z2],[rx,ry+j,z2]],c,false):poly([[rx+j,ry,z1],[rx+j+1,ry,z1],[rx+j+1,ry,z2],[rx+j,ry,z2]],c,false);
  if(g){bx(0,.08,'#3a3e44');bx(HW-.1,.1,'#3a3e44');
   face(.08,HW-.1,L.dk>.5?`rgba(18,28,48,${(.55+L.dk*.3).toFixed(2)})`:`rgba(150,185,210,${(.42-L.dk*.15).toFixed(2)})`);
   /* reflet */const s=side==='l';poly(s?[[rx,ry+j+.25,.2],[rx,ry+j+.4,.2],[rx,ry+j+.75,HW-.3],[rx,ry+j+.6,HW-.3]]:[[rx+j+.25,ry,.2],[rx+j+.4,ry,.2],[rx+j+.75,ry,HW-.3],[rx+j+.6,ry,HW-.3]],'rgba(255,255,255,.08)',false);
   if(s)post(rx-.03,ry+j,HW,'#3a3e44',.05);else post(rx+j,ry-.03,HW,'#3a3e44',.05)}
  else{bx(0,HW,col);
   if(wd){ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=.5;for(let s=1;s<6;s++){const[a,b]=side==='l'?P(rx,ry+j+s/6,0):P(rx+j+s/6,ry,0),[c2,d]=side==='l'?P(rx,ry+j+s/6,HW):P(rx+j+s/6,ry,HW);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c2,d);ctx.stroke()}}
   else{if((rx*3+ry+j+(side==='l'?1:0))%3===0){const ART=['#8a5a44','#4f6a7a','#b39b72','#5d6b4f'],ac=ART[(rx+j)%4],fr=(u1,u2,z1,z2,c)=>side==='l'?poly([[rx+.005,ry+j+u1,z1],[rx+.005,ry+j+u2,z1],[rx+.005,ry+j+u2,z2],[rx+.005,ry+j+u1,z2]],c,false):poly([[rx+j+u1,ry+.005,z1],[rx+j+u2,ry+.005,z1],[rx+j+u2,ry+.005,z2],[rx+j+u1,ry+.005,z2]],c,false);
     fr(.22,.78,.62,1.38,C('#1e2024'));fr(.27,.73,.67,1.33,C(ac));fr(.27,.5,.67,1,C(ac,.8))}
    ctx.strokeStyle='rgba(0,0,0,.07)';ctx.lineWidth=.5;const[a,b]=side==='l'?P(rx,ry+j,HW*.5):P(rx+j,ry,HW*.5),[c2,d]=side==='l'?P(rx,ry+j+1,HW*.5):P(rx+j+1,ry,HW*.5);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c2,d);ctx.stroke()}}
  /* dalle de toit en porte-à-faux + bandeau LED */
  if(side==='l')box(rx-.14,ry+j,HW,.42,1,.1,'#2c3035');else box(rx+j,ry-.14,HW,1,.42,.1,'#2c3035');
  const a=L.dk;if(side==='l')ledLine(rx+.28,ry+j,HW-.01,rx+.28,ry+j+1,HW-.01,a);else ledLine(rx+j,ry+.28,HW-.01,rx+j+1,ry+.28,HW-.01,a)})}
function room(k){const[x0,y0]=ISL[k],rx=x0+1,ry=y0+1,R=ROOMS[k];
 for(let j=0;j<5;j++){
  wallSeg('l',rx,ry,j,R.wl[j]);cut(rx-1,ry+j,rx,ry+j);
  wallSeg('r',rx,ry,j,R.wr[j]);cut(rx+j,ry-1,rx+j,ry);
  if(j===2||j===3)continue;
  fenceSeg(rx+5,ry+j,rx+5,ry+j+1);cut(rx+4,ry+j,rx+5,ry+j);
  fenceSeg(rx+j,ry+5,rx+j+1,ry+5);cut(rx+j,ry+4,rx+j,ry+5)}
 add(rx+ry,()=>{box(rx-.16,ry-.16,0,.18,.18,HW+.1,'#2c3035')});
 /* lumière intérieure la nuit (sous les meubles) */
 add(rx+ry+.55,()=>{if(L.dk<.05)return;const[a,b]=P(rx+2.5,ry+2.5);ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(a,b);ctx.scale(1,.5);glow(0,0,64,'rgba(255,170,90,A)',.32*L.dk);ctx.restore()})}
function cypress(x,y,s=1){block(x,y);const cx=x+.5,cy=y+.5;add(cx+cy,()=>{box(cx-.06,cy-.06,0,.12,.12,.3,'#4b3a2c');const[a,b]=P(cx,cy,.3);const h=30*s;
 ctx.beginPath();ctx.moveTo(a,b-h);ctx.bezierCurveTo(a+7*s,b-h*.6,a+6*s,b-4,a,b+1);ctx.bezierCurveTo(a-6*s,b-4,a-7*s,b-h*.6,a,b-h);ctx.fillStyle=C('#2e4a33');ctx.fill();
 ctx.beginPath();ctx.moveTo(a,b-h);ctx.bezierCurveTo(a-6*s,b-h*.6,a-5*s,b-5,a-1,b);ctx.lineTo(a,b-h);ctx.fillStyle=C('#3d5f42');ctx.fill()})}
function olive(x,y,s=1){block(x,y);const cx=x+.5,cy=y+.5;add(cx+cy,()=>{box(cx-.06,cy-.06,0,.12,.12,.6*s,'#5a4636');const[a,b]=P(cx,cy,1.05*s);const r=8*s;
 ell(a,b+2,r+1,r*.75,C('#4c5f47'));ell(a-1,b,r,r*.7,C('#62765a'));ell(a-2,b-2,r*.6,r*.45,C('#7d9170'))})}
function planter(x,y){block(x,y);add(x+y+1,()=>{box(x+.2,y+.2,0,.6,.6,.35,'#3a3e44');const[a,b]=P(x+.5,y+.5,.55);ell(a,b,7,4.5,C('#3f5c43'));ell(a-1,b-1.5,5,3,C('#567a55'))})}
function furn(i,j,draw,blk=true){if(blk)block(i,j);add(i+j+1,draw)}
function big(i,j,w,d,draw){for(let a=0;a<w;a++)for(let b=0;b<d;b++)block(i+a,j+b);add(i+w-1+j+d-1+1,draw)}
function flame(a,b,s,t){const f=Math.sin(t/90)*.5+Math.sin(t/53)*.5;
 ctx.beginPath();ctx.moveTo(a-4*s,b);ctx.quadraticCurveTo(a-3*s,b-8*s-f*2,a,b-12*s-f*3);ctx.quadraticCurveTo(a+3*s,b-8*s+f,a+4*s,b);ctx.closePath();ctx.fillStyle='#ff8a3a';ctx.fill();
 ctx.beginPath();ctx.moveTo(a-2*s,b);ctx.quadraticCurveTo(a-1*s,b-5*s,a+f,b-8*s);ctx.quadraticCurveTo(a+2*s,b-4*s,a+2*s,b);ctx.closePath();ctx.fillStyle='#ffd27a';ctx.fill()}

let fly=null,flyQ=0;
function armorFig(a,b,on,t,pose){const u=1.12,ar=pose?pose.arm:0;
  if(on&&!pose){ctx.save();ctx.globalCompositeOperation='lighter';glow(a,b-14,22,'rgba(200,220,255,A)',.08+.03*Math.sin(t/600));ctx.restore()}
  const B1=C('#1b1d21'),B2=C('#2a2d33'),B3=C('#3e434b'),Sv=on?'#cfd6df':C('#8d949e',.85),gl=on?1.5*K:0;
  const pg=(pts,c)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(a+x*u,b+y*u):ctx.moveTo(a+x*u,b+y*u));ctx.closePath();ctx.fillStyle=c;ctx.fill()};
  const ln=(pts,w=.55)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(a+x*u,b+y*u):ctx.moveTo(a+x*u,b+y*u));ctx.lineWidth=w*u;ctx.stroke()};
  /* jambes */
  pg([[-4,-9],[-1.2,-9],[-1.4,-1.4],[-3.8,-1.4]],B2);pg([[1.2,-9],[4,-9],[3.8,-1.4],[1.4,-1.4]],B2);
  pg([[-4,-9],[-2.6,-9],[-2.8,-1.4],[-3.8,-1.4]],B3);pg([[1.2,-9],[2.6,-9],[2.8,-1.4],[1.4,-1.4]],B3);
  pg([[-4.2,-6.6],[-1.2,-6.6],[-1.6,-5],[-3.8,-5]],B1);pg([[1.2,-6.6],[4.2,-6.6],[3.8,-5],[1.6,-5]],B1);
  pg([[-4.6,-1.6],[-.9,-1.6],[-.9,0],[-4.6,0]],B1);pg([[.9,-1.6],[4.6,-1.6],[4.6,0],[.9,0]],B1);
  pg([[-4.6,-11.2],[4.6,-11.2],[3.8,-8.6],[0,-8],[-3.8,-8.6]],B1);
  /* torse */
  pg([[-6,-21],[6,-21],[5.2,-15.5],[3.6,-11.2],[-3.6,-11.2],[-5.2,-15.5]],B2);
  pg([[-6,-21],[-.4,-21],[-.4,-11.2],[-3.6,-11.2],[-5.2,-15.5]],B3);
  pg([[-3.2,-20],[3.2,-20],[2.4,-16.4],[-2.4,-16.4]],B1);
  pg([[-6,-21.4],[-9.4,-20.4],[-9.8,-16.8],[-6.6,-16.4]],B1);pg([[6,-21.4],[9.4,-20.4],[9.8,-16.8],[6.6,-16.4]],B1);
  const arm=s=>{const px=a+s*8.1*u,py=b-16.4*u,m=p=>p.map(([x,y])=>[s*x,y]);ctx.save();ctx.translate(px,py);ctx.rotate(-s*ar);ctx.translate(-px,-py);
   pg(m([[9.3,-16.4],[6.9,-16.4],[7.1,-12],[9.1,-12]]),B2);pg(m([[9.6,-12],[6.8,-12],[7,-8.8],[9.4,-8.8]]),B1);
   ctx.strokeStyle=Sv;ln([[s*8.1,-15.6],[s*8.1,-12.6]],.45);
   if(pose&&pose.fly){ctx.globalCompositeOperation='lighter';glow(a+s*8.2*u,b-8*u,5,'rgba(255,200,130,A)',.8);glow(a+s*8.2*u,b-6.5*u,4,'rgba(150,200,255,A)',.5)}
   ctx.restore()};
  arm(-1);arm(1);
  /* tête : cou, casque, visage */
  pg([[-2.2,-21.2],[2.2,-21.2],[2.4,-22.6],[-2.4,-22.6]],B1);
  ctx.beginPath();ctx.ellipse(a,b-26*u,3.7*u,4.3*u,0,0,7);ctx.fillStyle=B2;ctx.fill();
  ctx.beginPath();ctx.ellipse(a-1.1*u,b-27.6*u,1.5*u,2*u,-.3,0,7);ctx.fillStyle=B3;ctx.fill();
  /* visage : plaque plus claire, front, pommettes, menton */
  pg([[-2.9,-27.2],[2.9,-27.2],[3,-24.6],[1.8,-22.4],[-1.8,-22.4],[-3,-24.6]],C('#33373e'));
  pg([[-2.9,-27.6],[2.9,-27.6],[2.6,-26.6],[-2.6,-26.6]],B1);/* arcade */
  ctx.save();ctx.shadowColor='rgba(225,232,242,.9)';ctx.shadowBlur=gl;ctx.strokeStyle=Sv;
  ln([[0,-30.2],[0,-28.2]],.5);ln([[-1.2,-23.6],[1.2,-23.6]],.4);/* arête, bouche */
  ln([[-5.4,-19.6],[-2.6,-15.4],[2.6,-15.4],[5.4,-19.6]]);ln([[-3.6,-11.2],[3.6,-11.2]],.5);ln([[0,-15.4],[0,-11.8]],.45);
  ln([[-9.4,-18.2],[-6.4,-18.4]],.45);ln([[6.4,-18.4],[9.4,-18.2]],.45);
  ln([[-2.6,-8.6],[-2.6,-6.8]],.45);ln([[2.6,-8.6],[2.6,-6.8]],.45);ln([[-2.7,-4.8],[-2.7,-2]],.45);ln([[2.7,-4.8],[2.7,-2]],.45);
  ctx.restore();
  /* yeux */
  const eye=(x)=>pg([[x-1.1,-26],[x+1.1,-26],[x+.9,-25.1],[x-.9,-25.1]],on?'#eaf4ff':'#0e0f12');
  if(on){ctx.save();ctx.globalCompositeOperation='lighter';glow(a-1.5*u,b-25.6*u,2.6,'rgba(170,215,255,A)',.85);glow(a+1.5*u,b-25.6*u,2.6,'rgba(170,215,255,A)',.85);ctx.restore()}
  eye(-1.5);eye(1.5);
}
function armor(rx,ry){/* vitrine + armure high-tech originale : noir mat, filets argent, visage aux yeux lumineux */
 block(rx,ry);
 add(rx+ry+1,()=>{const on=W.state.armor||!!fly,t=performance.now();
  box(rx+.08,ry+.08,0,.84,.84,.14,'#24282d');
  const[a,b0]=P(rx+.5,ry+.5,.14);
  if(!(fly&&fly.out))armorFig(a,b0-1,on,t);
  /* vitrine */
  const x1=rx+.1,y1=ry+.1,x2=rx+.9,y2=ry+.9,z1=.14,z2=2.65;
  poly([[x1,y2,z1],[x2,y2,z1],[x2,y2,z2],[x1,y2,z2]],on?'rgba(210,225,245,.1)':'rgba(170,200,225,.12)',false);
  poly([[x2,y1,z1],[x2,y2,z1],[x2,y2,z2],[x2,y1,z2]],on?'rgba(210,225,245,.07)':'rgba(170,200,225,.09)',false);
  box(rx+.08,ry+.08,z2,.84,.84,.08,'#24282d');
  ctx.strokeStyle='rgba(220,225,235,.35)';ctx.lineWidth=.5;ctx.beginPath();[[x1,y2],[x2,y2],[x2,y1]].forEach(([x,y])=>{const[p,q]=P(x,y,z1),[r,s2]=P(x,y,z2);ctx.moveTo(p,q);ctx.lineTo(r,s2)});ctx.stroke();
  if(on){ledLine(x1,y2,z2-.02,x2,y2,z2-.02,.7);ledLine(x2,y1,z2-.02,x2,y2,z2-.02,.7)}})}

function furnish(){
 /* SALLE DE SPORT */
 {const[x0,y0]=ISL.sport,rx=x0+1,ry=y0+1;armor(rx,ry);
  big(rx+2,ry,2,1,()=>{post(rx+2.3,ry+.25,1.3,'#30343a',.1);post(rx+3.7,ry+.25,1.3,'#30343a',.1);box(rx+2.15,ry+.18,1.05,1.7,.06,.05,'#b9c0c8');
   box(rx+2.05,ry+.08,.85,.1,.26,.42,'#1d2025');box(rx+3.85,ry+.08,.85,.1,.26,.42,'#1d2025');
   box(rx+2.7,ry+.55,0,.6,.35,.28,'#30343a');box(rx+2.65,ry+.5,.28,.7,.45,.08,'#1f2328')});block(rx+3,ry);
  big(rx,ry+2,1,2,()=>{box(rx+.1,ry+2.1,0,.5,1.8,.55,'#30343a');for(let n=0;n<5;n++){box(rx+.18,ry+2.2+n*.33,.55,.34,.12,.12,'#5b626b');box(rx+.18,ry+2.2+n*.33+.18,.55,.34,.1,.12,'#5b626b')}});block(rx,ry+3);
  furn(rx+1,ry+4,()=>{[[.2,.3],[.6,.3]].forEach(([p,q])=>{const[a,b]=P(rx+1+p,ry+4+q,.18);ell(a,b,3,2.6,C('#2a2e33'));ctx.strokeStyle=C('#2a2e33');ctx.lineWidth=1;ctx.beginPath();ctx.arc(a,b-3,1.8,Math.PI,0);ctx.stroke()})},false);
  furn(rx+4,ry,()=>{post(rx+4.5,ry+.3,1.7,'#2b2f35',.06);const[a,b]=P(rx+4.5,ry+.55,1.55);ctx.fillStyle=C('#3c2f28');ctx.fillRect(a-3,b,6,16);ell(a,b+16,3,1.3,C('#2e241f'))});
  furn(rx+4,ry+4,()=>{box(rx+4.1,ry+4.3,0,.8,.5,.06,'#2d6a8a');box(rx+4.1,ry+4.3,.06,.8,.5,.02,'#3b84a8')},false)}
 /* CUISINE */
 {const[x0,y0]=ISL.cuisine,rx=x0+1,ry=y0+1;
  furn(rx,ry,()=>{box(rx+.08,ry+.08,0,.84,.84,1.6,'#5a5f66');poly([[rx+.92,ry+.2,.2],[rx+.92,ry+.8,.2],[rx+.92,ry+.8,1.5],[rx+.92,ry+.2,1.5]],C('#6a7078'));box(rx+.93,ry+.75,.6,.03,.04,.5,'#b9c0c8')});
  for(let n=1;n<4;n++)furn(rx+n,ry,()=>{box(rx+n,ry+.08,0,1,.62,.82,'#2f3338');box(rx+n,ry+.06,.82,1,.66,.06,'#c9c6bf');
   if(n===2){const[a,b]=P(rx+2.5,ry+.4,.89);ell(a-4,b,2.6,1.3,'#1b1d20');ell(a+4,b,2.6,1.3,'#1b1d20');box(rx+2.15,ry+.08,1.45,.7,.45,.3,'#4a4f56')}
   if(n===3){box(rx+3.55,ry+.2,.88,.3,.2,.16,'#3d6b3e');const[a,b]=P(rx+3.7,ry+.3,1.06);ell(a,b,3,2,C('#5a8f4e'))}});
  big(rx+2,ry+2,2,1,()=>{box(rx+1.9,ry+2.1,0,2.1,.8,.82,'#6f523a');box(rx+1.85,ry+2.05,.82,2.2,.9,.07,'#d8d5ce');
   const[a,b]=P(rx+2.6,ry+2.5,.95);ell(a,b,3.5,1.8,C('#e7e3da'));ell(a-1,b-1,1.5,1,'#e0a63a');ell(a+1.2,b-.8,1.3,.9,'#c84f3a')});block(rx+3,ry+2);
  [2.3,3.3].forEach(o=>furn(rx+(o|0),ry+3,()=>{post(rx+o+.2,ry+3.25,.55,'#2b2f35',.05);const[a,b]=P(rx+o+.2,ry+3.25,.58);ell(a,b,3.2,1.6,C('#6f523a'))},false));
  add(rx+ry+5.3,()=>{if(L.dk<.05)return;[2.5,3.5].forEach(o=>{const[a,b]=P(rx+o,ry+2.5,1.75);ctx.save();ctx.globalCompositeOperation='lighter';glow(a,b+16,22,'rgba(255,190,110,A)',.35*L.dk);ctx.restore()})});
  [2.5,3.5].forEach(o=>add(rx+o+ry+2.5+.2,()=>{const[a,b]=P(rx+o,ry+2.5,HW);const[,c]=P(rx+o,ry+2.5,1.45);ctx.strokeStyle=C('#1d2024');ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(a,b-14);ctx.lineTo(a,c);ctx.stroke();ell(a,c+1.5,3.2,2,C('#1d2024'));if(L.dk>.05)ell(a,c+3,1.6,.8,'#ffd08a')}))}
 /* BUREAU */
 {const[x0,y0]=ISL.bureau,rx=x0+1,ry=y0+1;
  planter(rx,ry);
  big(rx+1,ry,2,1,()=>{box(rx+1.05,ry+.1,0,1.9,.8,.05,'#2b2f35');post(rx+1.15,ry+.45,.72,'#2b2f35',.06);post(rx+2.85,ry+.45,.72,'#2b2f35',.06);box(rx+1.05,ry+.1,.72,1.9,.8,.06,'#8a6a4a');
   [[1.3,'#7fd3ff'],[2.15,'#ffd27a']].forEach(([o,c])=>{box(rx+o,ry+.22,.78,.62,.06,.42,'#16181b');poly([[rx+o+.04,ry+.29,.82],[rx+o+.58,ry+.29,.82],[rx+o+.58,ry+.29,1.16],[rx+o+.04,ry+.29,1.16]],L.dk>.3?c:C('#3a4a5a'));
    if(L.dk>.3){const[a,b]=P(rx+o+.3,ry+.4,1);ctx.save();ctx.globalCompositeOperation='lighter';glow(a,b,16,'rgba(140,200,255,A)',.22*L.dk);ctx.restore()}});
   box(rx+1.9,ry+.55,.78,.5,.18,.02,'#3a3e44')});block(rx+2,ry);
  furn(rx+1,ry+1,()=>{box(rx+1.75,ry+1.15,0,.12,.12,.3,'#1d2024');box(rx+1.5,ry+1.05,.3,.55,.5,.1,'#2b2f35');box(rx+1.5,ry+1.5,.38,.55,.08,.5,'#2b2f35')},false);
  big(rx,ry+2,1,2,()=>{box(rx+.08,ry+2.05,0,.5,1.9,.62,'#2f3338');for(let n=0;n<6;n++)box(rx+.15,ry+2.12+n*.3,.62,.3,.16,.14+(n%3)*.05,['#8a6a4a','#5d636b','#b9a58a'][n%3])});block(rx,ry+3);
  furn(rx+4,ry,()=>{post(rx+4.5,ry+.4,1.25,'#2b2f35',.05);const[a,b]=P(rx+4.5,ry+.4,1.3);ell(a,b,4,2,C('#1d2024'));if(L.dk>.05){ctx.save();ctx.globalCompositeOperation='lighter';glow(a,b+6,20,'rgba(255,190,110,A)',.4*L.dk);ctx.restore()}})}
 /* BIBLIOTHÈQUE */
 {const[x0,y0]=ISL.biblio,rx=x0+1,ry=y0+1;
  const shelf=(i,j,side)=>furn(i,j,()=>{if(side==='l'){box(i+.06,j+.02,0,.42,.96,1.55,'#4a3626');for(let r=0;r<4;r++){for(let n=0;n<6;n++){const h=.22+((i*7+j*3+n*5+r)%4)*.04;poly([[i+.48,j+.08+n*.15,.1+r*.37],[i+.48,j+.2+n*.15,.1+r*.37],[i+.48,j+.2+n*.15,.1+r*.37+h],[i+.48,j+.08+n*.15,.1+r*.37+h]],C(['#7a2f2a','#2f4a6a','#c9b48a','#3d5a3f','#6b5a8a','#8a6a3a'][(n+r+j)%6]))}}}
   else{box(i+.02,j+.06,0,.96,.42,1.55,'#4a3626');for(let r=0;r<4;r++)for(let n=0;n<6;n++){const h=.22+((i*5+j+n*3+r)%4)*.04;poly([[i+.08+n*.15,j+.48,.1+r*.37],[i+.2+n*.15,j+.48,.1+r*.37],[i+.2+n*.15,j+.48,.1+r*.37+h],[i+.08+n*.15,j+.48,.1+r*.37+h]],C(['#2f4a6a','#7a2f2a','#3d5a3f','#c9b48a','#8a6a3a','#6b5a8a'][(n+r+i)%6]))}}});
  for(let j=0;j<4;j++)shelf(rx,ry+j,'l');for(let i=1;i<4;i++)shelf(rx+i,ry,'r');
  furn(rx+2,ry+2,()=>{box(rx+2.1,ry+2.15,0,.8,.75,.3,'#5a3a2a');box(rx+2.1,ry+2.1,.3,.8,.2,.55,'#4e3123');box(rx+2.05,ry+2.15,.3,.14,.72,.22,'#4a2f22');box(rx+2.81,ry+2.15,.3,.14,.72,.22,'#4a2f22');box(rx+2.24,ry+2.32,.3,.56,.5,.05,'#6a4632')});
  furn(rx+1,ry+1,()=>{post(rx+1.6,ry+1.6,1.2,'#2b2f35',.04);const[a,b]=P(rx+1.6,ry+1.6,1.2);ctx.beginPath();ctx.moveTo(a-4,b+4);ctx.lineTo(a+4,b+4);ctx.lineTo(a+2.5,b-1);ctx.lineTo(a-2.5,b-1);ctx.closePath();ctx.fillStyle=C('#c9b48a');ctx.fill();if(L.dk>.05){ctx.save();ctx.globalCompositeOperation='lighter';glow(a,b+10,26,'rgba(255,195,120,A)',.45*L.dk);ctx.restore()}},false)}
 /* MAISON */
 {const[x0,y0]=ISL.maison,rx=x0+1,ry=y0+1;
  big(rx+1,ry,3,1,()=>{box(rx+1.6,ry+.05,0,1.8,.4,1.2,'#3a3e44');const fy=ry+.451,t=performance.now();
   tvAmt+=((L.dk>.5?0:1)-tvAmt)*.04;if(Math.abs(tvAmt-(L.dk>.5?0:1))<.002)tvAmt=L.dk>.5?0:1;
   poly([[rx+2.05,fy,.25],[rx+2.95,fy,.25],[rx+2.95,fy,.75],[rx+2.05,fy,.75]],'#141517',false);
   if(tvAmt<.98){const[a,b]=P(rx+2.5,fy,.27);ctx.save();ctx.beginPath();[[rx+2.05,.25],[rx+2.95,.25],[rx+2.95,.75],[rx+2.05,.75]].forEach(([x,z],i)=>{const[p,q]=P(x,fy,z);i?ctx.lineTo(p,q):ctx.moveTo(p,q)});ctx.closePath();ctx.clip();
    ctx.globalAlpha=1-tvAmt;ell(a,b+.5,9,2,'#2a1a12');flame(a-3.5,b,.45,t);flame(a+3.5,b,.45,t+300);flame(a,b,.55,t+150);ctx.restore();
    ctx.save();ctx.globalCompositeOperation='lighter';glow(a,b-2,22+L.dk*12,'rgba(255,150,70,A)',(.18+.25*L.dk)*(1-tvAmt));ctx.restore()}
   if(tvAmt>.02){const z0=1.02-.84*tvAmt;
    poly([[rx+1.82,fy+.01,z0],[rx+3.18,fy+.01,z0],[rx+3.18,fy+.01,1.02],[rx+1.82,fy+.01,1.02]],'#101215',false);
    poly([[rx+1.86,fy+.012,z0+.04],[rx+3.14,fy+.012,z0+.04],[rx+3.14,fy+.012,.98],[rx+1.86,fy+.012,.98]],C('#1b2a3a'),false);
    poly([[rx+1.95,fy+.013,z0+.06],[rx+2.25,fy+.013,z0+.06],[rx+2.55,fy+.013,.96],[rx+2.25,fy+.013,.96]],'rgba(255,255,255,.06)',false)}
   box(rx+1.6,ry+.05,1.2,1.8,.45,.06,'#6f523a')});block(rx+1,ry);block(rx+3,ry);
  big(rx,ry+1,1,3,()=>{box(rx+.1,ry+1.1,0,.75,2.8,.25,'#4a4f57');box(rx+.1,ry+1.1,.25,.25,2.8,.45,'#4a4f57');box(rx+.35,ry+1.2,.25,.48,1.25,.12,'#5a6068');box(rx+.35,ry+2.55,.25,.48,1.25,.12,'#5a6068');box(rx+.3,ry+1.5,.37,.2,.5,.3,'#8a6a4a')});block(rx,ry+2);block(rx,ry+3);
  furn(rx+2,ry+2,()=>{box(rx+1.9,ry+2,0,.9,.9,.22,'#6f523a');box(rx+1.9,ry+2,.22,.9,.9,.04,'#2b2f35');const[a,b]=P(rx+2.35,ry+2.45,.3);ell(a,b,2,1,'#c9c6bf')});
  furn(rx+4,ry+4,()=>{box(rx+4.2,ry+4.2,0,.6,.6,.25,'#3a3e44');const[a,b]=P(rx+4.5,ry+4.5,.5);ell(a,b,6,5,C('#3f5c43'));ell(a-1,b-2,4,3,C('#5b7f56'))})}
 /* COFFRE */
 {const[x0,y0]=ISL.coffre,rx=x0+1,ry=y0+1;
  big(rx+1,ry,2,1,()=>{box(rx+1.1,ry+.05,0,1.8,.2,1.6,'#4a4f57');const[a,b]=P(rx+2,ry+.25,.8);ell(a,b,15,13,C('#6b7179'));ell(a,b,12,10.4,C('#5a6068'));ell(a,b,4,3.5,C('#3a3e44'));
   ctx.strokeStyle=C('#9aa1aa');ctx.lineWidth=1.1;for(let n=0;n<3;n++){const t=n*Math.PI*2/3+.3;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+Math.cos(t)*9,b+Math.sin(t)*7.8);ctx.stroke()}
   ctx.strokeStyle=L.dk>.2?'rgba(130,190,255,.8)':C('#7a828c');ctx.beginPath();ctx.ellipse(a,b,13.4,11.6,0,0,7);ctx.stroke()});block(rx+2,ry);
  big(rx,ry+1,1,3,()=>{box(rx+.05,ry+1.05,0,.35,2.9,1.5,'#3f444b');for(let r=0;r<4;r++)for(let n=0;n<5;n++){poly([[rx+.4,ry+1.15+n*.56,.12+r*.35],[rx+.4,ry+1.6+n*.56,.12+r*.35],[rx+.4,ry+1.6+n*.56,.4+r*.35],[rx+.4,ry+1.15+n*.56,.4+r*.35]],C('#6b7179'));const[a,b]=P(rx+.4,ry+1.38+n*.56,.26+r*.35);ctx.fillStyle=C('#c9a46a');ctx.fillRect(a-.6,b-.6,1.2,1.2)}});block(rx,ry+2);block(rx,ry+3);
  furn(rx+2,ry+2,()=>{box(rx+2.2,ry+2.2,0,.6,.6,.7,'#2b2f35');[[0,0],[.22,0],[.11,.15]].forEach(([p,q],n)=>box(rx+2.3+p,ry+2.35+q,.7+(n===2?.1:0),.2,.12,.1,'#d9ad55'));
   poly([[rx+2.2,ry+2.8,.7],[rx+2.8,ry+2.8,.7],[rx+2.8,ry+2.8,1.2],[rx+2.2,ry+2.8,1.2]],'rgba(190,215,235,.16)',false);poly([[rx+2.8,ry+2.2,.7],[rx+2.8,ry+2.8,.7],[rx+2.8,ry+2.8,1.2],[rx+2.8,ry+2.2,1.2]],'rgba(190,215,235,.12)',false);box(rx+2.2,ry+2.2,1.2,.6,.6,.03,'#8a9099');
   const[a,b]=P(rx+2.5,ry+2.5,.85);ctx.save();ctx.globalCompositeOperation='lighter';glow(a,b,16,'rgba(255,200,110,A)',.18+.25*L.dk);ctx.restore()})}
 /* PLACE CENTRALE : terrasse, foyer, transats */
 {const[x,y]=ISL.place,fx=x+3,fy=y+3;block(fx,fy);
  add(fx+fy+1,()=>{const[a,b]=P(fx+.5,fy+.5);ell(a,b+1,15,7.5,C('#4a4f57'));ell(a,b-2,15,7.5,C('#6b7179'));ell(a,b-2,11,5.5,'#1d1f22');
   const t=performance.now();ctx.save();ctx.globalCompositeOperation='lighter';glow(a,b-6,30+L.dk*30,'rgba(255,150,70,A)',.22+.38*L.dk);ctx.restore();flame(a-3,b-2,.7,t);flame(a+3,b-2,.75,t+400);flame(a,b-1,1,t+170)});
  const lounger=(i,j)=>furn(i,j,()=>{box(i+.15,j+.2,0,.7,.6,.2,'#3a3e44');box(i+.2,j+.25,.2,.6,.5,.06,'#d8d5ce');poly([[i+.2,j+.25,.26],[i+.2,j+.75,.26],[i+.05,j+.75,.6],[i+.05,j+.25,.6]],C('#c9c6bf'))});
  lounger(x+1,y+1);lounger(x+1,y+5);
  [[x+5,y+5],[x+4,y+1]].forEach(([i,j])=>furn(i,j,()=>{post(i+.5,j+.5,1.4,'#2b2f35',.06);const[a,b]=P(i+.5,j+.5,1.45);box(i+.38,j+.38,1.4,.24,.24,.12,'#2b2f35');ctx.save();ctx.globalCompositeOperation='lighter';glow(a,b+3,20,'rgba(255,200,120,A)',.12+.5*L.dk);ctx.restore();ell(a,b+2,1.6,1,'#ffe2a8')}));
  [0,1,2].forEach(n=>block(x+6,y+n));cypress(x,y,1);cypress(x+6,y+6,.9);olive(x,y+6,.9);olive(x+2,y+6,.8)}
 /* végétation des îles-pièces */
 for(const k in ROOMS){const[a,b]=ISL[k];cypress(a,b,1.05);planter(a+6,b+6)}
 /* garde-corps des ponts */
 BR.forEach(([bx,by,d])=>{for(let a=0;a<3;a++){if(d==='x'){rail(bx+a,by,bx+a+1,by);rail(bx+a,by+2,bx+a+1,by+2)}else{rail(bx,by+a,bx,by+a+1);rail(bx+2,by+a,bx+2,by+a+1)}}});
 objs.sort((p,q)=>p.k-q.k)}

/* ---------- personnage barbu ---------- */
const av={x:13.5,y:14.5,path:[],moving:false,left:false,back:false,goal:null};
W.av=av;
const HIM={pants:'#20252d',shoe:'#e9e6df',top:'#3a4250',top2:'#2e3541',skin:'#d9ad8c',hair:'#2b1f17',beard:true};
const HER={pants:'#2b2e35',shoe:'#d9cfc4',top:'#8a6a7c',top2:'#74586a',skin:'#f2d6c2',hair:'#4a2c1c',beard:false,long:true};
function person(sx,sy,walking,t,a=av,lk=HIM){const f=walking?Math.floor(t/130)%2:0,br=walking?0:(Math.floor(t/900)%2)*.4;let top;
 if(a.sit){const hz=a.sit.z*Z,hip=sy-hz-1;ell(sx,sy+1,6,2.4,'rgba(0,0,0,.22)');
  ctx.fillStyle=C(lk.pants);if(a.back){ctx.fillRect(sx-3,hip-1,2,2.4);ctx.fillRect(sx+1,hip-1,2,2.4)}else{ctx.fillRect(sx-3,hip-1,2,3);ctx.fillRect(sx+1,hip-1,2,3);ctx.fillRect(sx-3,hip+1.5,2,Math.max(1,sy+1.5-hip-1.5));ctx.fillRect(sx+1,hip+1.5,2,Math.max(1,sy+1.5-hip-1.5));
  ctx.fillStyle=C(lk.shoe);ctx.fillRect(sx-3.2,sy+.9,2.4,1.2);ctx.fillRect(sx+.8,sy+.9,2.4,1.2)}
  top=hip-6.4-br}
 else{ell(sx,sy,6,2.4,'rgba(0,0,0,.28)');
 ctx.fillStyle=C(lk.pants);ctx.fillRect(sx-3,sy-6+(walking&&!f?1:0),2,5-(walking&&!f?1:0));ctx.fillRect(sx+1,sy-6+(walking&&f?1:0),2,5-(walking&&f?1:0));
 ctx.fillStyle=C(lk.shoe);ctx.fillRect(sx-3.2,sy-1,2.4,1.2);ctx.fillRect(sx+.8,sy-1,2.4,1.2);
 top=sy-13-br}ctx.fillStyle=C(lk.top);ctx.fillRect(sx-4,top,8,7.2);ctx.fillStyle=C(lk.top2);ctx.fillRect(a.left?sx-4:sx+2,top,2,7.2);
 ctx.fillStyle=C(lk.top2);ctx.fillRect(sx-5,top+1+(walking&&f?1:0),1.2,5);ctx.fillRect(sx+3.8,top+1+(walking&&!f?1:0),1.2,5);
 ctx.fillStyle=C(lk.skin);ctx.fillRect(sx-5,top+6,1.2,1.2);ctx.fillRect(sx+3.8,top+6,1.2,1.2);ctx.fillRect(sx-3,top-6,6,6);
 const hair=C(lk.hair);ctx.fillStyle=hair;ctx.fillRect(sx-3.2,top-7.4,6.4,2.2);ctx.fillRect(sx-3.6,top-6,1,2.4);ctx.fillRect(sx+2.6,top-6,1,2.4);
 if(lk.long){ctx.fillRect(sx-3.8,top-6,1.2,7.4);ctx.fillRect(sx+2.6,top-6,1.2,7.4);if(a.back)ctx.fillRect(sx-3,top-5,6,7)}
 if(a.back){ctx.fillRect(sx-3,top-5,6,4)}else if(!lk.beard){const o=a.left?-1:0;ctx.fillStyle='#14181d';ctx.fillRect(sx-2+o,top-3.6,1,1);ctx.fillRect(sx+1+o,top-3.6,1,1);ctx.fillStyle=C('#c27a72');ctx.fillRect(sx-.8+o,top-1.6,1.8,.7)}else{const o=a.left?-1:0;ctx.fillStyle='#14181d';ctx.fillRect(sx-2+o,top-3.6,1,1);ctx.fillRect(sx+1+o,top-3.6,1,1);
  /* barbe pleine */ctx.fillStyle=hair;ctx.fillRect(sx-3.2,top-2.4,6.4,2.6);ctx.fillRect(sx-3.2,top-4.2,1.1,2);ctx.fillRect(sx+2.1,top-4.2,1.1,2);ctx.fillRect(sx-2,top+.1,4,.9);
  ctx.fillStyle=C('#b0786a');ctx.fillRect(sx-1+o,top-2,2,.7)}}

/* ---------- chemin ---------- */
function bfs(sx,sy,tx,ty){const prev=new Map(),q=[[sx,sy]],key=(a,b)=>a+','+b;prev.set(key(sx,sy),null);
 while(q.length){const[x,y]=q.shift();if(x===tx&&y===ty)break;
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=N||ny>=N||!walk[nx][ny]||prev.has(key(nx,ny))||edges.has(`${x},${y},${nx},${ny}`))continue;prev.set(key(nx,ny),[x,y]);q.push([nx,ny])}}
 if(!prev.has(key(tx,ty)))return null;const out=[];let c=[tx,ty];while(c){out.unshift(c);c=prev.get(key(c[0],c[1]))}return out.slice(1)}
function nearestWalk(x,y){for(let r=0;r<4;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){const a=x+dx,b=y+dy;if(a>=0&&b>=0&&a<N&&b<N&&walk[a][b])return[a,b]}return null}
const TARGET={};for(const k in ISL){const[x0,y0]=ISL[k];TARGET[k]=[x0+3,y0+4]}
function islandAt(x,y){for(const k in ISL){const[x0,y0]=ISL[k];if(x>=x0&&x<x0+IS&&y>=y0&&y<y0+IS)return k}return null}
function goTo(tx,ty,room,seat){if(av.sit){av.x=av.sit.from[0]+.5;av.y=av.sit.from[1]+.5;av.sit=null}av.sitT=seat||null;if(seat){tx=seat.from[0];ty=seat.from[1]}const t=nearestWalk(tx,ty);if(!t)return false;const p=bfs(Math.floor(av.x),Math.floor(av.y),t[0],t[1]);if(!p)return false;
 av.path=p;av.goal={x:t[0],y:t[1],room};W.onMove&&W.onMove(room);if(!p.length)arrive();return true}
W.goRoom=k=>{if(fly)return false;const[a,b]=TARGET[k];return goTo(a,b,k,null)};
W.sitAt=i=>{if(fly)return false;const q=SEATS[i];return goTo(q.from[0],q.from[1],islandAt(q.t[0],q.t[1]),q)};
W.paths=()=>Object.keys(ISL).map(k=>{const[a,b]=TARGET[k];const p=bfs(13,14,a,b);return[k,p?p.length:null]});
const SEATS=[{t:[3,23],from:[3,24],pos:[3.5,23.45],z:.34,back:false,left:false,k:27.05},
 {t:[11,23],from:[12,23],pos:[11.45,23.5],z:.36,back:false,left:false,k:36.05},{t:[11,22],from:[12,22],pos:[11.45,22.6],z:.36,back:false,left:false,k:36.05},
 {t:[2,12],from:[2,13],pos:[2.78,12.3],z:.3,back:true,left:false,k:15.1},
 {t:[11,11],from:[12,11],pos:[11.5,11.5],z:.26,back:false,left:false,k:23.05},{t:[11,15],from:[12,15],pos:[11.5,15.5],z:.26,back:false,left:false,k:27.05}];
/* ---------- habitants : elle et les 3 chats ---------- */
const WALK=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(walk[i][j])WALK.push([i,j]);
const npcs=[{kind:'her',x:12.5,y:12.5,sp:2.6},{kind:'cat',coat:'gris',x:14.5,y:12.5,sp:1.9},{kind:'cat',coat:'grisblanc',x:3.5,y:24.5,sp:1.7},{kind:'cat',coat:'tricolore',x:12.5,y:24.5,sp:2}]
 .map(n=>Object.assign({path:[],sit:null,sitT:null,catSit:false,left:false,back:false,moving:false,wait:1+Math.random()*4},n));
W.npcs=npcs;
function wander(n){const cx=Math.floor(n.x),cy=Math.floor(n.y);n.catSit=false;
 if(n.kind==='her'&&Math.random()<.35){const free=SEATS.filter(q=>q!==av.sit&&q!==av.sitT&&!npcs.some(m=>m!==n&&(m.sit===q||m.sitT===q)));if(free.length){const q=free[Math.floor(Math.random()*free.length)];
  if(n.sit){n.x=n.sit.from[0]+.5;n.y=n.sit.from[1]+.5;n.sit=null}const p=bfs(Math.floor(n.x),Math.floor(n.y),q.from[0],q.from[1]);if(p){n.path=p;n.sitT=q;return}}}
 if(n.sit){n.x=n.sit.from[0]+.5;n.y=n.sit.from[1]+.5;n.sit=null}
 for(let k=0;k<25;k++){const[tx,ty]=WALK[Math.floor(Math.random()*WALK.length)];if(!walk[tx][ty])continue;const d=Math.abs(tx-cx)+Math.abs(ty-cy);if(d<2||(n.kind==='cat'&&d>9))continue;const p=bfs(Math.floor(n.x),Math.floor(n.y),tx,ty);if(p&&p.length){n.path=p;return}}
 n.wait=2}
function npcArrive(n){if(n.sitT){n.sit=n.sitT;n.sitT=null;n.x=n.sit.pos[0]+(n.sit.k?.0:0);n.y=n.sit.pos[1];n.back=n.sit.back;n.left=n.sit.left;n.wait=12+Math.random()*20;return}
 if(n.kind==='cat'){n.catSit=Math.random()<.55;n.wait=n.catSit?6+Math.random()*16:2+Math.random()*5}else n.wait=4+Math.random()*7}
function stepActor(a,dt,sp,done){const[tx,ty]=a.path[0],gx=tx+.5,gy=ty+.5,dx=gx-a.x,dy=gy-a.y,dist=Math.hypot(dx,dy),step=sp*dt;
 a.moving=true;a.left=(dx-dy)<-.01?true:(dx-dy)>.01?false:a.left;a.back=(dx+dy)<-.01;
 if(dist<=step){a.x=gx;a.y=gy;a.path.shift();if(!a.path.length){a.moving=false;done()}}else{a.x+=dx/dist*step;a.y+=dy/dist*step}}
function npcTick(dt){for(const n of npcs){
 if(n.sit&&(av.sit===n.sit||av.sitT===n.sit)){n.wait=0}
 if(n.path.length)stepActor(n,dt,n.sp,()=>npcArrive(n));else{n.moving=false;n.wait-=dt;if(n.wait<=0)wander(n)}}}
const COATS={gris:['#8d929a','#70757d',null],grisblanc:['#8d929a','#70757d','#ece9e4'],tricolore:['#efe8de','#d98a3d','#2b2724']};
function cat(sx,sy,n,t){const[c1,c2,c3]=COATS[n.coat],d=n.left?-1:1,f=n.moving?Math.floor(t/110)%2:0;
 ell(sx,sy,4.5,1.6,'rgba(0,0,0,.25)');ctx.lineCap='round';
 if(n.catSit&&!n.moving){/* assis */
  ctx.strokeStyle=C(n.coat==='tricolore'?c2:c1);ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(sx-d*1.5,sy-.6);ctx.quadraticCurveTo(sx-d*4.2,sy-.4,sx-d*3.6,sy-2.6);ctx.stroke();
  ell(sx,sy-2.8,2.5,3,C(c1));if(n.coat==='tricolore'){ell(sx-d*.8,sy-3.4,1.4,1.6,C(c2));ell(sx+d*.9,sy-1.8,1,1.1,C(c3))}if(n.coat==='grisblanc'){ell(sx+d*.6,sy-2.2,1.2,1.8,C(c3))}
  const hx=sx+d*.6,hy=sy-6.6;ell(hx,hy,2.1,1.9,C(c1));if(n.coat==='tricolore')ell(hx-d*.6,hy-.5,1.1,1,C(c3));if(n.coat==='grisblanc')ell(hx+d*.4,hy+.7,1,.7,C(c3));
  ctx.fillStyle=C(n.coat==='tricolore'?c2:c1);ctx.beginPath();ctx.moveTo(hx-1.9,hy-.8);ctx.lineTo(hx-1.3,hy-3);ctx.lineTo(hx-.3,hy-1.4);ctx.moveTo(hx+1.9,hy-.8);ctx.lineTo(hx+1.3,hy-3);ctx.lineTo(hx+.3,hy-1.4);ctx.fill();
  ctx.fillStyle='#1a1a1a';ctx.fillRect(hx-1+d*.3,hy-.4,.6,.6);ctx.fillRect(hx+.5+d*.3,hy-.4,.6,.6);return}
 /* debout ou en marche */
 ctx.strokeStyle=C(c2);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(sx-d*3.6,sy-3.4);ctx.quadraticCurveTo(sx-d*5.6,sy-5.5+(f?.6:0),sx-d*4.8,sy-7);ctx.stroke();
 ctx.fillStyle=C(c1);[[-2.6,f],[-1.2,1-f],[1.4,f],[2.6,1-f]].forEach(([o,s2])=>ctx.fillRect(sx+d*o-.4,sy-2.2+(n.moving&&s2?-.4:0),.9,2.1));
 if(n.coat==='grisblanc'){ctx.fillStyle=C(c3);[-2.6,2.6].forEach(o=>ctx.fillRect(sx+d*o-.4,sy-.7,.9,.7))}
 ell(sx,sy-3.6,4.2,1.9,C(c1));
 if(n.coat==='tricolore'){ell(sx-d*1.2,sy-4,1.8,1.2,C(c2));ell(sx+d*1.6,sy-3.6,1.2,1,C(c3))}
 if(n.coat==='grisblanc'){ell(sx+d*1.6,sy-2.9,1.8,.9,C(c3))}
 const hx=sx+d*3.9,hy=sy-5.2;ell(hx,hy,2,1.8,C(c1));if(n.coat==='tricolore')ell(hx+d*.5,hy-.6,1,1,C(c2));if(n.coat==='grisblanc')ell(hx+d*.7,hy+.6,1,.7,C(c3));
 ctx.fillStyle=C(n.coat==='tricolore'?c3:c1);ctx.beginPath();ctx.moveTo(hx-1.7,hy-.8);ctx.lineTo(hx-1.2,hy-2.9);ctx.lineTo(hx-.2,hy-1.4);ctx.moveTo(hx+1.7,hy-.8);ctx.lineTo(hx+1.2,hy-2.9);ctx.lineTo(hx+.2,hy-1.4);ctx.fill();
 ctx.fillStyle='#1a1a1a';ctx.fillRect(hx+d*.6,hy-.4,.6,.6)}
function arrive(){if(fly&&fly.ph==='walk'){fly.ph='suit';fly.t=0;av.goal=null;return}if(av.sitT){av.sit=av.sitT;av.sitT=null;av.x=av.sit.pos[0];av.y=av.sit.pos[1];av.back=av.sit.back;av.left=av.sit.left}const g=av.goal;av.goal=null;if(g&&g.room&&W.onArrive)W.onArrive(g.room)}


/* ---------- vol de l'armure : catégorie terminée ---------- */
const ARM=()=>{const[x0,y0]=ISL.sport;return[x0+1,y0+1]};
const FD={suit:.9,up:1.4,sky:7,down:1.6,land:.5};
W.flying=()=>!!fly;W.flyAt=(ph,t)=>{if(fly){fly.ph=ph;fly.t=t;fly.out=['up','sky','down'].includes(ph);av.hidden=true}};W.flyState=()=>fly&&{ph:fly.ph,t:+fly.t.toFixed(2),path:av.path.length,x:+av.x.toFixed(1),y:+av.y.toFixed(1)};
W.fly=()=>{if(fly){flyQ++;return}startFly()};
let AC=null,jet=null;W.sound=()=>true;
function acOk(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return true}catch(e){return false}}
function jetStart(){if(jet||!W.sound()||!acOk())return;try{const n=AC.sampleRate*2,buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
 const src=AC.createBufferSource();src.buffer=buf;src.loop=true;const lo=AC.createBiquadFilter();lo.type='lowpass';lo.frequency.value=380;const hi=AC.createBiquadFilter();hi.type='bandpass';hi.frequency.value=1800;hi.Q.value=.8;
 const gl=AC.createGain(),gh=AC.createGain(),g=AC.createGain();gl.gain.value=.9;gh.gain.value=.22;g.gain.value=.0001;
 src.connect(lo);lo.connect(gl);gl.connect(g);src.connect(hi);hi.connect(gh);gh.connect(g);g.connect(AC.destination);src.start();
 const t=AC.currentTime;g.gain.exponentialRampToValueAtTime(.35,t+1.2);hi.frequency.exponentialRampToValueAtTime(2600,t+1.2);jet={src,g,hi}}catch(e){jet=null}}
function jetLevel(v,s){if(!jet)return;try{const t=AC.currentTime;jet.g.gain.cancelScheduledValues(t);jet.g.gain.setValueAtTime(Math.max(.0001,jet.g.gain.value),t);jet.g.gain.exponentialRampToValueAtTime(Math.max(.0001,v),t+s)}catch(e){}}
function jetStop(s=.4){if(!jet)return;const j=jet;jet=null;try{const t=AC.currentTime;j.g.gain.cancelScheduledValues(t);j.g.gain.setValueAtTime(Math.max(.0001,j.g.gain.value),t);j.g.gain.exponentialRampToValueAtTime(.0001,t+s);j.src.stop(t+s+.05)}catch(e){}}
function startFly(){acOk();const[rx,ry]=ARM();fly={ph:'walk',t:0,out:false,trail:[],px:null};camT={x:0,y:0,z:1};
 if(av.sit){av.x=av.sit.from[0]+.5;av.y=av.sit.from[1]+.5;av.sit=null}av.sitT=null;
 const t=nearestWalk(rx,ry+1),p=t&&bfs(Math.floor(av.x),Math.floor(av.y),t[0],t[1]);
 if(p&&p.length){av.path=p;av.goal={x:t[0],y:t[1],room:'sport'}}else{av.path=[];fly.ph='suit'}}
function endFly(){if(!fly)return;jetStop(.3);av.hidden=false;fly=null;W.onFlyEnd&&W.onFlyEnd();if(flyQ>0){flyQ--;setTimeout(()=>{if(!fly)startFly()},700)}}
const eio=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
function flyPos(){const[rx,ry]=ARM(),sx=rx+.5,sy=ry+.5,z0=.14,HZ=4.2,p=Math.min(1,fly.t/FD[fly.ph]);
 if(fly.ph==='up')return[sx,sy,z0+(HZ-z0)*p*p];
 if(fly.ph==='down')return[sx,sy,HZ-(HZ-z0)*(1-(1-p)*(1-p))];
 /* grande boucle autour de tout l'archipel, plus haute au milieu */
 const cx=sx+(N/2-sx)*.82,cy=sy+(N/2-sy)*.82,r=Math.hypot(sx-cx,sy-cy),t0=Math.atan2(sy-cy,sx-cx),th=t0+2*Math.PI*eio(p);
 return[cx+r*Math.cos(th),cy+r*Math.sin(th),HZ+5*Math.sin(Math.PI*p)]}
function flyTick(dt){if(!fly||fly.ph==='walk')return;fly.t+=dt;const d=FD[fly.ph];
 if(fly.ph==='suit'&&fly.t>.35)av.hidden=true;
 if(fly.t<d)return;fly.t=0;
 const nx={suit:'up',up:'sky',sky:'down',down:'land',land:'end'}[fly.ph];
 if(nx==='end'){endFly();return}if(nx==='up')jetStart();if(nx==='sky')jetLevel(.28,1);if(nx==='down')jetLevel(.18,1.2);if(nx==='land')jetStop(.5);fly.ph=nx;fly.out=['up','sky','down'].includes(nx)}
function drawFly(t){if(!fly||fly.ph==='walk')return;const[rx,ry]=ARM();
 ctx.save();ctx.globalCompositeOperation='lighter';
 fly.trail=fly.trail.filter(q=>(q.l-=1/60)>0);fly.trail.forEach(q=>{const[x,y]=P(q.x,q.y,q.z);glow(x,y,2+3*q.l,'rgba(140,190,255,A)',.35*q.l)});
 if(!fly.out){const[a,b]=P(rx+.5,ry+.5,.14),p=Math.min(1,fly.t/FD[fly.ph]);glow(a,b-17,26+18*p,'rgba(200,225,255,A)',.55*(1-p))}
 ctx.restore();
 if(!fly.out)return;
 const[x,y,z]=flyPos(),[a,b]=P(x,y,z);fly.trail.push({x,y,z:z-.1,l:1});
 const vx=fly.px==null?0:a-fly.px,vy=fly.py==null?0:b-fly.py;fly.px=a;fly.py=b;
 /* le corps se penche dans le sens du vol, tête en avant */
 let tg=0;if(fly.ph==='sky'&&Math.hypot(vx,vy)>.05)tg=Math.max(-1.25,Math.min(1.25,Math.atan2(vx,-vy)));
 fly.ang=(fly.ang||0)+(tg-(fly.ang||0))*.08;const ang=fly.ang;
 const arm=fly.ph==='sky'?.35+.18*Math.sin(t/160):fly.ph==='up'?.15+.1*Math.sin(t/120):.25;
 ell(...P(x,y,0),5,2,'rgba(0,0,0,.12)');
 ctx.save();ctx.translate(a,b);ctx.scale(1.35,1.35);ctx.translate(0,-14);ctx.rotate(ang);ctx.translate(0,14);ctx.translate(-a,-b);{const fl=.8+.2*Math.sin(t/40);ctx.save();ctx.globalCompositeOperation='lighter';for(const s of[-2.7,2.7]){glow(a+s*1.12,b,6*fl,'rgba(255,190,110,A)',.95);glow(a+s*1.12,b+4,5*fl,'rgba(140,190,255,A)',.5)}ctx.restore()}armorFig(a,b-1,true,t,{arm,fly:true});ctx.restore()}

/* ---------- mise en page ---------- */
let view={s:1};
function vpSize(){let vw=Math.max(innerWidth,document.documentElement.clientWidth),vh=Math.max(innerHeight,document.documentElement.clientHeight);
 const pwa=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 if(pwa&&vw>vh){const shh=Math.min(screen.width,screen.height);if(shh>vh&&shh-vh<80)vh=shh}
 return[vw,vh]}
const BOT=90;/* marge sous l'écran : jamais de bande vide en bas */
function layout(){const[vw,vh]=vpSize(),dpr=Math.min(2,devicePixelRatio||1);
 DPR=dpr;S=Math.min(vw/820,vh/470);Wv=vw/S;Wl=(vw+EXTRA)/S;const tb=document.querySelector('.top'),top=((tb?tb.getBoundingClientRect().bottom:60)+10)/S;OY=(top+vh/S)/2-190;OX=Wv/2;K=S*dpr;
 Hl=(vh+BOT)/S;for(const c of[cv,sky,ground]){c.width=Math.round((vw+EXTRA)*dpr);c.height=Math.round((vh+BOT)*dpr)}
 cv.style.width=(vw+EXTRA)+'px';cv.style.height=(vh+BOT)+'px';view={s:S};rebuild()}
function rebuild(){cache.clear();W.onLight&&W.onLight(rgb(hex(L.sea).map(v=>v*.62)),L.top);
 ctx=sky.getContext('2d');ctx.setTransform(K,0,0,K,0,0);drawSky();
 ctx=ground.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ground.width,ground.height);ctx.setTransform(K,0,0,K,0,0);
 const ctr=k=>ISL[k][0]+ISL[k][1]+7;
 const items=[...Object.keys(ISL).map(k=>({k:ctr(k),d:()=>island(k)})),...BR.map(b=>({k:b[0]+b[1]+2.5,d:()=>bridge(b[0],b[1],b[2])}))].sort((a,b)=>a.k-b.k);
 items.forEach(g=>g.d());ctx=main;ctx.setTransform(K,0,0,K,0,0)}
W.toScreen=(x,y,z=0)=>{const[a,b]=P(x,y,z);return[a*S*cam.z+cam.x,b*S*cam.z+cam.y]};
W.labelAnchor=k=>{const[x0,y0]=ISL[k];return W.toScreen(x0+7,y0+7,-.9)};
W.tagAnchor=k=>{const[x0,y0]=ISL[k];return W.toScreen(x0+3.5,y0+3.5,k==='place'?2.6:3)};

/* ---------- or : île dont l'objectif est atteint ---------- */
function goldRim(k,t){const[x0,y0]=ISL[k],a=.55+.25*Math.sin(t/500);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.shadowColor='rgba(140,225,175,.9)';ctx.shadowBlur=10*K;ctx.strokeStyle=`rgba(160,235,190,${a.toFixed(2)})`;ctx.lineWidth=1.6;
 ctx.beginPath();[[x0,y0],[x0+IS,y0],[x0+IS,y0+IS],[x0,y0+IS]].forEach(([x,y],i)=>{const[p,q]=P(x,y,.02);i?ctx.lineTo(p,q):ctx.moveTo(p,q)});ctx.closePath();ctx.stroke();ctx.restore();
 seed=x0*7+y0;for(let i=0;i<7;i++){const ph=((t/2600+rnd())%1),u=rnd()*IS,v=rnd()*IS,[p,q]=P(x0+u,y0+v,ph*3.2);ctx.fillStyle=`rgba(190,245,210,${(.8*(1-ph)).toFixed(2)})`;ctx.fillRect(p,q,1.4,1.4)}}

/* ---------- boucle ---------- */
const clouds=[[60,40,1],[260,22,.8],[470,52,1.1],[640,28,.7],[360,70,.6],[760,46,.9]].map(([x,y,s])=>({x,y,s,v:2.5+s*2}));
function cloud(c){const x=c.x,y=c.y+OY-60,s=c.s,col=rgb(mixA(hex(L.hor),[255,255,255],.55-L.dk*.35));ctx.globalAlpha=.75-L.dk*.35;ell(x,y+3,22*s,6*s,col);ell(x,y,20*s,8*s,col);ell(x+10*s,y-5*s,11*s,8*s,col);ell(x-9*s,y-3*s,9*s,6*s,col);ctx.globalAlpha=1}
let last=performance.now(),lastLight=0;
let skip=0,tvAmt=1;
function frame(t){if(!fly&&!av.path.length&&!touching&&!camT&&!npcs.some(n=>n.path.length)&&(skip^=1)){requestAnimationFrame(frame);return}const dt=Math.min(.05,(t-last)/1000);last=t;
 if(t-lastLight>30000){lastLight=t;if(light())rebuild()}
 npcTick(dt);flyTick(dt);
 if(av.path.length){const[tx,ty]=av.path[0],gx=tx+.5,gy=ty+.5,dx=gx-av.x,dy=gy-av.y,dist=Math.hypot(dx,dy),step=3.6*dt;
  av.moving=true;av.left=(dx-dy)<-.01?true:(dx-dy)>.01?false:av.left;av.back=(dx+dy)<-.01;
  if(dist<=step){av.x=gx;av.y=gy;av.path.shift();if(!av.path.length){av.moving=false;arrive()}}else{av.x+=dx/dist*step;av.y+=dy/dist*step}}
 if(camT){const f=1-Math.exp(-Math.max(dt,.016)*11);for(const k of['x','y','z'])cam[k]+=(camT[k]-cam[k])*f;if(Math.abs(cam.x)<.5&&Math.abs(cam.y)<.5&&Math.abs(cam.z-1)<.002){Object.assign(cam,camT);camT=null}W.onCam&&W.onCam()}
 ctx=main;ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(sky,0,0);ctx.setTransform(K,0,0,K,0,0);
 clouds.forEach(c=>{c.x+=c.v*dt;if(c.x>Wl+40)c.x=-40;cloud(c)});
 ctx.setTransform(cam.z,0,0,cam.z,cam.x*DPR,cam.y*DPR);ctx.drawImage(ground,0,0);ctx.setTransform(K*cam.z,0,0,K*cam.z,cam.x*DPR,cam.y*DPR);
 for(const k in W.state.gold)if(W.state.gold[k])goldRim(k,t);
 if(av.goal){const p=.5+.5*Math.sin(t/180);ctx.globalAlpha=.35+.35*p;poly([[av.goal.x+.1,av.goal.y+.1,0],[av.goal.x+.9,av.goal.y+.1,0],[av.goal.x+.9,av.goal.y+.9,0],[av.goal.x+.1,av.goal.y+.9,0]],'rgba(255,240,210,.8)',false);ctx.globalAlpha=1}
 const acts=[av,...npcs].map(a=>({a,k:a.sit&&a.sit.k?a.sit.k+(a===av?.002:0):a.x+a.y+.01})).sort((p,q)=>p.k-q.k);let ai=0;
 const drawA=({a})=>{const[sx,sy]=P(a.x,a.y);if(a===av&&av.hidden)return;if(a===av)person(sx,sy,av.moving,t);else if(a.kind==='her')person(sx,sy,a.moving,t,a,HER);else cat(sx,sy,a,t)};
 for(const o of objs){while(ai<acts.length&&acts[ai].k<o.k)drawA(acts[ai++]);o.d()}
 while(ai<acts.length)drawA(acts[ai++]);
 drawFly(t);
 W.onFrame&&W.onFrame(t);
 requestAnimationFrame(frame)}

W.init=function(canvas){cv=canvas;main=cv.getContext('2d');sky=document.createElement('canvas');ground=document.createElement('canvas');
 light();for(const k in ROOMS)room(k);furnish();layout();addEventListener('resize',layout);
 const pts=new Map();let drag=false,start=null,pinch=null,moved=0,raw={x:0,y:0};
 const rb=v=>Math.sign(v)*(1-1/(Math.abs(v)*.55/260+1))*260;/* élastique façon iPhone */
 const clampCam=()=>{const vw=innerWidth,vh=innerHeight;cam.z=Math.max(.7,Math.min(2.4,cam.z));if(cam.z<=1.02){W.onCam&&W.onCam();return}const mx=vw*.55*cam.z,my=vh*.5*cam.z;
  const cx=vw/2*(1-cam.z),cy=vh/2*(1-cam.z);cam.x=Math.max(cx-mx,Math.min(cx+mx,cam.x));cam.y=Math.max(cy-my,Math.min(cy+my,cam.y));W.onCam&&W.onCam()};
 cv.addEventListener('pointerdown',e=>{camT=null;cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});touching=pts.size;
  if(pts.size===1){drag=false;moved=0;start={x:e.clientX,y:e.clientY};raw={x:0,y:0}}else if(pts.size===2){const[p1,p2]=[...pts.values()];pinch={d:Math.hypot(p1.x-p2.x,p1.y-p2.y),z:cam.z};drag=true}});
 cv.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const prev=pts.get(e.pointerId),now={x:e.clientX,y:e.clientY};pts.set(e.pointerId,now);
  if(pts.size===1){moved+=Math.hypot(now.x-prev.x,now.y-prev.y);if(moved>8)drag=true;if(drag){if(cam.z<=1.02){raw.x+=now.x-prev.x;raw.y+=now.y-prev.y;cam.x=rb(raw.x);cam.y=rb(raw.y)}else{cam.x+=now.x-prev.x;cam.y+=now.y-prev.y;clampCam()}}}
  else if(pts.size===2&&pinch){const[p1,p2]=[...pts.values()],d=Math.hypot(p1.x-p2.x,p1.y-p2.y),r=cv.getBoundingClientRect(),mx=(p1.x+p2.x)/2-r.left,my=(p1.y+p2.y)/2-r.top;
   const nz=Math.max(.7,Math.min(2.4,pinch.z*d/pinch.d)),f=nz/cam.z;cam.x=mx-(mx-cam.x)*f;cam.y=my-(my-cam.y)*f;cam.z=nz;clampCam()}});
 const end=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);touching=pts.size;if(pts.size<2)pinch=null;
  if(pts.size===0&&drag&&cam.z<=1.02)camT={x:0,y:0,z:1};if(pts.size===1&&cam.z<=1.02){const q=[...pts.values()][0];raw={x:0,y:0};camT={x:0,y:0,z:1}}
  if(pts.size===0&&!drag&&start&&e.type==='pointerup'){const r=cv.getBoundingClientRect(),sx=((e.clientX-r.left)-cam.x)/cam.z/S,sy=((e.clientY-r.top)-cam.y)/cam.z/S;
   const a=(sx-OX)/T,b=(sy-OY)/H,x=Math.floor((a+b)/2),y=Math.floor((b-a)/2);if(x<0||y<0||x>=N||y>=N){W.onEmpty&&W.onEmpty();return}
   if(fly){endFly();return}const k=islandAt(x,y),seat=SEATS.find(q=>q.t[0]===x&&q.t[1]===y);goTo(x,y,k,seat);if(k&&W.onTap)W.onTap(k);else if(!k&&W.onEmpty)W.onEmpty()}
  if(pts.size===0)start=null};
 cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
 cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,nz=Math.max(.7,Math.min(2.4,cam.z*(e.deltaY<0?1.1:.9))),f=nz/cam.z;if(nz<=1.02){camT={x:0,y:0,z:1};return}cam.x=mx-(mx-cam.x)*f;cam.y=my-(my-cam.y)*f;cam.z=nz;clampCam()},{passive:false});
 W.ready=true;requestAnimationFrame(frame);
 [150,600,1500].forEach(t=>setTimeout(layout,t));addEventListener('orientationchange',()=>setTimeout(layout,300));addEventListener('pageshow',()=>setTimeout(layout,100))};
W.layout=()=>layout();
W.relight=()=>{if(light())rebuild()};
})();
