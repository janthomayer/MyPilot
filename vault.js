window.documentVault=function(root,kind,scope,options={}){
const e=(tag,t,p)=>{const x=document.createElement(tag);x.textContent=t||'';if(p)p.append(x);return x};
const dash=kind==='licences'?e('section','',root):null;
const box=e('article','',root);e('h3',kind==='study'?(window.MyPilotStudyIsPplChapter?.(scope)?'Podklady učebnice':window.MyPilotStudyIsTextbook?.(scope)?'Podklady učebnic':'Studijní materiály'):'Průkazy a jejich platnost',box);e('small','Soukromé lokální úložiště tohoto prohlížeče, bez synchronizace a notifikací.',box);
const req=indexedDB.open('mypilot-vault',1);req.onupgradeneeded=()=>req.result.createObjectStore('documents',{keyPath:'id'});req.onerror=()=>e('p','Úložiště není dostupné.',box);req.onsuccess=()=>{const db=req.result;const form=e('form','',box),list=e('section','',box);const field=(label,type)=>{const l=e('label',label,form),i=e('input','',l);i.type=type;return i};const title=field('Název','text');title.required=true;const category=field(kind==='study'?'Kategorie (ULL / PPL / předmět)':'Druh dokladu','text');if(kind==='study'&&scope)category.value=window.MyPilotStudyPrefix?.(scope)||'';const issued=kind==='licences'?field('Vystavení průkazu','date'):null;const expiry=kind==='licences'?field('Platnost do','date'):null;const unlimited=kind==='licences'?field('Bez expirace','checkbox'):null;const file=field('Přílohy','file');file.multiple=true;file.accept='.pdf,image/*,.txt,.docx';const submit=e('button','Uložit',form);let editing=null;
function status(d){if(!d)return 'Nezadáno';const today=new Date();const n=Math.round((Date.parse(d+'T00:00:00Z')-Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()))/86400000);return n<0?'🔴 Po termínu '+(-n)+' dní':(n<=30?'🟠 ':n<=60?'🟡 ':'🟢 ')+n+' dní'}
function refresh(){const q=db.transaction('documents').objectStore('documents').getAll();q.onsuccess=()=>{list.replaceChildren();if(dash)window.MyPilotLicenceDashboard?.(dash,q.result.filter(x=>x.kind===kind),true,form,list);const rows=q.result.filter(x=>x.kind===kind&&(kind!=='study'||(!window.MyPilotIsTextbookContentRecord?.(x)&&(!scope||window.MyPilotStudyMatchesScope?.(x.category,scope))))).sort((a,b)=>((a.issuedAt!==undefined?a.expiry:(a.due||a.expiry))||'9999').localeCompare((b.issuedAt!==undefined?b.expiry:(b.due||b.expiry))||'9999'));
if(kind==='study')options.onRows?.(rows);
for(const d of rows){const a=e('article','',list);e('h3',d.title,a);e('p',d.category,a);if(kind==='licences'){const issuedDate=d.issuedAt!==undefined?d.issuedAt:(d.expiry||'');const validDate=d.issuedAt!==undefined?d.expiry:(d.due||d.expiry);e('p','Vystavení průkazu: '+(issuedDate||'Nezadáno'),a);e('p','Platnost do: '+(d.unlimited?'Bez omezení':(validDate||'Nezadáno')+' '+status(validDate)),a)}for(const f of d.files){const b=e('button',f.name,a);b.onclick=()=>{const url=URL.createObjectURL(f);const link=e('a','');link.href=url;link.download=f.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}const edit=e('button','Upravit',a);edit.onclick=()=>{editing=d;title.value=d.title;category.value=d.category;if(expiry){issued.value=d.issuedAt!==undefined?d.issuedAt:(d.expiry||'');expiry.value=d.issuedAt!==undefined?(d.expiry||''):(d.due||d.expiry||'');unlimited.checked=d.unlimited}form.scrollIntoView()};const del=e('button','Smazat',a);del.onclick=()=>{if(confirm('Smazat dokument?')){const t=db.transaction('documents','readwrite');t.objectStore('documents').delete(d.id);t.oncomplete=()=>{if(kind==='study')window.MyPilotStudyData.invalidate();refresh()}}}}}}
form.onsubmit=ev=>{ev.preventDefault();if(kind==='study'&&scope&&!window.MyPilotStudyMatchesScope?.(category.value,scope)){alert('Kategorie musí patřit do zvolené studijní oblasti.');return}const files=[...(editing?.files||[]),...file.files];if(files.some(f=>f.size>25*1024*1024)){alert('Maximálně 25 MB na přílohu');return}const t=db.transaction('documents','readwrite');t.objectStore('documents').put({id:editing?.id||crypto.randomUUID(),kind,title:title.value,category:category.value,issuedAt:issued?.value||'',expiry:unlimited?.checked?'':expiry?.value,unlimited:unlimited?.checked,files});t.oncomplete=()=>{if(kind==='study')window.MyPilotStudyData.invalidate();editing=null;form.reset();if(kind==='study'&&scope)category.value=window.MyPilotStudyPrefix(scope);refresh()};t.onerror=()=>alert('Uložení selhalo')};refresh()};
};
function licenceStatus(d,local,today=new Date()){
  if(d.unlimited)return {key:'unlimited',days:null,date:null};
  const date=local&&d.issuedAt===undefined?(d.due||d.expiry):d.expiry;
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return {key:'unknown',days:null,date:null};
  const time=Date.parse(date+'T00:00:00Z');
  if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date)return {key:'unknown',days:null,date:null};
  const days=(time-Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()))/86400000;
  return {key:days<0?'expired':days<=60?'soon':'valid',days,date};
}
window.MyPilotLicenceDashboard=function renderLicenceDashboard(host,records,local=false,form,list,doc=document){
  const node=(tag,cls,parent,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;if(parent)parent.append(n);return n};
  const groups=[['valid','Platné nad 60 dní','#49bfa9','good'],['unlimited','Bez omezení','#65a9f5','good'],['soon','Končí do 60 dní','#f4bd65','warn'],['expired','Po platnosti','#f17e8e','bad'],['unknown','Platnost nezadána','#8396af','']];
  const rows=records.map(d=>({...licenceStatus(d,local),d}));
  const counts=Object.fromEntries(groups.map(([key])=>[key,rows.filter(r=>r.key===key).length]));
  const dated=rows.filter(r=>r.date!==null).sort((a,b)=>a.days-b.days);
  const next=dated.find(r=>r.days>=0);
  const dateFormat=s=>s.split('-').reverse().join('.');
  const left=n=>n===0?'Dnes':n<0?'Před '+(-n)+' dny':n===1?'Zítra':'Za '+n+' dní';
  const jump=target=>target?.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  host.replaceChildren();host.className='mp-lic-dashboard mp-dashboard';
  host.setAttribute('aria-label','Přehled licencí a dokumentů');
  const hero=node('div','mp-hero mp-lic-hero',host),copy=node('div','mp-hero-copy',hero);
  node('div','mp-lic-eyebrow',copy,'MYPILOT  /  PILOT RECORDS');
  node('h2','',copy,'Licence a dokumenty');
  node('p','',copy,'Pilotní a radiotelefonní průkazy, zdravotní osvědčení, pojištění a jejich platnost.');
  node('small','mp-lic-source',copy,local?'Lokální archiv tohoto zařízení':'Soukromý cloudový archiv');
  const actions=node('div','mp-lic-actions',copy);
  const action=(txt,target)=>{const b=node('button','',actions,txt);b.type='button';b.onclick=()=>jump(target)};
  action('Přejít k dokumentům ↓',list);action('Přejít k formuláři ↓',form);
  const kpis=node('div','mp-lic-kpis',host);
  const kpi=(title,num,sub,cls)=>{const c=node('div','mp-card mp-lic-kpi '+cls,kpis);node('span','mp-muted',c,title);node('strong','',c,String(num));node('small','',c,sub)};
  kpi('Celkem dokumentů',records.length,'V evidenci','total');
  kpi('Platné / bez omezení',counts.valid+counts.unlimited+counts.soon,'Včetně končících dokladů','good');
  kpi('Končí do 60 dní',counts.soon,'Včetně dnešního dne','warn');
  kpi('Po platnosti',counts.expired,'Vyžadují kontrolu','bad');
  const grid=node('div','mp-lic-grid',host);
  const chart=node('div','mp-card',grid);node('h3','',chart,'Stav dokumentů');node('p','mp-muted',chart,'Podle zadaných dat platnosti');
  const dc=node('div','mp-lic-donut-content',chart),donut=node('div','mp-donut mp-lic-donut',dc);
  let angle=0;const segments=[];
  for(const [key,,color] of groups){if(counts[key]&&records.length){const end=angle+counts[key]/records.length*360;segments.push(color+' '+angle+'deg '+end+'deg');angle=end}}
  donut.style.background=segments.length?'conic-gradient('+segments.join(',')+')':'#31435a';
  donut.setAttribute('aria-hidden','true');
  const hole=node('div','mp-donut-hole',donut);node('strong','',hole,String(records.length));node('small','',hole,'dokladů');
  const legend=node('div','mp-lic-legend',dc);
  for(const [key,label,color] of groups){const r=node('div','mp-lic-legend-row',legend);node('span','mp-color',r).style.background=color;node('span','',r,label);node('b','',r,String(counts[key]))}
  const timeline=node('div','mp-card',grid);node('h3','',timeline,'Platnost a nejbližší termíny');
  const summary=node('div','mp-lic-next',timeline);
  node('small','',summary,'Nejbližší budoucí termín');
  node('strong','',summary,next?dateFormat(next.date)+' · '+left(next.days):'Žádný zadaný budoucí termín');
  if(next)node('span','mp-muted',summary,next.d.title||next.d.category||'Dokument');
  const schedule=node('div','mp-lic-timeline',timeline);
  if(!dated.length)node('p','mp-muted',schedule,'Dokumenty s datem platnosti se zobrazí zde.');
  for(const r of dated){const line=node('div','mp-lic-row',schedule),info=node('div','mp-grow',line);node('b','',info,r.d.title||r.d.category||'Dokument');node('small','',info,dateFormat(r.date));const g=groups.find(g=>g[0]===r.key);node('span','mp-status '+g[3],line,left(r.days))}
  const note=node('div','mp-lic-note',host);node('small','',note,'Přehled vychází pouze z evidovaných dokladů. Nenahrazuje ověření skutečné platnosti oprávnění ani podmínek rozlétanosti.');
};
