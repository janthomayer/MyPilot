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
container.replaceChildren();const scope=context?.scope,rows=(Array.isArray(context?.flights)?context.flights:[]).filter(f=>!scope||f.category===scope),go=context?.navigate||(()=>{}),total=rows.reduce((a,f)=>a+num(f.total),0),ga=rows.filter(f=>f.category==='GA'),ull=rows.filter(f=>f.category==='ULL'),sum=(rs,k)=>rs.reduce((a,f)=>a+num(f[k]),0);
const totalGA=sum(ga,'total'),totalULL=sum(ull,'total'),land=rows.reduce((a,f)=>a+landing(f,'total'),0),day=rows.reduce((a,f)=>a+landing(f,'day'),0),night=rows.reduce((a,f)=>a+landing(f,'night'),0);
const dashboard=node('div',container,'mp-dashboard');
const hero=node('div',dashboard,'mp-hero'),copy=node('div',hero,'mp-hero-copy');node('h2',copy,'',scope==='ULL'?'ULL(A) · Pilot Dashboard':scope==='GA'?'PPL(A) / GA · Pilot Dashboard':'Vítejte v MyPilot');node('p',copy,'','Můj osobní letecký asistent');node('div',copy,'mp-hero-line');
const metrics=node('div',dashboard,'mp-kpi-grid');
const indicators=[['Celkový nálet',time(total)+' h','✈'],...(scope?[['Počet letů',rows.length,'▤'],['Průměr na let',time(rows.length?Math.round(total/rows.length):0)+' h','◷']]:[['GA',time(totalGA)+' h','✈'],['ULL',time(totalULL)+' h','✈']]),['PIC',time(sum(rows,'pic'))+' h','◉'],['DUAL',time(sum(rows,'dual'))+' h','◉'],['Přistání celkem',land,'▤'],['Přistání den',day,'☀'],['Přistání noc',night,'☾']];for(const [label,value,glyph] of indicators){
 const c=card(metrics,'mp-kpi'),l=node('span',c,'mp-kpi-label');node('span',l,'mp-glyph',glyph);node('span',l,'',label);node('strong',c,'',value)}
const analytics=node('div',dashboard,'mp-analytics');
const left=card(analytics,'mp-chart-card');heading(left,scope?'Rozdělení náletu · PIC / DUAL':'Podíl náletu (GA vs ULL)');
const pic=sum(rows,'pic'),dual=sum(rows,'dual'),other=Math.max(0,total-pic-dual);
const segments=scope?[['PIC',pic,'#4fa9f3'],['DUAL',dual,'#93ddf6'],['Ostatní / neurčeno',other,'#526780']]:[['GA',totalGA,'#4fa9f3'],['ULL',totalULL,'#93ddf6']];
const denominator=segments.reduce((n,x)=>n+x[1],0),donutContent=node('div',left,'mp-donut-content'),d=node('div',donutContent,'mp-donut');
let cursor=0;const stops=segments.filter(x=>x[1]>0).map(([name,value,color])=>{const start=cursor;cursor+=100*value/denominator;return color+' '+start+'% '+cursor+'%'});
d.style.background=denominator?'conic-gradient('+stops.join(',')+')':'#304157';d.setAttribute('role','img');d.setAttribute('aria-label',segments.map(x=>x[0]+' '+time(x[1])+' h').join(', '));
const hole=node('div',d,'mp-donut-hole');node('strong',hole,'',time(total)+' h');node('span',hole,'mp-muted','celkem');
const legend=node('div',donutContent,'mp-legend');for(const [name,value,color] of segments){const group=node('div',legend,'mp-legend-row'),sw=node('span',group,'mp-color');sw.style.background=color;const valueArea=node('div',group,'');node('b',valueArea,'',name);node('div',valueArea,'mp-muted',time(value)+' h · '+(denominator?Math.round(value/denominator*100):0)+' %')}
if(scope&&pic+dual>total)node('p',left,'mp-muted','Pozor: součet PIC a DUAL překračuje celkový čas. Zkontroluj zápisy.');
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
const docs=card(bottom);heading(docs,'Doklady · společné','Licences & Documents',go);documentPanel(docs);
}
window.renderMyPilotDashboard=render;
})();