/* AUBE — données, fiches des îles, chronos, prochaine action, sauvegarde */
{
'use strict';
const VERSION='1.0.2';
const KEY='aube.v1';

/* ================= données ================= */
const DEF=()=>({v:1,days:{},sessions:[],run:null,
 goals:{seances:3,cuisine:5,bilans:5,emploi:10,sansrev:6,rapporte:6,ia:4,langue:2,lecture:3,copine:6,repos:5},
 poidsObj:{kg:null,date:''},money:{},finObj:0,goalsWeek:''});
let S=DEF();
function load(){try{const raw=localStorage.getItem(KEY);if(raw){const d=JSON.parse(raw);S=Object.assign(DEF(),d);S.goals=Object.assign(DEF().goals,d.goals||{});S.poidsObj=Object.assign({kg:null,date:''},d.poidsObj||{})}}catch(e){}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Enregistrement impossible sur cet appareil')}}
load();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}

/* ================= dates ================= */
const pad=n=>String(n).padStart(2,'0');
const dk=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const dayIdx=(d=new Date())=>(d.getDay()+6)%7;
const monday=(d=new Date())=>addD(d,-dayIdx(d));
const weekKeys=(d=new Date())=>{const m=monday(d);return[...Array(7)].map((_,i)=>dk(addD(m,i)))};
const mk=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}`;
const day=(k=dk())=>S.days[k]||(S.days[k]={});
const peek=(k=dk())=>S.days[k]||{};
const fDate=(d,o={day:'numeric',month:'long'})=>d.toLocaleDateString('fr-FR',o);
const fTime=d=>d?d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'—';

/* ================= formats ================= */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fH=ms=>{const m=Math.round(Math.max(0,ms)/6e4),h=Math.floor(m/60),r=m%60;return h?`${h} h${r?' '+pad(r):''}`:`${r} min`};
const fHg=h=>{const x=Math.round(h*60);const hh=Math.floor(x/60),r=x%60;return hh?`${hh} h${r?' '+pad(r):''}`:`${r} min`};
const fClock=ms=>{const s=Math.floor(ms/1000);return`${Math.floor(s/3600)}:${pad(Math.floor(s/60)%60)}:${pad(s%60)}`};
const fE=n=>(Math.round(n)).toLocaleString('fr-FR')+' €';
const fN=n=>Math.round(n).toLocaleString('fr-FR');
const fKg=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})+' kg';
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(String(v).replace(',','.').replace(/\s/g,''));return isFinite(n)?n:null};

/* ================= îles et chronos ================= */
const IC={
 sport:'<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>',
 cuisine:'<path d="M7 3v7M5 3v4.5a2 2 0 0 0 4 0V3M7 10v11M17 3c-2.2 2-2.2 6.5 0 8.5V21"/>',
 bureau:'<rect x="4" y="5" width="16" height="10.5" rx="1.6"/><path d="M2 19.5h20"/>',
 biblio:'<path d="M5 4.5h10.5A3.5 3.5 0 0 1 19 8v12.5H8.5A3.5 3.5 0 0 1 5 17z"/><path d="M5 17a3.5 3.5 0 0 1 3.5-3.5H19"/>',
 maison:'<path d="M3 11l9-7 9 7"/><path d="M6 9.8V20h12V9.8"/><path d="M10 20v-5h4v5"/>',
 coffre:'<rect x="3" y="4" width="18" height="16" rx="2.2"/><circle cx="12" cy="12" r="4"/><path d="M12 8v1.2M12 14.8V16M8 12h1.2M14.8 12H16"/>',
 place:'<path d="M12 3c.8 3.6 5 5.2 5 10a5 5 0 0 1-10 0c0-2.8 1.6-4 2.2-6.4 1.2 1 1.8 2.2 2.4 3.4.6-2.2.6-4.5.4-7z"/>',
 reglages:'<path d="M4 7h9M18 7h2M4 17h4M12 17h8"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="9.5" cy="17" r="2.3"/>'};
const svg=k=>`<svg class="i" viewBox="0 0 24 24">${IC[k]}</svg>`;
const NAME={sport:'Salle de sport',cuisine:'Cuisine',bureau:'Bureau',biblio:'Bibliothèque',maison:'Maison',coffre:'Coffre',place:'Place centrale',reglages:'Objectifs et sauvegarde'};
const CH=[
 {id:'emploi',n:"Recherche d'emploi",r:'bureau'},
 {id:'sansrev',n:'Projets sans revenu',s:'ANCRAGE',r:'bureau'},
 {id:'rapporte',n:'Projets qui rapportent',r:'bureau'},
 {id:'ia',n:'Formation IA',r:'biblio'},
 {id:'langue',n:'Langue',r:'biblio'},
 {id:'lecture',n:'Lecture',r:'biblio'},
 {id:'copine',n:'Temps avec ma copine',r:'maison'},
 {id:'repos',n:'Repos',r:'maison'}];
const chById=id=>CH.find(c=>c.id===id);
const runMs=()=>S.run?Date.now()-S.run.start:0;
function chMs(id,keys){let t=0;for(const s of S.sessions)if(s.c===id&&keys.includes(s.d))t+=s.ms;if(S.run&&S.run.c===id&&keys.includes(dk(new Date(S.run.start))))t+=runMs();return Math.max(0,t)}
const wkMs=id=>chMs(id,weekKeys());
const tdMs=id=>chMs(id,[dk()]);
function startCh(id){if(S.run&&S.run.c===id)return;stopCh(true);S.run={c:id,start:Date.now()};save();toast(`Chrono lancé : ${chById(id).n}`);refresh()}
function stopCh(silent){if(!S.run)return;const ms=runMs();if(ms>=30000)S.sessions.push({c:S.run.c,d:dk(new Date(S.run.start)),ms});const n=chById(S.run.c).n;S.run=null;save();if(!silent){toast(`${n} : ${fH(ms)} ajoutées`);refresh()}}
function adjCh(id,min){S.sessions.push({c:id,d:dk(),ms:min*6e4});save();refresh()}

/* ================= calculs ================= */
function seancesWk(){return weekKeys().filter(k=>peek(k).seance).length}
function cuisineWk(){return weekKeys().filter(k=>(peek(k).deficit??0)>0).length}
function bilansWk(){return weekKeys().filter(k=>peek(k).bilan).length}
function roomGoal(r){const cs=CH.filter(c=>c.r===r&&S.goals[c.id]>0);return{cs,done:cs.reduce((a,c)=>a+Math.min(wkMs(c.id),S.goals[c.id]*36e5),0),goal:cs.reduce((a,c)=>a+S.goals[c.id]*36e5,0),tot:CH.filter(c=>c.r===r).reduce((a,c)=>a+wkMs(c.id),0)}}
function month(k=mk()){return S.money[k]||(S.money[k]={debut:null,items:[],projets:{investi:null,budget:null}})}
const mPeek=(k=mk())=>S.money[k]||{debut:null,items:[],projets:{}};
function money(k){const m=mPeek(k),sum=t=>m.items.filter(i=>i.t===t).reduce((a,i)=>a+i.a,0);const rev=sum('rev'),dep=sum('dep'),prev=sum('prev');return{debut:m.debut,rev,dep,prev,est:(m.debut||0)+rev-dep-prev,set:m.debut!=null}}
function lastWeight(){const ks=Object.keys(S.days).filter(k=>S.days[k].poids!=null&&k<=dk()).sort();return ks.length?{k:ks[ks.length-1],kg:S.days[ks[ks.length-1]].poids}:null}
function avgDef(){const v=[];for(let i=0;i<7;i++){const x=peek(dk(addD(new Date(),-i))).deficit;if(x!=null)v.push(x)}return{n:v.length,avg:v.length?v.reduce((a,b)=>a+b,0)/v.length:0}}
function projection(){const w=lastWeight(),a=avgDef(),o=S.poidsObj,out={w,a};
 if(!w)return{...out,msg:'Note ton poids dans la salle de sport pour lancer la projection.'};
 if(a.n<3)return{...out,msg:`Note ton déficit encore ${3-a.n} jour${3-a.n>1?'s':''} pour avoir une projection fiable.`};
 const perDay=a.avg/7700,today=parse(dk());
 const target=o.date?parse(o.date):addD(today,30),days=Math.max(0,Math.round((target-parse(w.k))/864e5));
 out.at={kg:w.kg-perDay*days,date:target};
 if(o.kg!=null&&w.kg>o.kg){
  if(perDay>0){out.reach=addD(parse(w.k),Math.ceil((w.kg-o.kg)/perDay))}
  if(o.date){const dl=Math.max(1,Math.round((parse(o.date)-today)/864e5));out.need=(w.kg-o.kg)*7700/dl}}
 if(perDay<=0)out.msg='Au rythme actuel, ton poids ne baisse pas : ton déficit moyen est nul ou négatif.';
 return out}
function gold(){const g=S.goals,o={};
 o.sport=seancesWk()>=g.seances&&g.seances>0;
 o.cuisine=g.cuisine>0&&cuisineWk()>=g.cuisine;
 o.place=g.bilans>0&&bilansWk()>=g.bilans;
 for(const r of['bureau','biblio','maison']){const x=roomGoal(r);o[r]=x.goal>0&&x.done>=x.goal}
 const m=money();o.coffre=m.set&&m.est>=(S.finObj||0)&&S.finObj>0;
 return o}

/* ================= prochaine action ================= */
function nextAction(){const now=new Date(),h=now.getHours(),t=peek(),g=S.goals,di=dayIdx(now);
 const nextWeek=dk(monday(addD(now,1)));
 if(now.getDay()===0&&S.goalsWeek!==nextWeek)return{t:'Règle tes objectifs de la semaine qui vient',r:'reglages'};
 if(S.run&&runMs()>3*36e5)return{t:`Chrono « ${chById(S.run.c).n} » lancé depuis ${fH(runMs())} : arrête-le s'il est fini`,r:chById(S.run.c).r};
 if(h<11&&t.poids==null)return{t:'Pèse-toi et note ton poids',r:'sport'};
 if(h>=19&&t.mange==null)return{t:'Note tes calories et ton déficit du jour',r:'cuisine'};
 if(h>=20&&!t.bilan)return{t:'Fais ton bilan du soir',r:'place'};
 const rest=g.seances-seancesWk(),left=7-di;
 if(rest>0&&!t.seance&&rest>=left-1&&h<21)return{t:`Séance aujourd'hui : il en reste ${rest} cette semaine`,r:'sport'};
 let best=null;for(const c of CH){const goal=g[c.id];if(!goal)continue;if(S.run&&S.run.c===c.id)continue;const lag=goal*(di+1)/7-wkMs(c.id)/36e5;if(lag>.25&&(!best||lag>best.lag))best={c,lag}}
 if(best&&h<22)return{t:`Lance « ${best.c.n} » : ${fHg(best.lag)} de retard sur ton rythme`,r:best.c.r,start:best.c.id};
 if(rest>0&&!t.seance&&h<21)return{t:`Séance de sport : ${seancesWk()} / ${g.seances} cette semaine`,r:'sport'};
 if(!t.bilan&&h>=18)return{t:'Fais ton bilan du soir',r:'place'};
 return{t:'Tout est dans les temps. Garde le rythme.',r:'place'}}

/* ================= interface : haut ================= */
const $=id=>document.getElementById(id);
let NA=null;
function top(){const now=new Date(),st=W.sunTimes(now);
 $('date').textContent=`${fDate(now,{weekday:'short',day:'numeric',month:'short'})} · ☀ ${fTime(st.rise)}–${fTime(st.set)}`;
 NA=nextAction();$('nextT').textContent=NA.t}
function chronoPill(){const el=$('chrono');if(!S.run){el.classList.remove('on');return}
 el.classList.add('on');el.classList.toggle('warn',runMs()>3*36e5);$('chN').textContent=chById(S.run.c).n;$('chT').textContent=fClock(runMs())}
$('chS').onclick=e=>{e.stopPropagation();stopCh()};
$('chrono').onclick=()=>S.run&&openRoom(chById(S.run.c).r,true);
$('next').onclick=()=>{if(!NA)return;openRoom(NA.r,true)};
$('menu').onclick=()=>openRoom('reglages');

/* ================= étiquettes des îles ================= */
const ROOMS=['bureau','sport','biblio','place','cuisine','maison','coffre'];
function status(r){const g=S.goals;
 if(r==='sport')return`${seancesWk()} / ${g.seances} séances`;
 if(r==='cuisine'){const d=peek().deficit;return d!=null?`Déficit ${fN(d)} kcal`:`${cuisineWk()} / ${g.cuisine} jours en déficit`}
 if(r==='coffre'){const m=money();return m.set?`Fin de mois ≈ ${fE(m.est)}`:'Argent du 1er à noter'}
 if(r==='place')return peek().bilan?`Bilan fait · ${bilansWk()} / ${g.bilans}`:`Bilan du soir · ${bilansWk()} / ${g.bilans}`;
 const x=roomGoal(r);return x.goal?`${fH(x.tot)} / ${fH(x.goal)}`:fH(x.tot)}
function tags(){const box=$('tags'),G=gold();
 if(!box.children.length)box.innerHTML=ROOMS.map(r=>`<button class="tag" data-r="${r}"><span class="ic">${svg(r)}</span><span><b>${NAME[r]}</b><span></span></span></button>`).join('');
 for(const b of box.children){const r=b.dataset.r;b.querySelector('span span').textContent=status(r);b.classList.toggle('gold',!!G[r]);const[x,y]=W.tagAnchor(r);b.style.left=x+'px';b.style.top=y+'px'}
 W.state.gold=G;W.state.armor=!!G.sport}
$('tags').addEventListener('click',e=>{const b=e.target.closest('.tag');if(b)openRoom(b.dataset.r,true)});

/* ================= panneau ================= */
let cur=null;
function openRoom(r,walk){cur=r;if(walk&&r!=='reglages')W.goRoom(r);render();$('panel').classList.add('on');shift()}
function closePanel(){cur=null;$('panel').classList.remove('on');$('stage').style.transform=''}
function shift(){if(!cur||cur==='reglages'){$('stage').style.transform='';return}const pw=$('panel').offsetWidth+28,[x]=W.tagAnchor(cur),c=(innerWidth-pw)/2;$('stage').style.transform=`translateX(${Math.max(-pw,Math.min(0,c-x))}px)`}
$('px').onclick=closePanel;
W.onArrive=r=>{if(r&&cur!==r)openRoom(r,false)};
W.onMove=()=>{};

const field=(lab,f,val,o={})=>`<div class="f"><label for="f-${f}">${lab}</label><input id="f-${f}" data-f="${f}" inputmode="${o.im||'decimal'}" type="${o.type||'text'}" value="${val==null?'':esc(val)}" placeholder="${o.ph||'—'}" autocomplete="off"></div>`;
const bar=(k,g)=>`<div class="bar${g?' g':''}" data-b="${k}"><i></i></div>`;
const out=(k,tag='span')=>`<${tag} data-o="${k}"></${tag}>`;

const V={/* vues : html */
sport(){const t=peek(),g=S.goals;return`
 <div class="card"><h3>Cette semaine</h3><div class="big">${out('seW')}<small>/ ${g.seances} séances</small></div>${bar('seW',1)}<p class="note">${out('armor')}</p>${weekStrip(k=>peek(k).seance)}</div>
 <div class="card"><h3>Aujourd'hui</h3><button class="btn${t.seance?' on':''}" data-a="seance">${t.seance?'✓ Séance faite':'Marquer la séance faite'}</button>
  ${t.seance?`<div class="f"><label>Ressenti</label></div><div class="dots">${[1,2,3,4,5].map(n=>`<button data-a="ressenti:${n}" class="${t.ressenti===n?'on':''}">${n}</button>`).join('')}</div>`:''}
  ${field('Pas du jour','pas',t.pas,{im:'numeric',ph:'8 000'})}${field('Poids (kg)','poids',t.poids,{ph:'82,4'})}</div>`},
cuisine(){const t=peek(),o=S.poidsObj;return`
 <div class="card"><h3>Aujourd'hui</h3>${field('Calories mangées','mange',t.mange,{im:'numeric',ph:'2 100'})}${field('Déficit du jour (kcal)','deficit',t.deficit,{im:'numeric',ph:'500'})}</div>
 <div class="card"><h3>Semaine</h3><div class="row"><span>Jours en déficit</span><b>${out('cuW')}</b></div>${bar('cuW',1)}<div class="row"><span>Déficit moyen sur 7 jours</span><b>${out('avg')}</b></div></div>
 <div class="card"><h3>Projection</h3>${out('proj','div')}</div>
 <div class="card"><h3>Objectif de poids</h3>${field('Poids visé (kg)','obj.kg',o.kg,{ph:'78'})}<div class="f"><label for="f-obj.date">Pour le</label><input id="f-obj.date" data-f="obj.date" type="date" value="${esc(o.date)}"></div><div data-h="curve"></div></div>`},
bureau(){return chronoView('bureau')},biblio(){return chronoView('biblio')},maison(){return chronoView('maison')},
coffre(){const m=mPeek(),pk=mk(addD(new Date(new Date().getFullYear(),new Date().getMonth(),1),-1)),pm=money(pk);const pr=m.projets||{};return`
 <div class="card"><h3>Estimé fin de ${fDate(new Date(),{month:'long'})}</h3><div class="big" data-o="est"></div><p class="note">${out('eq')}</p>
  ${field('Argent au 1er','debut',m.debut,{im:'decimal',ph:'2 450'})}
  ${m.debut==null&&S.money[pk]&&pm.set?`<button class="btn" data-a="report">Reprendre l'estimé du mois dernier : ${fE(pm.est)}</button>`:''}</div>
 <div class="card"><h3>Ajouter</h3><div class="seg" id="seg">${[['dep','Dépense faite'],['prev','Dépense prévue'],['rev','Revenu en plus']].map(([k,l])=>`<button data-a="type:${k}" class="${ty===k?'on':''}">${l}</button>`).join('')}</div>
  <div class="f"><input id="nl" placeholder="Libellé (courses, loyer…)" style="flex:1;width:auto;text-align:left"><input id="na" inputmode="decimal" placeholder="€" style="width:96px"></div><button class="btn a" data-a="addItem">Ajouter</button></div>
 <div class="card"><h3>Ce mois-ci</h3>${itemList(m)}</div>
 <div class="card"><h3>Projets</h3>${field('Investi ce mois','pr.investi',pr.investi,{ph:'0'})}${field('Budget du mois','pr.budget',pr.budget,{ph:'0'})}${bar('proj')}<p class="note">${out('projN')}</p></div>`},
place(){const t=peek(),y=peek(dk(addD(new Date(),-1)));return`
 ${y.phrase?`<div class="card"><h3>Hier, tu voulais améliorer</h3><p style="font-weight:700;font-size:17px">« ${esc(y.phrase)} »</p></div>`:''}
 <div class="card"><h3>Bilan du ${fDate(new Date(),{weekday:'long',day:'numeric',month:'long'})}</h3>
  ${field('Calories mangées','mange',t.mange,{im:'numeric',ph:'2 100'})}${field('Déficit (kcal)','deficit',t.deficit,{im:'numeric',ph:'500'})}
  <div class="f"><label>Séance</label><div class="seg" style="width:170px"><button data-a="seanceSet:1" class="${t.seance?'on':''}">Oui</button><button data-a="seanceSet:0" class="${!t.seance?'on':''}">Non</button></div></div>
  ${field('Pas','pas',t.pas,{im:'numeric',ph:'8 000'})}
  <div class="f"><label>Ma journée</label></div><div class="dots">${[1,2,3,4,5].map(n=>`<button data-a="note:${n}" class="${t.note===n?'on':''}">${n}</button>`).join('')}</div>
  <label for="f-phrase" class="note">Ce que j'améliore demain</label><textarea id="f-phrase" data-f="phrase" maxlength="140" placeholder="Une phrase, une seule">${esc(t.phrase||'')}</textarea>
  <button class="btn a" data-a="bilan">${t.bilan?'Bilan enregistré ✓ · mettre à jour':'Valider le bilan'}</button></div>
 <div class="card"><div class="row"><span>Bilans cette semaine</span><b>${out('biW')}</b></div>${bar('biW',1)}</div>`},
reglages(){const g=S.goals,sun=new Date().getDay()===0;return`
 <div class="card"><h3>Objectifs de la semaine${sun?' · c’est dimanche, ajuste-les':''}</h3>
  ${field('Séances de sport','g.seances',g.seances,{im:'numeric'})}${field('Jours en déficit','g.cuisine',g.cuisine,{im:'numeric'})}${field('Bilans du soir','g.bilans',g.bilans,{im:'numeric'})}</div>
 <div class="card"><h3>Heures par semaine</h3>${CH.map(c=>field(c.n,'g.'+c.id,g[c.id],{})).join('')}<p class="note">0 = pas d'objectif pour ce chrono.</p></div>
 <div class="card"><h3>Coffre</h3>${field('Objectif fin de mois (€)','finObj',S.finObj||null,{ph:'500'})}<p class="note">Le coffre passe en doré quand l'estimé de fin de mois atteint ce montant.</p></div>
 <button class="btn a" data-a="setGoals">Valider les objectifs</button>
 <div class="card"><h3>Sauvegarde</h3><p class="note">Tes données restent sur cet iPad. Exporte une sauvegarde chaque semaine et garde-la dans Fichiers.</p>
  <div class="btns"><button class="btn" data-a="export">Exporter</button><button class="btn" data-a="import">Importer</button></div><button class="btn" data-a="copy">Copier la sauvegarde</button><div id="imp"></div></div>
 <p class="note" style="text-align:center">Aube ${VERSION} · hors ligne</p>`}};
let ty='dep';
function weekStrip(fn){const ks=weekKeys(),td=dk();return`<div class="wk">${ks.map((k,i)=>`<div class="${k===td?'td':''}">${'LMMJVSD'[i]}<i class="${fn(k)?'g':''}"></i></div>`).join('')}</div>`}
function chronoView(r){return CH.filter(c=>c.r===r).map(c=>{const on=S.run&&S.run.c===c.id,g=S.goals[c.id];return`
 <div class="card ch"><div class="nm">${esc(c.n)}${c.s?`<small>${c.s}</small>`:''}<small>${out('cw:'+c.id)}${g?` / ${fHg(g)} cette semaine`:' cette semaine'} · aujourd'hui ${out('ct:'+c.id)}</small></div>
  <button class="play${on?' run':''}" data-a="${on?'stop':'start:'+c.id}" aria-label="${on?'Arrêter':'Lancer'} ${esc(c.n)}">${on?'<svg class="i" viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/></svg>':'<svg class="i" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'}</button>
  ${g?bar('cw:'+c.id,wkMs(c.id)>=g*36e5):''}
  <div class="adj"><button data-a="adj:${c.id}:-15">− 15 min</button><button data-a="adj:${c.id}:15">+ 15 min</button><button data-a="adj:${c.id}:60">+ 1 h</button>${on?`<span>${out('run')}</span>`:''}</div></div>`}).join('')+
 `<p class="note">Un seul chrono à la fois : en lancer un arrête l'autre. Oublié de le lancer ? Ajoute le temps avec + 15 min.</p>`}
function itemList(m){const L=t=>m.items.filter(i=>i.t===t);const row=i=>`<div class="it"><span class="l">${esc(i.l||'Sans libellé')}</span><span class="v ${i.t==='rev'?'pos':''}">${i.t==='rev'?'+':'−'} ${fE(i.a)}</span>${i.t==='prev'?`<button data-a="paid:${i.id}">Payée</button>`:''}<button data-a="del:${i.id}" aria-label="Supprimer">✕</button></div>`;
 const sec=(t,lab)=>L(t).length?`<div class="note" style="margin-top:4px"><b>${lab}</b></div>${L(t).map(row).join('')}`:'';
 return(sec('prev','Prévues')+sec('dep','Faites')+sec('rev','Revenus en plus'))||'<p class="note">Rien pour l’instant. Ajoute tes dépenses prévues (loyer, abonnements) dès le 1er : l’estimé devient tout de suite juste.</p>'}

/* sorties calculées, mises à jour sans reconstruire les champs */
const O={
 seW:()=>String(seancesWk()),
 armor:()=>{const r=S.goals.seances-seancesWk();return r>0?`L'armure s'allume à ${S.goals.seances} séances : encore ${r}.`:'Armure allumée. Semaine validée.'},
 cuW:()=>`${cuisineWk()} / ${S.goals.cuisine}`,
 avg:()=>{const a=avgDef();return a.n?`${fN(a.avg)} kcal`:'—'},
 proj:()=>{const p=projection();if(p.msg&&!p.at)return`<p class="note">${esc(p.msg)}</p>`;let h='';
  if(p.at)h+=`<div class="big" style="font-size:26px">${fKg(p.at.kg)}<small>le ${fDate(p.at.date)}</small></div><p class="note">À ce rythme, d'après ton déficit moyen (7 700 kcal ≈ 1 kg).</p>`;
  if(p.reach){const o=S.poidsObj,late=o.date?Math.round((p.reach-parse(o.date))/864e5):0;h+=`<p class="note">Objectif ${fKg(o.kg)} atteint vers le <b>${fDate(p.reach)}</b>${o.date?(late>0?` · <span class="neg">${late} j de retard</span>`:` · <span class="pos">${-late} j d'avance</span>`):''}</p>`}
  if(p.need)h+=`<p class="note">Pour tenir la date : <b>${fN(p.need)} kcal</b> de déficit par jour${p.need>1000?' <span class="neg">(trop agressif : recule la date)</span>':''}.</p>`;
  if(p.msg)h+=`<p class="note neg">${esc(p.msg)}</p>`;return h},
 curve:()=>curve(),
 est:()=>{const m=money();return m.set?`<span class="${m.est<0?'neg':m.est>=(S.finObj||0)&&S.finObj?'gd':''}">${fE(m.est)}</span>`:'<span class="note" style="font-size:16px">Note l’argent du 1er</span>'},
 eq:()=>{const m=money();return`${fE(m.debut||0)} + ${fE(m.rev)} − ${fE(m.dep)} faites − ${fE(m.prev)} prévues`},
 projN:()=>{const p=mPeek().projets||{};if(!p.budget)return'Fixe un budget pour suivre ce que tu mets dans tes projets.';const r=p.budget-(p.investi||0);return r>=0?`Reste ${fE(r)} sur ${fE(p.budget)}.`:`<span class="neg">Budget dépassé de ${fE(-r)}.</span>`},
 biW:()=>`${bilansWk()} / ${S.goals.bilans}`,
 run:()=>fClock(runMs())};
const B={seW:()=>seancesWk()/S.goals.seances,cuW:()=>cuisineWk()/S.goals.cuisine,biW:()=>bilansWk()/S.goals.bilans,proj:()=>{const p=mPeek().projets||{};return p.budget?(p.investi||0)/p.budget:0}};
function outputs(){const pb=$('pb');
 pb.querySelectorAll('[data-o]').forEach(e=>{const k=e.dataset.o;let v;
  if(k.startsWith('cw:'))v=fH(wkMs(k.slice(3)));else if(k.startsWith('ct:'))v=fH(tdMs(k.slice(3)));else v=O[k]?O[k]():'';
  if(['proj','est','projN'].includes(k))e.innerHTML=v;else e.textContent=v});
 pb.querySelectorAll('[data-h]').forEach(e=>e.innerHTML=O[e.dataset.h]());
 pb.querySelectorAll('[data-b]').forEach(e=>{const k=e.dataset.b;let v=0;if(k.startsWith('cw:')){const id=k.slice(3);v=wkMs(id)/(S.goals[id]*36e5||1)}else if(B[k])v=B[k]();e.firstChild.style.width=Math.max(0,Math.min(1,v||0))*100+'%'})}
function render(){if(!cur)return;$('pi').innerHTML=svg(cur);const G=gold();$('ph').classList.toggle('gold',!!G[cur]);
 const sub={sport:'Séances, pas, poids',cuisine:'Calories et objectif de poids',bureau:'Travail et projets',biblio:'Apprendre',maison:'Ma vie',coffre:'Argent du mois',place:'Bilan du soir',reglages:'Réglables le dimanche'}[cur];
 $('pt').innerHTML=`${esc(NAME[cur])}<small>${esc(sub)}</small>`;
 const st=$('pb').scrollTop;$('pb').innerHTML=V[cur]();$('pb').scrollTop=st;outputs()}

/* courbe de poids */
function curve(){const ks=Object.keys(S.days).filter(k=>S.days[k].poids!=null).sort().slice(-90);const o=S.poidsObj;
 if(ks.length<2)return'<p class="note">La courbe apparaît dès deux pesées.</p>';
 const pts=ks.map(k=>[parse(k).getTime(),S.days[k].poids]);const p=projection();
 let x1=pts[pts.length-1][0];if(o.date)x1=Math.max(x1,parse(o.date).getTime());
 const x0=pts[0][0],ys=pts.map(q=>q[1]);if(o.kg!=null)ys.push(o.kg);if(p.at)ys.push(p.at.kg);
 let y0=Math.min(...ys)-.5,y1=Math.max(...ys)+.5;const Wd=360,Hd=150,pl=34,pr=8,pt=10,pbm=22;
 const X=t=>pl+(t-x0)/((x1-x0)||1)*(Wd-pl-pr),Y=v=>pt+(y1-v)/(y1-y0)*(Hd-pt-pbm);
 let s=`<svg class="curve" viewBox="0 0 ${Wd} ${Hd}" role="img" aria-label="Courbe de poids">`;
 [y1-.5,(y0+y1)/2,y0+.5].forEach(v=>{s+=`<line x1="${pl}" x2="${Wd-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.07)"/><text x="${pl-5}" y="${Y(v)+4}" fill="#9aa1aa" font-size="10" text-anchor="end">${v.toFixed(1).replace('.',',')}</text>`});
 if(o.kg!=null)s+=`<line x1="${pl}" x2="${Wd-pr}" y1="${Y(o.kg)}" y2="${Y(o.kg)}" stroke="#e2b85c" stroke-dasharray="4 4"/><text x="${Wd-pr}" y="${Y(o.kg)-4}" fill="#e2b85c" font-size="10" text-anchor="end">objectif</text>`;
 if(p.at&&o.date){const l=pts[pts.length-1];s+=`<line x1="${X(l[0])}" y1="${Y(l[1])}" x2="${X(p.at.date.getTime())}" y2="${Y(p.at.kg)}" stroke="#7fb0e0" stroke-dasharray="3 4" opacity=".7"/>`}
 s+=`<polyline fill="none" stroke="#7fb0e0" stroke-width="2.2" stroke-linejoin="round" points="${pts.map(q=>X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)).join(' ')}"/>`;
 const l=pts[pts.length-1];s+=`<circle cx="${X(l[0])}" cy="${Y(l[1])}" r="3.5" fill="#eee9e1"/>`;
 s+=`<text x="${pl}" y="${Hd-5}" fill="#9aa1aa" font-size="10">${fDate(new Date(x0),{day:'numeric',month:'short'})}</text><text x="${Wd-pr}" y="${Hd-5}" fill="#9aa1aa" font-size="10" text-anchor="end">${fDate(new Date(x1),{day:'numeric',month:'short'})}</text></svg>`;
 return s}

/* saisie */
$('pb').addEventListener('input',e=>{const el=e.target,f=el.dataset.f;if(!f)return;const v=el.value;
 if(f==='phrase'){day().phrase=v}
 else if(['pas','poids','mange','deficit'].includes(f)){day()[f]=num(v)}
 else if(f==='obj.kg')S.poidsObj.kg=num(v);
 else if(f==='obj.date')S.poidsObj.date=v;
 else if(f==='debut')month().debut=num(v);
 else if(f.startsWith('pr.'))month().projets[f.slice(3)]=num(v);
 else if(f.startsWith('g.')){const n=num(v);if(n!=null&&n>=0)S.goals[f.slice(2)]=n}
 else if(f==='finObj')S.finObj=num(v)||0;
 save();outputs();tags();top()});
$('pb').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const[a,x,y]=b.dataset.a.split(':');const t=()=>day();
 switch(a){
  case'seance':t().seance=!t().seance;if(!t().seance)delete t().ressenti;else if(seancesWk()===S.goals.seances)toast('Armure allumée. Semaine validée.');break;
  case'seanceSet':t().seance=x==='1';break;
  case'ressenti':t().ressenti=+x;break;
  case'note':t().note=+x;break;
  case'start':startCh(x);return;
  case'stop':stopCh();return;
  case'adj':adjCh(x,+y);toast(`${chById(x).n} : ${+y>0?'+':'−'} ${Math.abs(+y)} min`);return;
  case'type':ty=x;break;
  case'addItem':{const l=$('nl').value.trim(),am=num($('na').value);if(am==null||am<=0){toast('Indique un montant');return}month().items.push({id:Date.now().toString(36),t:ty,l,a:am});toast('Ajouté');break}
  case'paid':{const i=month().items.find(i=>i.id===x);if(i)i.t='dep';break}
  case'del':{const m=month();m.items=m.items.filter(i=>i.id!==x);break}
  case'report':{const pk=mk(addD(new Date(new Date().getFullYear(),new Date().getMonth(),1),-1));month().debut=Math.round(money(pk).est);break}
  case'bilan':t().bilan=true;save();toast(bilansWk()>=S.goals.bilans?'Bilan enregistré. Place centrale dorée.':'Bilan enregistré. Bonne nuit.');closePanel();refresh();return;
  case'setGoals':S.goalsWeek=dk(new Date().getDay()===0?monday(addD(new Date(),1)):monday());save();toast('Objectifs enregistrés');closePanel();refresh();return;
  case'export':exportData();return;
  case'copy':copyData();return;
  case'import':$('file').click();return;
  case'doImport':doImport();return;
  case'cancelImport':pending=null;$('imp').innerHTML='';return}
 save();refresh()});

/* ================= sauvegarde ================= */
const blobName=()=>`aube-sauvegarde-${dk()}.json`;
async function exportData(){const txt=JSON.stringify(S,null,1),file=new File([txt],blobName(),{type:'application/json'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Sauvegarde Aube'});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=blobName();document.body.append(a);a.click();a.remove();toast('Sauvegarde téléchargée')}catch(e){copyData()}}
async function copyData(){try{await navigator.clipboard.writeText(JSON.stringify(S));toast('Sauvegarde copiée')}catch(e){toast('Copie impossible ici')}}
let pending=null;
$('file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const d=JSON.parse(await f.text());if(!d||d.v!==1||typeof d.days!=='object')throw 0;pending=d;
  const n=Object.keys(d.days).length;$('imp').innerHTML=`<div class="card" style="margin-top:10px"><p class="note">Remplacer tes données actuelles par cette sauvegarde (<b>${n} jours</b> notés) ?</p><div class="btns"><button class="btn" data-a="cancelImport">Annuler</button><button class="btn a" data-a="doImport">Remplacer</button></div></div>`}
 catch(err){toast('Ce fichier n’est pas une sauvegarde Aube')}});
function doImport(){if(!pending)return;try{localStorage.setItem(KEY+'.avantImport',JSON.stringify(S))}catch(e){}S=Object.assign(DEF(),pending);S.goals=Object.assign(DEF().goals,pending.goals||{});pending=null;save();toast('Sauvegarde importée');refresh()}

/* ================= divers ================= */
let tT;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('on'),2400)}
function refresh(){top();tags();chronoPill();if(cur)render()}
W.init($('c'));refresh();
/* écran « tourne l'iPad » : seulement dans l'app installée, jamais dans un navigateur ou un aperçu */
function orient(){const pwa=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;document.body.classList.toggle('pwa-p',pwa&&innerHeight>innerWidth)}orient();addEventListener('resize',orient);
addEventListener('resize',()=>{tags();shift()});
setInterval(()=>{chronoPill();if(cur){$('pb').querySelectorAll('[data-o^="cw:"],[data-o^="ct:"],[data-o="run"]').forEach(e=>{const k=e.dataset.o;e.textContent=k==='run'?fClock(runMs()):fH(k[1]==='w'?wkMs(k.slice(3)):tdMs(k.slice(3)))})}},1000);
setInterval(()=>{top();tags()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){W.relight();refresh()}});
if('serviceWorker'in navigator&&location.protocol==='https:'&&!/claude|anthropic|claudeusercontent/.test(location.hostname)){navigator.serviceWorker.register('sw.js').catch(()=>{})}
window.AUBE={S:()=>S,nextAction,gold,projection,money,set:d=>{S=Object.assign(DEF(),d);save();refresh()}};
}
