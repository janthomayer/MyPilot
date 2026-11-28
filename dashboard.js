/* MyPilot responsive dashboard; all flight values are derived from the active logbook. */
(()=>{
'use strict';
const svgNS='http://www.w3.org/2000/svg';
const num=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
const time=n=>Math.floor(n/60)+':'+String(Math.round(n%60)).padStart(2,'0');
const dateText=d=>{if(!d)return '—';const m=String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'. '+m[2]+'. '+m[1]:String(d)};
const node=(tag,parent,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=String(text);if(parent)parent.append(a);return a};
const svg=(tag,parent,attrs)=>{const e=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs||{}))e.setAttribute(k,String(v));if(parent)parent.append(e);return e};
function landing(f,kind){const all=typeof landingCount==='function'?landingCount(f):num(f.landings??(num(f.dayLand)+num(f.nightLand)));if(kind==='total')return all;if(kind==='night')return num(f.nightLand);return typeof landingDay==='function'?landingDay(f):num(f.dayLand)}
function card(parent,cls){return node('section',parent,'mp-card '+(cls||''))}
function heading(parent,text,target,go){const h=node('div',parent,'mp-section-title');node('h3',h,'',text);if(target){const b=node('button',h,'mp-link','Zobrazit vše →');b.type='button';b.onclick=()=>go(target)}return h}
function monthly(rows){const points=new Map();for(const f of rows){const match=String(f.date||'').match(/^(\d{4})-(\d{2})/);if(!match)continue;const key=match[1]+'-'+match[2];points.set(key,(points.get(key)||0)+num(f.total))}
if(!points.size)return [];
const keys=[...points.keys()].sort();const first=keys[0],last=keys[keys.length-1];const [sy,sm]=first.split('-').map(Number),[ey,em]=last.split('-').map(Number);const result=[];
for(let y=sy,m=sm;y<ey||(y===ey&&m<=em);m++){if(m>12){m=1;y++}const k=y+'-'+String(m).padStart(2,'0');result.push({key:k,minutes:points.get(k)||0,year:y,month:m});if(result.length>=240)break}return result}
function chart(target,rows){
const data=monthly(rows);
if(!data.length){node('div',target,'mp-empty','Zatím není k dispozici žádný letový záznam.');return}
const W=760,H=272,left=46,right=16,top=18,bottom=48,plotW=W-left-right,plotH=H-top-bottom;
const max=Math.max(...data.map(x=>x.minutes/60),1);
const cap=Math.ceil(max/2)*2;
const el=svg('svg',target,{class:'mp-graph-svg',viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Měsíční nálet v hodinách z aktuálního Logbooku'});
const defs=svg('defs',el),grad=svg('linearGradient',defs,{id:'mp-chart-fill',x1:'0',x2:'0',y1:'0',y2:'1'});svg('stop',grad,{offset:'0%', 'stop-color':'#54b6ff','stop-opacity':'.35'});svg('stop',grad,{offset:'100%', 'stop-color':'#54b6ff','stop-opacity':'.015'});
for(let i=0;i<=4;i++){const y=top+plotH*i/4;svg('line',el,{x1:left,y1:y,x2:W-right,y2:y,stroke:'#6f92b0','stroke-opacity':'.22'});const label=svg('text',el,{x:left-11,y:y+4,'text-anchor':'end',fill:'#a6bad1','font-size':'12'});label.textContent=(cap*(4-i)/4).toLocaleString('cs-CZ',{maximumFractionDigits:1})+' h'}
const visible=data.length>12?data.slice(-12):data;
const dx=visible.length>1?plotW/(visible.length-1):0;const xy=visible.map((d,i)=>[left+(visible.length===1?plotW/2:i*dx),top+plotH-Math.min(cap,d.minutes/60)/cap*plotH]);
if(xy.length>1){let path='M'+xy.map(p=>p.join(',')).join(' L');svg('path',el,{d:path+' L'+xy[xy.length-1][0]+','+(top+plotH)+' L'+xy[0][0]+','+(top+plotH)+' Z',fill:'url(#mp-chart-fill)'});svg('path',el,{d:path,stroke:'#6ac9ff','stroke-width':'3',fill:'none','stroke-linejoin':'round','stroke-linecap':'round'})}
const labels=['Led','Úno','Bře','Dub','Kvě','Čvn','Čvc','Srp','Zář','Říj','Lis','Pro'];
visible.forEach((d,i)=>{const [x,y]=xy[i];svg('circle',el,{cx:x,cy:y,r:4.5,stroke:'#d7f0ff','stroke-width':2,fill:'#56b9fa'});const label=svg('text',el,{x,y:top+plotH+23,'text-anchor':'middle',fill:'#b7c8dd','font-size':visible.length>10?'10':'12'});label.textContent=labels[d.month-1]+' '+String(d.year).slice(-2);const hint=svg('title',el);hint.textContent=d.key+' • '+time(d.minutes)+' h'});
node('div',target,'mp-muted',data.length>12?'Zobrazeno posledních 12 měsíců.':'Vývoj letového náletu v čase.');
}
function dateDiff(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value||'')))return null;const t=Date.parse(value+'T00:00:00');if(!Number.isFinite(t))return null;const n=new Date();n.setHours(0,0,0,0);return Math.round((t-n.getTime())/86400000)}
function docStatus(d){if(d.unlimited)return ['Bez expirace','good'];const expiry=d.issuedAt!==undefined?(d.expiry||null):d.issued_at!==undefined?(d.expiry||null):(d.due||d.expiry||null);const days=[dateDiff(expiry)].filter(x=>x!==null);if(!days.length)return ['Nezadáno',''];const min=Math.min(...days);return min<0?['Po termínu','bad']:min<=30?['Do 30 dní','warn']:min<=60?['Do 60 dní','warn']:['Platné','good']}
function documentPanel(box){
const body=node('div',box,'mp-doc-body');node('p',body,'mp-muted','Načítám dokumenty…');
const display=docs=>{if(!box.isConnected)return;body.replaceChildren();if(!docs?.length){node('p',body,'mp-muted','Zatím nemáš uložené žádné doklady.');return}
for(const d of docs.slice(0,4)){const row=node('div',body,'mp-doc-row');node('span',row,'mp-doc-icon','▤');const details=node('div',row,'mp-grow');node('b',details,'mp-ellipsis',d.title||'Dokument');node('div',details,'mp-muted',d.unlimited?'Bez expirace':(d.issuedAt!==undefined?d.expiry:(d.issued_at!==undefined?d.expiry:(d.due||d.expiry)))?'Platnost do: '+dateText(d.issuedAt!==undefined?d.expiry:(d.issued_at!==undefined?d.expiry:(d.due||d.expiry))):'Platnost neuvedena');const [label,cls]=docStatus(d);node('span',row,'mp-status '+cls,label)}};
(async()=>{
try{const cloud=window.MyPilotCloud;if(cloud?.user&&cloud.client){const {data,error}=await cloud.client.from('mypilot_documents').select('title,issued_at,expiry,unlimited,updated_at').eq('kind','licences').order('updated_at',{ascending:false}).limit(12);if(error)throw error;display(data||[]);return}
const req=indexedDB.open('mypilot-vault',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('documents'))req.result.createObjectStore('documents',{keyPath:'id'})};req.onerror=()=>display([]);req.onsuccess=()=>{const tx=req.result.transaction('documents','readonly'),get=tx.objectStore('documents').getAll();get.onsuccess=()=>display((get.result||[]).filter(d=>d.kind==='licences'));get.onerror=()=>display([])}}
catch(e){if(box.isConnected){body.replaceChildren();node('p',body,'mp-muted','Dokumenty teď nelze načíst.')}}})();
}
function render(container,context){
container.replaceChildren();const rows=Array.isArray(context?.flights)?context.flights:[],go=context?.navigate||(()=>{}),total=rows.reduce((a,f)=>a+num(f.total),0),ga=rows.filter(f=>f.category==='GA'),ull=rows.filter(f=>f.category==='ULL'),sum=(rs,k)=>rs.reduce((a,f)=>a+num(f[k]),0);
const totalGA=sum(ga,'total'),totalULL=sum(ull,'total'),land=rows.reduce((a,f)=>a+landing(f,'total'),0),day=rows.reduce((a,f)=>a+landing(f,'day'),0),night=rows.reduce((a,f)=>a+landing(f,'night'),0);
const dashboard=node('div',container,'mp-dashboard');
const hero=node('div',dashboard,'mp-hero'),copy=node('div',hero,'mp-hero-copy');node('h2',copy,'','Vítejte v MyPilot');node('p',copy,'','Můj osobní letecký asistent');node('div',copy,'mp-hero-line');
const metrics=node('div',dashboard,'mp-kpi-grid');
for(const [label,value,glyph] of [['Celkový nálet',time(total)+' h','✈'],['GA',time(totalGA)+' h','✈'],['ULL',time(totalULL)+' h','✈'],['PIC',time(sum(rows,'pic'))+' h','◉'],['DUAL',time(sum(rows,'dual'))+' h','◉'],['Přistání celkem',land,'▤'],['Přistání den',day,'☀'],['Přistání noc',night,'☾']]){
 const c=card(metrics,'mp-kpi'),l=node('span',c,'mp-kpi-label');node('span',l,'mp-glyph',glyph);node('span',l,'',label);node('strong',c,'',value)}
const analytics=node('div',dashboard,'mp-analytics');
const left=card(analytics,'mp-chart-card');heading(left,'Podíl náletu (GA vs ULL)');
const donutContent=node('div',left,'mp-donut-content'),d=node('div',donutContent,'mp-donut'),share=total?(totalGA/total*100):0;
d.style.background='conic-gradient(#4fa9f3 0% '+share+'%,#93ddf6 '+share+'% 100%)';
const hole=node('div',d,'mp-donut-hole');node('strong',hole,'',time(total)+' h');node('span',hole,'mp-muted','celkem');
const legend=node('div',donutContent,'mp-legend');
for(const [name,value,color] of [['GA',totalGA,'#4fa9f3'],['ULL',totalULL,'#93ddf6']]){const group=node('div',legend,'mp-legend-row'),sw=node('span',group,'mp-color');sw.style.background=color;const valueArea=node('div',group,'');node('b',valueArea,'',name);node('div',valueArea,'mp-muted',time(value)+' h · '+(total?Math.round(value/total*100):0)+' %')}
const right=card(analytics,'mp-chart-card');heading(right,'Nálet podle měsíců');chart(node('div',right,'mp-graph-wrap'),rows);
const bottom=node('div',dashboard,'mp-bottom');
const hangar=card(bottom);heading(hangar,'MyHangar','MyHangar',go);const registrations=new Map();
for(const f of rows){const id=String(f.registration||'Nezadáno').trim().toUpperCase(),existing=registrations.get(id)||{type:f.type||'Typ neuveden',minutes:0,count:0};existing.minutes+=num(f.total);existing.count++;registrations.set(id,existing)}
const aircraft=[...registrations].sort((a,b)=>b[1].minutes-a[1].minutes);
if(!aircraft.length)node('p',hangar,'mp-muted','Zatím nejsou zaznamenaná žádná letadla.');
for(const [registration,data] of aircraft.slice(0,4)){const row=node('div',hangar,'mp-plane-row');node('span',row,'mp-plane-icon','✈');const details=node('div',row,'mp-grow');node('b',details,'',registration);node('div',details,'mp-muted mp-ellipsis',data.type+' · '+time(data.minutes)+' h')}
const recent=card(bottom);heading(recent,'Poslední lety','Logbook',go);
const latest=rows.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.off||'').localeCompare(String(a.off||''))).slice(0,5);
if(!latest.length)node('p',recent,'mp-muted','Zatím nemáš zaznamenané lety.');
else{const wrap=node('div',recent,'mp-table-wrap'),table=node('table',wrap,'mp-flights'),head=node('thead',table),tr=node('tr',head);
for(const label of ['Datum','Letadlo','Trasa','Čas','Režim'])node('th',tr,'',label);
const tbody=node('tbody',table);
for(const f of latest){const line=node('tr',tbody);node('td',line,'',dateText(f.date));node('td',line,'',f.registration||'—');node('td',line,'',String(f.dep||'—')+' – '+String(f.arr||'—'));node('td',line,'',time(num(f.total))+' h');const td=node('td',line);let role=num(f.pic)>0&&num(f.dual)===0?'PIC':num(f.dual)>0&&num(f.pic)===0?'DUAL':f.category||'—';node('span',td,'mp-pill '+(role==='PIC'?'pic':''),role)}}
const docs=card(bottom);heading(docs,'Doklady','Licences & Documents',go);documentPanel(docs);
}
window.renderMyPilotDashboard=render;

/* Logbook dashboard: read-only analytics over the same category-filtered records.
   The original render, forms, GPS, import/export and storage are left intact. */
function installLogbookDashboard(){
 const log=document.getElementById('logbook'), nav=document.getElementById('nav'), stats=document.getElementById('stats'), list=document.getElementById('list');
 if(!log||!nav||!stats||!list||typeof window.render!=='function')return;
 const heroWrap=node('div',null,'mp-dashboard mp-log-hero');
 log.insertBefore(heroWrap,nav);
 const hero=node('div',heroWrap,'mp-hero'),copy=node('div',hero,'mp-hero-copy');
 node('h2',copy,'','Logbook');node('p',copy,'','Můj letový zápisník · historie, nálet a pilotní statistiky');node('div',copy,'mp-hero-line');
 const action=node('button',copy,'mp-log-add','+ Přidat let');action.type='button';action.onclick=()=>{document.getElementById('add').click();document.getElementById('form').scrollIntoView({block:'start'});};
 const analytics=node('div',null,'mp-dashboard mp-log-analytics');
 log.insertBefore(analytics,list);
 const style=node('style',document.head);
 style.textContent=
 'main:has(#logbook:not([hidden])){max-width:1536px;box-sizing:border-box;padding:22px 26px 56px}'+
 '#logbook .mp-log-hero{margin:0 0 16px}#logbook .mp-log-hero .mp-hero{min-height:145px}'+
 '#logbook .mp-log-add{margin-top:16px;background:#1a456b;border-color:#6298c4;font-size:14px}'+
 '#logbook #nav{gap:8px;margin:12px 0}#logbook #nav button{border-radius:11px;background:#14283f;border:1px solid #344d67;color:#c7d7e9}#logbook #nav button.active{background:#173957;border-color:#69b7ff;color:#fff}'+
 '#logbook #heading{font-size:20px;letter-spacing:-.3px;margin:16px 0 10px}'+
 '#logbook #stats{grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:16px}'+
 '#logbook #stats .panel{min-width:0;margin:0;padding:16px 14px;min-height:76px;display:grid;align-content:center;gap:6px;background:linear-gradient(150deg,#14283f,#102035 85%);border:1px solid var(--mp-line);color:#c4d6e8;font-size:13px;box-shadow:0 10px 24px rgba(0,0,0,.1)}'+
 '#logbook #stats .panel:first-child{background:linear-gradient(120deg,#1b598a,#18385b);border-color:#3376b3}#logbook #stats .panel strong{font-size:clamp(23px,2.4vw,36px);color:#eef5ff;font-variant-numeric:tabular-nums;letter-spacing:-.6px}'+
 '#logbook .mp-log-analytics{margin:20px 0}#logbook .mp-log-analytics .mp-log-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}'+
 '#logbook .mp-log-trend{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px}'+
 '#logbook .mp-log-scroll{overflow-x:auto;padding-bottom:5px}#logbook .mp-log-months{display:grid;grid-template-columns:repeat(12,minmax(32px,1fr));min-width:430px;gap:5px}'+
 '#logbook .mp-log-month{display:grid;grid-template-rows:22px 118px 28px;align-items:end;justify-items:center;gap:4px;min-width:0}'+
 '#logbook .mp-log-month-value{font-size:10px;font-variant-numeric:tabular-nums;white-space:nowrap;color:#c4d6e8}'+
 '#logbook .mp-log-column{width:75%;max-width:32px;height:118px;display:flex;align-items:flex-end;border-bottom:1px solid #47617a;background:repeating-linear-gradient(to top,transparent 0,transparent 28px,rgba(151,192,233,.09) 29px,transparent 30px)}'+
 '#logbook .mp-log-fill{width:100%;border-radius:5px 5px 0 0;background:linear-gradient(0deg,#367db7,#82d7ff)}#logbook .mp-log-fill.land{background:linear-gradient(0deg,#297b78,#80dfcf)}'+
 '#logbook .mp-log-month-label{font-size:10px;text-align:center;align-self:start;color:#a8bdd1}'+
 '#logbook .mp-log-bars{display:grid;gap:14px}#logbook .mp-log-bar-label{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:13px}#logbook .mp-log-bar-track{height:8px;border-radius:20px;background:#263d54;overflow:hidden;margin-top:6px}#logbook .mp-log-bar-fill{height:100%;border-radius:20px}'+
 '#logbook .mp-log-note{margin-top:12px;line-height:1.55}#logbook #form{scroll-margin-top:85px}'+
 '#logbook #list article{border:1px solid var(--mp-line);background:linear-gradient(150deg,#14283f,#102035 85%)}'+
 '@media(max-width:900px){main:has(#logbook:not([hidden])){padding:15px}#logbook #stats{grid-template-columns:repeat(3,minmax(0,1fr))}#logbook .mp-log-trend{grid-template-columns:1fr}}'+
 '@media(max-width:640px){main:has(#logbook:not([hidden])){padding:10px 12px 36px}#logbook #stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}#logbook #stats .panel:first-child{grid-column:1/-1}#logbook .mp-log-analytics .mp-log-grid{grid-template-columns:1fr}#logbook .mp-log-hero .mp-hero{min-height:130px}#logbook #nav button{font-size:13px;padding:8px}}';
 const sum=(rows,k)=>rows.reduce((a,f)=>a+num(f[k]),0);
 function metric(label,value){const d=node('div',stats,'panel');node('span',d,'',label);node('strong',d,'',value)}
 function panel(parent,title,subtitle){const c=card(parent);heading(c,title);if(subtitle)node('p',c,'mp-muted',subtitle);return c}
 function bars(parent,items,denominator,unit){
  if(!items.length||!denominator){node('p',parent,'mp-muted','Zatím nejsou k dispozici žádná data.');return}
  const area=node('div',parent,'mp-log-bars');
  for(const [label,value,color] of items){
   const row=node('div',area),caption=node('div',row,'mp-log-bar-label');node('span',caption,'',label);
   node('b',caption,'',unit(value)+' · '+Math.round(value/denominator*100)+' %');
   const track=node('div',row,'mp-log-bar-track'),fill=node('div',track,'mp-log-bar-fill');fill.style.width=Math.max(0,Math.min(100,value/denominator*100))+'%';fill.style.background=color;
  }
 }
 function trend(parent,months,kind){
  const max=Math.max(1,...months.map(m=>m[kind])),wrap=node('div',parent,'mp-log-scroll'),grid=node('div',wrap,'mp-log-months');
  const label=kind==='minutes'?'Nálet':'Přistání';
  const display=v=>kind==='minutes'?time(v):String(v);
  for(const m of months){
   const v=m[kind],col=node('div',grid,'mp-log-month');col.title=label+' '+m.key+': '+display(v)+(kind==='minutes'?' h':'');
   node('span',col,'mp-log-month-value',display(v));const track=node('div',col,'mp-log-column'),fill=node('div',track,'mp-log-fill'+(kind==='landings'?' land':''));
   fill.style.height=(v?Math.max(1,v/max*100):0)+'%';node('span',col,'mp-log-month-label',m.label);
  }
  node('p',parent,'mp-muted mp-log-note',kind==='minutes'?'Hodiny : minuty (HH:MM).':'Počet evidovaných přistání.');
 }
 function refresh(){
  const rows=flights.filter(f=>view==='all'||f.category===view),total=sum(rows,'total'),pic=sum(rows,'pic'),dual=sum(rows,'dual');
  metric('Počet letů',rows.length);metric('Night',time(sum(rows,'night')));metric('IFR',time(sum(rows,'ifr')));
  analytics.replaceChildren();
  const scope=view==='GA'?'GA':view==='ULL'?'ULL':'GA + ULL';
  const intro=node('div',analytics,'mp-section-title');node('h3',intro,'','Letové statistiky');node('span',intro,'mp-muted',scope);
  const recent=new Date(),months=[],byMonth=new Map(),labels=['Led','Úno','Bře','Dub','Kvě','Čvn','Čvc','Srp','Zář','Říj','Lis','Pro'];
  for(let i=11;i>=0;i--){const d=new Date(recent.getFullYear(),recent.getMonth()-i,1),key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),m={key,label:labels[d.getMonth()]+' '+String(d.getFullYear()).slice(-2),minutes:0,landings:0};months.push(m);byMonth.set(key,m)}
  for(const f of rows){const m=byMonth.get(String(f.date||'').slice(0,7));if(m){m.minutes+=num(f.total);m.landings+=num(landing(f,'total'))}}
  const trends=node('div',analytics,'mp-log-trend');
  const period='Posledních 12 kalendářních měsíců · včetně aktuálního';
  trend(panel(trends,'Měsíční nálet',period),months,'minutes');
  trend(panel(trends,'Přistání podle měsíců',period),months,'landings');
  const grid=node('div',analytics,'mp-log-grid'),role=panel(grid,'Rozdělení letového času','Za celou evidovanou historii vybrané kategorie');
  const roleTotal=pic+dual,other=Math.max(0,total-roleTotal);
  if(roleTotal>total){bars(role,[['PIC',pic,'#69b7ff'],['DUAL',dual,'#65d6a5']],roleTotal,v=>time(v)+' h');node('p',role,'mp-muted mp-log-note','PIC + DUAL převyšuje celkový nálet; podíly jsou počítány ze součtu těchto rolí. Zkontroluj záznamy.')}
  else bars(role,[['PIC',pic,'#69b7ff'],['DUAL',dual,'#65d6a5'],['Ostatní / nerozlišeno',other,'#72849b']],total,v=>time(v)+' h');
  const groups=new Map();
  for(const f of rows){const reg=String(f.registration||'Neuvedeno').trim().toUpperCase()||'Neuvedeno';groups.set(reg,(groups.get(reg)||0)+num(f.total))}
  const aircraft=panel(grid,'Nálet podle letadel','Pět nejvíce létaných registrací · podíl z celkového náletu');
  const top=[...groups].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>[k,v,'#69b7ff']);
  bars(aircraft,top,total,v=>time(v)+' h');
  if(view==='all'){
   const cat=panel(grid,'GA vs ULL','Nálet podle kategorie · za celou historii');
   const ga=sum(rows.filter(f=>f.category==='GA'),'total'),ull=sum(rows.filter(f=>f.category==='ULL'),'total');
   const values=[['General Aviation',ga,'#4fa9f3'],['Ultralight',ull,'#93ddf6']];if(total>ga+ull)values.push(['Ostatní',total-ga-ull,'#72849b']);
   bars(cat,values,total,v=>time(v)+' h');
   node('p',cat,'mp-muted mp-log-note','Souhrn GA a ULL není automaticky uznatelným náletem podle Part-FCL.');
  }
  const last=rows.filter(f=>/^\d{4}-\d{2}-\d{2}$/.test(String(f.date||''))).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.off||'').localeCompare(String(a.off||'')))[0];
  const activity=panel(grid,'Letová aktivita','Za posledních 90 dní a poslední zaznamenaný let');
  const today=new Date();today.setHours(0,0,0,0);const cutoff=new Date(today);cutoff.setDate(cutoff.getDate()-89);
  const recentRows=rows.filter(f=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(f.date||'')))return false;const d=new Date(f.date+'T00:00:00');return d>=cutoff&&d<=today});
  node('strong',activity,'',time(sum(recentRows,'total'))+' h');node('p',activity,'mp-muted',recentRows.length+' letů · '+recentRows.reduce((a,f)=>a+num(landing(f,'total')),0)+' přistání');
  node('p',activity,'',last?'Poslední let: '+dateText(last.date)+' · '+(last.registration||'—'):'Zatím žádný let');
  node('p',activity,'mp-muted mp-log-note','Pouze evidenční přehled; nenahrazuje ověření rozlétanosti nebo kvalifikace.');
 }
 const original=window.render;
 window.render=function(){original();refresh()};
 // The initial base render has already occurred before dashboard.js loads.
 refresh();
}
installLogbookDashboard();

})();