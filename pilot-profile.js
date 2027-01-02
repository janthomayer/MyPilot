/* Media-independent personal profile and aviation calendar. No private records in source. */
(function(global){
'use strict';
const zone='Europe/Prague',num=x=>Math.max(0,Number(x)||0),hours=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
const dateKey=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d));
const wall=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(d)).replace(' ','T');
const plusDay=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
function instant(s){if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s))throw Error('Doplň platné datum a čas.');const nominal=Date.parse(s+':00Z');if(!Number.isFinite(nominal))throw Error('Neplatný čas.');const values=[1,2].map(h=>nominal-h*3600000).filter(t=>wall(t)===s);if(!values.length)throw Error('Tento místní čas neexistuje (změna času).');return new Date(Math.min(...values)).toISOString()}
const state=(e,now=Date.now())=>e.status==='cancelled'?'cancelled':e.status==='completed'?'completed':Date.parse(e.end)<=now?'past':'upcoming';
const flightKey=f=>JSON.stringify([f.category,f.date,f.registration,f.off,f.on]);
const landing=f=>f.landings!=null&&f.landings!==''&&Number.isFinite(Number(f.landings))?num(f.landings):num(f.dayLand)+num(f.nightLand);
const code=x=>String(x||'').trim().toUpperCase();
const validCode=x=>/^[A-Z0-9][A-Z0-9-]{2,11}$/.test(x);
function summary(flights,manual=[],today=dateKey(Date.now())){
 const rows=flights.filter(f=>f.category==='GA'||f.category==='ULL'),sum=(r,k)=>r.reduce((n,f)=>n+num(f[k]),0),airports=new Map(),types=new Map();
 for(const f of rows){let t=String(f.type||'Neuvedeno').trim()||'Neuvedeno';types.set(t,(types.get(t)||0)+num(f.total));for(const c of new Set([code(f.dep),code(f.arr)])){if(validCode(c)){const a=airports.get(c)||{code:c,count:0,log:true};a.count++;airports.set(c,a)}}}
 for(const a of manual){const k=code(a.code);if(validCode(k))airports.set(k,{...(airports.get(k)||{code:k,count:0}),name:a.name||'',country:a.country||'',manual:true})}
 const recent=n=>sum(rows.filter(f=>f.date>=plusDay(today,1-n)&&f.date<=today),'total');
 const months=[];for(let i=5;i>=0;i--){const [y,m]=today.split('-').map(Number),d=new Date(Date.UTC(y,m-1-i,1)),key=d.toISOString().slice(0,7);months.push({key,label:new Intl.DateTimeFormat('cs-CZ',{month:'short',timeZone:'UTC'}).format(d),ga:sum(rows.filter(f=>f.category==='GA'&&String(f.date).startsWith(key)),'total'),ull:sum(rows.filter(f=>f.category==='ULL'&&String(f.date).startsWith(key)),'total')})}
 return {total:sum(rows,'total'),pic:sum(rows,'pic'),dual:sum(rows,'dual'),landings:rows.reduce((n,f)=>n+landing(f),0),count:rows.length,ga:sum(rows.filter(f=>f.category==='GA'),'total'),ull:sum(rows.filter(f=>f.category==='ULL'),'total'),airports:[...airports.values()].sort((a,b)=>b.count-a.count||a.code.localeCompare(b.code)),types:[...types].sort((a,b)=>b[1]-a[1]),recent:[30,90,365].map(n=>[n,recent(n)]),months};
}
function linked(e,flights){return flights.find(f=>f.profileEventId===e.id||(e.flightKey&&flightKey(f)===e.flightKey))}
function validateEvent(v){if(!v.title.trim())throw Error('Zadej název události.');if(!Number.isFinite(Date.parse(v.start))||!Number.isFinite(Date.parse(v.end))||Date.parse(v.end)<=Date.parse(v.start))throw Error('Konec musí následovat po začátku.');if(v.kind==='flight'&&(!validCode(v.dep)||!validCode(v.arr)))throw Error('Zadej kódy odletového a cílového letiště.');return v}
// The personal summary contains acquired records only. Keep planned exams in the full evidence.
function qualificationSummary(rows,limit=2){
 const areas=[['ga','GA / PPL'],['ull','ULL'],['general','Společné / ostatní']];
 const groups=new Map(areas.map(([key])=>[key,[]]));
 for(const r of rows||[]){if(r?.status!=='completed'||!String(r.title||'').trim())continue;const key=groups.has(r.aviation_group)?r.aviation_group:'general';groups.get(key).push(r)}
 return areas.map(([key,label])=>{const items=groups.get(key).sort((a,b)=>String(b.event_date||'').localeCompare(String(a.event_date||''))||String(a.title).localeCompare(String(b.title),'cs'));return {key,label,count:items.length,items:items.slice(0,limit)}}).filter(g=>g.count>0);
}
const helpers={summary,instant,wall,dateKey,plusDay,state,flightKey,linked,validateEvent,hours,qualificationSummary};if(typeof module!=='undefined'&&module.exports)module.exports=helpers;global.MyPilotProfileMath=helpers;
if(!global.document)return;
const D=global.document;
const el=(tag,parent,cls,t)=>{const a=D.createElement(tag);if(cls)a.className=cls;if(t!==undefined)a.textContent=t;if(parent)parent.append(a);return a};
const card=(p,title)=>{let a=el('section',p,'mp-card pp-card');if(title)el('h3',a,'',title);return a};
const btn=(p,t,fn,cls='')=>{let b=el('button',p,cls,t);b.type='button';b.onclick=fn;return b};
const badge=(p,t,cls='')=>el('span',p,'pp-pill '+cls,t);
const muted=(p,t)=>el('p',p,'mp-muted',t);
const field=(p,label,name,type='text',value='',opts)=>{let l=el('label',p,'',label),i=el(opts?'select':type==='textarea'?'textarea':'input',l);i.name=name;if(opts){for(const [v,t] of opts)i.add(new Option(t,v))}else if(type!=='textarea')i.type=type;if(type==='checkbox')i.checked=!!value;else i.value=value??'';if(type==='text'||type==='textarea')i.maxLength=type==='textarea'?1500:180;return i};
const today=()=>dateKey(Date.now());
const kindLabels={flight:'Let',theory:'Teoretická zkouška',practical:'Praktická zkouška',training:'Výcvik',renewal:'Prodloužení / Medical',other:'Jiná letecká událost'};
const stateLabel={upcoming:'Planned',past:'Čeká na potvrzení',cancelled:'Zrušeno',completed:'Dokončeno'};
const dateText=s=>new Intl.DateTimeFormat('cs-CZ',{timeZone:zone,dateStyle:'medium'}).format(new Date(s));
const timeText=s=>new Intl.DateTimeFormat('cs-CZ',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(s));
const prettyDay=d=>dateText(d+'T12:00:00Z');
const eventKey=id=>'profile.event.'+id;
const profileKey='profile.identity.v1',airportPrefix='profile.airport.';
const routeText=e=>[e.dep,e.route,e.arr].filter(Boolean).join(' → ');
const defaultProfile={name:'',base:'',qualifications:[]};
global.renderMyPilotProfile=async function(root,context){
 const {navigate}=context,getFlights=()=>context.getFlights?context.getFlights():context.flights||[];
 const ctx=global.MyPilotCloud,uid=ctx?.user?.id,db=ctx?.client;
 const host=el('div',root,'mp-dashboard mp-profile'),alive=()=>host.isConnected&&global.MyPilotCloud?.user?.id===uid;
 let profile={...defaultProfile},events=[],airports=[],docs=[],certificates=[],certState=uid&&db?'loading':'signedout',certRequest=0,airportsExpanded=false,ready=false,month=today().slice(0,7),selectedDay='',editOpen=false,working=false;
 const banner=el('section',host,'pp-hero'),intro=el('div',banner,'pp-identity'),avatar=el('div',intro,'pp-avatar','✈'),identity=el('div',intro,'pp-id'),action=el('div',banner,'pp-actions');
 const status=el('p',host,'mp-muted pp-status','Načítám profil…');status.setAttribute('role','status');
 const metrics=el('section',host,'pp-metrics'),main=el('section',host,'pp-main'),schedule=card(main,'Flight Schedule'),side=el('div',main,'pp-stack'),qual=card(side,'Licence a dokumenty'),cert=card(side,'Kvalifikace a osvědčení'),visited=card(side,'Navštívená letiště'),analytics=el('section',host,'pp-analytics'),activity=card(analytics,'Flight Activity'),experience=card(analytics,'Pilot experience');
 qual.classList.add('pp-records-preview');cert.classList.add('pp-records-preview','pp-certificates');cert.setAttribute('aria-label','Souhrn kvalifikací a osvědčení');
 const modal=el('section',host,'pp-editor');modal.hidden=true;
 const setStatus=t=>{if(alive())status.textContent=t};
 const refreshBtn=btn(action,'↻ Obnovit',()=>load());
 const profileBtn=btn(action,'Upravit profil',()=>editProfile());
 function update(){if(!alive())return;paintIdentity();paintStats();paintSchedule();paintLicences();paintAirports();paintAnalytics()}
 async function load(){if(working)return;void loadCertificates();refreshBtn.disabled=true;ready=false;profileBtn.disabled=true;setStatus(uid?'Načítám profil…':'Pro plánování a soukromý profil se přihlas v MyPilot Cloud.');if(!uid||!db){refreshBtn.disabled=false;update();return}
 try{let records=[];for(let offset=0;;offset+=200){const {data,error}=await db.from('mypilot_flight_tools').select('tool_key,value').eq('user_id',uid).like('tool_key','profile.%').order('tool_key').range(offset,offset+199);if(error)throw error;records.push(...(data||[]));if(!data||data.length<200)break}
 if(!alive())return;
 profile={...defaultProfile,...(records.find(x=>x.tool_key===profileKey)?.value||{})};
 events=records.filter(x=>x.tool_key.startsWith('profile.event.')&&x.value?.id&&Number.isFinite(Date.parse(x.value.end))&&Number.isFinite(Date.parse(x.value.start))).map(x=>x.value);
 airports=records.filter(x=>x.tool_key.startsWith(airportPrefix)&&validCode(code(x.value?.code))).map(x=>x.value);
 ready=true;profileBtn.disabled=false;setStatus('');
 const d=await db.from('mypilot_documents').select('id,title,category,issued_at,expiry,unlimited').eq('user_id',uid).eq('kind','licences').order('title');
 if(!alive())return;docs=d.error?null:d.data||[];
 }catch(e){if(!alive())return;docs=null;setStatus('Některá data profilu se nepodařilo načíst.')}finally{if(alive()){refreshBtn.disabled=false;update()}}}
 async function write(key,value){if(!ready||working||!alive())throw Error('Nejprve připoj cloud.');working=true;try{const {error}=await db.from('mypilot_flight_tools').upsert({user_id:uid,tool_key:key,value,updated_at:new Date().toISOString()},{onConflict:'user_id,tool_key'});if(error)throw error;if(!alive())return false;return true}finally{working=false}}
 async function remove(key){if(!ready||working||!alive())throw Error('Cloud nedostupný.');working=true;try{const {error}=await db.from('mypilot_flight_tools').delete().eq('user_id',uid).eq('tool_key',key);if(error)throw error;return alive()}finally{working=false}}
 function openEditor(title){editOpen=true;modal.replaceChildren();modal.hidden=false;const c=card(modal,title),f=el('form',c,'pp-form'),err=el('p',f,'pp-error');err.setAttribute('role','alert');const grid=el('div',f,'pp-form-grid');const footer=el('div',f,'pp-actions');const save=el('button',footer,'pp-primary','Uložit');save.type='submit';btn(footer,'Zrušit',()=>closeEditor());modal.scrollIntoView({block:'start'});return {f,grid,save,err}}
 function closeEditor(){editOpen=false;modal.hidden=true;modal.replaceChildren()}
 function submit(editor,fn){editor.f.onsubmit=async ev=>{ev.preventDefault();editor.save.disabled=true;editor.err.textContent='';try{await fn();if(alive()){closeEditor();update();setStatus('Uloženo.')}}catch(e){editor.err.textContent=e.message||String(e);editor.save.disabled=false}}}
 function paintIdentity(){identity.replaceChildren();el('small',identity,'pp-kicker','MY PROFILE');el('h2',identity,'',profile.name||'Můj pilotní profil');el('p',identity,'',profile.base?'Home base · '+profile.base:'Pilotní profil a letecký kalendář');const q=el('div',identity,'pp-actions');for(const a of profile.qualifications||[])badge(q,a,a.toLowerCase().includes('training')?'':'good');avatar.textContent=profile.name?profile.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase():'✈'}
 function editProfile(){if(!ready)return;const ed=openEditor('Upravit pilotní profil');const n=field(ed.grid,'Jméno','name','text',profile.name);n.required=true;field(ed.grid,'Home base (ICAO)','base','text',profile.base);field(ed.grid,'Kvalifikace / výcvik (jedna na řádek)','qualifications','textarea',(profile.qualifications||[]).join('\n'));submit(ed,async()=>{let x=Object.fromEntries(new FormData(ed.f));let value={name:x.name.trim(),base:code(x.base),qualifications:x.qualifications.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,30)};if(!value.name)throw Error('Zadej jméno.');if(await write(profileKey,value))profile=value})}
 function paintStats(){const s=summary(getFlights(),airports);metrics.replaceChildren();for(const [label,value,sub] of [['Celkový nálet',hours(s.total)+' h','GA '+hours(s.ga)+' · ULL '+hours(s.ull)],['PIC Time',hours(s.pic)+' h','Pilot in command'],['DUAL Time',hours(s.dual)+' h','Výcvik s instruktorem'],['Přistání',s.landings,'Celkem'],['Počet letů',s.count,'Logbook'],['Navštívená letiště',uid&&!ready?'—':s.airports.length,'Logbook + ručně']]){let c=el('section',metrics,'mp-card mp-kpi');el('span',c,'mp-kpi-label',label);el('strong',c,'',String(value));el('small',c,'mp-muted',sub)}}
 function eventState(e){return linked(e,getFlights())?'completed':state(e)}
 function eventCard(p,e){let row=el('div',p,'pp-event');if(context.focusEvent===e.id){context.focusEvent=null;row.style.outline='2px solid #79ceff';requestAnimationFrame(()=>row.scrollIntoView({block:'center'}))}let date=el('div',row,'pp-date');el('strong',date,'',dateKey(e.start).slice(-2));el('small',date,'',new Intl.DateTimeFormat('cs-CZ',{timeZone:zone,month:'short'}).format(new Date(e.start)));const body=el('div',row,'pp-event-body');let headline=el('div',body,'pp-row');el('b',headline,'',e.title);const st=eventState(e);badge(headline,stateLabel[st],st==='completed'?'good':st==='cancelled'?'bad':st==='past'?'warn':'');muted(body,prettyDay(dateKey(e.start))+' · '+(e.allDay?'Celý den':timeText(e.start)+'–'+(dateKey(e.end)!==dateKey(e.start)?prettyDay(dateKey(e.end))+' ':'')+timeText(e.end))+' · '+(kindLabels[e.kind]||'Událost'));if(e.kind==='flight')el('p',body,'',routeText(e)+' · '+[e.category,e.role,e.registration,e.type].filter(Boolean).join(' · '));if(e.location||e.instructor||e.notes)muted(body,[e.location,e.instructor,e.notes].filter(Boolean).join(' · '));const actions=el('div',body,'pp-actions');if(!ready)return;btn(actions,'Upravit / přeplánovat',()=>editEvent(e));if(e.kind==='flight'&&st==='upcoming')btn(actions,'Preflight Briefing',()=>navigate('Preflight Briefing',e));if(e.kind==='flight'&&st==='past'){btn(actions,'Zapsat do Logbooku',()=>navigate('Logbook',e));btn(actions,'Propojit záznam',()=>linkFlight(e))}if(e.kind!=='flight'&&st==='past')btn(actions,'Označit dokončeno',()=>changeStatus(e,'completed'));if(st==='upcoming'||st==='past')btn(actions,'Zrušit událost',()=>changeStatus(e,'cancelled'));if(e.kind==='flight'&&st==='completed')btn(actions,'Otevřít Logbook',()=>navigate('Logbook'));if(st==='cancelled')btn(actions,'Obnovit',()=>changeStatus(e,'planned'));btn(actions,'Smazat',async()=>{if(!confirm('Smazat tuto událost z kalendáře? Logbook se nezmění.'))return;try{if(await remove(eventKey(e.id))){events=events.filter(x=>x.id!==e.id);update()}}catch(err){setStatus(err.message)}})}
 async function changeStatus(e,st){try{let v={...e,status:st};if(await write(eventKey(e.id),v)){events=events.map(x=>x.id===v.id?v:x);update()}}catch(err){setStatus(err.message)}}
 function paintSchedule(){schedule.replaceChildren();let top=el('div',schedule,'pp-row');el('h3',top,'','Flight Schedule');el('small',top,'mp-muted','Europe/Prague');const add=btn(top,'+ Nová událost',()=>editEvent(), 'pp-primary');add.disabled=!ready;
 const next=events.filter(e=>eventState(e)==='upcoming').sort((a,b)=>a.start.localeCompare(b.start));const past=events.filter(e=>eventState(e)!=='upcoming').sort((a,b)=>b.start.localeCompare(a.start));
 let calHead=el('div',schedule,'pp-row');const jump=delta=>{let [y,m]=month.split('-').map(Number);month=new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);selectedDay='';paintSchedule()};
 btn(calHead,'‹',()=>jump(-1));el('b',calHead,'',new Intl.DateTimeFormat('cs-CZ',{timeZone:'UTC',month:'long',year:'numeric'}).format(new Date(month+'-01T12:00:00Z')));btn(calHead,'›',()=>jump(1));btn(calHead,'Dnes',()=>{month=today().slice(0,7);selectedDay='';paintSchedule()});
 let cal=el('div',schedule,'pp-calendar');for(const d of ['Po','Út','St','Čt','Pá','So','Ne'])el('small',cal,'pp-weekday',d);const [year,m]=month.split('-').map(Number),offset=(new Date(Date.UTC(year,m-1,1)).getUTCDay()+6)%7,days=new Date(Date.UTC(year,m,0)).getUTCDate();
 for(let i=0;i<offset;i++)el('span',cal);for(let day=1;day<=days;day++){let d=month+'-'+String(day).padStart(2,'0');let dayEvents=events.filter(e=>dateKey(e.start)<=d&&dateKey(new Date(Date.parse(e.end)-1))>=d);let cell=btn(cal,String(day),()=>{selectedDay=selectedDay===d?'':d;paintSchedule()},'pp-day');if(d===today())cell.classList.add('today');if(d===selectedDay)cell.classList.add('selected');cell.setAttribute('aria-pressed',String(d===selectedDay));cell.setAttribute('aria-label',prettyDay(d)+', '+dayEvents.length+' událostí');if(dayEvents.length){let dots=el('span',cell,'pp-dots');for(const e of dayEvents.slice(0,3))el('i',dots,eventState(e)==='upcoming'?'next':'')}} 
 if(selectedDay){let h=el('div',schedule,'pp-row');el('h3',h,'',prettyDay(selectedDay));let b=btn(h,'+ Přidat',()=>editEvent());b.disabled=!ready;let list=events.filter(e=>dateKey(e.start)<=selectedDay&&dateKey(new Date(Date.parse(e.end)-1))>=selectedDay);if(!list.length)muted(schedule,'Žádná událost v tento den.');list.forEach(e=>eventCard(schedule,e))}
 el('h3',schedule,'pp-subhead','Nadcházející · '+next.length);if(!next.length)muted(schedule,ready?'Nemáš naplánované žádné události.':'Přihlas se pro načtení kalendáře.');next.forEach(e=>eventCard(schedule,e));
 let details=el('details',schedule,'pp-history');details.open=past.some(e=>eventState(e)==='past');el('summary',details,'','Minulé události · '+past.length);if(!past.length)muted(details,'Zatím žádné minulé události.');past.forEach(e=>eventCard(details,e));muted(schedule,'Plánované lety se po skončení přesunou do minulých. Nálet se počítá pouze ze skutečných záznamů Logbooku.');
 }
 function editEvent(e){if(!ready)return;const ed=openEditor(e?'Upravit událost':'Nová letecká událost'),g=ed.grid;let kind=field(g,'Druh události','kind','text',e?.kind||'flight',Object.entries(kindLabels));let title=field(g,'Název','title','text',e?.title||'');title.required=true;
 let start=field(g,'Začátek (místní čas ČR)','start','datetime-local',e?wall(e.start):(selectedDay||today())+'T10:00');start.required=true;let end=field(g,'Konec (místní čas ČR)','end','datetime-local',e?wall(e.end):(selectedDay||today())+'T12:00');end.required=true;let all=field(g,'Celodenní událost','allDay','checkbox',e?.allDay);field(g,'Místo (volitelné)','location','text',e?.location);
 let flightBox=el('div',g,'pp-flight-fields');const f=field(flightBox,'Kategorie','category','text',e?.category||'GA',[['GA','GA / PPL(A)'],['ULL','ULL(A)']]);field(flightBox,'Role','role','text',e?.role||'DUAL',[['DUAL','DUAL'],['PIC','PIC']]);const planes=[...new Map(getFlights().filter(x=>x.registration&&x.type).map(x=>[x.registration,x.type])).entries()];let reg=field(flightBox,'Letadlo z My Hangar','plane','text',e?.registration||'',[['','Vlastní / bez výběru'],...planes.map(([r,t])=>[r,r+' · '+t])]);let registration=field(flightBox,'Registrace','registration','text',e?.registration||'');let type=field(flightBox,'Typ letadla','type','text',e?.type||'');reg.onchange=()=>{if(reg.value){registration.value=reg.value;type.value=planes.find(x=>x[0]===reg.value)?.[1]||''}};field(flightBox,'Odlet (ICAO)','dep','text',e?.dep||profile.base||'');field(flightBox,'Přílet (ICAO)','arr','text',e?.arr||profile.base||'');field(flightBox,'Instruktor','instructor','text',e?.instructor||'');field(flightBox,'Trasa / navigační body','route','text',e?.route||'');field(g,'Poznámka','notes','textarea',e?.notes||'');const show=()=>{flightBox.hidden=kind.value!=='flight';all.disabled=kind.value==='flight';if(all.disabled)all.checked=false;end.disabled=all.checked;end.required=!all.checked};kind.onchange=show;all.onchange=show;show();
 submit(ed,async()=>{let x=Object.fromEntries(new FormData(ed.f));let v={id:e?.id||crypto.randomUUID(),kind:x.kind,title:x.title.trim(),start:instant(all.checked?x.start.slice(0,10)+'T00:00':x.start),end:instant(all.checked?plusDay(x.start.slice(0,10),1)+'T00:00':x.end),allDay:all.checked,status:e?.status==='completed'?'completed':'planned',location:x.location.trim(),notes:x.notes.trim()};if(x.kind==='flight')Object.assign(v,{category:x.category,role:x.role,registration:code(x.registration),type:x.type.trim(),dep:code(x.dep),arr:code(x.arr),instructor:x.instructor.trim(),route:x.route.trim(),...(e?.flightKey?{flightKey:e.flightKey}:{})});validateEvent(v);if(await write(eventKey(v.id),v))events=[v,...events.filter(x=>x.id!==v.id)]})
 }
 function linkFlight(e){const ed=openEditor('Propojit se skutečným letem');const rows=getFlights().filter(x=>x.date&&!events.some(other=>other.id!==e.id&&linked(other,[x]))).slice().sort((a,b)=>b.date.localeCompare(a.date));const selected=field(ed.grid,'Záznam v Logbooku','flightKey','text','',[['','Vyber uskutečněný let'],...rows.map(f=>[flightKey(f),[f.date,f.registration,f.dep+' → '+f.arr,hours(num(f.total))+' h'].join(' · ')])]);selected.required=true;submit(ed,async()=>{if(!rows.some(f=>flightKey(f)===selected.value))throw Error('Vyber platný záznam.');let v={...e,flightKey:selected.value};if(await write(eventKey(e.id),v))events=events.map(x=>x.id===v.id?v:x)})}
 function recordsHeading(parent,title,tab,count){
  parent.replaceChildren();
  const header=el('div',parent,'pp-row pp-records-heading');
  const label=el('h3',header,'',title);
  if(count!=null)el('span',label,'pp-records-count',String(count));
  const open=btn(header,'Otevřít →',()=>navigate('Pilot Records',tab));
  open.setAttribute('aria-label','Otevřít '+title);
 }
 function paintLicences(){
  recordsHeading(qual,'Licence a dokumenty','licences',ready?docs?.length:null);
  if(!uid){muted(qual,'Pro zobrazení dokladů se přihlas.');return}
  if(docs===null){muted(qual,'Doklady se nepodařilo načíst.').setAttribute('role','status');btn(qual,'Zkusit znovu',()=>load());return}
  if(!ready){muted(qual,'Načítám doklady…');return}
  if(!docs.length){muted(qual,'Zatím žádné uložené doklady.');return}
  const byExpiry=d=>d.unlimited?'9999-12-31':d.expiry||'9999-12-30';
  for(const d of [...docs].sort((a,b)=>byExpiry(a).localeCompare(byExpiry(b))).slice(0,4)){
   const row=el('div',qual,'pp-record-line');
   const [label,tone]=global.MyPilotRecordsStore.validity(d.expiry,d.unlimited,today());
   el('b',row,'',d.title);
   const date=el('span',row,'pp-record-date pr-'+tone,d.unlimited||!d.expiry?label:prettyDay(d.expiry));
   date.title=label;date.setAttribute('aria-label',d.unlimited||!d.expiry?label:label+' · Platnost do '+prettyDay(d.expiry));
   if(['urgent','soon','expired'].includes(tone))el('small',date,'',label);
  }
  if(docs.length>4)muted(qual,'+'+(docs.length-4)+' v kompletní evidenci');
 }
 async function loadCertificates(){
  const token=++certRequest;
  if(!uid||!db){certificates=[];certState='signedout';if(alive())paintCertificates();return}
  certState='loading';certificates=[];if(alive())paintCertificates();
  try{
   const records=[];
   for(let offset=0;;offset+=200){
    const {data,error}=await db.from('mypilot_qualifications').select('id,title,aviation_group,event_date,expires_on,status').eq('user_id',uid).eq('status','completed').order('event_date',{ascending:false}).order('id').range(offset,offset+199);
    if(!alive()||token!==certRequest)return;if(error)throw error;
    records.push(...(data||[]));if(!data||data.length<200)break;
   }
   certificates=records;certState='ready';
  }catch(e){if(!alive()||token!==certRequest)return;certificates=[];certState='error'}
  if(alive()&&token===certRequest)paintCertificates();
 }
 function paintCertificates(){
  const groups=qualificationSummary(certificates);
  const count=groups.reduce((n,g)=>n+g.count,0);
  recordsHeading(cert,'Kvalifikace a osvědčení','qualifications',certState==='ready'?count:null);
  if(certState==='signedout'){muted(cert,'Pro zobrazení kvalifikací se přihlas.');return}
  if(certState==='loading'){muted(cert,'Načítám kvalifikace…').setAttribute('role','status');return}
  if(certState==='error'){muted(cert,'Kvalifikace se nepodařilo načíst.').setAttribute('role','status');btn(cert,'Zkusit znovu',()=>loadCertificates());return}
  if(!groups.length){muted(cert,'Zatím žádné získané kvalifikace ani osvědčení.');return}
  for(const g of groups){
   const section=el('div',cert,'pp-cert-section');
   const heading=el('div',section,'pp-cert-heading pp-group-'+g.key);
   el('b',heading,'',g.label);el('small',heading,'',String(g.count));
   for(const r of g.items){
    const row=el('div',section,'pp-record-line pp-cert-row');
    el('b',row,'',r.title);
    const date=el('span',row,'pp-record-date',r.event_date?prettyDay(r.event_date):'—');
    if(r.expires_on&&r.expires_on<today())el('small',date,'pp-past','Po platnosti');
   }
  }
 }
 function paintAirports(){
  visited.replaceChildren();
  const h=el('div',visited,'pp-row');el('h3',h,'','Navštívená letiště');const b=btn(h,'+ Přidat',()=>editAirport());b.disabled=!ready;
  const list=summary(getFlights(),airports).airports;
  if(list.length<=1)airportsExpanded=false;
  if(!list.length){muted(visited,'Zatím bez potvrzených letišť.');return}
  const items=el('div',visited,'pp-airport-list');items.id='pp-visited-airports-list';
  for(const a of airportsExpanded?list:list.slice(0,1)){
   const r=el('div',items,'pp-airport');el('b',r,'',a.code);el('span',r,'',a.name||'');el('small',r,'mp-muted',[a.country,a.count?a.count+' záznamů':'Ručně přidáno'].filter(Boolean).join(' · '));
   if(a.manual&&ready){
    btn(r,'Upravit',()=>editAirport(a));
    btn(r,'Odebrat',async()=>{if(!confirm('Odebrat ruční záznam letiště? Záznamy Logbooku zůstanou.'))return;try{if(await remove(airportPrefix+a.code)){airports=airports.filter(x=>x.code!==a.code);update()}}catch(err){setStatus(err.message)}});
   }
  }
  if(list.length>1){
   const toggle=btn(visited,airportsExpanded?'Sbalit seznam ↑':'Zobrazit všech '+list.length+' letišť ↓',()=>{airportsExpanded=!airportsExpanded;paintAirports()?.focus({preventScroll:true})},'pp-airport-toggle');
   toggle.setAttribute('aria-expanded',String(airportsExpanded));toggle.setAttribute('aria-controls',items.id);
   if(airportsExpanded)muted(visited,'Odlety/přílety z Logbooku + ručně potvrzené návštěvy. Pouhé průlety se nezapočítávají.');
   return toggle;
  }
 }
 function editAirport(a){const ed=openEditor('Navštívené letiště');let c=field(ed.grid,'ICAO / identifikátor','code','text',a?.code||'');c.required=true;if(a)c.readOnly=true;field(ed.grid,'Název letiště','name','text',a?.name||'');field(ed.grid,'Stát','country','text',a?.country||'');submit(ed,async()=>{let x=Object.fromEntries(new FormData(ed.f));let v={code:code(x.code),name:x.name.trim(),country:x.country.trim()};if(!validCode(v.code))throw Error('Zadej platný identifikátor letiště.');if(await write(airportPrefix+v.code,v)){airports=[v,...airports.filter(x=>x.code!==v.code)];airportsExpanded=true}})}
 function paintAnalytics(){let s=summary(getFlights(),airports);activity.replaceChildren();el('h3',activity,'','Flight Activity');muted(activity,'Nálet za posledních šest kalendářních měsíců · HH:MM');let chart=el('div',activity,'pp-chart'),max=Math.max(1,...s.months.map(m=>m.ga+m.ull));for(const m of s.months){let c=el('div',chart,'pp-col');el('small',c,'',hours(m.ga+m.ull));let track=el('div',c,'pp-track');let bar=el('div',track,'pp-bar');bar.style.height=(m.ga+m.ull)/max*100+'%';if(m.ga+m.ull){let ga=el('div',bar,'pp-ga');ga.style.flex=m.ga;let ull=el('div',bar,'pp-ull');ull.style.flex=m.ull}track.setAttribute('aria-label',m.label+' GA '+hours(m.ga)+' ULL '+hours(m.ull));el('small',c,'',m.label)}let legend=el('div',activity,'pp-actions');badge(legend,'GA');badge(legend,'ULL','good');let recent=el('div',activity,'pp-recent');for(const [days,mins] of s.recent){let r=el('div',recent);el('small',r,'mp-muted',days+' dní');el('strong',r,'',hours(mins)+' h')}
 experience.replaceChildren();el('h3',experience,'','Pilot experience');muted(experience,'Nálet podle typu letadla');for(const [name,v] of s.types){let t=el('div',experience,'pp-row');el('span',t,'',name);el('b',t,'',hours(v)+' h');let track=el('div',experience,'pp-horizontal');let fill=el('div',track);fill.style.width=(s.total?v/s.total*100:0)+'%'}let target=[10,25,50,100,150,200,250,500,1000].find(x=>x*60>s.total);if(target){el('h3',experience,'pp-subhead','Další milník · '+target+' h');let track=el('div',experience,'pp-horizontal');el('div',track).style.width=Math.min(100,s.total/(target*60)*100)+'%';muted(experience,hours(s.total)+' / '+target+':00 h')}muted(experience,'GA + ULL = osobní zkušenost, nikoli automaticky uznatelný nálet Part-FCL.')}
 global.MyPilotRefreshProfile=()=>{if(alive()){paintStats();paintAnalytics();paintAirports();if(!editOpen&&!working)paintSchedule()}};paintIdentity();paintStats();paintSchedule();paintLicences();paintCertificates();paintAirports();paintAnalytics();await load();
 const interval=setInterval(()=>{if(!alive()){clearInterval(interval);return}if(!editOpen&&!working){paintStats();paintSchedule();paintAnalytics()}},30000);
};
})(typeof window==='undefined'?globalThis:window);
