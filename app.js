/* AUBE 3 — Objectifs (jour / semaine), Sport et poids, Coffre, Ma semaine. Thème Ivoire le jour, Graphite la nuit. */
{
'use strict';
const VERSION='3.6.1',KEY='aube.v1';

/* ================= données ================= */
const DEF=()=>({v:3,days:{},obj:{},wobj:{},seanceDays:[0,2,4],planned:{},poidsObj:{kg:null,date:''},money:{},son:true,saidObj:'',cat:'travail',colors:{},pomo:{w:25,b:15},flown:{d:'',c:[]},notes:{}});
function migrate(d){if(!d||typeof d!=='object')return DEF();const n=Object.assign(DEF(),d);n.v=3;
 n.obj=d.obj||{};n.wobj=d.wobj||{};n.seanceDays=Array.isArray(d.seanceDays)?d.seanceDays:[0,2,4];n.planned=d.planned||{};
 n.poidsObj=Object.assign({kg:null,date:''},d.poidsObj||{});n.colors=(d.colors&&typeof d.colors==='object')?d.colors:{};n.flown=(d.flown&&Array.isArray(d.flown.c))?d.flown:{d:'',c:[]};n.notes=(d.notes&&typeof d.notes==='object')?d.notes:{};
 for(const k in n.obj)n.obj[k]=(n.obj[k]||[]).map(o=>Object.assign({},o,{c:o.c==='sport'?'corps':o.c||'travail'}));
 for(const k in n.money){const m=n.money[k]||{};let it=(m.items||[]).map(i=>({id:i.id||uid(),t:i.t==='rev'?'rev':'dep',l:i.l||'',a:+i.a||0}));
  if(!it.length&&(m.rev!=null||m.ch!=null)){if(m.rev)it.push({id:uid(),t:'rev',l:'Revenus',a:m.rev});if(m.ch)it.push({id:uid(),t:'dep',l:'Charges',a:m.ch})}
  n.money[k]={items:it}}
 for(const x of['sessions','run','goals','goalsWeek','finObj'])delete n[x];return n}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let S=DEF();
try{const raw=localStorage.getItem(KEY);if(raw)S=migrate(JSON.parse(raw))}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Enregistrement impossible sur cet appareil')}}
save();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}

/* ================= dates et formats ================= */
const pad=n=>String(n).padStart(2,'0');
const dk=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const dayIdx=(d=new Date())=>(d.getDay()+6)%7;
const monday=(d=new Date())=>addD(d,-dayIdx(d));
const wkOf=k=>dk(monday(parse(k)));
const weekOf=m=>[...Array(7)].map((_,i)=>dk(addD(m,i)));
const mk=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}`;
const day=k=>S.days[k]||(S.days[k]={});
const peek=k=>S.days[k]||{};
const fDate=(d,o={day:'numeric',month:'long'})=>d.toLocaleDateString('fr-FR',o);
const fTime=d=>d?d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'—';
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fE=n=>Math.round(n).toLocaleString('fr-FR')+' €';
const fN=n=>(Math.round(n*10)/10).toLocaleString('fr-FR');
const fKg=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})+' kg';
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(String(v).replace(',','.').replace(/\s/g,''));return isFinite(n)?n:null};
const pcol=p=>p>=.8?'#5fcf8f':p>=.34?'#f2c94c':'#ec6b5e';
const $=id=>document.getElementById(id);
const CHK='<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const XI='<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/* ================= objectifs ================= */
const CATS={travail:{n:'Travail',v:'--cT',isl:'bureau'},apprendre:{n:'Apprendre',v:'--cA',isl:'biblio'},corps:{n:'Corps',v:'--cC',isl:'sport'},perso:{n:'Perso',v:'--cP',isl:'maison'}};
const catOf=c=>CATS[c]||CATS.travail;
const PAL=['#6f9fd8','#b48ad8','#4fb27a','#d99a5a','#e07a9a','#e0675f','#e3bd4a','#4fb8b0','#7e84dc','#8a9aae'];
const PALN=['Bleu','Violet','Vert','Orange','Rose','Rouge','Jaune','Turquoise','Indigo','Ardoise'];
const DEFC={travail:0,apprendre:1,corps:2,perso:3};
const colOf=c=>{const i=S.colors&&S.colors[c];return PAL[Number.isInteger(i)&&i>=0&&i<PAL.length?i:DEFC[c]]};
function applyColors(){for(const c in CATS)document.documentElement.style.setProperty(CATS[c].v,colOf(c))}
function measure(t){const m=t.match(/(\d[\d\s.,]*\d|\d)\s*(.*)$/);if(!m)return null;const lead=/^\s*\d/.test(t);let n=m[1].replace(/\s/g,'');
 n=/^\d{1,3}(\.\d{3})+$/.test(n)?n.replace(/\./g,''):n.replace(',','.');const g=parseFloat(n);return g>0?{goal:g,unit:m[2].trim(),lead}:null}
const isPas=o=>/^pas\b/i.test(o.unit||'');
const seancePlanned=k=>S.seanceDays.includes(dayIdx(parse(k)));
/* objectif d'un jour ; n>1 = « x fois » */
function mkDay(t,c,n){const ms=measure(t);if(ms)return{id:uid(),t,c,done:false,goal:ms.goal,unit:ms.unit,lead:ms.lead,val:0};
 if(n>1)return{id:uid(),t,c,done:false,goal:n,unit:'fois',lead:false,times:true,val:0};return{id:uid(),t,c,done:false}}
function items(k){const t=peek(k),L=(S.obj[k]||[]).map(o=>{const x={...o};if(o.goal!=null){x.val=isPas(o)?(t.pas||0):(o.val||0);x.done=x.val>=o.goal;x.pct=Math.min(1,x.val/o.goal)}return x});
 if(seancePlanned(k))L.unshift({id:'seance',t:'Séance',c:'corps',done:!!t.seance,type:t.type});return L}
function weekly(k){const w=S.wobj[wkOf(k)]||[];return w.map(o=>{const cnt=(o.days||[]).length;return{id:'w:'+o.id,wid:o.id,t:o.t,c:o.c,weekly:true,goal:o.goal,cnt,today:(o.days||[]).includes(k),done:(o.days||[]).includes(k)||cnt>=o.goal}})}
const all=k=>items(k).concat(weekly(k));
const prog=k=>{const L=all(k);return{n:L.length,d:L.filter(i=>i.done).length}};
const canCheck=k=>k<=dk();
function toggle(k,id){if(!canCheck(k))return;
 if(id==='seance'){day(k).seance=!peek(k).seance;if(k===dk()&&peek(k).seance){toast('Armure allumée jusqu’à minuit');W.goRoom('sport')}}
 else if(id.startsWith('w:')){const o=(S.wobj[wkOf(k)]||[]).find(o=>o.id===id.slice(2));if(!o)return;o.days=o.days||[];o.days=o.days.includes(k)?o.days.filter(d=>d!==k):[...o.days,k];if(o.days.includes(k)&&k===dk())W.goRoom(catOf(o.c).isl)}
 else{const o=(S.obj[k]||[]).find(o=>o.id===id);if(!o)return;if(o.goal!=null){const it=items(k).find(i=>i.id===id),v=it.done?0:o.goal;if(isPas(o))day(k).pas=v;else o.val=v;o.done=!it.done}else o.done=!o.done;if(k===dk()&&(o.done||o.val))W.goRoom(catOf(o.c).isl)}
 save();refresh();if(k===dk())checkObjVoice();const p=prog(k);if(p.n&&p.d===p.n&&k===dk())toast('Tous les objectifs du jour sont faits')}
function delItem(k,id){if(id.startsWith('w:')){const w=wkOf(k);S.wobj[w]=(S.wobj[w]||[]).filter(o=>o.id!==id.slice(2))}else S.obj[k]=(S.obj[k]||[]).filter(o=>o.id!==id);save()}

/* ================= poids ================= */
function weights(){return Object.keys(S.days).filter(k=>S.days[k].poids!=null&&k<=dk()).sort().map(k=>[parse(k).getTime()/864e5,S.days[k].poids,k])}
function projection(){const W8=weights(),o=S.poidsObj;if(!W8.length)return{msg:'Note ton poids pour lancer la projection.'};
 const last=W8[W8.length-1],rec=W8.filter(w=>w[0]>=last[0]-56);if(rec.length<2||last[0]-rec[0][0]<5)return{last,msg:'La projection apparaît après deux pesées à une semaine d’écart.'};
 const n=rec.length,mx=rec.reduce((a,w)=>a+w[0],0)/n,my=rec.reduce((a,w)=>a+w[1],0)/n,sl=rec.reduce((a,w)=>a+(w[0]-mx)*(w[1]-my),0)/rec.reduce((a,w)=>a+(w[0]-mx)**2,0);
 const today=parse(dk()),out={last,slope:sl},target=o.date?parse(o.date):addD(today,30);out.at={kg:last[1]+sl*(target.getTime()/864e5-last[0]),date:target};
 if(o.kg!=null&&last[1]>o.kg&&sl<0)out.reach=new Date((last[0]+(o.kg-last[1])/sl)*864e5);if(sl>=0)out.msg='Ton poids ne baisse pas pour l’instant.';return out}

/* ================= coffre ================= */
const month=(k=mk())=>S.money[k]||(S.money[k]={items:[]});
const mPeek=(k=mk())=>S.money[k]||{items:[]};
function money(k){const m=mPeek(k),s=t=>m.items.filter(i=>i.t===t).reduce((a,i)=>a+i.a,0),rev=s('rev'),dep=s('dep');return{rev,dep,rest:rev-dep,n:m.items.length}}

/* ================= carte ================= */
function mapState(){const k=dk(),L=all(k),G={};
 for(const c in CATS){const l=L.filter(i=>i.c===c);if(c!=='corps')G[CATS[c].isl]=l.length>0&&l.every(i=>i.done)}
 G.sport=!!peek(k).seance;G.cuisine=peek(k).poids!=null;{const p=prog(k);G.place=p.n>0&&p.d===p.n}{const m=money();G.coffre=m.n>0&&m.rest>0}
 W.state.gold=G;W.state.armor=!!peek(k).seance}

/* ================= prochaine action ================= */
const nextMon=()=>dk(monday(addD(new Date(),7)));
function nextAction(){const now=new Date(),h=now.getHours(),k=dk(),t=peek(k),L=all(k),todo=L.filter(i=>!i.done);
 if(now.getDay()===0&&h>=17&&!S.planned[nextMon()])return{t:'Prépare ta semaine',go:'week'};
 if(h>=20&&(t.pas==null||t.mange==null))return{t:'Note tes pas et tes calories',go:'obj'};
 if(todo.length){const i=todo[0];return{t:i.goal!=null&&!i.weekly?`${i.t} · ${fN(i.val)} / ${fN(i.goal)}`:`${i.t} · ${L.length-todo.length}/${L.length}`,go:i.id==='seance'?'sport':'obj'}}
 if(!L.length)return{t:'Ajoute tes objectifs du jour',go:'obj'};
 if(h>=18&&(t.pas==null||t.mange==null))return{t:'Note tes pas et tes calories',go:'obj'};
 return{t:'Journée bouclée. Bravo.',go:'obj'}}

/* ================= haut ================= */
let nDraft='',nEdit=null,nDel=null,nOpen=null,nUndo=null,cm=null;
const cmk=()=>cm||mk();
const notesOf=k=>(S.notes&&S.notes[k])||[];
let NA=null,sel=dk(),wk=dk(monday()),cur=null,mode='jour',addOpen=false,ty='dep',wWeek=null,wSet=false;
const DAYV=['obj','sport'];
function topBar(){const now=new Date(),st=W.sunTimes(now);
 $('date').textContent=`${fDate(now,{weekday:'short',day:'numeric',month:'short'})} · ${fTime(now)}`;
 $('bWeek').classList.toggle('on',!!wWeek)}
function cal(){const td=dk();
 $('cal').innerHTML=`<button class="ar" data-w="-1" aria-label="Semaine précédente"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>`+
 weekOf(parse(wk)).map(k=>{const d=parse(k),p=prog(k),q=p.n?p.d/p.n:0,c=[k===td?'today':'',k===sel&&DAYV.includes(cur)&&!wWeek?'sel':'',k>td?'fut':''].join(' ');
  return`<button class="day ${c}" data-k="${k}" aria-label="${fDate(d,{weekday:'long',day:'numeric',month:'long'})}"><small>${fDate(d,{weekday:'short'}).replace('.','')}</small><b>${d.getDate()}</b><i style="--p:${Math.round(q*100)}%;--c:${pcol(q)}"></i>${notesOf(k).length?'<u class="nd"></u>':''}</button>`}).join('')+
 `<button class="ar" data-w="1" aria-label="Semaine suivante"><svg class="i" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>`+
 ((wk!==dk(monday())||(sel!==td&&DAYV.includes(cur)))?`<button class="tdy" data-t="1">Aujourd’hui</button>`:'')}
$('cal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.w){wk=dk(addD(parse(wk),7*+b.dataset.w));cal();return}
 if(b.dataset.t){sel=dk();wk=dk(monday());if(cur&&DAYV.includes(cur))render();cal();return}
 if(sel!==b.dataset.k){nDraft='';nEdit=null;nDel=null}sel=b.dataset.k;closeWeek(true);open(DAYV.includes(cur)?cur:'obj')});
$('bWeek').onclick=()=>wWeek?closeWeek():openWeek();
$('gear').onclick=()=>{closeWeek(true);cur==='reglages'?closePanel():open('reglages')};

/* ================= notes du jour ================= */
/* nettoie le HTML de l'éditeur : ne garde que gras, italique, souligné et retours à la ligne */
function cleanNote(html){const tp=document.createElement('template');tp.innerHTML=html||'';let t='';
 const nl=()=>{if(t&&!t.endsWith('\n'))t+='\n'};
 const walk=n=>{let o='';n.childNodes.forEach(c=>{
  if(c.nodeType===3){o+=esc(c.nodeValue);t+=c.nodeValue;return}
  if(c.nodeType!==1)return;const g=c.tagName;if(/^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT|SVG)$/.test(g))return;
  if(g==='BR'){o+='<br>';t+='\n';return}
  if(g==='DIV'||g==='P'){nl();o+='<div>'+(walk(c)||'<br>')+'</div>';nl();return}
  let w=walk(c);const s=(c.getAttribute('style')||'').toLowerCase();
  if(g==='U'||/underline/.test(s))w='<u>'+w+'</u>';
  if(g==='I'||g==='EM'||/italic/.test(s))w='<i>'+w+'</i>';
  if(g==='B'||g==='STRONG'||/bold|font-weight:\s*[6-9]00/.test(s))w='<b>'+w+'</b>';
  o+=w});return o};
 const h=walk(tp.content);return{h,t:t.replace(/ /g,' ').replace(/\n{3,}/g,'\n\n').trim()}}
const noteHTML=n=>n.h?cleanNote(n.h).h:esc(n.t).replace(/\n/g,'<br>');
const noteTitle=n=>(n.t||'').split('\n').find(l=>l.trim())||'Note';
function notesBlock(k){const N=notesOf(k),hm=ts=>{const d=new Date(ts);return pad(d.getHours())+':'+pad(d.getMinutes())};
 return`<div class="grp notes"><h4><svg class="i" viewBox="0 0 24 24" style="width:15px;height:15px"><path d="M5 4h10l4 4v12H5z M15 4v4h4 M8 12h8 M8 16h5"/></svg>Notes${N.length?`<em>${N.length}</em>`:''}</h4>
 ${N.map(n=>`<div class="nt${nEdit===n.id?' ed':''}"><div class="nbody" data-a="nedit:${n.id}">${noteHTML(n)}</div><div class="nm"><small>${hm(n.ts)}${n.up?' · modifiée':''}</small><button class="nk nx" data-a="ndel:${n.id}" aria-label="Supprimer la note"><svg class="i" viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/></svg></button></div></div>`).join('')}
 ${nUndo&&nUndo.k===k?'<div class="nundo"><span>Note supprimée</span><button data-a="nundo">Annuler</button></div>':''}
 <div class="nadd">${nEdit?'<div class="lbl">Modifier la note</div>':''}<div class="ntb"><button data-fmt="bold" aria-label="Gras"><b>G</b></button><button data-fmt="italic" aria-label="Italique"><i>I</i></button><button data-fmt="underline" aria-label="Souligné"><u>S</u></button></div>
 <div class="ned${cleanNote(nDraft).t?'':' emp'}" id="nt" contenteditable="true" role="textbox" aria-multiline="true" data-ph="Ex. Candidature chez … : poste, lien, contact">${cleanNote(nDraft).h}</div>
 <div class="nb">${nEdit?'<button data-a="ncancel">Annuler</button>':''}<button class="p" data-a="nsave">${nEdit?'Enregistrer la modification':'Enregistrer la note'}</button></div></div></div>`}
function noteSave(k){const c=cleanNote(nDraft);if(!c.t){toast('Écris ta note d’abord');return false}
 S.notes[k]=S.notes[k]||[];
 if(nEdit){const n=S.notes[k].find(x=>x.id===nEdit);if(n){n.t=c.t;n.h=c.h;n.up=Date.now();nOpen=n.id}toast('Note modifiée')}
 else{S.notes[k].push({id:uid(),t:c.t,h:c.h,ts:Date.now()});toast('Note enregistrée')}
 nDraft='';nEdit=null;return true}

/* ================= panneau ================= */
const TABS=[['obj','Objectifs'],['sport','Sport'],['coffre','Coffre']];
const MAPTAB={place:'obj',bureau:'obj',biblio:'obj',maison:'obj',sport:'sport',cuisine:'sport',coffre:'coffre'};
const ANCHOR={obj:'place',sport:'sport',coffre:'coffre',reglages:'place'};
function go(t){W.goRoom(ANCHOR[t]||'place');open(t)}
function open(v){if(v==='coffre'&&cur!=='coffre')cm=null;cur=v;render();$('panel').classList.add('on');place();cal();topBar()}
function closePanel(){cur=null;$('panel').classList.remove('on');$('stage').style.transform='';cal();topBar()}
function place(){const tb=document.querySelector('.top').getBoundingClientRect().bottom;$('panel').style.top=(tb+10)+'px';$('week').style.top=(tb+10)+'px';
 if(!cur||wWeek){$('stage').style.transform='';return}const pw=$('panel').offsetWidth+28,[x]=W.tagAnchor(ANCHOR[cur]||'place'),c=(innerWidth-pw)/2;$('stage').style.transform=`translateX(${Math.round(Math.max(-pw,Math.min(0,c-x)))}px)`}
$('ph').addEventListener('click',e=>{if(e.target.closest('[data-a=new]'))openSheet({day:sel});const c=e.target.closest('[data-a^="cm:"]');if(c){const[y0,m0]=cmk().split('-').map(Number),n=mk(new Date(y0,m0-1+(+c.dataset.a.split(':')[1]),1));cm=n>=mk()?null:n;addOpen=false;render()}});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;go(b.dataset.tab)});
let lastView=null;
function render(){if(!cur)return;$('tabs').style.display=cur==='reglages'?'none':'';$('tabs').innerHTML=TABS.map(([k,l])=>`<button class="tab${cur===k?' on':''}" data-tab="${k}">${l}</button>`).join('');
 const st=lastView===cur?$('pb').scrollTop:0;lastView=cur;const[h,b]=V[cur]();$('ph').innerHTML=h;$('pb').innerHTML=b;$('pb').scrollTop=st;outputs()}
const when=k=>{const td=dk();return k===td?'Aujourd’hui':k===dk(addD(new Date(),-1))?'Hier':k===dk(addD(new Date(),1))?'Demain':''};
const ring=p=>{const s=46,r=19,c=2*Math.PI*r;return`<svg width="${s}" height="${s}" aria-hidden="true"><circle cx="23" cy="23" r="${r}" fill="none" stroke="var(--bar)" stroke-width="4"/><circle cx="23" cy="23" r="${r}" fill="none" stroke="${pcol(p)}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(c*p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 23 23)" style="transition:stroke-dasharray .6s"/><text x="23" y="24" text-anchor="middle" dominant-baseline="middle" font-size="11.5" font-weight="600" fill="currentColor">${Math.round(p*100)}%</text></svg>`};
function row(i,k){const can=canCheck(k),ck=`<button class="ck${i.done?' on':''}" data-a="tog:${i.id}" ${can?'':'disabled'} aria-label="${i.done?'Décocher':'Cocher'} ${esc(i.t)}">${CHK}</button>`,x=i.id!=='seance'?`<button class="x" data-a="del:${i.id}" aria-label="Supprimer ${esc(i.t)}">${XI}</button>`:'';
 const ed=i.id==='seance'?'':` data-ed="${k}|${i.id}"`;
 if(i.weekly)return`<div class="ob${i.done?' dn':''}"${ed}>${ck}<span class="l">${esc(i.t)}</span><div class="dots">${[...Array(Math.min(i.goal,7))].map((_,n)=>`<i class="${n<i.cnt?'on':''}"></i>`).join('')}</div><span class="mg">${i.cnt}/${i.goal} sem.</span>${x}</div>`;
 if(i.goal!=null){const lab=i.times?i.t:(i.lead!==false&&/^\S+$/.test(i.unit||'')?cap(i.unit):i.t);
  return`<div class="ob${i.done?' dn':''}" data-id="${i.id}"${ed}>${ck}<div class="w"><div class="r"><span class="l">${esc(lab)}</span><span><input class="mv" data-m="${i.id}" inputmode="decimal" value="${i.val?fN(i.val).replace(/\s/g,''):''}" placeholder="0" ${can?'':'disabled'} aria-label="Fait"> <span class="mg">/ ${fN(i.goal)}</span></span></div><div class="mb"><i style="width:${i.pct*100}%;background:${pcol(i.pct)}"></i></div></div>${x}</div>`}
 return`<div class="ob${i.done?' dn':''}"${ed}>${ck}<span class="l">${esc(i.t)}</span>${i.type?`<span class="tag">${esc(TYPES[i.type]||'')}</span>`:''}${x}</div>`}
const TYPES={cardio:'Cardio',full:'Full body',autre:'Autre'};
const V={
obj(){const k=sel,d=parse(k),w=when(k),L=all(k),p=prog(k),q=p.n?p.d/p.n:0,can=canCheck(k);
 const h=`<h2>${cap(fDate(d,{weekday:'long',day:'numeric'}))}<small>${w||cap(fDate(d,{month:'long',year:'numeric'}))}</small></h2><button class="pill" data-a="new">+ Objectif</button>`;
 if(mode==='sem'){const m=monday(d),ks=weekOf(m),W7=weekly(k),tot=ks.reduce((a,x)=>{const r=prog(x);return[a[0]+r.d,a[1]+r.n]},[0,0]),se=ks.filter(x=>peek(x).seance).length;
  return[h,`<div class="seg"><button data-a="mode:jour">Jour</button><button class="on" data-a="mode:sem">Semaine</button></div>
  <div class="sum">${ring(tot[1]?tot[0]/tot[1]:0)}<div class="t"><b>${tot[0]} sur ${tot[1]} cette semaine</b><p>${se} séance${se>1?'s':''} sur ${S.seanceDays.length} prévues</p></div></div>
  <div class="grp"><h4>Objectifs de la semaine</h4>${W7.length?W7.map(i=>row(i,k)).join(''):'<p class="empty">Aucun objectif « par semaine ». Ajoute-en avec + Objectif.</p>'}</div>
  <div class="grp"><h4>Jour par jour</h4><div data-h="wbars"></div><p class="cap" data-h="wcap"></p></div>`]}
 const grp=Object.entries(CATS).map(([c,v])=>{const l=L.filter(i=>i.c===c);if(!l.length)return'';return`<div class="grp"><h4><span class="dot" style="background:var(${v.v})"></span>${v.n}<em>${l.filter(i=>i.done).length} / ${l.length}</em></h4>${l.map(i=>row(i,k)).join('')}</div>`}).join('');
 const next=L.find(i=>!i.done),t=peek(k);
 return[h,`<div class="seg"><button class="on" data-a="mode:jour">Jour</button><button data-a="mode:sem">Semaine</button></div>
 <div class="sum" data-h="sum"></div>
 ${grp||`<p class="empty">${k>=dk()?'Rien de prévu. Touche « + Objectif » ou prépare ta semaine.':'Aucun objectif ce jour-là.'}</p>`}
 ${notesBlock(k)}
 ${can?`<div class="soir"><span>${k===dk()?'Ce soir':'Ce jour-là'}</span><label>Pas<input data-f="pas" inputmode="numeric" value="${t.pas??''}" placeholder="—"></label><label>Calories<input data-f="mange" inputmode="numeric" value="${t.mange??''}" placeholder="—"></label>${seancePlanned(k)?'':`<div class="se">Séance<button class="ck${t.seance?' on':''}" data-a="tog:seance" aria-label="Séance faite">${CHK}</button></div>`}</div>`:''}`]},
sport(){const k=sel,t=peek(k),can=canCheck(k),o=S.poidsObj,w=when(k);
 return[`<h2>Sport<small>${w||cap(fDate(parse(k),{weekday:'long',day:'numeric',month:'long'}))}${seancePlanned(k)?' · séance prévue':''}</small></h2>`,
 `${can?`<div class="ob" style="border:0;padding:0"><button class="ck${t.seance?' on':''}" data-a="tog:seance" aria-label="Séance faite">${CHK}</button><span class="l" style="font-weight:600;white-space:nowrap">Séance faite</span><div class="chips">${Object.entries(TYPES).map(([x,l])=>`<button data-a="typ:${x}" class="${t.type===x?'on':''}">${l}</button>`).join('')}</div></div>`:'<p class="empty">À cocher le jour même.</p>'}
 <div><div class="kv" style="margin-bottom:8px"><span>Séances par semaine</span><b data-h="scnt"></b></div><div data-h="sbars"></div><p class="cap" data-h="scap"></p></div>
 <div class="sep">${can?`<div class="kv pw"><input data-f="poids" inputmode="decimal" value="${t.poids??''}" placeholder="Poids" aria-label="Poids du jour"><span>kg</span></div>`:''}<div data-h="wbig"></div><div data-h="curve"></div><p class="cap" data-h="ccap"></p></div>
 <div class="sep"><div class="kv"><span>Objectif</span><input data-f="obj.kg" inputmode="decimal" value="${o.kg??''}" placeholder="kg"></div><div class="kv"><span>Pour le</span><input type="date" data-f="obj.date" value="${esc(o.date)}"></div><div data-h="proj"></div></div>`]},
coffre(){const k=cmk(),now=k===mk(),m=mPeek(k),L=[...m.items].reverse(),[yy,mm]=k.split('-').map(Number),pk=mk(new Date(yy,mm-2,1)),pm=money(pk),mName=x=>{const[a,b]=x.split('-').map(Number);return fDate(new Date(a,b-1,1),{month:'long',year:'numeric'})};
 return[`<h2>Coffre<small>${cap(mName(k))}${now?'':' · mois passé'}</small></h2><div class="wnav"><button data-a="cm:-1" aria-label="Mois précédent"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>${now?'':`<button data-a="cm:1" aria-label="Mois suivant"><svg class="i" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>`}</div>`,
 `${pm.n?`<div class="prev"><span>Fin ${mName(pk).split(' ')[0]}</span><b class="${pm.rest<0?'neg':'pos'}">${fE(pm.rest)}</b></div>`:''}
 ${now&&!m.items.length&&pm.n?'<button class="pill wide" data-a="copyM">Reprendre les revenus et charges du mois dernier</button>':''}
 <div><div class="kv"><span>Restant</span></div><div class="big" data-h="rest"></div></div>
 <div style="display:grid;gap:8px" data-h="rd"></div>
 <div class="btns"><button data-a="ty:rev" class="${addOpen&&ty==='rev'?'p':''}">+ Revenu</button><button data-a="ty:dep" class="${addOpen&&ty==='dep'?'p':''}">+ Dépense</button></div>
 ${addOpen?`<div class="addrow"><input id="nl" placeholder="${ty==='rev'?'Ex. Vente en ligne':'Ex. Courses'}" autocomplete="off"><input id="na" class="a" inputmode="decimal" placeholder="€"></div><div class="btns"><button data-a="cancelAdd">Annuler</button><button class="p" data-a="addItem">Ajouter</button></div>`:''}
 <div>${L.length?L.map(i=>`<div class="ob"><span class="l">${esc(i.l||(i.t==='rev'?'Revenu':'Dépense'))}</span><b class="${i.t==='rev'?'pos':''}" style="font-weight:600;font-size:14.5px">${i.t==='rev'?'+':'−'}${fE(i.a)}</b><button class="x" data-a="idel:${i.id}" aria-label="Supprimer">${XI}</button></div>`).join(''):'<p class="empty">Ajoute tes revenus et tes dépenses du mois : le restant se calcule tout seul.</p>'}</div>`]},
reglages(){return[`<h2>Réglages<small>Voix et sauvegarde</small></h2>`,
 `<div class="grp"><h4>Voix d’accueil</h4><div class="seg"><button data-a="son:1" class="${S.son!==false?'on':''}">Activée</button><button data-a="son:0" class="${S.son===false?'on':''}">Coupée</button></div>
  <details class="dd"><summary>Écouter les phrases<svg class="i" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary>${[...VOIX.jour,...VOIX.soir,VOIX.obj,VOIX.pomo.start,VOIX.pomo.fin,VOIX.pomo.pause,VOIX.armure].map(([f,l])=>`<div class="ob"><span class="l" style="font-size:13.5px">${esc(l)}</span><button class="pill" data-a="play:${f}">Écouter</button></div>`).join('')}</details></div>
 <div class="grp"><h4>Sauvegarde</h4><p class="note">Tes données restent sur cet iPad. Exporte une sauvegarde chaque dimanche et garde-la dans Fichiers.</p>
  <div class="btns" style="margin-top:10px"><button data-a="export">Exporter</button><button data-a="import">Importer</button></div><div class="btns" style="margin-top:8px"><button data-a="copyData">Copier la sauvegarde</button></div><div id="imp"></div></div>
 <p class="note" style="text-align:center">Aube ${VERSION} · hors ligne</p>`]}};

/* sorties calculées */
function bars(d,o){const Wd=330,Hd=96,pt=10,pb=16,n=d.length,gap=n>10?4:9,bw=(Wd-gap*(n-1))/n,vals=d.map(x=>x.v),max=Math.max(o.goal||0,...vals,1),Y=v=>pt+(max-v)/max*(Hd-pt-pb);
 let s=`<svg class="ch" viewBox="0 0 ${Wd} ${Hd}" role="img">`;if(o.goal)s+=`<line x1="0" x2="${Wd}" y1="${Y(o.goal)}" y2="${Y(o.goal)}" stroke="var(--mu)" stroke-dasharray="2 4" opacity=".55"/>`;
 d.forEach((x,i)=>{const X=i*(bw+gap),h=Math.max(x.v?2:0,Hd-pb-Y(x.v));if(h)s+=`<rect x="${X.toFixed(1)}" y="${(Hd-pb-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${x.col||(i===n-1?'var(--accS)':'var(--bar)')}"/>`;
  s+=`<text x="${(X+bw/2).toFixed(1)}" y="${Hd-3}" font-size="9.5" text-anchor="middle" fill="var(--mu)">${x.l}</text><rect data-tip="${esc(x.tip)}" x="${X.toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${Hd}" fill="transparent"/>`});return s+'</svg>'}
function curve(){const W8=weights().slice(-60),o=S.poidsObj;if(W8.length<2)return'<p class="empty">La courbe apparaît dès deux pesées.</p>';
 const pts=W8.map(w=>[w[0],w[1]]),p=projection();let x1=pts[pts.length-1][0];if(o.date)x1=Math.max(x1,parse(o.date).getTime()/864e5);
 const x0=pts[0][0],ys=pts.map(q=>q[1]);if(o.kg!=null)ys.push(o.kg);if(p.at&&o.date)ys.push(p.at.kg);
 const y0=Math.min(...ys)-.4,y1=Math.max(...ys)+.4,Wd=330,Hd=110,X=t=>4+(t-x0)/((x1-x0)||1)*(Wd-8),Y=v=>8+(y1-v)/(y1-y0)*(Hd-22);
 const P2=pts.map(q=>X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)),l=pts[pts.length-1];
 let s=`<svg class="ch" viewBox="0 0 ${Wd} ${Hd}" role="img" aria-label="Courbe de poids"><defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8db4e0" stop-opacity=".32"/><stop offset="1" stop-color="#8db4e0" stop-opacity="0"/></linearGradient></defs>`;
 if(o.kg!=null)s+=`<line x1="0" x2="${Wd}" y1="${Y(o.kg)}" y2="${Y(o.kg)}" stroke="var(--mu)" stroke-dasharray="2 4" opacity=".6"/><text x="${Wd-2}" y="${Y(o.kg)-4}" font-size="9.5" text-anchor="end" fill="var(--mu)">objectif ${fN(o.kg)}</text>`;
 if(p.at&&o.date)s+=`<line x1="${X(l[0])}" y1="${Y(l[1])}" x2="${X(p.at.date.getTime()/864e5)}" y2="${Y(p.at.kg)}" stroke="#8db4e0" stroke-dasharray="3 4" opacity=".7"/>`;
 s+=`<polygon fill="url(#wg)" points="${X(pts[0][0])},${Hd-14} ${P2.join(' ')} ${X(l[0])},${Hd-14}"/><polyline fill="none" stroke="#8db4e0" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${P2.join(' ')}"/><circle cx="${X(l[0])}" cy="${Y(l[1])}" r="3.5" fill="var(--ink)"/>`;
 s+=W8.map(w=>`<circle data-tip="${esc(fDate(parse(w[2]))+' : '+fKg(w[1]))}" cx="${X(w[0]).toFixed(1)}" cy="${Y(w[1]).toFixed(1)}" r="11" fill="transparent"/>`).join('');
 return s+`<text x="2" y="${Hd-2}" font-size="9.5" fill="var(--mu)">${fDate(new Date(x0*864e5),{day:'numeric',month:'short'})}</text><text x="${Wd-2}" y="${Hd-2}" font-size="9.5" fill="var(--mu)" text-anchor="end">${fDate(new Date(x1*864e5),{day:'numeric',month:'short'})}</text></svg>`}
const H={
 sum:()=>{const L=all(sel),p=prog(sel),q=p.n?p.d/p.n:0,n=L.find(i=>!i.done);return`${ring(q)}<div class="t"><b>${p.d} sur ${p.n} fait${p.d>1?'s':''}</b><p>${p.n?(n?'Prochain : '+esc(n.t):'Tout est fait. Bravo.'):'Aucun objectif ce jour-là.'}</p></div>`},
 wbars:()=>bars(weekOf(monday(parse(sel))).map(k=>{const p=prog(k),q=p.n?p.d/p.n:0;return{l:'LMMJVSD'[dayIdx(parse(k))],v:p.n?q*100:0,col:p.n?pcol(q):null,tip:`${cap(fDate(parse(k),{weekday:'long',day:'numeric'}))} : ${p.d}/${p.n}`}}),{goal:100}),
 wcap:()=>'Touche une barre pour le détail du jour.',
 scnt:()=>{const n=weekOf(monday(parse(sel))).filter(k=>peek(k).seance).length;return`${n} / ${S.seanceDays.length} cette semaine`},
 sbars:()=>bars([...Array(8)].map((_,i)=>{const m=addD(monday(parse(sel)),(i-7)*7),n=weekOf(m).filter(k=>peek(k).seance).length;return{l:`${m.getDate()}/${m.getMonth()+1}`,v:n,tip:`Semaine du ${fDate(m)} : ${n} séance${n>1?'s':''}`}}),{goal:S.seanceDays.length}),
 scap:()=>{const c={cardio:0,full:0,autre:0};for(let i=0;i<30;i++){const t=peek(dk(addD(new Date(),-i)));if(t.seance)c[t.type&&c[t.type]!=null?t.type:'autre']++}return`Sur 30 jours : ${c.full} full body · ${c.cardio} cardio · ${c.autre} autre`},
 wbig:()=>{const w=weights();if(!w.length)return'<p class="empty">Note ta pesée du jour.</p>';const l=w[w.length-1],f=w.find(x=>x[0]>=l[0]-30)||w[0],d=l[1]-f[1];return`<div class="big">${fN(l[1])}<small>kg${w.length>1?` · ${d<=0?'−':'+'}${fN(Math.abs(d))} kg en 30 j`:''}</small></div>`},
 ccap:()=>weights().length>1?'Touche un point pour sa valeur.':'',
 proj:()=>{const p=projection(),o=S.poidsObj;let h='';if(p.at)h+=`<div class="kv"><span>À ce rythme</span><b>${fKg(p.at.kg)} le ${fDate(p.at.date)}</b></div>`;
  if(p.reach){const late=o.date?Math.round((p.reach-parse(o.date))/864e5):0;h+=`<div class="kv"><span>Objectif atteint vers</span><b>${fDate(p.reach)}${o.date?(late>0?` <span class="neg">+${late} j</span>`:` <span class="pos">${late} j</span>`):''}</b></div>`}
  if(p.msg)h+=`<p class="note">${esc(p.msg)}</p>`;return h},
 curve:()=>curve(),
 rest:()=>{const m=money(cmk());return`<span class="${m.rest<0?'neg':''}">${fE(m.rest)}</span>`},
 rd:()=>{const m=money(cmk()),mx=Math.max(m.rev,m.dep,1);return`<div class="kv"><span>Revenus</span><b class="pos">${fE(m.rev)}</b></div><div class="mb" style="height:5px"><i style="width:${m.rev/mx*100}%;background:#4fb27a"></i></div><div class="kv"><span>Dépenses</span><b class="neg">${fE(m.dep)}</b></div><div class="mb" style="height:5px"><i style="width:${m.dep/mx*100}%;background:#d9685a"></i></div>`}};
function outputs(){$('pb').querySelectorAll('[data-h]').forEach(e=>e.innerHTML=H[e.dataset.h]())}

/* saisie dans le panneau */
$('pb').addEventListener('input',e=>{const el=e.target;if(el.id==='nt'){nDraft=el.innerHTML;el.classList.toggle('emp',!el.textContent.trim());return}
 if(el.dataset.m){const o=(S.obj[sel]||[]).find(o=>o.id===el.dataset.m);if(!o)return;const v=num(el.value)||0;if(isPas(o))day(sel).pas=v;else o.val=v;o.done=v>=o.goal;save();
  const it=items(sel).find(i=>i.id===o.id),r=el.closest('.ob'),b=r.querySelector('.mb i');r.classList.toggle('dn',it.done);r.querySelector('.ck').classList.toggle('on',it.done);b.style.width=it.pct*100+'%';b.style.background=pcol(it.pct);
  const pf=$('pb').querySelector('[data-f=pas]');if(pf&&isPas(o))pf.value=v||'';after();return}
 const f=el.dataset.f;if(!f)return;const v=el.value;
 if(f==='pas'||f==='mange'||f==='poids')day(sel)[f]=num(v);
 else if(f==='obj.kg')S.poidsObj.kg=num(v);
 else if(f==='obj.date')S.poidsObj.date=v;
 save();
 if(f==='pas')(S.obj[sel]||[]).filter(isPas).forEach(o=>{const q=$('pb').querySelector(`[data-m="${o.id}"]`);if(q){q.value=num(v)||'';q.dispatchEvent(new Event('input',{bubbles:true}))}});
 after()});
function after(){$('pb').querySelectorAll('[data-h]').forEach(e=>{if(!e.contains(document.activeElement))e.innerHTML=H[e.dataset.h]()});mapState();topBar();cal();if(sel===dk())checkObjVoice()}
$('pb').addEventListener('pointerdown',e=>{const f=e.target.closest('[data-fmt]');if(!f)return;e.preventDefault();const ed=$('nt');if(!ed)return;if(document.activeElement!==ed)ed.focus();try{document.execCommand(f.dataset.fmt,false,null)}catch(_){}nDraft=ed.innerHTML;fmtState()});
function fmtState(){const ed=$('nt');if(!ed)return;const on=document.activeElement===ed;document.querySelectorAll('[data-fmt]').forEach(b=>{let s=false;try{s=on&&document.queryCommandState(b.dataset.fmt)}catch(_){}b.classList.toggle('on',s)})}
document.addEventListener('selectionchange',fmtState);
$('pb').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.id==='nl'||e.target.id==='na')){e.preventDefault();$('pb').querySelector('[data-a=addItem]').click()}});
$('pb').addEventListener('click',e=>{const tp=e.target.closest('[data-tip]');if(tp){const c=tp.closest('div').parentNode.querySelector('.cap');if(c)c.textContent=tp.dataset.tip;return}
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const[a,x,...r]=b.dataset.a.split(':'),y=r.join(':');
 switch(a){
  case'tog':toggle(sel,x+(y?':'+y:''));return;
  case'nsave':if(!noteSave(sel))return;break;
  case'ncancel':nEdit=null;nDraft='';break;
  case'nopen':nOpen=nOpen===x?null:x;nDel=null;break;
  case'nedit':{const n=notesOf(sel).find(q=>q.id===x);if(!n)return;nEdit=x;nDraft=noteHTML(n);nDel=null;render();setTimeout(()=>{const t=$('nt');if(t){t.focus();const r=document.createRange();r.selectNodeContents(t);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);t.scrollIntoView({block:'center',behavior:'smooth'})}},60);return}
  case'ndel':{const L=notesOf(sel),ix=L.findIndex(q=>q.id===x);if(ix<0)return;const n=L[ix];S.notes[sel]=L.filter(q=>q.id!==x);if(!S.notes[sel].length)delete S.notes[sel];
   if(nEdit===x){nEdit=null;nDraft=''}nUndo={k:sel,n,ix};const u=nUndo;setTimeout(()=>{if(nUndo===u){nUndo=null;if(cur==='obj')render()}},6000);break}
  case'nundo':{if(!nUndo)return;const{k,n,ix}=nUndo;S.notes[k]=S.notes[k]||[];S.notes[k].splice(Math.min(ix,S.notes[k].length),0,n);nUndo=null;toast('Note rétablie');break}
  case'del':delItem(sel,x+(y?':'+y:''));break;
  case'mode':mode=x;break;
  case'new':openSheet({day:sel});return;
  case'typ':day(sel).type=peek(sel).type===x?undefined:x;break;
  case'ty':ty=x;addOpen=true;render();setTimeout(()=>$('nl')&&$('nl').focus(),50);return;
  case'cancelAdd':addOpen=false;break;
  case'addItem':{const l=$('nl').value.trim(),am=num($('na').value);if(am==null||am<=0){toast('Indique un montant');return}month(cmk()).items.push({id:uid(),t:ty,l,a:am});addOpen=false;toast(ty==='rev'?'Revenu ajouté':'Dépense ajoutée');break}
  case'cm':{const[y0,m0]=cmk().split('-').map(Number),n=mk(new Date(y0,m0-1+(+x),1));cm=n>=mk()?null:n;addOpen=false;break}
  case'copyM':{const d=new Date(),pk=mk(new Date(d.getFullYear(),d.getMonth()-1,1));month().items=mPeek(pk).items.map(i=>({...i,id:uid()}));toast('Montants du mois dernier repris');break}
  case'idel':{const m=month(cmk());m.items=m.items.filter(i=>i.id!==x);break}
  case'son':S.son=x==='1';break;
  case'play':say(x,true);return;
  case'export':exportData();return;
  case'copyData':copyData();return;
  case'import':$('file').click();return;
  case'doImport':doImport();return;
  case'cancelImport':pending=null;$('imp').innerHTML='';return}
 save();refresh()});

/* ================= feuille « nouvel objectif » ================= */
let SH=null;
function findItem(k,id){return id.startsWith('w:')?(S.wobj[wkOf(k)]||[]).find(o=>o.id===id.slice(2)):(S.obj[k]||[]).find(o=>o.id===id)}
function openEdit(k,id){const o=findItem(k,id);if(!o)return;const wk2=id.startsWith('w:');
 SH={edit:{k,id},day:k,week:wk2?wkOf(k):null,freq:wk2?'sem':'once',n:(wk2||o.times)?(o.goal||1):1,c:o.c||'travail',t:o.t,days:[0,1,2,3,4,5,6]};drawSheet();$('veil').classList.add('on');$('sheet').classList.add('on')}
function applyEdit(t){const o=findItem(SH.edit.k,SH.edit.id);if(!o)return;o.t=t;o.c=SH.c;
 if(SH.freq==='sem'){o.goal=SH.n;return}
 const ms=measure(t);if(ms){o.goal=ms.goal;o.unit=ms.unit;o.lead=ms.lead;delete o.times;o.val=o.val||0}
 else if(SH.n>1){o.goal=SH.n;o.unit='fois';o.lead=false;o.times=true;o.val=o.val||0}
 else{delete o.goal;delete o.unit;delete o.lead;delete o.times;delete o.val}}
function openSheet(ctx){SH={day:ctx.day||null,week:ctx.week||null,freq:ctx.freq||(ctx.week&&!ctx.day?'sem':'once'),n:1,c:S.cat||'travail',t:'',days:[0,1,2,3,4,5,6]};drawSheet();$('veil').classList.add('on');$('sheet').classList.add('on');setTimeout(()=>$('sName').focus(),250)}
function closeSheet(){SH=null;$('veil').classList.remove('on');$('sheet').classList.remove('on');document.activeElement&&document.activeElement.blur()}
function sheetWhere(){if(SH.freq==='sem'){const m=SH.week?parse(SH.week):monday(parse(SH.day||dk()));return`semaine du ${fDate(m)}`}if(SH.freq==='jour'){const m=SH.week?parse(SH.week):monday(parse(SH.day||dk()));return`semaine du ${fDate(m)}`}return cap(when(SH.day)||fDate(parse(SH.day),{weekday:'long',day:'numeric'}))}
function drawSheet(){const unit=SH.freq==='sem'?'fois dans la semaine':SH.freq==='jour'?'fois par jour':'fois dans la journée';
 const ed=!!SH.edit;
 $('sheet').innerHTML=`<h2>${ed?'Modifier l’objectif':'Nouvel objectif'}<small>${esc(sheetWhere())}</small></h2>
 <input id="sName" placeholder="Ex. Envoyer 3 candidatures, 10 000 pas…" autocomplete="off" enterkeyhint="done" value="${esc(SH.t)}">
 ${ed?'':`<div><div class="lbl">Quand ?</div><div class="seg">${[['once',SH.day?'Ce jour':'Un jour'],['jour','Chaque jour'],['sem','Par semaine']].map(([k,l])=>`<button data-s="freq:${k}" class="${SH.freq===k?'on':''}" ${k==='once'&&!SH.day?'disabled':''}>${l}</button>`).join('')}</div></div>`}
 ${SH.freq==='jour'?`<div><div class="lbl">Quels jours ?</div><div class="chips dj">${[...'LMMJVSD'].map((l,i)=>`<button data-s="dd:${i}" class="${SH.days.includes(i)?'on':''}" aria-label="${['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'][i]}">${l}</button>`).join('')}</div></div>`:''}
 <div><div class="lbl">Combien de fois ?</div><div class="step"><button data-s="n:-1" aria-label="Moins">−</button><b>${SH.n}</b><button data-s="n:1" aria-label="Plus">+</button><em>${unit}</em></div></div>
 <div><div class="lbl">Catégorie</div><div class="chips">${Object.entries(CATS).map(([k,v])=>`<button data-s="c:${k}" class="${SH.c===k?'on':''}">${v.n}</button>`).join('')}</div></div>
 <p class="prev" id="sPrev"></p>
 ${ed?'<button class="dng" data-s="del">Supprimer cet objectif</button>':''}
 <div class="btns"><button data-s="cancel">Annuler</button><button class="p" data-s="ok">${ed?'Enregistrer':'Ajouter'}</button></div>`;prevSheet()}
function prevSheet(){const t=($('sName')&&$('sName').value.trim())||'…',dj=SH.days.length===7?'chaque jour':SH.days.length===5&&!SH.days.includes(5)&&!SH.days.includes(6)?'du lundi au vendredi':SH.days.map(i=>['lun','mar','mer','jeu','ven','sam','dim'][i]).join(', '),f=SH.freq==='sem'?`${SH.n} fois par semaine`:SH.freq==='jour'?(SH.n>1?`${SH.n} fois par jour, ${dj}`:dj):(SH.n>1?`${SH.n} fois ce jour`:'une fois');$('sPrev').textContent=`« ${t} » · ${f} · ${catOf(SH.c).n}`}
$('sheet').addEventListener('input',e=>{if(e.target.id==='sName'){SH.t=e.target.value;prevSheet()}});
$('sheet').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='sName'){e.preventDefault();$('sheet').querySelector('[data-s=ok]').click()}});
$('sheet').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b||b.disabled)return;const[a,x]=b.dataset.s.split(':');
 if(a==='cancel'){closeSheet();return}
 if(a==='freq'){SH.freq=x;SH.n=x==='sem'?Math.max(SH.n,1):SH.n}
 else if(a==='n')SH.n=Math.max(1,Math.min(20,SH.n+(+x)));
 else if(a==='c'){SH.c=x;if(!SH.edit)S.cat=x}
 else if(a==='del'){const{k,id}=SH.edit;delItem(k,id);closeSheet();toast('Objectif supprimé');refresh();return}
 else if(a==='dd'){const i=+x;SH.days=SH.days.includes(i)?SH.days.filter(d=>d!==i):[...SH.days,i].sort();if(!SH.days.length)SH.days=[i]}
 else if(a==='ok'){const t=$('sName').value.trim();if(!t){toast('Écris ton objectif');$('sName').focus();return}if(SH.edit){applyEdit(t);closeSheet();save();toast('Objectif modifié');refresh();return}addFromSheet(t);closeSheet();save();refresh();return}
 drawSheet()});
$('veil').addEventListener('click',closeSheet);
/* appui long : modifier un objectif */
function longPress(root){let t=null,x0=0,y0=0;
 const stop=()=>{clearTimeout(t);t=null};
 root.addEventListener('pointerdown',e=>{const r=e.target.closest('[data-ed]');if(!r||e.target.closest('button,input'))return;x0=e.clientX;y0=e.clientY;stop();
  t=setTimeout(()=>{t=null;const[k,id]=r.dataset.ed.split('|');if(navigator.vibrate)try{navigator.vibrate(12)}catch(_){}r.classList.add('lp');openEdit(k,id)},520)});
 root.addEventListener('pointermove',e=>{if(t&&Math.hypot(e.clientX-x0,e.clientY-y0)>9)stop()});
 ['pointerup','pointercancel','pointerleave'].forEach(n=>root.addEventListener(n,stop));
 root.addEventListener('contextmenu',e=>{if(e.target.closest('[data-ed]'))e.preventDefault()})}
longPress($('pb'));longPress($('week'));
function addFromSheet(t){const c=SH.c;
 if(SH.freq==='sem'){const w=SH.week||wkOf(SH.day||dk());(S.wobj[w]||(S.wobj[w]=[])).push({id:uid(),t,c,goal:SH.n,days:[]});toast('Objectif de la semaine ajouté');return}
 if(SH.freq==='jour'){const base=SH.day||dk(),ks=weekOf(monday(parse(SH.week||base))).filter((k,i)=>SH.days.includes(i)&&k>=dk()&&(SH.week?true:k>=base));if(!ks.length){toast('Aucun de ces jours n’est à venir cette semaine');return}const L=ks;L.forEach(k=>(S.obj[k]||(S.obj[k]=[])).push(mkDay(t,c,SH.n)));toast(`Ajouté sur ${L.length} jour${L.length>1?'s':''}`);return}
 (S.obj[SH.day]||(S.obj[SH.day]=[])).push(mkDay(t,c,SH.n));toast('Objectif ajouté')}

/* ================= Ma semaine ================= */
function openWeek(){wWeek=new Date().getDay()===0&&new Date().getHours()>=12?nextMon():dk(monday());closePanelQuiet();drawWeek();$('week').classList.add('on');place();topBar();cal()}
function closeWeek(quiet){if(!wWeek)return;wWeek=null;$('week').classList.remove('on');if(!quiet){topBar();cal()}}
function closePanelQuiet(){cur=null;$('panel').classList.remove('on');$('stage').style.transform=''}
function drawWeek(){const m=parse(wWeek),ks=weekOf(m),td=dk(),W7=S.wobj[wWeek]||[];
 const pill=(k,i)=>{if(i.id==='seance')return`<div class="it se"><svg class="i" viewBox="0 0 24 24" style="width:14px;height:14px;vertical-align:-2px;margin-right:5px"><path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/></svg>Séance${i.type?`<em>${esc(TYPES[i.type]||'')}</em>`:''}</div>`;
  return`<div class="it${i.done?' done':''}" data-ed="${k}|${i.id}" style="--cc:var(${catOf(i.c).v})"><span>${esc(i.t)}</span>${i.times?`<em>${i.goal} fois</em>`:i.goal!=null&&i.val?`<em>${fN(i.val)} / ${fN(i.goal)}</em>`:''}<button class="rm" data-w="del:${k}:${i.id}" aria-label="Supprimer">${XI}</button></div>`};
 $('week').innerHTML=`<div class="wl"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px"><h2>Ma semaine<small>du ${fDate(m)} au ${fDate(addD(m,6))}</small></h2><div class="wnav"><button data-w="nav:-1" aria-label="Semaine précédente"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button data-w="nav:1" aria-label="Semaine suivante"><svg class="i" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
 <div><div class="lbl">Jours de sport</div><div class="sd">${[...'LMMJVSD'].map((l,i)=>`<button data-w="sd:${i}" class="${S.seanceDays.includes(i)?'on':''}" aria-label="Sport le ${['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'][i]}">${l}</button>`).join('')}</div></div>
 <div><div class="lbl">Objectifs de la semaine</div>${W7.length?W7.map(o=>`<div class="wo" data-ed="${wWeek}|w:${o.id}"><span class="dot" style="background:var(${catOf(o.c).v})"></span><span class="l">${esc(o.t)}</span><span class="mg">${(o.days||[]).length}/${o.goal}</span><button class="x" data-w="wdel:${o.id}" aria-label="Supprimer">${XI}</button></div>`).join(''):'<p class="empty">Aucun pour l’instant.</p>'}</div>
 <div class="btns" style="flex-direction:column"><button data-w="new">+ Objectif</button>${!ks.some(k=>(S.obj[k]||[]).length)&&!W7.length?'<button data-w="copy">Reprendre la semaine d’avant</button>':''}<button class="p" data-w="ready">${S.planned[wWeek]?'Semaine prête':'Valider ma semaine'}</button><button data-w="set" class="${wSet?'on':''}">Paramètres</button></div>
 ${wSet?`<div class="wset"><div class="lbl">Couleurs des catégories</div>${Object.entries(CATS).map(([c,v])=>`<div class="cr"><b>${v.n}</b><div class="sw">${PAL.map((p,n)=>`<button data-w="col:${c}:${n}" class="${colOf(c)===p?'on':''}" style="background:${p}" aria-label="${v.n} : ${PALN[n]}"></button>`).join('')}</div></div>`).join('')}</div>`:''}</div>
 <div class="cols">${ks.map(k=>{const d=parse(k),L=items(k),p=prog(k),q=p.n?p.d/p.n:0,past=k<td;
  return`<div class="col${k===td?' td':''}${past?' past':''}"><div class="ch"><div><small>${fDate(d,{weekday:'long'})}</small><b>${d.getDate()}</b></div>${k===td?'<span class="now">Aujourd’hui</span>':past&&p.n?`<span class="mg" style="color:${pcol(q)}">${Math.round(q*100)} %</span>`:L.length?`<span class="cnt">${L.length}</span>`:''}</div>
  <div class="cb">${L.length?L.map(i=>pill(k,i)).join(''):notesOf(k).length?'':'<p class="free">Journée libre</p>'}${notesOf(k).map(n=>`<button class="wn" data-w="note:${k}">${esc(n.t.split('\n')[0])}</button>`).join('')}</div><button class="cadd" data-w="add:${k}" aria-label="Ajouter un objectif le ${fDate(d,{weekday:'long'})}">+</button></div>`}).join('')}</div>`}
$('week').addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;const[a,x,y]=b.dataset.w.split(':');
 if(a==='note'){closeWeek(true);sel=x;mode='jour';nDraft='';nEdit=null;wk=dk(monday(parse(x)));open('obj');return}
 switch(a){
  case'nav':wWeek=dk(addD(parse(wWeek),7*+x));break;
  case'sd':{const i=+x;S.seanceDays=S.seanceDays.includes(i)?S.seanceDays.filter(d=>d!==i):[...S.seanceDays,i].sort();break}
  case'del':delItem(x,y);break;
  case'wdel':S.wobj[wWeek]=(S.wobj[wWeek]||[]).filter(o=>o.id!==x);break;
  case'new':openSheet({week:wWeek,freq:'sem'});return;
  case'set':wSet=!wSet;save();refresh();if(wSet)setTimeout(()=>{const l=$('week').querySelector('.wl');if(l)l.scrollTo({top:l.scrollHeight,behavior:'smooth'})},60);return;
  case'col':S.colors=S.colors||{};S.colors[x]=+y;break;
  case'add':openSheet({day:x,week:wWeek,freq:'once'});return;
  case'copy':{let n=0;weekOf(parse(wWeek)).forEach(k=>{const src=S.obj[dk(addD(parse(k),-7))]||[];if(src.length){S.obj[k]=(S.obj[k]||[]).concat(src.map(o=>{const c={...o,id:uid(),done:false};if(c.goal!=null)c.val=0;return c}));n+=src.length}});
   const pw=dk(addD(parse(wWeek),-7));(S.wobj[pw]||[]).forEach(o=>{(S.wobj[wWeek]||(S.wobj[wWeek]=[])).push({id:uid(),t:o.t,c:o.c,goal:o.goal,days:[]});n++});toast(n?`${n} objectifs repris`:'Rien à reprendre la semaine d’avant');break}
  case'ready':S.planned[wWeek]=true;save();toast('Semaine prête. Bonne semaine.');closeWeek();refresh();return}
 save();refresh()});

/* ================= voix ================= */
const VOIX={jour:[['voix-bonjour-1.mp3','Bonjour Monsieur, bienvenue chez vous'],['voix-bonjour-2.mp3','Bonjour Monsieur Guyot'],['voix-bonjour-3.mp3','Bonjour Monsieur']],
 soir:[['voix-bonsoir-1.mp3','Bonsoir Monsieur'],['voix-bonsoir-2.mp3','Bonsoir Monsieur Guyot'],['voix-bonsoir-3.mp3','Bonsoir Monsieur, j’espère que la journée s’est bien passée']],
 obj:['voix-objectifs.mp3','Vos objectifs ont bien avancé aujourd’hui, Monsieur'],
 pomo:{start:['voix-pomo-start.mp3','Session de travail lancée, Monsieur'],pause:['voix-pomo-pause.mp3','Monsieur, il est l’heure de faire une pause'],fin:['voix-pomo-fin.mp3','Session de travail terminée, Monsieur']},
 armure:['voix-armure.mp3','Armure activée, allons faire un tour, nous l’avons bien mérité, Monsieur']};
let player=null,armed=true,hiddenAt=0;
function say(f,force,then){if(S.son===false&&!force)return;try{player=player||new Audio();player.pause();player.onended=then?()=>{player.onended=null;then()}:null;player.src=f;player.currentTime=0;player.play().catch(()=>{})}catch(e){}}
function sayList(L){if(!L.length)return;say(L[0],false,L.length>1?()=>sayList(L.slice(1)):null)}
document.addEventListener('pointerdown',()=>{if(!armed)return;armed=false;const h=new Date().getHours(),L=(h>=18||h<4)?VOIX.soir:VOIX.jour;say(L[Math.floor(Math.random()*L.length)][0])},true);
function checkObjVoice(){const k=dk();if(S.saidObj===k||W.flying())return;if(all(k).filter(i=>i.done).length>=2){S.saidObj=k;save();setTimeout(()=>say(VOIX.obj[0]),armed?2200:250)}}

/* ================= sauvegarde ================= */
const fname=()=>`aube-sauvegarde-${dk()}.json`;
async function exportData(){const file=new File([JSON.stringify(S,null,1)],fname(),{type:'application/json'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Sauvegarde Aube'});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=fname();document.body.append(a);a.click();a.remove();toast('Sauvegarde téléchargée')}catch(e){copyData()}}
async function copyData(){try{await navigator.clipboard.writeText(JSON.stringify(S));toast('Sauvegarde copiée')}catch(e){toast('Copie impossible ici')}}
let pending=null;
$('file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const d=JSON.parse(await f.text());if(!d||![1,2,3].includes(d.v)||typeof d.days!=='object')throw 0;pending=d;
  $('imp').innerHTML=`<p class="note" style="margin-top:10px">Remplacer tes données par cette sauvegarde (<b>${Object.keys(d.days).length} jours</b> notés) ?</p><div class="btns" style="margin-top:8px"><button data-a="cancelImport">Annuler</button><button class="p" data-a="doImport">Remplacer</button></div>`}
 catch(err){toast('Ce fichier n’est pas une sauvegarde Aube')}});
function doImport(){if(!pending)return;try{localStorage.setItem(KEY+'.avantImport',JSON.stringify(S))}catch(e){}S=migrate(pending);pending=null;save();toast('Sauvegarde importée');refresh()}

/* ================= thème, carte, divers ================= */
let tT;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('on'),2400)}
/* vol de l'armure : une fois par catégorie terminée dans la journée */
function checkFly(quiet){const k=dk(),L=all(k);if(S.flown.d!==k)S.flown={d:k,c:[]};
 const nw=Object.keys(CATS).filter(c=>{const l=L.filter(i=>i.c===c);return l.length&&l.every(i=>i.done)&&!S.flown.c.includes(c)});
 if(!nw.length)return;S.flown.c.push(...nw);save();if(quiet)return;nw.forEach(()=>W.fly());flyVoice();setTimeout(()=>toast(nw.map(c=>catOf(c).n).join(', ')+(nw.length>1?' : terminés':' : terminé')),2600)}
function flyVoice(){say(VOIX.armure[0])}/* dit pendant que l'avatar marche vers l'armure */
W.sound=()=>S.son!==false;
W.onFlyEnd=()=>{pDesk=false;pAvatar()};
function refresh(){applyColors();mapState();checkFly();topBar();cal();if(cur)render();if(wWeek)drawWeek()}
W.onArrive=()=>{};W.onMove=()=>{};
W.onTap=k=>{closeWeek(true);addOpen=false;open(MAPTAB[k]||'obj')};
W.onEmpty=()=>{if(SH)return;if(wWeek){closeWeek();return}if(cur){addOpen=false;closePanel()}};
W.onLight=(bottom)=>{/* couleur unie = bas de la mer : l'iPad s'en sert pour la bande sous la page */document.documentElement.style.background=bottom;document.body.style.background=bottom;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=bottom;
 const th=(W.light&&W.light.dk>.45)?'A':'B';if(document.body.dataset.th!==th)document.body.dataset.th=th};
W.init($('c'));applyColors();mapState();checkFly(true);topBar();cal();open('obj');
function orient(){const pwa=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;document.body.classList.toggle('pwa-p',pwa&&innerHeight>innerWidth)}orient();
addEventListener('resize',()=>{orient();place()});[200,700,1600].forEach(t=>setTimeout(place,t));addEventListener('orientationchange',()=>setTimeout(place,350));
let lastDay=dk();
/* changement de jour : vérifié toutes les 15 s et dès que l'app revient au premier plan (l'iPad met l'app en pause la nuit) */
function dayTick(){const k=dk();if(k!==lastDay){if(sel===lastDay)sel=k;if(wk===dk(monday(parse(lastDay))))wk=dk(monday());lastDay=k;refresh();cal()}else{mapState();topBar()}}
setInterval(dayTick,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dayTick()});
window.addEventListener('pageshow',dayTick);window.addEventListener('focus',dayTick);
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=Date.now();return}if(Date.now()-hiddenAt>5*6e4)armed=true;W.relight();const k=dk();if(k!==lastDay){sel=k;wk=dk(monday());lastDay=k}refresh()});
if('serviceWorker'in navigator&&location.protocol==='https:'&&!/claude|anthropic|claudeusercontent/.test(location.hostname)){navigator.serviceWorker.register('sw.js').catch(()=>{})}
/* ================= Pomodoro ================= */
const PK='aube.pomo',clampN=(v,lo,hi,d)=>{v=Math.round(+v);return isFinite(v)?Math.max(lo,Math.min(hi,v)):d};
const PO=()=>({w:clampN(S.pomo&&S.pomo.w,5,90,25),b:clampN(S.pomo&&S.pomo.b,5,60,15)});
let PS={mode:'T',run:false,end:0,left:PO().w*60,n:1,vis:'off'},pSetOpen=false,AC=null;
try{const r=JSON.parse(localStorage.getItem(PK)||'null');if(r&&typeof r==='object'){PS=Object.assign(PS,r);if(!['T','P'].includes(PS.mode))PS.mode='T';if(!['off','win','mini'].includes(PS.vis))PS.vis='off';if(!isFinite(PS.left)||PS.left<0)PS.left=PO().w*60;if(!isFinite(PS.end))PS.end=0;PS.n=clampN(PS.n,1,4,1)}}catch(e){}
const pFull=()=>(PS.mode==='T'?PO().w:PO().b)*60;
const pSaveS=()=>{try{localStorage.setItem(PK,JSON.stringify(PS))}catch(e){}};
const pLeft=()=>PS.run?Math.max(0,Math.round((PS.end-Date.now())/1000)):Math.min(PS.left,pFull());
const mmss=s=>pad(Math.floor(s/60))+':'+pad(s%60);
const pCol=p=>PS.mode==='P'?'#6f9fd8':pcol(p);
function chime(){if(S.son===false)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.resume)AC.resume();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='sine';o.frequency.value=660;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+.9);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+1)}catch(e){}}
/* fin de phase : la pause démarre seule ; après la pause, le travail attend ton Démarrer */
function pEnd(){if(PS.mode==='T')sayList([VOIX.pomo.fin[0],VOIX.pomo.pause[0]]);else chime();try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}
 if(PS.mode==='T'){PS.mode='P';PS.run=true;PS.end=Date.now()+PO().b*60000;PS.left=PO().b*60;toast('Pause')}
 else{PS.mode='T';PS.run=false;PS.left=PO().w*60;PS.n=PS.n>=4?1:PS.n+1;toast('Travail')}
 pHook();pSaveS()}
function pHook(){/* ici : phrase de JARVIS (fin de session), à ajouter plus tard */}
function pDraw(){const full=pFull(),left=pLeft(),p=full?1-left/full:0,C=2*Math.PI*84,c=pCol(p),Cm=2*Math.PI*10;
 const r=$('pRing');r.setAttribute('stroke',c);r.setAttribute('stroke-dasharray',(C*Math.max(p,.015)).toFixed(1)+' '+C.toFixed(1));
 const m=$('mRing');m.setAttribute('stroke',c);m.setAttribute('stroke-dasharray',(Cm*Math.max(p,.04)).toFixed(1)+' '+Cm.toFixed(1));
 $('pT').textContent=mmss(left);$('mT').textContent=mmss(left);$('pL').textContent=PS.mode==='T'?`Session ${PS.n} sur 4`:'Pause';
 document.querySelectorAll('[data-pm]').forEach(b=>b.classList.toggle('on',b.dataset.pm===PS.mode));
 $('pGo').textContent=PS.mode==='P'&&PS.run?'Passer la pause':PS.run?'Suspendre':left<full?'Reprendre':'Démarrer';
 const o=PO();$('pWv').textContent=o.w+' min';$('pBv').textContent=o.b+' min';$('pWs').textContent=o.w+' min';$('pBs').textContent=o.b+' min';$('pSet').hidden=!pSetOpen;
 pAvatar();$('pomo').classList.toggle('on',PS.vis==='win');$('mini').classList.toggle('on',PS.vis==='mini');$('pomoB').classList.toggle('on',PS.vis!=='off')}
let pDesk=false;
/* l'avatar s'assoit au bureau quand une session de travail tourne, et se relève sinon */
function pAvatar(){const want=PS.mode==='T'&&PS.run;if(want===pDesk)return;pDesk=want;try{want?W.sitAt(3):W.goRoom('place')}catch(e){}}
function pTick(){if(PS.run&&pLeft()<=0)pEnd();pDraw()}
function pVis(v){PS.vis=v;pSaveS();pDraw()}
$('pomoB').onclick=()=>pVis('win');
$('pMin').onclick=()=>pVis('mini');
$('mini').onclick=()=>pVis('win');
$('pX').onclick=()=>{PS={mode:'T',run:false,end:0,left:PO().w*60,n:1,vis:'off'};pSetOpen=false;pSaveS();pDraw()};
$('pReset').onclick=()=>{PS.run=false;PS.left=pFull();pSaveS();pDraw()};
$('pGo').onclick=()=>{try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume&&AC.resume()}catch(e){}
 if(PS.mode==='P'&&PS.run){PS.mode='T';PS.n=PS.n>=4?1:PS.n+1;PS.run=true;PS.end=Date.now()+PO().w*60000;PS.left=PO().w*60;say(VOIX.pomo.start[0])}
 else if(PS.run){PS.left=pLeft();PS.run=false}
 else{const l=pLeft(),fresh=l>=pFull()-1;PS.left=l;PS.run=true;PS.end=Date.now()+l*1000;if(fresh)say(PS.mode==='T'?VOIX.pomo.start[0]:VOIX.pomo.pause[0])}
 pSaveS();pDraw()};
document.querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>{PS.mode=b.dataset.pm;PS.run=false;PS.left=pFull();pSaveS();pDraw()});
document.querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{pSetOpen=!pSetOpen;pDraw()});
document.querySelectorAll('[data-ps]').forEach(b=>b.onclick=()=>{const[k,d]=b.dataset.ps.split(':'),o=PO(),fresh=!PS.run&&pLeft()>=pFull();
 S.pomo={w:o.w,b:o.b};if(k==='w')S.pomo.w=clampN(o.w+(+d),5,90,25);else S.pomo.b=clampN(o.b+(+d),5,60,15);
 if(fresh)PS.left=pFull();save();pSaveS();pDraw()});
setInterval(()=>{if(PS.run)pTick()},500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pTick()});
pTick();
window.AUBE={pomo:{state:()=>PS,tick:pTick,draw:pDraw},S:()=>S,nextAction,projection,money,items,all,weekly,set:d=>{S=migrate(d);save();refresh()}};
}
