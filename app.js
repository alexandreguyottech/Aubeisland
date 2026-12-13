/* AUBE 2 — calendrier, objectifs du jour à cocher, soirée (pas, calories, séance), semaine du dimanche, argent, sauvegarde */
{
'use strict';
const VERSION='2.7.0',KEY='aube.v1';

/* ================= données ================= */
const DEF=()=>({v:2,days:{},obj:{},seanceDays:[0,2,4],planned:{},poidsObj:{kg:null,date:''},money:{},finObj:0,cat:'travail'});
function migrate(d){if(!d||typeof d!=='object')return DEF();const n=Object.assign(DEF(),d);n.v=2;
 n.obj=d.obj||{};n.seanceDays=Array.isArray(d.seanceDays)?d.seanceDays:[0,2,4];n.planned=d.planned||{};
 n.poidsObj=Object.assign({kg:null,date:''},d.poidsObj||{});delete n.sessions;delete n.run;delete n.goals;delete n.goalsWeek;return n}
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
const weekOf=m=>[...Array(7)].map((_,i)=>dk(addD(m,i)));
const mk=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}`;
const day=k=>S.days[k]||(S.days[k]={});
const peek=k=>S.days[k]||{};
const fDate=(d,o={day:'numeric',month:'long'})=>d.toLocaleDateString('fr-FR',o);
const fTime=d=>d?d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'—';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fE=n=>Math.round(n).toLocaleString('fr-FR')+' €';
const fKg=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})+' kg';
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(String(v).replace(',','.').replace(/\s/g,''));return isFinite(n)?n:null};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const LET='LMMJVSD';

/* ================= objectifs ================= */
const CATS={travail:{n:'Travail',isl:'bureau'},apprendre:{n:'Apprendre',isl:'biblio'},perso:{n:'Perso',isl:'maison'}};
const seancePlanned=k=>S.seanceDays.includes(dayIdx(parse(k)));
function items(k){const L=(S.obj[k]||[]).map(o=>{const x={...o};if(o.goal!=null){x.val=isPas(o)?(peek(k).pas||0):(o.val||0);x.done=x.val>=o.goal;x.pct=Math.min(1,x.val/o.goal)}return x});if(seancePlanned(k))L.unshift({id:'seance',t:'Séance de sport',c:'sport',done:!!peek(k).seance});return L}
const prog=k=>{const L=items(k),t=peek(k),ev=k<=dk()?[t.pas!=null,t.mange!=null]:[];return{n:L.length+ev.length,d:L.filter(i=>i.done).length+ev.filter(Boolean).length}};
const canCheck=k=>k<=dk();
function toggle(k,id){if(!canCheck(k))return;
 if(id==='seance'){day(k).seance=!peek(k).seance;if(k===dk()&&peek(k).seance){toast('Armure allumée jusqu’à minuit');W.goRoom('sport')}}
 else{const o=(S.obj[k]||[]).find(o=>o.id===id);if(!o)return;if(o.goal!=null){const it=items(k).find(i=>i.id===id),v=it.done?0:o.goal;if(isPas(o))day(k).pas=v;else o.val=v;o.done=!it.done}else o.done=!o.done;if(o.done&&k===dk())W.goRoom((CATS[o.c]||CATS.travail).isl)}
 save();refresh();if(k===dk())checkObjVoice();const p=prog(k);if(p.n&&p.d===p.n&&k===dk())toast('Tous les objectifs du jour sont faits')}
function measure(t){const m=t.match(/(\d[\d\s.,]*\d|\d)\s*(.*)$/);if(!m)return null;const lead=/^\s*\d/.test(t);let n=m[1].replace(/\s/g,'');
 n=/^\d{1,3}(\.\d{3})+$/.test(n)?n.replace(/\./g,''):n.replace(',','.');const g=parseFloat(n);return g>0?{goal:g,unit:m[2].trim(),lead}:null}
const isPas=o=>/^pas\b/i.test(o.unit||'');
function addObj(keys,t,c){t=t.trim();if(!t)return false;const ms=measure(t);keys.forEach(k=>(S.obj[k]||(S.obj[k]=[])).push(ms?{id:uid(),t,c,done:false,goal:ms.goal,unit:ms.unit,lead:ms.lead,val:0}:{id:uid(),t,c,done:false}));save();return true}
const fN=n=>(Math.round(n*10)/10).toLocaleString('fr-FR');
function delObj(k,id){S.obj[k]=(S.obj[k]||[]).filter(o=>o.id!==id);save()}

/* ================= poids : tendance ================= */
function weights(){return Object.keys(S.days).filter(k=>S.days[k].poids!=null&&k<=dk()).sort().map(k=>[parse(k).getTime()/864e5,S.days[k].poids,k])}
function projection(){const W8=weights(),o=S.poidsObj;if(!W8.length)return{msg:'Note ton poids pour lancer la projection.'};
 const last=W8[W8.length-1],rec=W8.filter(w=>w[0]>=last[0]-56);
 if(rec.length<2||last[0]-rec[0][0]<5)return{last,msg:'La projection apparaît après deux pesées à une semaine d’écart.'};
 const n=rec.length,mx=rec.reduce((a,w)=>a+w[0],0)/n,my=rec.reduce((a,w)=>a+w[1],0)/n;
 const sl=rec.reduce((a,w)=>a+(w[0]-mx)*(w[1]-my),0)/rec.reduce((a,w)=>a+(w[0]-mx)**2,0);
 const today=parse(dk()),out={last,slope:sl};const target=o.date?parse(o.date):addD(today,30);
 out.at={kg:last[1]+sl*(target.getTime()/864e5-last[0]),date:target};
 if(o.kg!=null&&last[1]>o.kg){if(sl<0)out.reach=new Date((last[0]+(o.kg-last[1])/sl)*864e5);
  if(o.date){const wk=Math.max(1,(parse(o.date)-today)/6048e5);out.need=(last[1]-o.kg)/wk}}
 if(sl>=0)out.msg='Ton poids ne baisse pas pour l’instant.';return out}

/* ================= argent ================= */
function month(k=mk()){return S.money[k]||(S.money[k]={debut:null,items:[],projets:{investi:null,budget:null}})}
const mPeek=(k=mk())=>S.money[k]||{debut:null,items:[],projets:{}};
function money(k){const m=mPeek(k),sum=t=>m.items.filter(i=>i.t===t).reduce((a,i)=>a+i.a,0);const rev=sum('rev'),dep=sum('dep'),prev=sum('prev');return{debut:m.debut,rev,dep,prev,est:(m.debut||0)+rev-dep-prev,set:m.debut!=null}}

/* ================= état de la carte ================= */
function mapState(){const k=dk(),L=items(k),t=peek(k),G={};
 for(const c in CATS){const l=L.filter(i=>i.c===c);G[CATS[c].isl]=l.length>0&&l.every(i=>i.done)}
 G.sport=!!t.seance;{const p=prog(k);G.place=p.n>0&&p.d===p.n}G.cuisine=t.poids!=null;{const m=mPeek();G.coffre=m.rev!=null&&m.ch!=null&&m.rev-m.ch>0}
 W.state.gold=G;W.state.armor=!!t.seance}

/* ================= prochaine action ================= */
const nextMon=()=>dk(monday(addD(new Date(),7)));
function nextAction(){const now=new Date(),h=now.getHours(),k=dk(),t=peek(k),L=items(k),todo=L.filter(i=>!i.done);
 const evening=t.pas==null||t.mange==null||(!seancePlanned(k)&&t.seance==null),where=i=>i.c==='sport'?'sport':(CATS[i.c]||CATS.travail).isl;
 if(now.getDay()===0&&h>=17&&!S.planned[nextMon()])return{t:'Prépare ta semaine',go:'plan'};
 if(h>=20&&(t.pas==null||t.mange==null))return{t:'Note tes pas, tes calories et ta séance',go:'place'};
 if(todo.length){const i=todo[0];return{t:i.goal!=null?`${i.t} · ${fN(i.val)} fait${i.val>1?'s':''}`:`${i.t}${L.length>1?` · ${L.length-todo.length}/${L.length}`:''}`,go:where(i)}}
 if(!L.length)return{t:'Ajoute tes objectifs du jour',go:'place'};
 if(h>=18&&evening)return{t:'Note tes pas, tes calories et ta séance',go:'place'};
 return{t:'Journée bouclée. Bravo.',go:'place'}}

/* ================= haut : date, prochaine action, calendrier ================= */
const $=id=>document.getElementById(id);
let NA=null,sel=dk(),wk=dk(monday()),cur=null,ty='dep';
function top(){const now=new Date(),st=W.sunTimes(now);
 $('date').textContent=`${fDate(now,{weekday:'short',day:'numeric',month:'short'})} · ${fTime(st.rise)}–${fTime(st.set)}`;
 NA=nextAction();$('nextT').textContent=NA.t;
 }
function cal(){const td=dk();
 $('cal').innerHTML=`<button class="ar" data-w="-1" aria-label="Semaine précédente"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>`+
 weekOf(parse(wk)).map(k=>{const d=parse(k),p=prog(k),c=[k===td?'today':'',k===sel&&DAY.includes(cur)?'sel':'',k>td?'fut':'',p.n&&p.d===p.n?'full':''].join(' ');
  return`<button class="day ${c}" data-k="${k}" aria-label="${fDate(d,{weekday:'long',day:'numeric',month:'long'})}"><small>${fDate(d,{weekday:'short'}).replace('.','')}</small><b>${d.getDate()}</b><i style="--p:${p.n?Math.round(p.d/p.n*100):0}%"></i></button>`}).join('')+
 `<button class="ar" data-w="1" aria-label="Semaine suivante"><svg class="i" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>`+
 ((wk!==dk(monday())||(sel!==td&&DAY.includes(cur)))?`<button class="tdy" data-t="1">Aujourd’hui</button>`:'')}
$('cal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.w){wk=dk(addD(parse(wk),7*+b.dataset.w));cal();return}
 if(b.dataset.t){sel=dk();wk=dk(monday());if(DAY.includes(cur))render();cal();return}
 sel=b.dataset.k;open(DAY.includes(cur)?cur:'place')});
$('next').onclick=()=>{if(!NA)return;if(NA.go==='plan')open('plan');else{sel=dk();wk=dk(monday());go(NA.go)}};

/* ================= panneau ================= */
const DAY=['place','sport','cuisine'];
const TABS=[['place','Aujourd’hui','<path d="M12 3c.8 3.6 5 5.2 5 10a5 5 0 0 1-10 0c0-2.8 1.6-4 2.2-6.4 1.2 1 1.8 2.2 2.4 3.4.6-2.2.6-4.5.4-7z"/>'],['sport','Sport','<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>'],['cuisine','Poids','<path d="M4 20h16l-2-11H6z"/><circle cx="12" cy="6" r="2.5"/>'],['coffre','Argent','<rect x="3" y="4" width="18" height="16" rx="2.2"/><circle cx="12" cy="12" r="4"/>'],['plan','Semaine','<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>']];
const MAPTAB={place:'place',bureau:'place',biblio:'place',maison:'place',sport:'sport',cuisine:'cuisine',coffre:'coffre'};
let addOpen=null;
function go(k){const t=MAPTAB[k]||k;if(W.ISL[k])W.goRoom(k);else if(t==='place')W.goRoom('place');open(t)}
function open(v){cur=v;render();$('panel').classList.add('on');place();cal();top()}
function closePanel(){cur=null;$('panel').classList.remove('on');$('stage').style.transform='';cal();top()}
function place(){const tb=document.querySelector('.top').getBoundingClientRect().bottom;$('panel').style.top=(tb+10)+'px';
 if(!cur){$('stage').style.transform='';return}const pw=$('panel').offsetWidth+28,[x]=W.tagAnchor(W.ISL[cur]?cur:'place'),c=(innerWidth-pw)/2;$('stage').style.transform=`translateX(${Math.round(Math.max(-pw,Math.min(0,c-x)))}px)`}


const field=(lab,f,val,o={})=>`<div class="f"><label for="f-${f}">${lab}</label><input id="f-${f}" data-f="${f}" inputmode="${o.im||'decimal'}" type="${o.type||'text'}" value="${val==null?'':esc(val)}" placeholder="${o.ph||'—'}" autocomplete="off"></div>`;
const CHK='<svg class="i" viewBox="0 0 24 24" style="stroke-width:2.6"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const X='<svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const catSeg=a=>`<div class="seg">${Object.entries(CATS).map(([c,v])=>`<button data-a="${a}:${c}" class="${S.cat===c?'on':''}">${v.n}</button>`).join('')}</div>`;
let planDays=[0,1,2,3,4];

const dayHead=(k,lab)=>{const td=dk(),d=parse(k),rel=k===td?'Aujourd’hui':k===dk(addD(new Date(),-1))?'Hier':k===dk(addD(new Date(),1))?'Demain':'';const full=fDate(d,{weekday:'long',day:'numeric',month:'long'});
 $('pt').innerHTML=`${esc(full.charAt(0).toUpperCase()+full.slice(1))}${rel?`<small>${rel}</small>`:''}`};
function listCard(k,c,title){const td=dk(),can=canCheck(k),L=items(k).filter(i=>!c||i.c===c),fixed=!!c&&c!=='sport';
 const rows=L.length?L.map(i=>`<div class="ob${i.done?' done':''}"><button class="chk${i.done?' on':''}" data-a="tog:${i.id}" ${can?'':'disabled'} aria-label="${i.done?'Décocher':'Cocher'} ${esc(i.t)}">${CHK}</button><span class="l">${esc(i.t)}</span>${!c&&i.c!=='sport'&&CATS[i.c]?`<span class="c">${CATS[i.c].n}</span>`:''}${i.id!=='seance'?`<button class="del" data-a="del:${i.id}" aria-label="Supprimer">${X}</button>`:''}</div>`).join('')
  :`<p class="note">${k>=td?'Rien de prévu pour l’instant.':'Rien ce jour-là.'}</p>`;
 return`<div class="card"><h3><span>${title}</span>${!can?'<span>à cocher le jour même</span>':''}</h3>${rows}
  <div class="add"><input id="no" placeholder="Ajouter un objectif" autocomplete="off" enterkeyhint="done"><button class="btn a" data-a="add" aria-label="Ajouter" style="min-width:52px">+</button></div>${fixed?'':catSeg('cat')}</div>`}
let prevP={};
const pcol=p=>p>=.8?'#5fcf8f':p>=.34?'#f2c94c':'#ec6b5e';
function objRow(i,can){const del=i.id!=='seance'?`<button class="del" data-a="del:${i.id}" aria-label="Supprimer">${X}</button>`:'';
 const chk=`<button class="chk${i.done?' on':''}" data-a="tog:${i.id}" ${can?'':'disabled'} aria-label="${i.done?'Décocher':'Cocher'} ${esc(i.t)}">${CHK}</button>`;
 if(i.goal==null)return`<div class="ob${i.done?' done':''}">${chk}<span class="l">${esc(i.t)}</span>${del}</div>`;
 const lab=i.lead!==false&&/^\S+$/.test(i.unit||'')?i.unit.charAt(0).toUpperCase()+i.unit.slice(1):i.t;
 return`<div class="ob mz${i.done?' done':''}" data-id="${i.id}">${chk}<div class="mw"><span class="l">${esc(lab)}</span><div class="mb"><i style="width:${i.pct*100}%;background:${pcol(i.pct)}"></i></div></div><input class="mv" data-m="${i.id}" inputmode="decimal" value="${i.val?fN(i.val).replace(/\s/g,''):''}" placeholder="0" ${can?'':'disabled'} aria-label="Fait"><span class="mg">/ ${fN(i.goal)}</span>${del}</div>`}
function progCard(key,d,n,lab,okLab){if(!n)return'';const pc=Math.round(d/n*100),ok=d===n;const from=prevP[key]??pc;prevP[key]=pc;
 return`<div class="card prog"><div class="row"><b>${lab}</b><span>${d} / ${n}</span></div><div class="pbar"><i data-to="${pc}" style="width:${from}%;background:${pcol(d/n)}"></i></div></div>`}
function soirCard(k){const t=peek(k);if(!canCheck(k))return'<p class="note" style="text-align:center">Tu pourras noter ta soirée ce jour-là.</p>';
 return`<div class="card"><h3><span>${k===dk()?'Ce soir':'Ce jour-là'}</span></h3>${field('Pas','pas',t.pas,{im:'numeric',ph:'8 000'})}${field('Calories mangées','mange',t.mange,{im:'numeric',ph:'2 100'})}
  ${seancePlanned(k)?'':`<div class="ob${t.seance?' done':''}" style="border:0"><button class="chk${t.seance?' on':''}" data-a="tog:seance" aria-label="Séance faite">${CHK}</button><span class="l">Séance faite</span></div>`}</div>`}
const TYPES={cardio:'Cardio',full:'Full body',autre:'Autre'};
const catProg=(k,c)=>{const L=items(k).filter(i=>i.c===c);return[L.filter(i=>i.done).length,L.length]};
const V={
place(){dayHead(sel,'Aujourd’hui');const p=prog(sel),L=items(sel),can=canCheck(sel);
 const row=i=>objRow(i,can);
 const sec=(c,lab)=>{const l=L.filter(i=>i.c===c);return`<div class="card"><div class="sh"><b>${lab}</b>${l.length?`<span>${l.filter(i=>i.done).length} / ${l.length}</span>`:''}${c!=='sport'?`<button class="plus" data-a="open:${c}" aria-label="Ajouter en ${lab}">+</button>`:''}</div>
  ${l.map(row).join('')}${addOpen===c?`<div class="add"><input id="no" placeholder="Ex. 10 000 pas" autocomplete="off" enterkeyhint="done"><button class="btn a" data-a="add:${c}">OK</button></div>`:''}${!l.length&&addOpen!==c?'<p class="note">Rien pour l’instant.</p>':''}</div>`};
 return progCard('place'+sel,p.d,p.n,'Ma journée','Journée validée ✓')+(seancePlanned(sel)?sec('sport','Sport'):'')+sec('travail','Travail')+sec('apprendre','Apprendre')+sec('perso','Perso')+soirCard(sel)},
sport(){dayHead(sel,'Sport');const t=peek(sel),can=canCheck(sel);return`
 <div class="card"><h3><span>Séance</span>${seancePlanned(sel)?'<span>prévue</span>':''}</h3>
  ${can?`<div class="ob${t.seance?' done':''}" style="border:0"><button class="chk${t.seance?' on':''}" data-a="tog:seance" aria-label="Séance faite">${CHK}</button><span class="l">Séance faite</span></div>
  <div class="seg">${Object.entries(TYPES).map(([k,l])=>`<button data-a="typ:${k}" class="${t.type===k?'on':''}">${l}</button>`).join('')}</div>`:'<p class="note">À cocher le jour même.</p>'}</div>
 <div class="card"><h3><span>Séances par semaine</span></h3><div data-h="sweeks"></div><p class="note cap" data-h="scap"></p></div>
 <div class="card"><h3><span>Types sur 30 jours</span></h3><div data-h="stypes"></div></div>`},
cuisine(){dayHead(sel,'Poids');const t=peek(sel),o=S.poidsObj;return`
 <div class="card"><h3><span>${sel===dk()?'Aujourd’hui':'Ce jour-là'}</span></h3>${canCheck(sel)?field('Poids (kg)','poids',t.poids,{ph:'82,4'}):'<p class="note">À noter le jour même.</p>'}</div>
 <div class="card"><h3><span>Évolution du poids</span></h3><div data-h="curve"></div><p class="note cap" data-h="wcap"></p></div>
 <div class="card"><h3><span>Objectif</span></h3>${field('Poids visé (kg)','obj.kg',o.kg,{ph:'78'})}<div class="f"><label for="f-obj.date">Pour le</label><input id="f-obj.date" data-f="obj.date" type="date" value="${esc(o.date)}"></div><div data-h="proj"></div></div>`},
plan(){const m=parse(new Date().getDay()===0?nextMon():dk(monday())),ks=weekOf(m),o=S.poidsObj,p=projection();
 $('pt').innerHTML=`Ma semaine<small>du ${esc(fDate(m))} au ${esc(fDate(addD(m,6)))}</small>`;
 const anyObj=ks.some(k=>(S.obj[k]||[]).length);
 return`<div class="card"><h3>Sport</h3><div class="chips">${[...LET].map((l,i)=>`<button data-a="sd:${i}" class="${S.seanceDays.includes(i)?'on':''}">${l}</button>`).join('')}</div></div>
 <div class="card"><h3>Ajouter un objectif</h3><input id="po" placeholder="Ex. 10 000 pas ou Envoyer 3 candidatures" autocomplete="off">${catSeg('cat')}
  <div class="chips">${[...LET].map((l,i)=>`<button data-a="pd:${i}" class="${planDays.includes(i)?'on':''}">${l}</button>`).join('')}</div>
  <button class="btn a" data-a="padd">Ajouter aux jours choisis</button>
  ${!anyObj?`<button class="btn" data-a="copy">Reprendre la semaine d’avant</button>`:''}</div>
 <div class="card"><h3>La semaine</h3>${ks.map(k=>{const L=items(k);return`<div class="pday"><b>${esc(fDate(parse(k),{weekday:'long',day:'numeric'}))}</b>${L.length?L.map(i=>`<div class="it"><span>${esc(i.t)}</span>${i.id!=='seance'?`<button data-a="pdel:${k}:${i.id}" aria-label="Supprimer">${X}</button>`:''}</div>`).join(''):'<span class="note">Rien</span>'}</div>`}).join('')}</div>
  <button class="btn a" data-a="ready">Ma semaine est prête</button>
 <button class="btn" data-a="goSet">Sauvegarde et réglages</button>`},
coffre(){const m=mPeek();$('pt').innerHTML=`Argent du mois<small>${esc(fDate(new Date(),{month:'long',year:'numeric'}))}</small>`;
 return`<div class="card">${field('Revenus','rev',m.rev,{ph:'2 000'})}${field('Charges','ch',m.ch,{ph:'1 200'})}</div>
 <div class="card"><h3>Restant</h3><div class="big" data-h="rest"></div></div>`},
reglages(){$('pt').innerHTML=`Réglages<small>Voix et sauvegarde</small>`;return`<button class="btn" data-a="goPlan">← Retour à la semaine</button>
 <div class="card"><h3>Voix</h3><div class="f"><label>Voix d’accueil</label><div class="seg" style="width:170px"><button data-a="son:1" class="${S.son!==false?'on':''}">Activée</button><button data-a="son:0" class="${S.son===false?'on':''}">Coupée</button></div></div>
  ${[...VOIX.jour,...VOIX.soir,VOIX.obj].map(([f,l])=>`<div class="it2"><span class="l">${esc(l)}</span><button data-a="play:${f}">Écouter</button></div>`).join('')}</div>
 <div class="card"><h3>Sauvegarde</h3><p class="note">Tes données restent sur cet iPad. Exporte une sauvegarde chaque dimanche et garde-la dans Fichiers.</p>
  <div class="btns"><button class="btn" data-a="export">Exporter</button><button class="btn" data-a="import">Importer</button></div><button class="btn" data-a="copyData">Copier la sauvegarde</button><div id="imp"></div></div>
 <p class="note" style="text-align:center">Aube ${VERSION} · hors ligne</p>`}};
function itemList(m){const row=i=>`<div class="it2"><span class="l">${esc(i.l||'Sans libellé')}</span><span class="v ${i.t==='rev'?'pos':''}">${i.t==='rev'?'+':'−'} ${fE(i.a)}</span>${i.t==='prev'?`<button data-a="paid:${i.id}">Payée</button>`:''}<button data-a="idel:${i.id}" aria-label="Supprimer">✕</button></div>`;
 const sec=(t,lab)=>{const L=m.items.filter(i=>i.t===t);return L.length?`<div class="note"><b>${lab}</b></div>${L.map(row).join('')}`:''};
 return(sec('prev','Prévues')+sec('dep','Faites')+sec('rev','Revenus en plus'))||'<p class="note">Ajoute tes dépenses prévues (loyer, abonnements) dès le 1er : l’estimé devient tout de suite juste.</p>'}

const H={
 proj:()=>{const p=projection();let h='';
  if(p.at)h+=`<div class="big" style="font-size:26px">${fKg(p.at.kg)}<small>le ${fDate(p.at.date)}</small></div><p class="note">À ce rythme : ${(p.slope*7).toLocaleString('fr-FR',{maximumFractionDigits:1,signDisplay:'always'})} kg par semaine, d’après tes pesées.</p>`;
  if(p.reach){const o=S.poidsObj,late=o.date?Math.round((p.reach-parse(o.date))/864e5):0;h+=`<p class="note">Objectif ${fKg(o.kg)} vers le <b>${fDate(p.reach)}</b>${o.date?(late>0?` · <span class="neg">${late} j de retard</span>`:` · <span class="pos">${-late} j d'avance</span>`):''}</p>`}
  if(p.need)h+=`<p class="note">Pour tenir la date : <b>${p.need.toLocaleString('fr-FR',{maximumFractionDigits:1})} kg</b> par semaine${p.need>1?' <span class="neg">(trop rapide : recule la date)</span>':''}.</p>`;
  if(p.msg)h+=`<p class="note">${esc(p.msg)}</p>`;return h},
 curve:()=>curve(),
 wcap:()=>{const w=weights();if(!w.length)return'';const l=w[w.length-1],f=w.find(x=>x[0]>=l[0]-30)||w[0],d=l[1]-f[1];return`Dernière pesée : <b>${fKg(l[1])}</b>${w.length>1?` · ${d<=0?'':'+'}${d.toLocaleString('fr-FR',{maximumFractionDigits:1})} kg en 30 jours`:''}. Touche un point pour sa valeur.`},
 sweeks:()=>{const goal=S.seanceDays.length,d=[...Array(8)].map((_,i)=>{const m=addD(monday(),(i-7)*7),n=weekOf(m).filter(k=>peek(k).seance).length;return{l:`${m.getDate()}/${m.getMonth()+1}`,v:n,tip:`Semaine du ${fDate(m)} : ${n} séance${n>1?'s':''}`}});return bars(d,{goal,col:'#8db4e0'})},
 scap:()=>{const n=weekOf(monday()).filter(k=>peek(k).seance).length,g=S.seanceDays.length;return`Cette semaine : <b>${n} / ${g}</b> séances${n>=g&&g?' · semaine validée ✓':''}. Touche une barre pour sa valeur.`},
 stypes:()=>{const c={cardio:0,full:0,autre:0};for(let i=0;i<30;i++){const t=peek(dk(addD(new Date(),-i)));if(t.seance)c[t.type&&c[t.type]!=null?t.type:'autre']++}const mx=Math.max(1,...Object.values(c));
  return Object.entries(TYPES).map(([k,l])=>`<div class="hb"><span>${l}</span><div><i style="width:${c[k]/mx*100}%"></i></div><b>${c[k]}</b></div>`).join('')},

 rest:()=>{const m=mPeek();if(m.rev==null&&m.ch==null)return'<span class="note" style="font-size:16px">Note tes revenus et tes charges</span>';const r=(m.rev||0)-(m.ch||0);return`<span style="color:${r<0?'#ec6b5e':'inherit'}">${fE(r)}</span>`},
 est:()=>{const m=money();return m.set?`<span class="${m.est<0?'neg':''}">${fE(m.est)}</span>`:'<span class="note" style="font-size:16px">Note l’argent du 1er</span>'},
 eq:()=>{const m=money();return`${fE(m.debut||0)} + ${fE(m.rev)} − ${fE(m.dep)} faites − ${fE(m.prev)} prévues`},
 projN:()=>{const p=mPeek().projets||{};if(!p.budget)return'Fixe un budget pour suivre ce que tu mets dans tes projets.';const r=p.budget-(p.investi||0);return r>=0?`Reste ${fE(r)} sur ${fE(p.budget)}.`:`<span class="neg">Budget dépassé de ${fE(-r)}.</span>`}};
function outputs(){$('pb').querySelectorAll('[data-h]').forEach(e=>e.innerHTML=H[e.dataset.h]())}
function animBars(){const L=$('pb').querySelectorAll('.pbar i');requestAnimationFrame(()=>requestAnimationFrame(()=>L.forEach(i=>i.style.width=i.dataset.to+'%')))}
function tabs(){$('ptabs').innerHTML=TABS.map(([k,l,ic])=>`<button class="ptab${cur===k||(cur==='reglages'&&k==='plan')?' on':''}" data-tab="${k}"><svg class="i" viewBox="0 0 24 24">${ic}</svg>${l}</button>`).join('')}
$('ptabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;addOpen=null;const k=b.dataset.tab;if(k==='place'||k==='sport'||k==='cuisine'||k==='coffre')W.goRoom(k);open(k)});
let lastView=null;
function render(){if(!cur)return;tabs();const st=lastView===cur?$('pb').scrollTop:0;lastView=cur;$('pb').innerHTML=V[cur]();$('pb').scrollTop=st;outputs();animBars()}

function bars(d,o){const Wd=360,Hd=120,pt=12,pb=18,n=d.length,gap=n>10?4:8,bw=(Wd-gap*(n-1))/n;
 const vals=d.map(x=>x.v),max=Math.max(o.goal||0,...vals,1),min=o.neg?Math.min(0,...vals):0,Y=v=>pt+(max-v)/(max-min||1)*(Hd-pt-pb);
 let s=`<svg class="curve" viewBox="0 0 ${Wd} ${Hd}" role="img">`;
 if(o.goal)s+=`<line x1="0" x2="${Wd}" y1="${Y(o.goal)}" y2="${Y(o.goal)}" stroke="rgba(255,255,255,.35)" stroke-dasharray="3 4"/><text x="${Wd}" y="${Y(o.goal)-4}" fill="#8a919b" font-size="10" text-anchor="end">objectif ${o.goal}</text>`;
 d.forEach((x,i)=>{const X=i*(bw+gap),y0=Y(0),y1=Y(x.v),top=Math.min(y0,y1),h=x.none?0:Math.max(2,Math.abs(y1-y0));
  if(h)s+=`<rect x="${X.toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${x.v<0?'#e8957f':o.col}" opacity="${i===n-1?1:.7}"/>`;
  if(n<=10||i%2===(n-1)%2)s+=`<text x="${(X+bw/2).toFixed(1)}" y="${Hd-4}" fill="#8a919b" font-size="10" text-anchor="middle">${x.l}</text>`;
  s+=`<rect data-tip="${esc(x.tip)}" x="${X.toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${Hd}" fill="transparent"/>`});
 return s+`<line x1="0" x2="${Wd}" y1="${Y(0)}" y2="${Y(0)}" stroke="rgba(255,255,255,.15)"/></svg>`}
function curve(){const W8=weights().slice(-60),o=S.poidsObj;if(W8.length<2)return'<p class="note">La courbe apparaît dès deux pesées.</p>';
 const pts=W8.map(w=>[w[0],w[1]]),p=projection();let x1=pts[pts.length-1][0];if(o.date)x1=Math.max(x1,parse(o.date).getTime()/864e5);
 const x0=pts[0][0],ys=pts.map(q=>q[1]);if(o.kg!=null)ys.push(o.kg);if(p.at)ys.push(p.at.kg);
 const y0=Math.min(...ys)-.5,y1=Math.max(...ys)+.5,Wd=360,Hd=150,pl=34,pr=8,pt=10,pb=22;
 const X=t=>pl+(t-x0)/((x1-x0)||1)*(Wd-pl-pr),Y=v=>pt+(y1-v)/(y1-y0)*(Hd-pt-pb);
 let s=`<svg class="curve" viewBox="0 0 ${Wd} ${Hd}" role="img" aria-label="Courbe de poids">`;
 [y1-.5,(y0+y1)/2,y0+.5].forEach(v=>{s+=`<line x1="${pl}" x2="${Wd-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.07)"/><text x="${pl-5}" y="${Y(v)+4}" fill="#9aa1aa" font-size="10" text-anchor="end">${v.toFixed(1).replace('.',',')}</text>`});
 if(o.kg!=null)s+=`<line x1="${pl}" x2="${Wd-pr}" y1="${Y(o.kg)}" y2="${Y(o.kg)}" stroke="#d9dee5" stroke-dasharray="4 4" opacity=".7"/><text x="${Wd-pr}" y="${Y(o.kg)-4}" fill="#d9dee5" font-size="10" text-anchor="end">objectif</text>`;
 const l=pts[pts.length-1];if(p.at&&o.date)s+=`<line x1="${X(l[0])}" y1="${Y(l[1])}" x2="${X(p.at.date.getTime()/864e5)}" y2="${Y(p.at.kg)}" stroke="#9fc3e8" stroke-dasharray="3 4" opacity=".7"/>`;
 const P2=pts.map(q=>X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1));s+=`<defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8db4e0" stop-opacity=".35"/><stop offset="1" stop-color="#8db4e0" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#wg)" points="${X(pts[0][0])},${Hd-pb} ${P2.join(' ')} ${X(l[0])},${Hd-pb}"/><polyline fill="none" stroke="#8db4e0" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${P2.join(' ')}"/><circle cx="${X(l[0])}" cy="${Y(l[1])}" r="4" fill="#fff" stroke="#1e2229" stroke-width="2"/>`+W8.map(w=>`<circle data-tip="${esc(fDate(parse(w[2]))+' : '+fKg(w[1]))}" cx="${X(w[0]).toFixed(1)}" cy="${Y(w[1]).toFixed(1)}" r="12" fill="transparent"/>`).join('');
 return s+`<text x="${pl}" y="${Hd-5}" fill="#9aa1aa" font-size="10">${fDate(new Date(x0*864e5),{day:'numeric',month:'short'})}</text><text x="${Wd-pr}" y="${Hd-5}" fill="#9aa1aa" font-size="10" text-anchor="end">${fDate(new Date(x1*864e5),{day:'numeric',month:'short'})}</text></svg>`}

/* ================= saisie ================= */
$('pb').addEventListener('input',e=>{const el=e.target;
 if(el.dataset.m){const o=(S.obj[sel]||[]).find(o=>o.id===el.dataset.m);if(!o)return;const v=num(el.value)||0;if(isPas(o))day(sel).pas=v;else o.val=v;o.done=v>=o.goal;save();
  const it=items(sel).find(i=>i.id===o.id),row=el.closest('.ob'),b=row.querySelector('.mb i');row.classList.toggle('done',it.done);row.querySelector('.chk').classList.toggle('on',it.done);b.style.width=it.pct*100+'%';b.style.background=pcol(it.pct);
  mapState();top();cal();if(sel===dk())checkObjVoice();const pf=$('f-pas');if(pf&&isPas(o)&&pf!==el)pf.value=v||'';updProg();return}
 const f=el.dataset.f;if(!f)return;const v=el.value;
 if(f==='pas'||f==='mange')day(sel)[f]=num(v);
 else if(f==='poids')day(cur==='plan'?dk():sel).poids=num(v);
 else if(f==='obj.kg')S.poidsObj.kg=num(v);
 else if(f==='obj.date')S.poidsObj.date=v;
 else if(f==='rev'||f==='ch')month()[f]=num(v);
 else if(f==='debut')month().debut=num(v);
 else if(f.startsWith('pr.'))month().projets[f.slice(3)]=num(v);
 else if(f==='finObj')S.finObj=num(v)||0;
 save();outputs();mapState();top();cal();labels();
 if(f==='pas'){const r=$('pb').querySelector('.mz input');(S.obj[sel]||[]).filter(isPas).forEach(o=>{const q=$('pb').querySelector(`[data-m="${o.id}"]`);if(q){q.value=num(v)||'';q.dispatchEvent(new Event('input',{bubbles:true}))}})}
 if(f==='pas'||f==='mange')updProg()});
function updProg(){if(cur!=='place')return;const p=prog(sel),el=$('pb').querySelector('.prog');if(el){el.outerHTML=progCard('place'+sel,p.d,p.n,'Ma journée','');animBars()}}
$('pb').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='no'){e.preventDefault();$('pb').querySelector('[data-a^=add]').click()}});
$('pb').addEventListener('click',e=>{const tp=e.target.closest('[data-tip]');if(tp){const c=tp.closest('.card').querySelector('.cap');if(c)c.textContent=tp.dataset.tip;return}const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const[a,x,y]=b.dataset.a.split(':');
 switch(a){
  case'tog':toggle(sel,x);return;
  case'del':delObj(sel,x);break;
  case'open':addOpen=addOpen===x?null:x;render();if(addOpen)$('no')&&$('no').focus();return;
  case'add':{if(!addObj([sel],$('no').value,x||S.cat)){toast('Écris ton objectif');return}addOpen=null;break}
  case'cat':S.cat=x;save();b.parentNode.querySelectorAll('button').forEach(z=>z.classList.toggle('on',z===b));return;
  case'typ':day(sel).type=peek(sel).type===x?undefined:x;break;
  case'se':day(sel).seance=x==='1';if(x==='1'&&sel===dk()){toast('Armure allumée jusqu’à minuit');W.goRoom('sport')}break;
  case'sd':{const i=+x;S.seanceDays=S.seanceDays.includes(i)?S.seanceDays.filter(d=>d!==i):[...S.seanceDays,i].sort();break}
  case'pd':{const i=+x;planDays=planDays.includes(i)?planDays.filter(d=>d!==i):[...planDays,i].sort();b.classList.toggle('on',planDays.includes(i));return}
  case'padd':{const m=parse(new Date().getDay()===0?nextMon():dk(monday())),ks=weekOf(m).filter((_,i)=>planDays.includes(i));
   if(!ks.length){toast('Choisis au moins un jour');return}if(!addObj(ks,$('po').value,S.cat)){toast('Écris ton objectif');return}toast('Ajouté');break}
  case'pdel':{delObj(x,y);break}
  case'copy':{const m=parse(new Date().getDay()===0?nextMon():dk(monday()));let n=0;weekOf(m).forEach(k=>{const src=S.obj[dk(addD(parse(k),-7))]||[];if(src.length){S.obj[k]=(S.obj[k]||[]).concat(src.map(o=>o.goal!=null?{id:uid(),t:o.t,c:o.c,done:false,goal:o.goal,unit:o.unit,lead:o.lead,val:0}:{id:uid(),t:o.t,c:o.c,done:false}));n+=src.length}});toast(n?`${n} objectifs repris`:'Rien à reprendre la semaine d’avant');break}
  case'ready':{const m=new Date().getDay()===0?nextMon():dk(monday());S.planned[m]=true;save();toast('Semaine prête. Bonne semaine.');sel=dk();wk=dk(monday());W.goRoom('place');open('place');return}
  case'type':ty=x;b.parentNode.querySelectorAll('button').forEach(z=>z.classList.toggle('on',z===b));return;
  case'addItem':{const l=$('nl').value.trim(),am=num($('na').value);if(am==null||am<=0){toast('Indique un montant');return}month().items.push({id:uid(),t:ty,l,a:am});toast('Ajouté');break}
  case'paid':{const i=month().items.find(i=>i.id===x);if(i)i.t='dep';break}
  case'idel':{const m=month();m.items=m.items.filter(i=>i.id!==x);break}
  case'report':{month().debut=Math.round(money(mk(addD(new Date(new Date().getFullYear(),new Date().getMonth(),1),-1))).est);break}
  case'goSet':open('reglages');return;
  case'son':S.son=x==='1';break;
  case'play':say(x,true);return;
  case'goPlan':open('plan');return;
  case'export':exportData();return;
  case'copyData':copyData();return;
  case'import':$('file').click();return;
  case'doImport':doImport();return;
  case'cancelImport':pending=null;$('imp').innerHTML='';return}
 save();refresh()});

/* ================= voix ================= */
const VOIX={jour:[['voix-bonjour-1.mp3','Bonjour Monsieur, bienvenue chez vous'],['voix-bonjour-2.mp3','Bonjour Monsieur Guyot'],['voix-bonjour-3.mp3','Bonjour Monsieur']],
 soir:[['voix-bonsoir-1.mp3','Bonsoir Monsieur'],['voix-bonsoir-2.mp3','Bonsoir Monsieur Guyot'],['voix-bonsoir-3.mp3','Bonsoir Monsieur, j’espère que la journée s’est bien passée']],
 obj:['voix-objectifs.mp3','Vos objectifs ont bien avancé aujourd’hui, Monsieur']};
let player=null,armed=true,hiddenAt=0;
function say(f,force){if(S.son===false&&!force)return;try{if(player)player.pause();player=new Audio(f);player.play().catch(()=>{})}catch(e){}}
document.addEventListener('pointerdown',()=>{if(!armed)return;armed=false;const h=new Date().getHours(),L=(h>=18||h<4)?VOIX.soir:VOIX.jour;say(L[Math.floor(Math.random()*L.length)][0])},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(Date.now()-hiddenAt>5*6e4)armed=true});
function checkObjVoice(){const k=dk();if(S.saidObj===k)return;if(items(k).filter(i=>i.done).length>=2){S.saidObj=k;save();setTimeout(()=>say(VOIX.obj[0]),armed?2200:250)}}

/* ================= sauvegarde ================= */
const fname=()=>`aube-sauvegarde-${dk()}.json`;
async function exportData(){const file=new File([JSON.stringify(S,null,1)],fname(),{type:'application/json'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Sauvegarde Aube'});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=fname();document.body.append(a);a.click();a.remove();toast('Sauvegarde téléchargée')}catch(e){copyData()}}
async function copyData(){try{await navigator.clipboard.writeText(JSON.stringify(S));toast('Sauvegarde copiée')}catch(e){toast('Copie impossible ici')}}
let pending=null;
$('file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const d=JSON.parse(await f.text());if(!d||!(d.v===1||d.v===2)||typeof d.days!=='object')throw 0;pending=d;
  $('imp').innerHTML=`<div class="card" style="margin-top:10px"><p class="note">Remplacer tes données actuelles par cette sauvegarde (<b>${Object.keys(d.days).length} jours</b> notés) ?</p><div class="btns"><button class="btn" data-a="cancelImport">Annuler</button><button class="btn a" data-a="doImport">Remplacer</button></div></div>`}
 catch(err){toast('Ce fichier n’est pas une sauvegarde Aube')}});
function doImport(){if(!pending)return;try{localStorage.setItem(KEY+'.avantImport',JSON.stringify(S))}catch(e){}S=migrate(pending);pending=null;save();toast('Sauvegarde importée');refresh()}

/* ================= divers ================= */
let tT;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('on'),2400)}
function refresh(){mapState();top();cal();labels();if(cur)render()}
W.onArrive=()=>{};W.onMove=()=>{};W.onTap=k=>{addOpen=null;open(MAPTAB[k]||'place')};
W.onEmpty=()=>{if(cur){addOpen=null;closePanel()}};
W.onCam=()=>$('home').classList.toggle('on',W.camMoved());
$('home').onclick=()=>W.resetCam();
W.onLight=(bottom,topc)=>{document.documentElement.style.background=bottom;document.body.style.background=bottom;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=bottom};
const LBL={place:'Ma journée',bureau:'Travail',sport:'Sport',biblio:'Apprendre',cuisine:'Poids',maison:'Perso',coffre:'Argent'};
function labels(){return;const box=$('lbl');if(!box.children.length)box.innerHTML=Object.keys(LBL).map(k=>`<button class="lb" data-k="${k}">${LBL[k]}</button>`).join('');
 for(const b of box.children){const[x,y]=W.labelAnchor(b.dataset.k);b.style.left=x+'px';b.style.top=y+'px';b.classList.toggle('lit',!!W.state.gold[b.dataset.k])}}
$('lbl').addEventListener('click',e=>{const b=e.target.closest('.lb');if(b)go(b.dataset.k)});
W.init($('c'));mapState();top();cal();labels();open('place');
function orient(){const pwa=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;document.body.classList.toggle('pwa-p',pwa&&innerHeight>innerWidth)}orient();
addEventListener('resize',()=>{orient();place();labels()});[200,700,1600].forEach(t=>setTimeout(()=>{place();labels()},t));addEventListener('orientationchange',()=>setTimeout(place,350));
let lastDay=dk();
setInterval(()=>{const k=dk();if(k!==lastDay){if(sel===lastDay)sel=k;if(wk===dk(monday(parse(lastDay))))wk=dk(monday());lastDay=k;refresh()}else{mapState();top()}},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){W.relight();const k=dk();if(k!==lastDay){sel=k;wk=dk(monday());lastDay=k}refresh()}});
if('serviceWorker'in navigator&&location.protocol==='https:'&&!/claude|anthropic|claudeusercontent/.test(location.hostname)){navigator.serviceWorker.register('sw.js').catch(()=>{})}
window.AUBE={S:()=>S,nextAction,projection,money,items,set:d=>{S=migrate(d);save();refresh()}};
}
