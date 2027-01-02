(()=>{
const root=document.querySelector('#module'),log=document.querySelector('#logbook'),nav=document.querySelector('#sections');
const make=(tag,t,parent)=>{const e=document.createElement(tag);e.textContent=t||'';if(parent)parent.append(e);return e};
function card(t,s){const e=make('article','',root);make('h3',t,e);make('p',s,e);return e}

let activePage='Home',studyScope=null;
const trackInfo=[['ULL','ULL(A) · Q&A','Ultralight Aviation','ULL(A) / '],['GA','PPL(A) / GA · Q&A','General Aviation','PPL(A) / GA / '],['COM','Letecká komunikace · Q&A','Radiotelefonie · OFL · VFL · ICAO','Letecká komunikace / ']];
const textbookInfo=[
  ['TEXTBOOK_ULL','Učebnice ULL','Teoretická výuka ULL(A)','Učebnice ULL / '],
  ['TEXTBOOK_PPL','Učebnice PPL(A)','Teoretická výuka PPL(A)','Učebnice PPL(A) / ']
];
const pplTextbookSubjects=[
  ['ALW','Letecký zákon a postupy ATC'],
  ['HPL','Lidská výkonnost'],
  ['MET','Meteorologie'],
  ['COM','Komunikace'],
  ['POF','Základy letu'],
  ['OPR','Provozní postupy'],
  ['PFP','Provedení a plánování letu'],
  ['AGK','Všeobecné znalosti o letadle'],
  ['NAV','Letecká navigace']
].map(([code,title])=>({id:'TEXTBOOK_PPL:'+code,title,parentId:'TEXTBOOK_PPL'}));
const ullTextbookSubjects=[
  {id:'TEXTBOOK_ULL:AERO',title:'Aerodynamika a mechanika letu',parentId:'TEXTBOOK_ULL'},
  {id:'TEXTBOOK_ULL:STRUCTURE',title:'Stavba a konstrukce ULL',parentId:'TEXTBOOK_ULL'},
  {id:'TEXTBOOK_ULL:RULES',title:'Letecké předpisy a postupy',parentId:'TEXTBOOK_ULL'},
  {id:'TEXTBOOK_ULL:NAV',title:'Letecká navigace',parentId:'TEXTBOOK_ULL'},
  {id:'TEXTBOOK_ULL:MET',title:'Letecká meteorologie',parentId:'TEXTBOOK_ULL'},
  {id:'TEXTBOOK_ULL:MVP',title:'Motory, vrtule a přístroje',parentId:'TEXTBOOK_ULL'},
  {id:'TEXTBOOK_ULL:COM',title:'Spojovací předpisy',parentId:'TEXTBOOK_ULL'}
];
const bookLinks=new Map([['study-ull-aero','TEXTBOOK_ULL:AERO'],['study-ppl-pof','TEXTBOOK_PPL:POF'],['study-ppl-opr','TEXTBOOK_PPL:OPR'],['study-ppl-pfp','TEXTBOOK_PPL:PFP'],['study-ppl-agk','TEXTBOOK_PPL:AGK'],['study-ppl-alw','TEXTBOOK_PPL:ALW'],['study-ppl-hpl','TEXTBOOK_PPL:HPL'],['study-ppl-com','TEXTBOOK_PPL:COM'],['study-ppl-met','TEXTBOOK_PPL:MET'],['study-ppl-nav','TEXTBOOK_PPL:NAV']]);
bookLinks.set('study-ull-stavba','TEXTBOOK_ULL:STRUCTURE');
bookLinks.set('study-ull-predpisy','TEXTBOOK_ULL:RULES');
bookLinks.set('study-ull-navigace','TEXTBOOK_ULL:NAV');
bookLinks.set('study-ull-meteo','TEXTBOOK_ULL:MET');
bookLinks.set('study-ull-motory','TEXTBOOK_ULL:MVP');
bookLinks.set('study-ull-spojovaci-predpisy','TEXTBOOK_ULL:COM');
const isLinkedBook=scope=>[...bookLinks.values()].includes(scope);
// Only explicitly selected topics belong here, independent of the Q&A library.
const generalFlying={
  id:'GENERAL_FLYING',link:'study-general-flying',title:'Všeobecné létání',
  topics:[{
    title:'Základy řízení letadla',href:'study/controls/?v=6',sim:'#sim',summary:'study/controls/summary.html?v=6',
    count:'14 interaktivních ukázek · Simulátor',
    description:'Pohni kniplem nebo pedály a sleduj řídicí plochy na 3D modelu. Vyzkoušej si klonění, klopení, vybočení, koordinaci zatáčky i vyvážení.'
  }]
};
const studyLinks=new Map([...bookLinks,[generalFlying.link,generalFlying.id]]);
const comLinks=window.MyPilotComms?.links||[];
for(const key of comLinks)studyLinks.set(key,key);
const radioToolLink=window.MyPilotRadioCard?.toolLink;
const pplUnassigned={id:'TEXTBOOK_PPL:OTHER',title:'Nezařazené podklady',parentId:'TEXTBOOK_PPL'};
const ullUnassigned={...pplUnassigned,id:'TEXTBOOK_ULL:OTHER',parentId:'TEXTBOOK_ULL'};
const bookSubjects=[...pplTextbookSubjects,...ullTextbookSubjects];
const subjectByScope=scope=>bookSubjects.find(x=>x.id===scope);
const archives=[pplUnassigned,ullUnassigned];
const archiveByScope=scope=>archives.find(x=>x.id===scope);
// Keep the existing hook used by the document vault for subject-level views.
window.MyPilotStudyIsPplChapter=scope=>!!subjectByScope(scope);
window.MyPilotIsTextbookContentRecord=record=>Array.isArray(record?.files)&&record.files.some(f=>f?.type==='textbook_content');
window.MyPilotStudyIsTextbook=scope=>textbookInfo.some(x=>x[0]===scope)||!!subjectByScope(scope)||!!archiveByScope(scope);
window.MyPilotStudyPrefix=scope=>{
  const subject=subjectByScope(scope);
  if(subject)return window.MyPilotStudyPrefix(subject.parentId)+subject.title+' / ';
  const archive=archiveByScope(scope);
  if(archive)return window.MyPilotStudyPrefix(archive.parentId);
  return [...trackInfo,...textbookInfo].find(x=>x[0]===scope)?.[3]||'';
};
window.MyPilotStudyTrack=category=>{const c=String(category||'').trim();if(/^Učebnice ULL(?:\(A\))?(?:\s*\/|\s*$)/i.test(c))return 'TEXTBOOK_ULL';if(/^Učebnice PPL(?:\(A\))?(?:\s*\/|\s*$)/i.test(c))return 'TEXTBOOK_PPL';if(/^ULL(?:\(A\))?(?:\s*\/|\s*$)/i.test(c))return 'ULL';if(/^(?:PPL(?:\(A\))?|GA)(?:\s*\/|\s*$)/i.test(c))return 'GA';if(/^Letecká komunikace(?:\s*\/|\s*$)/i.test(c))return 'COM';return 'OTHER'};
function textbookSubjectOf(category){
  const track=window.MyPilotStudyTrack(category);
  const archive=archives.find(x=>x.parentId===track);
  if(!archive)return null;
  const name=String(category||'').split('/')[1]?.trim().toLocaleLowerCase('cs');
  if(track==='TEXTBOOK_PPL'&&name==='letová výkonnost a plánování letů')return 'TEXTBOOK_PPL:PFP';
  if(track==='TEXTBOOK_PPL'&&name==='obecné znalosti letadla')return 'TEXTBOOK_PPL:AGK';
  return bookSubjects.find(x=>x.parentId===track&&x.title.toLocaleLowerCase('cs')===name)?.id||archive.id;
}
window.MyPilotStudyMatchesScope=(category,scope)=>{
  if(!scope)return true;
  if(subjectByScope(scope)||!!archiveByScope(scope))return textbookSubjectOf(category)===scope;
  return window.MyPilotStudyTrack(category)===scope;
};
const shell=document.querySelector('main');
const style=make('style','',document.head);style.textContent="\nmain.mp-shell{max-width:1536px;box-sizing:border-box;padding:22px 26px 56px}\n.mp-shell #sections[hidden],.mp-shell #nav[hidden],.mp-shell #module[hidden],.mp-shell #logbook[hidden],.mp-shell .mp-mode-switch[hidden]{display:none!important}.mp-shell .mp-mode-switch{margin-left:auto;background:#173957;border-color:#3375a7;border-radius:12px;padding:10px 14px;font-size:13px;color:#d9ebff;white-space:normal}.mp-shell .mp-mode-choice{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.mp-shell .mp-study-choice{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.mp-shell .mp-choice{width:100%;text-align:left;background:linear-gradient(145deg,#193651,#122439);color:#eaf3ff;border:1px solid rgba(151,192,233,.22);border-radius:18px;padding:23px;display:grid;gap:12px;min-width:0}.mp-shell .mp-choice:hover{border-color:#69b7ff}.mp-shell .mp-choice[aria-pressed=true]{border-color:#69b7ff;background:#1a3b5b}.mp-shell .mp-choice h3{margin:0;font-size:23px;letter-spacing:-.4px}.mp-shell .mp-choice p{margin:0;color:#a8bdd1;font-size:13px;line-height:1.55}.mp-shell .mp-choice-icon{display:grid;place-items:center;width:52px;height:52px;border-radius:13px;background:#244c70;color:#99def5;font-size:25px}.mp-shell .mp-choice-count{font-size:27px;font-weight:700;letter-spacing:-.5px}.mp-shell .mp-choice-bottom{font-size:13px;color:#99def5;font-weight:600}.mp-shell .mp-study-bars{display:grid;gap:13px}.mp-shell .mp-study-bar{display:grid;gap:5px}.mp-shell .mp-study-bar-label{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;font-size:13px;color:#d7e6f4}.mp-shell .mp-study-bar-track{height:8px;background:#263b53;border-radius:8px;overflow:hidden}.mp-shell .mp-study-bar-fill{height:100%;background:linear-gradient(90deg,#4fa9f3,#93ddf6);border-radius:8px}.mp-shell .mp-study-header{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.mp-shell .mp-study-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.mp-shell .mp-study-metrics .mp-kpi{padding:16px;min-width:0}.mp-shell .mp-study-metrics strong{font-size:30px}.mp-shell .mp-study-library{min-width:0}.mp-shell .mp-study-chapter summary{cursor:pointer;color:#b9dcff;font-weight:650;line-height:1.5}.mp-shell .mp-study-chapter input{width:100%;margin:12px 0}.mp-shell .mp-study-chapter article p{white-space:pre-wrap;line-height:1.65}.mp-shell .mp-study-library>article{background:transparent;padding:0}.mp-shell .mp-study-library>article>form{margin-top:16px}.mp-shell .mp-study-archive{display:grid;gap:12px}.mp-shell .mp-study-archive>article{margin:0}.mp-shell .mp-study-archive summary{cursor:pointer;color:#99def5}.mp-shell .mp-study-library>article>h3{margin:0}.mp-shell button:focus-visible{outline:2px solid #99def5;outline-offset:3px}.mp-shell .mp-study-caption{font-size:12px;color:#a8bdd1;line-height:1.5}\n@media(max-width:900px){main.mp-shell{padding:15px}.mp-shell .mp-study-choice{grid-template-columns:1fr}.mp-shell .mp-study-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}\n@media(max-width:640px){main.mp-shell{padding:10px 12px 36px}.mp-shell .mp-mode-choice{grid-template-columns:1fr}.mp-shell .mp-choice{padding:17px;border-radius:14px;gap:8px}.mp-shell .mp-choice h3{font-size:20px}.mp-shell .mp-mode-switch{font-size:12px;padding:9px;max-width:125px}.mp-shell .mp-study-metrics{gap:8px}.mp-shell .mp-study-metrics strong{font-size:24px}.mp-shell .mp-study-metrics .mp-kpi{padding:12px}.mp-shell .mp-study-header h2{font-size:22px}}\n"+"\n.mp-shell .mp-study-analytics{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;align-items:start}\n.mp-shell .mp-study-analytics h3{margin:0 0 16px}\n.mp-shell .mp-study-donut{min-width:120px;min-height:120px;width:144px;height:144px}\n.mp-shell .mp-study-jump{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}\n.mp-shell .mp-study-jump button{background:#23527e;border-color:#5094c8;border-radius:11px;font-weight:600}\n.mp-shell .mp-study-donut-area{display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:center;padding:8px 0}\n.mp-shell .mp-study-donut-area .mp-legend{gap:12px;flex:1;min-width:130px}\n.mp-shell .mp-study-donut-area .mp-donut-hole strong{font-size:20px}\n@media(max-width:850px){.mp-shell .mp-study-analytics{grid-template-columns:1fr}}\n";
function block(parent,cls=''){const e=make('section','',parent);e.className='mp-card '+cls;return e}
function hero(parent,title,subtitle){const h=make('section','',parent);h.className='mp-hero';const c=make('div','',h);c.className='mp-hero-copy';make('h2',title,c);make('p',subtitle,c);const line=make('div','',c);line.className='mp-hero-line';return h}
const studyData=window.MyPilotStudyData;
const studyCards=d=>(d.files||[]).filter(f=>f.type==='study_cards'&&Array.isArray(f.cards)).flatMap(f=>f.cards);
function measure(rows){
  let cards=0,keys=0;
  for(const row of rows){
    if(row.card_count!=null){
      cards+=Number(row.card_count);keys+=Number(row.key_count);
    }else{
      const items=studyCards(row);
      cards+=items.length;
      keys+=items.filter(c=>['pdf_visual_check','word_green_highlight_matched'].includes(c.source_key_status)||
        Array.isArray(c.options)&&Number.isInteger(c.correct_index)&&c.options[c.correct_index]===c.answer).length;
    }
  }
  return {docs:rows.length,cards,subjects:new Set(rows.map(d=>String(d.category||'').trim())).size,keys};
}
function loadStudyPart(parent,label,read,paint){
  const status=make('p','',parent);status.className='mp-muted';status.setAttribute('role','status');
  async function attempt(){
    status.textContent='Načítám '+label+'…';
    try{
      const data=await read();
      if(!parent.isConnected)return;
      paint(data);
      status.remove();
    }catch{
      if(!parent.isConnected)return;
      status.textContent='Nepodařilo se načíst '+label+'. ';
      const retry=make('button','Zkusit znovu',status);retry.type='button';
      retry.onclick=()=>{studyData.invalidate();attempt()};
    }
  }
  attempt();
}
let readerReady;
function loadReader(){
  if(window.MyPilotIllustratedReader)return Promise.resolve();
  if(!readerReady)readerReady=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='study/reader.js?v=study-fast1';
    script.onload=resolve;
    script.onerror=()=>{readerReady=null;script.remove();reject(Error('Čtečka není dostupná.'))};
    document.head.append(script);
  });
  return readerReady;
}
function stat(parent,label,value,caption){const c=block(parent,'mp-kpi');const l=make('span',label,c);l.className='mp-kpi-label';make('strong',String(value),c);if(caption)make('small',caption,c).className='mp-muted'}
function bars(parent,items){const wrap=make('div','',parent);wrap.className='mp-study-bars';const max=Math.max(1,...items.map(x=>x[1]));for(const [label,value] of items){const row=make('div','',wrap);row.className='mp-study-bar';const text=make('div','',row);text.className='mp-study-bar-label';make('span',label,text);make('b',String(value),text);const track=make('div','',row);track.className='mp-study-bar-track';const fill=make('div','',track);fill.className='mp-study-bar-fill';fill.style.width=100*value/max+'%';track.setAttribute('aria-label',label+': '+value+' položek')}}
function studyDonut(parent,segments){const total=segments.reduce((n,x)=>n+x[1],0),wrap=make('div','',parent);wrap.className='mp-study-donut-area';const ring=make('div','',wrap);ring.className='mp-donut mp-study-donut';let at=0;const stops=segments.filter(x=>x[1]>0).map(([label,n,color])=>{const start=at;at+=100*n/total;return color+' '+start+'% '+at+'%'});ring.style.background=total?'conic-gradient('+stops.join(',')+')':'#304157';ring.setAttribute('role','img');ring.setAttribute('aria-label',segments.map(x=>x[0]+': '+x[1]).join(', '));const hole=make('div','',ring);hole.className='mp-donut-hole';make('strong',total.toLocaleString('cs-CZ'),hole);make('small','položek',hole);const legend=make('div','',wrap);legend.className='mp-legend';for(const [label,n,color] of segments){const row=make('div','',legend);row.className='mp-legend-row';const sw=make('span','',row);sw.className='mp-color';sw.style.background=color;const copy=make('div','',row);make('b',label,copy);const m=make('small',n.toLocaleString('cs-CZ')+' · '+(total?Math.round(n/total*100):0)+' %',copy);m.className='mp-muted'}}
function renderBookCount(d,count){
  stat(make('div','',d),'Učebnice',count);
}
function renderTextbooks(d,books,unassigned){
  renderBookCount(d,books.length);
  const labels=new Map();
  const choices=make('div','',d);choices.className='mp-study-choice';
  for(const book of books){
    const button=make('button','',choices);button.className='mp-choice';button.type='button';
    const ico=make('span','▤',button);ico.className='mp-choice-icon';
    make('h3',book.title,button);
    labels.set(book.id,make('p','Souvislý výklad',button));
    const foot=make('span','Otevřít učebnici →',button);foot.className='mp-choice-bottom';
    button.onclick=()=>{studyScope=book.id;renderStudy();window.scrollTo(0,0)};
  }
  loadStudyPart(d,'dostupnost učebnic',studyData.index,rows=>{
    for(const book of books){
      const available=rows.some(r=>window.MyPilotStudyMatchesScope(r.category,book.id)&&
        (r.files?window.MyPilotIsTextbookContentRecord(r):/\/\s*Učebnice\s*$/i.test(r.category)));
      labels.get(book.id).textContent=available?'Otevřít souvislý výklad':'Obsah bude doplněn';
    }
    const count=rows.filter(r=>window.MyPilotStudyMatchesScope(r.category,unassigned.id)).length;
    if(count){
      const archive=block(d,'mp-study-jump');
      make('h3','Nezařazené podklady · '+count,archive);
      const open=make('button','Zobrazit podklady →',archive);open.type='button';
      open.onclick=()=>{studyScope=unassigned.id;renderStudy()};
    }
  });
}
function renderTextbook(d,selected){
  // One private, native reading view per subject. Source files are not chapters.
  const reader=block(d,'mp-textbook-reader');

  const records=selected.rows.filter(window.MyPilotIsTextbookContentRecord)
    .sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
  const content=records[0]?.files.find(f=>f.type==='textbook_content');
  if(content?.format==='illustrated-v1'&&Array.isArray(content.sections)&&window.MyPilotIllustratedReader){
    window.MyPilotIllustratedReader(reader,content,studyData.pictures(records[0],reader));
  }else if(!content){
    make('p',isLinkedBook(selected.id)&&!window.MyPilotCloud?.user?'Pro zobrazení soukromé učebnice se přihlas k MyPilot Cloud.':'Obsah učebnice zatím čeká na studijní podklady.',reader);
  }else{
    make('h3','Učebnice – souvislý výklad',reader);
    if(records.length>1)make('p','Zobrazuje se nejnovější uložená verze učebnice.',reader);
    const renderParagraph=text=>{
      if(typeof text==='string'&&text.trim()){const p=make('p',text,reader);p.style.whiteSpace='pre-wrap';p.style.lineHeight='1.7'}
    };
    if(typeof content.text==='string')renderParagraph(content.text);
    for(const section of Array.isArray(content.sections)?content.sections:[]){
      if(!section||typeof section!=='object')continue;
      if(typeof section.title==='string'&&section.title.trim())make('h4',section.title,reader);
      if(typeof section.text==='string')renderParagraph(section.text);
      for(const paragraph of Array.isArray(section.paragraphs)?section.paragraphs:[])renderParagraph(paragraph);
    }
  }
  const sources=make('details','',d);sources.className='mp-study-chapter';
  make('summary','Podklady učebnice',sources);
  const library=make('section','',sources);library.className='mp-study-library';
  let loaded=false;
  sources.ontoggle=()=>{
    if(sources.open&&!loaded){loaded=true;window.documentVault(library,'study',selected.id,{exclude:records[0]?.id})}
  };
}
function renderTextbookArea(d,selected){
  const library=make('section','',d);library.className='mp-study-library';
  window.documentVault(library,'study',selected.id);
}
style.textContent+=`
.mp-shell .mp-study-group{display:grid;min-width:0;gap:var(--mp-gap);margin-top:8px}
.mp-shell .mp-study-group .mp-choice{align-content:start}
.mp-shell .mp-study-group .mp-choice h3{overflow-wrap:anywhere}
.mp-shell .mp-study-group .mp-study-wide{grid-template-columns:auto minmax(0,1fr) auto auto;gap:18px;align-items:center}
.mp-shell .mp-study-wide p{margin-top:4px}
.mp-shell .mp-study-wide .mp-choice-count{font-size:20px}
.mp-shell .mp-study-topics p{margin:6px 0 0;color:#b9cee4;line-height:1.55}
.mp-shell .mp-flight-topic{display:flex;align-items:center;gap:14px 26px;flex-wrap:wrap;margin-top:18px;padding:clamp(16px,2.2vw,30px);border:1px solid #305777;border-radius:18px;background:linear-gradient(112deg,#12324f,#0b2036)}
.mp-shell .mp-flight-topic a{display:block;color:#e4f2ff;text-decoration:none}
.mp-shell .mp-flight-topic a:hover,.mp-shell .mp-flight-topic a:focus-visible{filter:brightness(1.2)}
.mp-shell .mp-flight-topic > a:first-child{flex:1 1 420px}
.mp-shell .mp-flight-topic small{color:#8ed7ff;font-size:13px;font-weight:650}
.mp-shell .mp-flight-topic h3{margin:8px 0;font-size:clamp(21px,2vw,27px);color:white}
.mp-shell .mp-flight-topic p{max-width:72ch;font-size:15px}
.mp-shell .mp-flight-topic strong{color:#8ee4da;font-size:15px;display:inline-block;margin-top:14px}
.mp-shell .mp-flight-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:min(100%,360px)}
.mp-shell .mp-flight-actions a{display:flex;align-items:center;justify-content:center;text-align:center;font-size:14px;font-weight:650;padding:12px 8px;border:1px solid #427199;background:#193e60;border-radius:12px;line-height:1.35}
.mp-shell .mp-flight-actions a:only-child{grid-column:1/-1}
@media(max-width:500px){
  .mp-shell .mp-flight-actions{width:100%;gap:7px}
  .mp-shell .mp-flight-actions a{font-size:13px;padding:11px 5px}
}
.mp-shell .mp-study-topics details{margin-top:16px;border-top:1px solid var(--mp-line);padding-top:16px}
.mp-shell .mp-study-summary{font-size:17px;color:#b9cee4;margin-top:16px}
.mp-shell .mp-study-metrics .mp-kpi:first-child{grid-column:auto}
@media(max-width:740px){
  .mp-shell .mp-study-group .mp-choice{grid-template-columns:auto minmax(0,1fr);align-items:center;gap:7px 13px}
  .mp-shell .mp-study-group .mp-choice-icon{grid-row:1 / 3;width:44px;height:44px;font-size:22px}
  .mp-shell .mp-study-group .mp-choice-count{font-size:20px}
  .mp-shell .mp-study-group .mp-choice-bottom{grid-column:2}
  .mp-shell .mp-study-group .mp-study-wide .mp-choice-icon{grid-row:1}
  .mp-shell .mp-study-group .mp-study-wide{gap:10px 13px}
  .mp-shell .mp-study-wide .mp-choice-count{grid-column:2}
}
.mp-shell .mp-study-general-topics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--mp-gap)}
.mp-shell .mp-study-general-topics .mp-study-wide{grid-template-columns:auto minmax(0,1fr);gap:10px 16px}
.mp-shell .mp-study-general-topics .mp-choice-count{grid-column:2;font-size:15px}
.mp-shell .mp-study-general-topics .mp-choice-bottom{grid-column:2}
@media(max-width:930px){.mp-shell .mp-study-general-topics{grid-template-columns:1fr}}

`;
function renderStudyMenu(d,textbooks,tracks){
  function group(id,label,layout){
    const section=make('section','',d);section.className='mp-study-group';
    const header=make('div','',section);header.className='mp-study-header';
    const heading=make('h2',label,header);heading.id='study-'+id;
    section.setAttribute('aria-labelledby',heading.id);
    const grid=make('div','',section);grid.className=layout;
    return grid;
  }
  function choice(grid,icon,action){
    const b=make('button','',grid);b.className='mp-choice';b.type='button';
    const ico=make('span',icon,b);ico.className='mp-choice-icon';ico.setAttribute('aria-hidden','true');
    b.onclick=action;
    return b;
  }
  function openArea(id){studyScope=id;renderStudy();window.scrollTo(0,0)}
  function wideChoice(grid,icon,title,description,count,label,action){
    const b=choice(grid,icon,action);
    b.classList.add('mp-study-wide');
    const copy=make('div','',b);
    make('h3',title,copy);
    make('p',description,copy);
    const badge=make('span',count,b);
    badge.className='mp-choice-count';
    make('span',label,b).className='mp-choice-bottom';
    return badge;
  }
  const n=generalFlying.topics.length;
  const general=group('general',generalFlying.title,'mp-study-general mp-study-general-topics');
  wideChoice(general,'✈︎','Základy létání',
    'Nejdůležitější pojmy a principy létání.',
    n+(n===1?' téma':n>=2&&n<=4?' témata':' témat'),'Otevřít témata →',()=>{
      if(!location.hash)history.replaceState(history.state,'','#study');
      location.hash=generalFlying.link;
    });
  wideChoice(general,'☁︎','Základy meteorologie',
    'Atmosférické fronty a jejich vliv na létání.','6 simulací','Otevřít témata →',()=>{
      if(!location.hash)history.replaceState(history.state,'','#study');
      location.href='study/meteo/';
    });
  wideChoice(general,'⌖','Základy letecké navigace',
    'Kompas, orientace v ATZ, vítr a mechanický E6-B.','3 témata','Otevřít témata →',()=>{
      if(!location.hash)history.replaceState(history.state,'','#study');
      location.href='study/navigation/';
    });
  const books=group('books','Učebnice','mp-study-choice');
  for(const t of textbooks){
    const b=choice(books,'▤',()=>openArea(t.id));
    make('h3',t.title,b);make('p',t.sub,b);
    const count=bookSubjects.filter(book=>book.parentId===t.id).length;
    make('span',String(count),b).className='mp-choice-count';
    make('p',count>=1&&count<=4?'učebnice':'učebnic',b);
    make('span','Otevřít učebnici →',b).className='mp-choice-bottom';
  }
  window.MyPilotComms?.menu(books);
  const practice=group('practice','Procvičování','mp-study-choice');
  const counters=new Map();
  function practiceChoice(t){
    const other=t.id==='OTHER';
    const b=choice(practice,other?'▤':t.id==='COM'?'◉':'✈',()=>openArea(t.id));
    make('h3',t.title,b);make('p',t.sub,b);
    const count=make('span','…',b);count.className='mp-choice-count';
    const description=make('p','Studijní položky',b);
    make('span',other?'Otevřít podklady →':'Otevřít procvičování →',b).className='mp-choice-bottom';
    counters.set(t.id,rows=>{
      count.textContent=String(measure(rows).cards);
      const n=rows.length,docs=n===1?'dokument':n>=2&&n<=4?'dokumenty':'dokumentů';
      description.textContent='Studijní položky · '+n+' '+docs;
    });
  }
  for(const t of tracks)practiceChoice(t);
  const baseCount=884;
  const examCount=wideChoice(group('tests','Testy','mp-study-tests'),'✓','Testy PPL(A)',
    'Teoretické zkoušky · letouny a komunikace',baseCount+' otázek',
    'Otevřít testy →',()=>{location.href='study/ppl-tests/index.html'});
  const cloud=window.MyPilotCloud,owner=cloud?.user?.id;
  if(owner&&cloud.client){
    // Avoid downloading the private questions or the map on the Study menu.
    cloud.client.from('mypilot_ppl_materials').select('question_count')
      .eq('user_id',owner).in('material_key',['law-supplement','com-ucl-2020','pof-ucl-2021','opr-ucl-2020'])
      .then(({data,error})=>{
        if(!error&&data&&examCount.isConnected&&window.MyPilotCloud?.user?.id===owner)
          examCount.textContent=data.reduce((sum,row)=>sum+row.question_count,baseCount)+' otázek';
      }).catch(()=>{}); // The base bank is available even when offline.
  }
  return populated=>{
    for(const track of populated){
      if(!counters.has(track.id))practiceChoice(track);
      counters.get(track.id)(track.rows);
    }
  };
}
function renderGeneralFlying(d){
  hero(d,generalFlying.title,'Základy létání');
  const panel=block(d,'mp-study-topics');
  const header=make('div','',panel);header.className='mp-study-header';
  make('h3','Vybraná témata',header);
  const back=make('button','← Přehled Study',header);back.type='button';
  back.onclick=()=>{location.hash='study'};
  if(!generalFlying.topics.length)make('p','Zatím tu nejsou žádná témata.',panel);
  for(const topic of generalFlying.topics){
    if(topic.href){
      const item=make('div','',panel);item.className='mp-flight-topic';
      const link=make('a','',item);link.href=topic.href;
      make('small',topic.count,link);make('h3',topic.title,link);
      make('p',topic.description,link);make('strong','Otevřít lekci →',link);
      if(topic.sim||topic.summary){
        const actions=make('div','',item);actions.className='mp-flight-actions';
        if(topic.sim){
          const sim=make('a','Spustit simulátor ↗',actions);sim.className='mp-flight-sim';
          sim.href=topic.href+topic.sim;
        }
        if(topic.summary)make('a','Rychlý souhrn ↗',actions).href=topic.summary;
      }
      continue;
    }
    const item=make('details','',panel);item.className='mp-study-chapter';
    make('summary',topic.title,item);
    topic.render(item);
  }
}
function renderStudy(){
  shell.classList.add('mp-shell');root.replaceChildren();
  const d=make('div','',root);d.className='mp-dashboard';
  if(studyScope===generalFlying.id){renderGeneralFlying(d);return}
  if(comLinks.includes(studyScope)){window.MyPilotComms.render(d,studyScope,{hero,block,renderBookCount});return}
  if(!isLinkedBook(studyScope))hero(d,'MyPilot Study',generalFlying.title+' · Učebnice · Procvičování Q&A · Testy PPL(A)');
  const area=([id,title,sub])=>({id,title,sub});
  const tracks=trackInfo.map(area),textbooks=textbookInfo.map(area);
  const other={id:'OTHER',title:'Nezařazené podklady',sub:'Starší materiály bez přiřazené studijní oblasti'};
  const selected=[...tracks,other,...textbooks,...bookSubjects,...archives].find(t=>t.id===studyScope);
  if(!selected){
    const updateCounts=renderStudyMenu(d,textbooks,tracks);
    make('h2','Přehled procvičování Q&A',d).className='mp-study-summary';
    loadStudyPart(d,'statistiky procvičování',studyData.summary,rows=>{
      const populated=[...tracks,other].map(t=>({...t,rows:rows.filter(r=>window.MyPilotStudyTrack(r.category)===t.id)}))
        .filter(t=>t.id!=='OTHER'||t.rows.length);
      updateCounts(populated);
      renderStudyStats(d,null,rows,populated);
    });
    return;
  }
  const title=make('div','',d);title.className='mp-study-header';
  make('h2',isLinkedBook(selected.id)?selected.title:selected.title+' · Study Dashboard',title);
  const back=make('button',selected.parentId?'← '+textbooks.find(t=>t.id===selected.parentId).title:'← Přehled Study',title);
  back.type='button';back.onclick=()=>{studyScope=selected.parentId||null;renderStudy();window.scrollTo(0,0)};
  if(textbooks.some(t=>t.id===selected.id)){
    renderTextbooks(d,bookSubjects.filter(b=>b.parentId===selected.id),archives.find(a=>a.parentId===selected.id));
    return;
  }
  if(subjectByScope(selected.id)){
    loadStudyPart(d,'učebnici',async()=>{
      const [rows]=await Promise.all([studyData.book(selected.id),loadReader()]);
      return rows;
    },rows=>renderTextbook(d,{...selected,rows}));
    return;
  }
  if(archiveByScope(selected.id)){renderTextbookArea(d,selected);return}
  const charts=make('div','',d);charts.style.display='contents';
  if(selected.id==='GA'){
    const lab=block(d);make('h3','VOR & ILS Approach Trainer',lab);
    const a=make('a','Spustit simulátor →',lab);a.href='study/interactive-training/vor-ils-trainer.html';a.style.color='#69b7ff';
  }
  const jump=block(d,'mp-study-jump');make('h3','Studijní materiály',jump);
  const go=make('button','Přejít ke studiu ↓',jump);go.type='button';
  const library=make('section','',d);library.className='mp-study-library';
  go.onclick=()=>library.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  window.documentVault(library,'study',selected.id,{onRows:rows=>{
    if(!d.isConnected)return;
    charts.replaceChildren();
    renderStudyStats(charts,selected,rows);
  }});
}
function renderStudyStats(d,selected,rows,tracks){
const stats=make('div','',d);stats.className='mp-study-metrics';const current=measure(rows);
stat(stats,selected?'Předměty / kategorie':'Studijní oblasti',selected?current.subjects:3,selected?'Samostatné okruhy':'ULL · GA · komunikace');stat(stats,'Studijní dokumenty',current.docs,'Uložené podklady');stat(stats,'Studijní položky',current.cards,'Včetně souběžných verzí');stat(stats,'Položky s klíčem',current.keys,'Rozpoznaný strukturovaný klíč');
if(!selected){const analytics=make('div','',d);analytics.className='mp-study-analytics';const chart=block(analytics);make('h3','Rozložení studijních materiálů Q&A',chart);bars(chart,tracks.map(t=>[t.title,measure(t.rows).cards]));const share=block(analytics);make('h3','Podíl studijních oblastí Q&A',share);studyDonut(share,tracks.map((t,i)=>[t.title,measure(t.rows).cards,['#4fa9f3','#93ddf6','#65d6a5','#72849b'][i%4]]));return}
const analytics=make('div','',d);analytics.className='mp-study-analytics';const chart=block(analytics);make('h3','Obsah podle předmětu',chart);const groups=new Map();for(const x of rows){const key=String(x.category||'Nezařazeno').replace(window.MyPilotStudyPrefix(selected.id),'').trim()||'Obecné materiály';groups.set(key,(groups.get(key)||0)+studyCards(x).length)}bars(chart,[...groups].sort((a,b)=>a[0].localeCompare(b[0],'cs')));if(!rows.length)make('p','Zatím bez uloženého obsahu.',chart);const note=make('p','Počty představují uložené studijní položky, nikoli počet jedinečných zkušebních otázek. Pokrok studia PPL je evidován na zařízení.',chart);note.className='mp-study-caption';const keyChart=block(analytics);make('h3','Struktura studijního obsahu',keyChart);studyDonut(keyChart,[['Položky se strukturovaným klíčem',current.keys,'#4fa9f3'],['Ostatní učivo a položky bez strukturovaného klíče',Math.max(0,current.cards-current.keys),'#526780']]);const legendNote=make('p','Tento graf měří strukturu uložených podkladů, nikoli úspěšnost studia.',keyChart);legendNote.className='mp-study-caption';
}

/* MyHangar dashboard: existing Logbook grouping, private per-registration thumbnails. */
const hangarCSS=`
.mp-hangar .mh-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.mp-hangar .mh-kpis .mp-kpi:first-child{grid-column:auto}
.mp-hangar .mh-kpis .mp-kpi{min-height:84px}
.mp-hangar .mh-kpis .mp-kpi strong{font-size:clamp(23px,2.4vw,36px)}
.mp-hangar .mh-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.mp-hangar .mh-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px}
.mp-hangar .mh-aircraft{display:grid;gap:14px;align-content:start}
.mp-hangar .mh-header{display:flex;align-items:center;gap:13px;min-width:0}
.mp-hangar .mh-thumb{width:76px;height:56px;flex:0 0 76px;border-radius:10px;overflow:hidden;background:linear-gradient(135deg,#24486a,#162c43);display:grid;place-items:center;font-size:26px;color:#99def5}
.mp-hangar .mh-thumb img{display:block;width:100%;height:100%;object-fit:cover}
.mp-hangar .mh-name{min-width:0;flex:1}
.mp-hangar .mh-name h3,.mp-hangar .mh-name small{overflow-wrap:anywhere}
.mp-hangar .mh-name small{display:block;margin-top:5px}
.mp-hangar .mh-numbers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mp-hangar .mh-numbers>div{background:rgba(7,18,32,.37);padding:10px 8px;border-radius:9px;min-width:0}
.mp-hangar .mh-numbers span{display:block;color:#a8bdd1;font-size:11px;margin-bottom:5px}
.mp-hangar .mh-numbers strong{font-size:clamp(15px,2vw,20px);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.mp-hangar .mh-photo-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.mp-hangar .mh-photo-actions button{white-space:normal;text-align:left}
.mp-hangar .mh-photo-actions button:disabled{opacity:.5;cursor:default}
.mp-hangar .mh-photo-status{font-size:12px;color:#a8bdd1;overflow-wrap:anywhere}
.mp-hangar .mh-chart-row{display:grid;gap:6px;margin-top:13px}
.mp-hangar .mh-chart-label{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px;overflow-wrap:anywhere}
.mp-hangar .mh-chart-label b{white-space:nowrap;font-variant-numeric:tabular-nums}
.mp-hangar .mh-chart-track{height:8px;background:#263b53;border-radius:8px;overflow:hidden}
.mp-hangar .mh-chart-fill{height:100%;background:linear-gradient(90deg,#4fa9f3,#93ddf6);border-radius:8px}
.mp-hangar .mh-heading{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.mp-hangar .mh-heading h2{font-size:20px}
@media(max-width:850px){.mp-hangar .mh-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.mp-hangar .mh-charts{grid-template-columns:1fr}}
@media(max-width:640px){.mp-hangar .mh-kpis{gap:9px}.mp-hangar .mh-kpis .mp-kpi{padding:12px;min-height:76px}.mp-hangar .mh-list{grid-template-columns:1fr}}
`;
style.textContent+=hangarCSS;
function hangarGroups(rows,key){
 const groups=new Map();
 for(const f of rows){
  const n=String(f[key]||'Nezadáno').trim();
  const g=groups.get(n)||{name:n,total:0,pic:0,dual:0,count:0,landings:0,types:new Set()};
  g.total+=Number(f.total||0);g.pic+=Number(f.pic||0);g.dual+=Number(f.dual||0);g.count++;g.landings+=landingCount(f);
  if(String(f.type||'').trim())g.types.add(String(f.type).trim());
  groups.set(n,g);
 }
 return [...groups.values()];
}
async function hangarThumbnail(file){
 if(!file||!file.type.startsWith('image/')||file.size>25*1024*1024)throw Error('Vyber obrázek do 25 MB.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();
  await new Promise((ok,fail)=>{img.onload=ok;img.onerror=()=>fail(Error('Obrázek nelze otevřít. Zkus JPG nebo PNG.'));img.src=url});
  if(!img.naturalWidth||!img.naturalHeight)throw Error('Neplatný obrázek.');
  const scale=Math.min(1,320/img.naturalWidth,240/img.naturalHeight);
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=c.getContext('2d');if(!ctx)throw Error('Obrázek nelze zpracovat.');
  ctx.fillStyle='#132b46';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  const result=c.toDataURL('image/jpeg',.78);
  if(!result.startsWith('data:image/jpeg;base64,')||result.length>180000)throw Error('Náhled je příliš velký.');
  return result;
 }finally{URL.revokeObjectURL(url)}
}

/* Aircraft type reference dashboard. Data is private, source-specific and never inferred from flight records. */
let hangarType=null,hangarVariant=null;
style.textContent+=`
.mp-hangar .mh-type-link{cursor:pointer;transition:border-color .15s}
.mp-hangar .mh-type-link:hover,.mp-hangar .mh-type-link:focus-within{border-color:#69b7ff}
.mp-hangar .mh-open-type{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;background:#193a5b;border:1px solid #416b93;border-radius:10px;padding:10px 12px;color:#d9ebff;font-size:13px;font-weight:600;white-space:normal}
.mp-hangar .mh-reference-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
.mp-hangar .mh-reference{display:grid;gap:12px}
.mp-hangar .mh-source{display:grid;gap:6px;overflow-wrap:anywhere}
.mp-hangar .mh-source p,.mp-hangar .mh-reference p{margin:0;white-space:pre-wrap;line-height:1.55}
.mp-hangar .mh-pdf-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.mp-hangar .mh-pdf-actions button{width:auto}.mp-hangar .mh-open-type:disabled{opacity:.5;cursor:default}
.mp-hangar .mh-source select{max-width:100%;width:100%;box-sizing:border-box}
.mp-hangar .mh-reference-table{width:100%;border-collapse:collapse;font-size:13px}
.mp-hangar .mh-reference-table th,.mp-hangar .mh-reference-table td{text-align:left;vertical-align:top;padding:9px 7px;border-bottom:1px solid rgba(151,192,233,.15);white-space:normal;overflow-wrap:anywhere}
.mp-hangar .mh-reference-table th{color:#a8bdd1;font-size:11px}
.mp-hangar .mh-reference-table td:nth-child(2){font-weight:650;color:#d9ebff}
.mp-hangar .mh-reference-note{border-left:3px solid #69b7ff;padding-left:10px;color:#b9cde0}
.mp-hangar .mh-reference-empty{color:#a8bdd1;font-size:13px}
.mp-hangar .mh-back{justify-self:start}
@media(max-width:850px){.mp-hangar .mh-reference-grid{grid-template-columns:1fr}}
`;
const hangarSectionDefs=[
 ['speeds','Letové rychlosti (V-speeds)','VNE, VNO, VA, VFE, VS/VS0, VX, VY, přiblížení a další publikované rychlosti.'],
 ['performance','Letové výkony','Vzlet, přistání, stoupání, cestovní let, dostup, dolet a vytrvalost.'],
 ['engine','Motor a vrtule','Typ motoru, výkon, otáčky, teploty, tlaky, provozní režimy a omezení.'],
 ['fuel','Palivo a provozní kapaliny','Objem využitelného paliva, schválené druhy, spotřeba a olej.'],
 ['mass','Hmotnost a vyvážení','MTOM, limity zatížení, zavazadla, těžiště a podmínky výpočtu.'],
 ['limitations','Provozní omezení','Kategorie, povolené podmínky, násobky, klapky a vítr včetně rozlišení limitu a demonstrované hodnoty.'],
 ['normal','Normální postupy','Předletová kontrola, spouštění, pojíždění, vzlet, let, přistání a vypnutí.'],
 ['emergency','Nouzové a abnormální postupy','Postupy a omezení uvedené výrobcem; vždy podle konkrétní příručky.'],
 ['systems','Systémy a vybavení','Elektrická, palivová a řídicí soustava, avionika a další vybavení.'],
 ['technical','Technické údaje','Rozměry, konstrukce, kapacity a další údaje výrobce.']
];
function hangarTypeKey(value){return String(value||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()}

style.textContent+=`
.mp-hangar .mh-checklist{display:grid;gap:14px}
.mp-hangar .mh-checklist-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:12px;align-items:start}
.mp-hangar .mh-check-group{display:grid;gap:10px;background:#102035;border:1px solid rgba(151,192,233,.15);border-radius:12px;padding:12px;min-width:0}
.mp-hangar .mh-check-row{display:grid;grid-template-columns:24px minmax(0,1fr) minmax(0,1fr);align-items:start;gap:8px;padding:9px 5px;border-bottom:1px solid rgba(151,192,233,.14);font-size:12px;line-height:1.45;cursor:pointer;white-space:pre-wrap;overflow-wrap:anywhere}
.mp-hangar .mh-check-row input{width:18px;height:18px;margin:0;accent-color:#69b7ff}
.mp-hangar .mh-check-row.mh-critical{background:#ffdf57;color:#792313;border-radius:6px;font-weight:700}
.mp-hangar .mh-check-row.mh-done{opacity:.65}
.mp-hangar .mh-check-footer{font-weight:700;text-align:center;padding:8px;background:#223a53;border-radius:6px}
.mp-hangar .mh-check-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
@media print{body.mh-print-checklist *{visibility:hidden!important}body.mh-print-checklist .mh-check-print,body.mh-print-checklist .mh-check-print *{visibility:visible!important}body.mh-print-checklist .mh-check-print{position:absolute;left:0;top:0;width:100%;background:#fff!important;color:#000!important;padding:0!important;box-shadow:none!important;border:0!important}body.mh-print-checklist .mh-check-print .mh-check-actions,body.mh-print-checklist .mh-check-print .mh-pdf-actions,body.mh-print-checklist .mh-check-print .mh-pdf-status{display:none!important}body.mh-print-checklist .mh-check-print .mh-checklist-grid{display:block}body.mh-print-checklist .mh-check-print .mh-check-group{background:white!important;color:black!important;break-inside:avoid;margin-bottom:12px}body.mh-print-checklist .mh-check-print .mh-check-row{color:black!important;border-bottom:1px solid #bbb}body.mh-print-checklist .mh-check-print .mp-muted{color:#333!important}body.mh-print-checklist .mh-check-print .mh-check-footer{color:black!important;background:#ddd!important}}
`;
/* Private checklist PDFs: quick access from By Type, without changing type procedures. */
style.textContent+=`
.mh-pdf-viewer{position:fixed;inset:0;z-index:50000;display:flex;flex-direction:column;background:#0a111e;color:#eef5ff;overflow:hidden;font:16px system-ui}
.mh-pdf-viewer .mh-pdf-toolbar{flex:0 0 auto;display:grid;gap:8px;padding:calc(10px + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) 10px max(12px,env(safe-area-inset-left,0px));background:#142235;border-bottom:1px solid #40536a}
.mh-pdf-toolbar .mh-pdf-top,.mh-pdf-toolbar .mh-pdf-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mh-pdf-toolbar .mh-pdf-title{flex:1;min-width:120px;overflow-wrap:anywhere;font-weight:700;font-size:16px}
.mh-pdf-toolbar button,.mh-pdf-toolbar a{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:8px 12px;color:#eef5ff;background:#193a5b;border:1px solid #416b93;border-radius:9px;font:600 13px system-ui;text-decoration:none;box-sizing:border-box;cursor:pointer}
.mh-pdf-toolbar button:disabled{opacity:.45;cursor:default}
.mh-pdf-toolbar a[hidden],.mh-pdf-toolbar button[hidden]{display:none}
.mh-pdf-toolbar .mh-pdf-zoom{min-width:40px;padding:8px;font-size:18px}
.mh-pdf-toolbar .mh-pdf-meta{font-size:12px;color:#b9cde0;line-height:1.45;overflow-wrap:anywhere}
.mh-pdf-viewer .mh-pdf-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px))}
.mh-pdf-viewer .mh-pdf-pages{display:flex;flex-direction:column;align-items:center;gap:18px;width:100%;margin:0 auto}
.mh-pdf-viewer .mh-pdf-sheet{display:block;width:100%;height:auto;max-width:none;background:#fff;box-shadow:0 2px 15px #0007;border-radius:2px}
.mh-pdf-viewer .mh-pdf-frame{width:100%;min-height:100%;border:0;background:#fff}
.mh-pdf-viewer .mh-pdf-message{padding:18px;color:#b9cde0;line-height:1.55}
.mh-pdf-viewer .mh-pdf-message button{display:block;margin:10px 0}
.mp-hangar .mh-quick-pdf-note{color:#a8bdd1;font-size:12px;line-height:1.4;margin-top:-7px}
@media(min-width:850px){.mh-pdf-viewer .mh-pdf-toolbar{padding-left:24px;padding-right:24px}.mh-pdf-viewer .mh-pdf-scroll{padding:22px}}
@media print{
 body.mh-pdf-printing> :not(.mh-pdf-viewer){display:none!important}
 body.mh-pdf-printing{margin:0!important;padding:0!important;background:white!important;overflow:visible!important}
 body.mh-pdf-printing .mh-pdf-viewer{position:static!important;display:block!important;overflow:visible!important;background:white!important;color:black!important}
 body.mh-pdf-printing .mh-pdf-toolbar{display:none!important}
 body.mh-pdf-printing .mh-pdf-scroll{display:block!important;overflow:visible!important;padding:0!important}
 body.mh-pdf-printing .mh-pdf-pages{display:block!important;width:100%!important;margin:0!important}
 body.mh-pdf-printing .mh-pdf-sheet{display:block!important;width:100%!important;height:auto!important;max-width:100%!important;box-shadow:none!important;border-radius:0!important;break-inside:avoid;break-after:page;page-break-after:always}
 body.mh-pdf-printing .mh-pdf-sheet:last-child{break-after:auto;page-break-after:auto}
}
`;
const quickPDFMeta='type_key,filename,title,applicability,note,sha256,page_format';
function safeChecklistPath(path,uid){return typeof path==='string'&&path.startsWith(uid+'/')&&/\.pdf$/i.test(path)&&!path.split('/').some(x=>x==='.'||x==='..')}
let closeHangarPDF=null;
function openHangarPDF(type,options,uid,client,returnFocus){
 if(!uid||!client||window.MyPilotCloud?.user?.id!==uid)return;
 if(closeHangarPDF)closeHangarPDF();
 const viewer=make('section','',document.body);viewer.className='mh-pdf-viewer';viewer.setAttribute('role','dialog');viewer.setAttribute('aria-modal','true');viewer.setAttribute('aria-label','Checklist PDF – '+type);
 const originalOverflow=document.body.style.overflow,oldInert=shell.inert;
 document.body.style.overflow='hidden';shell.inert=true;
 const bar=make('div','',viewer);bar.className='mh-pdf-toolbar';
 const top=make('div','',bar);top.className='mh-pdf-top';
 const back=make('button','← Zpět',top);back.type='button';
 const title=make('div',type,top);title.className='mh-pdf-title';
 const controls=make('div','',bar);controls.className='mh-pdf-controls';
 const minus=make('button','−',controls);minus.type='button';minus.className='mh-pdf-zoom';minus.setAttribute('aria-label','Oddálit');
 const fit=make('button','100 %',controls);fit.type='button';fit.setAttribute('aria-label','Přizpůsobit šířce');
 const plus=make('button','+',controls);plus.type='button';plus.className='mh-pdf-zoom';plus.setAttribute('aria-label','Přiblížit');
 const download=make('a','↓ Stáhnout PDF',controls);download.hidden=true;
 const print=make('button','Vytisknout',controls);print.type='button';print.disabled=true;
 const native=make('a','Otevřít originál ↗',controls);native.hidden=true;native.target='_blank';native.rel='noopener noreferrer';
 const meta=make('div','Checklist PDF',bar);meta.className='mh-pdf-meta';
 const scroll=make('div','',viewer);scroll.className='mh-pdf-scroll';scroll.tabIndex=0;
 const status=make('p','Načítám checklist…',scroll);status.className='mh-pdf-message';status.setAttribute('role','status');
 let objectUrl=null,stamp=0,zoom=100,pages=null,printStyle=null,closed=false,printCleanup=null;
 const valid=()=>!closed&&viewer.isConnected&&window.MyPilotCloud?.user?.id===uid;
 function clearPrint(){document.body.classList.remove('mh-pdf-printing');printStyle?.remove();printStyle=null;if(printCleanup){window.removeEventListener('afterprint',printCleanup);printCleanup=null}}
 function release(){if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null}download.hidden=native.hidden=true;download.removeAttribute('href');native.removeAttribute('href');print.disabled=true;minus.disabled=fit.disabled=plus.disabled=true;pages=null}
 function close(){
  if(closed)return;closed=true;stamp++;clearPrint();release();viewer.remove();document.body.style.overflow=originalOverflow;shell.inert=oldInert;
  window.removeEventListener('resize',resize);document.removeEventListener('keydown',keys);window.removeEventListener('mypilot-cloud-ready',authChanged);window.removeEventListener('mypilot:flights-changed',authChanged);
  if(closeHangarPDF===close)closeHangarPDF=null;if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
 }
 function authChanged(){if(!valid())close()}
 function keys(e){if(e.key==='Escape'){e.preventDefault();close()}if(e.key==='Tab'){const focusable=[...viewer.querySelectorAll('button:not(:disabled),a[href],select,[tabindex="0"]')].filter(el=>!el.hidden&&el.getClientRects().length);if(!focusable.length)return;const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}
 closeHangarPDF=close;back.onclick=close;document.addEventListener('keydown',keys);window.addEventListener('mypilot-cloud-ready',authChanged);window.addEventListener('mypilot:flights-changed',authChanged);
 back.focus({preventScroll:true});minus.disabled=fit.disabled=plus.disabled=true;
 function syncZoom(){if(!pages)return;pages.style.width=Math.round(Math.max(100,Math.min(scroll.clientWidth-24,900))*zoom/100)+'px';fit.textContent=zoom+' %';minus.disabled=zoom<=100;plus.disabled=zoom>=300;fit.disabled=false}
 minus.onclick=()=>{zoom=Math.max(100,zoom-25);syncZoom()};plus.onclick=()=>{zoom=Math.min(300,zoom+25);syncZoom()};fit.onclick=()=>{zoom=100;syncZoom();scroll.scrollLeft=0};
 const resize=()=>{if(valid())syncZoom()};window.addEventListener('resize',resize);
 // The original file is always delivered as a PDF blob; page images are exact rendered previews for mobile.
 function showPDF(blob,filename){
  objectUrl=URL.createObjectURL(blob);download.href=objectUrl;download.download=filename||'Checklist.pdf';download.hidden=false;native.href=objectUrl;native.hidden=false;
 }
 function showFrame(url){
  scroll.replaceChildren();const frame=make('iframe','',scroll);frame.className='mh-pdf-frame';frame.title=type+' – Checklist PDF';frame.src=url;frame.style.height=Math.max(380,scroll.clientHeight-24)+'px';
  const fallback=make('p','Pokud prohlížeč nezobrazí všechny strany, použij Otevřít originál nebo Stáhnout PDF.',scroll);fallback.className='mh-pdf-message';
 }
 async function load(option){
  const token=++stamp;release();scroll.replaceChildren();const loading=make('p','Načítám checklist…',scroll);loading.className='mh-pdf-message';loading.setAttribute('role','status');
  title.textContent=option.title||type;meta.textContent=[option.applicability,option.note].filter(Boolean).join(' · ');
  try{
   if(option.stored){
    const {data,error}=await client.from('mypilot_checklist_pdfs').select(quickPDFMeta+',pdf_base64,preview_pages').eq('user_id',uid).eq('type_key',hangarTypeKey(type)).maybeSingle();
    if(error)throw error;if(!valid()||stamp!==token)return;if(!data||data.sha256!==option.sha256)throw Error('Checklist se změnil. Vrať se zpět a otevři jej znovu.');
    const bytes=Uint8Array.from(atob(data.pdf_base64),x=>x.charCodeAt(0));
    if(bytes.length<5||String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')throw Error('Soubor není platné PDF.');
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==data.sha256)throw Error('Soubor neodpovídá uloženému originálu.');
    if(!valid()||stamp!==token)return;
    showPDF(new Blob([bytes],{type:'application/pdf'}),data.filename);
    const previews=Array.isArray(data.preview_pages)?data.preview_pages:[];
    if(!previews.length){showFrame(objectUrl);print.disabled=false;print.textContent='Tisk v originálu ↗';print.onclick=()=>native.click();return}
    scroll.replaceChildren();pages=make('div','',scroll);pages.className='mh-pdf-pages';
    const images=previews.map((base64,i)=>{const img=make('img','',pages);img.className='mh-pdf-sheet';img.alt='Checklist – strana '+(i+1)+' z '+previews.length;img.src='data:image/webp;base64,'+base64;return img});
    zoom=100;syncZoom();
    try{await Promise.all(images.map(img=>img.decode()))}catch{if(valid()&&stamp===token){pages=null;showFrame(objectUrl);minus.disabled=fit.disabled=plus.disabled=true;print.disabled=false;print.onclick=()=>native.click()}return}
    if(!valid()||stamp!==token)return;
    print.disabled=false;print.textContent='Vytisknout';print.onclick=()=>{
     clearPrint();printStyle=make('style','',document.head);printStyle.textContent='@page{size:'+(data.page_format==='A5'?'A5':'A4')+' portrait;margin:4mm}';document.body.classList.add('mh-pdf-printing');
     printCleanup=clearPrint;window.addEventListener('afterprint',printCleanup,{once:true});try{window.print()}catch(e){clearPrint();throw e}
    };
   }else{
    if(!safeChecklistPath(option.pdf_path,uid))throw Error('PDF zatím nebylo připojeno.');
    const {data,error}=await client.storage.from('mypilot-private').download(option.pdf_path);
    if(error)throw Error('Originální PDF zatím není dostupné. Připoj jej v dashboardu typu.');
    if(!valid()||stamp!==token)return;
    showPDF(new Blob([data],{type:'application/pdf'}),option.filename||'Checklist.pdf');showFrame(objectUrl);print.disabled=false;print.textContent='Tisk v originálu ↗';print.onclick=()=>native.click();
   }
  }catch(e){if(valid()&&stamp===token){release();scroll.replaceChildren();const message=make('p','PDF nelze otevřít: '+(e.message||e),scroll);message.className='mh-pdf-message';message.setAttribute('role','alert')}}
 }
 if(options.length===1){load(options[0])}else{
  status.textContent='Vyber checklist odpovídající konkrétnímu letadlu a konfiguraci.';
  for(const option of options){const btn=make('button',[option.title||type,option.applicability].filter(Boolean).join(' · '),status);btn.type='button';btn.onclick=()=>load(option)}
 }
}
async function loadHangarPDFLinks(widgets,uid,client,d){
 if(!widgets.length||!uid||!client)return;
 const valid=()=>d.isConnected&&window.MyPilotCloud?.user?.id===uid;
 try{
  const [stored,existing]=await Promise.all([
   client.from('mypilot_checklist_pdfs').select(quickPDFMeta).eq('user_id',uid),
   client.from('mypilot_aircraft_type_manuals').select('type_key,variant,source').eq('user_id',uid).eq('source->>kind','checklist')
  ]);
  if(!valid())return;
  for(const {type,button,note} of widgets){
   const key=hangarTypeKey(type);
   const item=(stored.data||[]).find(x=>x.type_key===key);
   const old=(existing.data||[]).filter(x=>x.type_key===key&&safeChecklistPath(x.source?.pdf_path,uid)).map(x=>({...x.source,filename:x.source.pdf_filename||x.variant+'.pdf'}));
   const available=item?[]:(await Promise.all(old.map(async option=>{
    try{const result=await client.storage.from('mypilot-private').createSignedUrl(option.pdf_path,60);return !result.error&&result.data?.signedUrl?option:null}catch{return null}
   }))).filter(Boolean);
   if(!valid())return;
   const options=item?[{...item,stored:true}]:available;
   button.disabled=!options.length;
   button.textContent=options.length?'▤ Otevřít checklist (PDF) ↗':'Checklist (PDF) zatím nepřipojen';
   note.textContent=item?.applicability||(available.length===1?available[0].title||'':available.length>1?'Vyber z dostupných verzí':'');
   if(!options.length&&(stored.error||existing.error)){button.textContent='Checklist (PDF) – načtení selhalo';note.textContent='Obnov aplikaci a zkus znovu.'}
   if(options.length)button.onclick=e=>{e.stopPropagation();openHangarPDF(type,options,uid,client,button)};
  }
 }catch(e){if(valid())for(const w of widgets)w.button.textContent='Checklist (PDF) – načtení selhalo'}
}

function renderTypeChecklist(parent,p,uid,client,current){
 const info=block(parent,'mh-checklist mh-check-print'),meta=p.source||{};
 make('h3',String(meta.title||'Aircraft Checklists'),info);
 const sub=make('p',[meta.manufacturer,'verze '+(meta.revision||'—')].filter(Boolean).join(' · '),info);sub.className='mp-muted';
 for(const value of [meta.applicability,meta.note])if(value){const n=make('p',String(value),info);n.className='mh-reference-note mp-muted'}
 const actions=make('div','',info);actions.className='mh-check-actions';
 const reset=make('button','Resetovat úkony',actions);reset.type='button';
 const print=make('button','Vytisknout checklist',actions);print.type='button';
 const progress=make('strong','',actions);
 const grid=make('div','',info);grid.className='mh-checklist-grid';const inputs=[];
 const update=()=>{progress.textContent=inputs.filter(x=>x.checked).length+' / '+inputs.length+' úkonů';for(const input of inputs)input.closest('label').classList.toggle('mh-done',input.checked)};
 for(const sec of p.sections||[]){
  const group=make('section','',grid);group.className='mh-check-group';make('h3',String(sec.title||''),group);
  const ref=make('small','Zdroj: PDF str. '+String(sec.page||'—'),group);ref.className='mp-muted';
  for(const row of sec.rows||[]){
   const label=make('label','',group);label.className='mh-check-row'+(row.highlight?' mh-critical':'');
   const input=make('input','',label);input.type='checkbox';input.onchange=update;inputs.push(input);
   make('span',String(row.label||''),label);make('strong',String(row.value||''),label);
  }
  if(sec.footer){const footer=make('div',String(sec.footer),group);footer.className='mh-check-footer'}
 }
 reset.onclick=()=>{for(const input of inputs)input.checked=false;update()};
 print.onclick=()=>{document.body.classList.add('mh-print-checklist');try{window.print()}finally{document.body.classList.remove('mh-print-checklist')}};
 update();
     const pdfActions=make('div','',info);pdfActions.className='mh-pdf-actions';
    const pdf=make('button','▤ Otevřít originální checklist (PDF) ↗',pdfActions);pdf.type='button';pdf.className='mh-open-type';
    const pdfStatus=make('p','',info);pdfStatus.className='mp-muted';pdfStatus.setAttribute('role','status');
    const pdfPath=typeof meta.pdf_path==='string'?meta.pdf_path:'';
    const allowedPath=pdfPath.startsWith(uid+'/')&&/\.pdf$/i.test(pdfPath)&&!pdfPath.split('/').some(part=>part==='..'||part==='.');
    pdf.disabled=!allowedPath;
    // Attach the exact original file from the user's device; no metadata edit privileges needed.
    if(allowedPath&&/^[a-f0-9]{64}$/.test(meta.pdf_sha256||'')&&pdfPath===uid+'/aircraft-manuals/'+meta.pdf_sha256+'.pdf'){
     const upload=make('button','Připojit originální PDF',pdfActions);upload.type='button';upload.className='mh-open-type';
     const picker=make('input','',pdfActions);picker.type='file';picker.accept='application/pdf,.pdf';picker.hidden=true;
     upload.onclick=()=>picker.click();
     picker.onchange=async()=>{
      const file=picker.files?.[0];picker.value='';if(!file||!current()||!info.isConnected)return;
      upload.disabled=true;pdf.disabled=true;pdfStatus.textContent='Ověřuji originál PDF…';
      try{
       if(file.size>25*1024*1024)throw Error('PDF je větší než 25 MB.');
       const buffer=await file.arrayBuffer();
       const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');
       if(sha!==meta.pdf_sha256)throw Error('Soubor neodpovídá zpracované příručce. Vyber přesný původní PDF soubor.');
       if(!current()||!info.isConnected||!info.contains(upload))return;
       pdfStatus.textContent='Nahrávám ověřený originál…';
       const bucket=client.storage.from('mypilot-private');
       const existing=await bucket.createSignedUrl(pdfPath,60);
       if(existing.error||!existing.data?.signedUrl){
        const {error}=await bucket.upload(pdfPath,new Blob([buffer],{type:'application/pdf'}),{contentType:'application/pdf',upsert:false});
        if(error){const check=await bucket.createSignedUrl(pdfPath,60);if(check.error||!check.data?.signedUrl)throw error}
       }
       if(current()&&info.contains(upload)){pdfStatus.textContent='Originál ověřen a uložen v soukromém úložišti.';upload.hidden=true}
      }catch(e){if(current()&&info.contains(upload))pdfStatus.textContent='PDF nelze připojit: '+(e.message||e)}
      finally{if(current()&&info.contains(upload)){upload.disabled=false;pdf.disabled=false}}
     };
     setTimeout(async()=>{
      if(!current()||!info.contains(upload))return;
      try{
       const result=await client.storage.from('mypilot-private').createSignedUrl(pdfPath,60);
       if(!current()||!info.contains(upload)||upload.disabled)return;
       const present=!result.error&&!!result.data?.signedUrl;upload.hidden=present;pdf.disabled=!present;
       pdfStatus.textContent=present?'Originální PDF je připojeno.':'Připoj původní soubor PDF, ze kterého byly údaje zpracovány.';
      }catch(e){if(current()&&info.contains(upload))pdfStatus.textContent='Stav PDF nelze ověřit; můžeš zkusit připojit originál.'}
     },0);
    }
    if(!allowedPath)pdfStatus.textContent='Originální PDF zatím není připojeno k této verzi.';
    pdf.onclick=async()=>{
     if(!allowedPath||!current()||!info.isConnected)return;
     // Open synchronously to avoid popup blockers; resolve a fresh private URL each time.
     const tab=window.open('about:blank','_blank');if(tab)tab.opener=null;
     pdf.disabled=true;pdfStatus.replaceChildren();pdfStatus.textContent='Otevírám PDF…';
     try{
      const {data:link,error}=await client.storage.from('mypilot-private').createSignedUrl(pdfPath,900);
      if(error)throw error;
      if(!current()||!info.isConnected||!info.contains(pdf)){if(tab&&!tab.closed)tab.close();return}
      if(!link?.signedUrl)throw Error('Odkaz není dostupný.');
      const url=new URL(link.signedUrl);if(url.protocol!=='https:')throw Error('Neplatný odkaz na PDF.');
      pdfStatus.replaceChildren();
      if(tab&&!tab.closed){tab.location.replace(url.href);pdfStatus.textContent='PDF otevřeno v nové kartě.'}
      else{const a=make('a','Otevřít PDF v nové kartě ↗',pdfStatus);a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.style.color='#99def5'}
     }catch(e){if(tab&&!tab.closed)tab.close();if(current()&&info.contains(pdf))pdfStatus.textContent='PDF nelze otevřít: '+(e.message||e)}
     finally{if(current()&&info.contains(pdf))pdf.disabled=false}
    };

 pdfStatus.classList.add('mh-pdf-status');
 // A directly attached PDF with matching SHA is the exact original for this interactive checklist.
 if(meta.pdf_sha256&&hangarType){
  const type=hangarType;
  client.from('mypilot_checklist_pdfs').select(quickPDFMeta).eq('user_id',uid).eq('type_key',hangarTypeKey(type)).eq('sha256',meta.pdf_sha256).maybeSingle().then(({data,error})=>{
   if(error||!data||!current()||!info.isConnected||hangarType!==type)return;
   pdfActions.replaceChildren();pdfActions.append(pdf);pdf.disabled=false;
   pdfStatus.textContent='Originální PDF je připojeno.';
   pdf.onclick=()=>openHangarPDF(type,[{...data,stored:true}],uid,client,pdf);
  }).catch(()=>{});
 }
}


/* Dual units for aircraft reference data. Preserve source strings and speed basis. */
function hangarDualUnits(value){
 const raw=String(value??'');
 const num=String.raw`(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:[.,]\d+)?`;
 const pattern=new RegExp(String.raw`(^|[^\p{L}\d.,])([−+-]?`+num+String.raw`(?:\s*(?:[–—-]|\/|×)\s*[−+-]?`+num+String.raw`)*)\s*(km\/h(?:\s+(?:IAS|CAS|TAS|EAS)(?:\s*\/\s*(?:IAS|CAS|TAS|EAS))?)?|KIAS|KCAS|KTAS|KEAS|knots?|kts?|ft\/min|fpm|m\/s|m\/min|ft|feet|m|cm|mm)(?![\p{L}\d²³/])`,'giu');
 return raw.replace(pattern,(all,prefix,amount,unit,offset)=>{
  const u=unit.toLowerCase().replace(/\s+/g,' ');
  // Skip compound ratios and existing paired speed/length expressions rather than imply an equivalence.
  if(/\/\s*$/.test(raw.slice(0,offset+prefix.length))&&u==='ft')return all;
  let factor,target;
  const basis=u.match(/^km\/h\s+(ias|cas|tas|eas)(?:\s*\/\s*(ias|cas|tas|eas))?$/);
  if(basis){factor=1/1.852;target='K'+basis[1].toUpperCase()+(basis[2]?' / K'+basis[2].toUpperCase():'')}
  else if(u==='km/h'){factor=1/1.852;target='kt'}
  else if(/^(kias|kcas|ktas|keas)$/.test(u)){factor=1.852;target='km/h '+u.slice(1).toUpperCase()}
  else if(/^(kt|kts|knot|knots)$/.test(u)){factor=1.852;target='km/h'}
  else if(u==='ft'||u==='feet'){factor=.3048;target='m'}
  else if(u==='m'||u==='cm'||u==='mm'){factor=(u==='m'?1:u==='cm'?.01:.001)/.3048;target='ft'}
  else if(u==='ft/min'||u==='fpm'){factor=.3048/60;target='m/s'}
  else if(u==='m/s'){factor=60/.3048;target='ft/min'}
  else if(u==='m/min'){factor=1/.3048;target='ft/min'}
  else return all;
  const converted=amount.replace(new RegExp(num,'g'),v=>{
   const n=Number(v.replace(/[ \u00a0\u202f]/g,'').replace(',','.'))*factor;
   return n.toLocaleString('cs-CZ',{maximumFractionDigits:2});
  });
  return all+' (≈ '+converted+' '+target+')';
 });
}
function hangarReferenceValue(cell,row){
 const original=[row.value,row.unit].filter(x=>x!=null&&String(x).trim()).join(' ')||'—';
 const dual=hangarDualUnits(original);
 if(dual!==original&&dual.startsWith(original+' (≈ ')){
  make('span',original,cell);
  const converted=make('small',dual.slice(original.length).trim(),cell);converted.className='mh-unit-converted';
 }else{make('span',dual,cell);}
}
style.textContent+='.mp-hangar .mh-unit-converted{display:block;color:#a8c9e6;font-size:12px;font-weight:500;line-height:1.45;margin-top:4px}.mp-hangar .mh-reference-table td{font-variant-numeric:tabular-nums}';

function renderHangarType(type){
 hangarType=type;shell.classList.add('mp-shell');root.replaceChildren();
 const d=make('div','',root);d.className='mp-dashboard mp-hangar';
 const back=make('button','← Zpět do MyHangar',d);back.type='button';back.className='mh-back mp-link';back.onclick=()=>{hangarType=null;hangarVariant=null;renderHangar()};
 hero(d,type,'Aircraft Type Dashboard · osobní nálet a reference z letové příručky.');
 const g=hangarGroups(flights,'type').find(x=>x.name===type);
 const metrics=make('div','',d);metrics.className='mh-kpis';
 stat(metrics,'Celkový nálet',fmt(g?.total||0)+' h','Na tomto typu');
 stat(metrics,'PIC',fmt(g?.pic||0)+' h','Pilot in Command');
 stat(metrics,'DUAL',fmt(g?.dual||0)+' h','Výcvik s instruktorem');
 stat(metrics,'Počet letů',g?.count||0,'Záznamy v Logbooku');
 stat(metrics,'Přistání',g?.landings||0,'Celkový počet');
 const regs=hangarGroups(flights.filter(f=>String(f.type||'Nezadáno').trim()===type),'registration').filter(x=>x.name&&x.name!=='Nezadáno');
 const fleet=block(d,'mh-source');make('h3','Letadla tohoto typu',fleet);make('p',regs.map(x=>x.name).join(' · ')||'Imatrikulace nejsou v Logbooku uvedeny.',fleet);
 const source=block(d,'mh-source');make('h3','Letová příručka · AFM / POH',source);
 const status=make('p','Načítám podklady…',source);status.className='mp-muted';
 const unitNote=make('p','Jednotky: originální údaje AFM + přibližné převody (≈) kt / km/h, ft / m a ft/min / m/s. IAS, CAS, TAS a EAS nejsou zaměnitelné; pro provozní limity používej originální hodnoty.',d);unitNote.className='mp-muted';
 const content=make('div','',d);content.className='mh-reference-grid';
 const warning=make('p','Studijní a referenční přehled. Pro skutečný let používej platnou schválenou příručku konkrétního letadla, její revize a doplňky; hodnoty se mohou lišit podle varianty, hmotnosti a konfigurace.',d);warning.className='mp-muted mh-reference-note';
 const cloud=window.MyPilotCloud,uid=cloud?.user?.id,client=cloud?.client;
 const current=()=>d.isConnected&&window.MyPilotCloud?.user?.id===uid;
 function renderSections(sections){
  content.replaceChildren();const remaining=Array.isArray(sections)?sections.filter(x=>x&&typeof x==='object'):[];
  const cards=hangarSectionDefs.map(([id,title,desc])=>({id,title,desc,section:remaining.find(s=>s.id===id)}));
  for(const s of remaining)if(!hangarSectionDefs.some(x=>x[0]===s.id)){const item={title:s.title||'Další informace',desc:'',section:s};if(s.id==='flight_planning')cards.unshift(item);else cards.push(item)}
  for(const item of cards){
   const c=block(content,'mh-reference');make('h3',item.title,c);
   const sec=item.section,rows=Array.isArray(sec?.rows)?sec.rows.filter(r=>r&&typeof r==='object'):[];
   if(!rows.length&&!sec?.note){const p=make('p','Zatím bez údajů z příručky. '+item.desc,c);p.className='mh-reference-empty';continue}
   if(rows.length){
    const wrap=make('div','',c);wrap.className='mp-table-wrap';
    const table=make('table','',wrap);table.className='mh-reference-table';
    const head=make('tr','',make('thead','',table));for(const name of ['Údaj / postup','Hodnota / jednotka','Podmínky','Zdroj / str.'])make('th',name,head);
    const body=make('tbody','',table);
    for(const row of rows){const tr=make('tr','',body);make('td',hangarDualUnits(row.label??'—'),tr);hangarReferenceValue(make('td','',tr),row);make('td',hangarDualUnits(row.conditions??'—'),tr);make('td',String(row.page??'Neuvedeno'),tr)}
   }
   if(sec?.note){const n=make('p',String(sec.note),c);n.className='mh-reference-note'}
  }
 }
 renderSections([]);
 if(!uid||!client){status.textContent='Pro zobrazení uložených příruček se přihlas.';return}
 setTimeout(async()=>{
  if(!current())return;
  try{
   const {data:profiles,error}=await client.from('mypilot_aircraft_type_manuals').select('id,variant,source,sections').eq('user_id',uid).eq('type_key',hangarTypeKey(type)).order('variant');
   if(error)throw error;if(!current())return;
   const data=(profiles||[]).filter(p=>p.source?.kind!=='checklist');
   const checklists=(profiles||[]).filter(p=>p.source?.kind==='checklist');
   if(checklists.length){const checklistHost=make('section','');checklistHost.className='mp-dashboard';d.insertBefore(checklistHost,content);make('h2','Aircraft Checklists',checklistHost);for(const p of checklists)renderTypeChecklist(checklistHost,p,uid,client,current)}
   if(!data?.length){status.textContent='Příručka pro tento typ zatím nebyla zpracována. Po dodání příručky budou doplněny údaje v jednotlivých sekcích.';const pending=make('button','▤ Otevřít originální příručku (PDF) ↗',source);pending.type='button';pending.className='mh-open-type';pending.disabled=true;return}
   status.remove();
   const label=make('label','Varianta / verze příručky',source),select=make('select','',label);
   for(const p of data){const option=make('option',p.variant,select);option.value=p.id}
   const info=make('div','',source);info.className='mh-source';
   function selectProfile(id){
    const p=data.find(x=>x.id===id);if(!p)return;hangarVariant=id;info.replaceChildren();
    const meta=p.source||{};
    make('strong',String(meta.title||'Letová příručka'),info);
    for(const [name,value] of [['Výrobce',meta.manufacturer],['Dokument',meta.document_number],['Revize',meta.revision],['Datum',meta.date],['Platnost / konfigurace',meta.applicability],['Poznámka',meta.note]])if(value){const line=make('p',name+': '+String(value),info);line.className='mp-muted'}
    const pdfActions=make('div','',info);pdfActions.className='mh-pdf-actions';
    const pdf=make('button','▤ Otevřít originální příručku (PDF) ↗',pdfActions);pdf.type='button';pdf.className='mh-open-type';
    const pdfStatus=make('p','',info);pdfStatus.className='mp-muted';pdfStatus.setAttribute('role','status');
    const pdfPath=typeof meta.pdf_path==='string'?meta.pdf_path:'';
    const allowedPath=pdfPath.startsWith(uid+'/')&&/\.pdf$/i.test(pdfPath)&&!pdfPath.split('/').some(part=>part==='..'||part==='.');
    pdf.disabled=!allowedPath;
    // Attach the exact original file from the user's device; no metadata edit privileges needed.
    if(allowedPath&&/^[a-f0-9]{64}$/.test(meta.pdf_sha256||'')&&pdfPath===uid+'/aircraft-manuals/'+meta.pdf_sha256+'.pdf'){
     const upload=make('button','Připojit originální PDF',pdfActions);upload.type='button';upload.className='mh-open-type';
     const picker=make('input','',pdfActions);picker.type='file';picker.accept='application/pdf,.pdf';picker.hidden=true;
     upload.onclick=()=>picker.click();
     picker.onchange=async()=>{
      const file=picker.files?.[0];picker.value='';if(!file||!current()||hangarVariant!==id)return;
      upload.disabled=true;pdf.disabled=true;pdfStatus.textContent='Ověřuji originál PDF…';
      try{
       if(file.size>25*1024*1024)throw Error('PDF je větší než 25 MB.');
       const buffer=await file.arrayBuffer();
       const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');
       if(sha!==meta.pdf_sha256)throw Error('Soubor neodpovídá zpracované příručce. Vyber přesný původní PDF soubor.');
       if(!current()||hangarVariant!==id||!info.contains(upload))return;
       pdfStatus.textContent='Nahrávám ověřený originál…';
       const bucket=client.storage.from('mypilot-private');
       const existing=await bucket.createSignedUrl(pdfPath,60);
       if(existing.error||!existing.data?.signedUrl){
        const {error}=await bucket.upload(pdfPath,new Blob([buffer],{type:'application/pdf'}),{contentType:'application/pdf',upsert:false});
        if(error){const check=await bucket.createSignedUrl(pdfPath,60);if(check.error||!check.data?.signedUrl)throw error}
       }
       if(current()&&info.contains(upload)){pdfStatus.textContent='Originál ověřen a uložen v soukromém úložišti.';upload.hidden=true}
      }catch(e){if(current()&&info.contains(upload))pdfStatus.textContent='PDF nelze připojit: '+(e.message||e)}
      finally{if(current()&&info.contains(upload)){upload.disabled=false;pdf.disabled=false}}
     };
     setTimeout(async()=>{
      if(!current()||!info.contains(upload))return;
      try{
       const result=await client.storage.from('mypilot-private').createSignedUrl(pdfPath,60);
       if(!current()||!info.contains(upload)||upload.disabled)return;
       const present=!result.error&&!!result.data?.signedUrl;upload.hidden=present;pdf.disabled=!present;
       pdfStatus.textContent=present?'Originální PDF je připojeno.':'Připoj původní soubor PDF, ze kterého byly údaje zpracovány.';
      }catch(e){if(current()&&info.contains(upload))pdfStatus.textContent='Stav PDF nelze ověřit; můžeš zkusit připojit originál.'}
     },0);
    }
    if(!allowedPath)pdfStatus.textContent='Originální PDF zatím není připojeno k této revizi.';
    pdf.onclick=async()=>{
     if(!allowedPath||!current()||hangarVariant!==id)return;
     // Open synchronously to avoid popup blockers; resolve a fresh private URL each time.
     const tab=window.open('about:blank','_blank');if(tab)tab.opener=null;
     pdf.disabled=true;pdfStatus.replaceChildren();pdfStatus.textContent='Otevírám PDF…';
     try{
      const {data:link,error}=await client.storage.from('mypilot-private').createSignedUrl(pdfPath,900);
      if(error)throw error;
      if(!current()||hangarVariant!==id||!info.contains(pdf)){if(tab&&!tab.closed)tab.close();return}
      if(!link?.signedUrl)throw Error('Odkaz není dostupný.');
      const url=new URL(link.signedUrl);if(url.protocol!=='https:')throw Error('Neplatný odkaz na PDF.');
      pdfStatus.replaceChildren();
      if(tab&&!tab.closed){tab.location.replace(url.href);pdfStatus.textContent='PDF otevřeno v nové kartě.'}
      else{const a=make('a','Otevřít PDF v nové kartě ↗',pdfStatus);a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.style.color='#99def5'}
     }catch(e){if(tab&&!tab.closed)tab.close();if(current()&&info.contains(pdf))pdfStatus.textContent='PDF nelze otevřít: '+(e.message||e)}
     finally{if(current()&&info.contains(pdf))pdf.disabled=false}
    };
    renderSections(p.sections);
   }
   select.value=data.some(x=>x.id===hangarVariant)?hangarVariant:data[0].id;select.onchange=()=>selectProfile(select.value);selectProfile(select.value);
  }catch(e){if(current())status.textContent='Příručku nelze načíst: '+(e.message||e)}
 },0);
}
function refreshHangar(){if(hangarType!==null)renderHangarType(hangarType);else renderHangar()}

function renderHangar(){
 shell.classList.add('mp-shell');root.replaceChildren();
 const d=make('div','',root);d.className='mp-dashboard mp-hangar';
 hero(d,'MyHangar','Můj hangár · letadla, nálet a osobní statistiky z Logbooku.');
 const registrations=hangarGroups(flights,'registration'),types=hangarGroups(flights,'type');
 const totals=registrations.reduce((a,g)=>({total:a.total+g.total,pic:a.pic+g.pic,dual:a.dual+g.dual,count:a.count+g.count,landings:a.landings+g.landings}),{total:0,pic:0,dual:0,count:0,landings:0});
 const metrics=make('div','',d);metrics.className='mh-kpis';
 stat(metrics,'Celkový nálet',fmt(totals.total)+' h','Všechny záznamy');
 stat(metrics,'Letadla',registrations.filter(g=>g.name&&g.name!=='Nezadáno').length,'Unikátní imatrikulace');
 stat(metrics,'Typy letadel',types.filter(g=>g.name&&g.name!=='Nezadáno').length,'Unikátní typy');
 stat(metrics,'Počet letů',totals.count,'Záznamy v Logbooku');
 stat(metrics,'PIC',fmt(totals.pic)+' h','Pilot in Command');
 stat(metrics,'DUAL',fmt(totals.dual)+' h','Výcvik s instruktorem');
 stat(metrics,'Přistání',totals.landings,'Celkový počet');
 const charts=make('div','',d);charts.className='mh-charts';
 for(const [title,groups] of [['Nálet podle imatrikulace',registrations],['Nálet podle typu',types]]){
  const chart=block(charts);make('h3',title,chart);
  const sorted=[...groups].sort((a,b)=>b.total-a.total),max=Math.max(1,...sorted.map(g=>g.total));
  if(!sorted.length){make('p','Zatím žádné lety.',chart);continue}
  for(const g of sorted){
   const row=make('div','',chart);row.className='mh-chart-row';
   const label=make('div','',row);label.className='mh-chart-label';make('span',g.name||'Nezadáno',label);make('b',fmt(g.total)+' h',label);
   const track=make('div','',row);track.className='mh-chart-track';track.setAttribute('aria-hidden','true');
   const fill=make('div','',track);fill.className='mh-chart-fill';fill.style.width=Math.max(0,Math.min(100,100*g.total/max))+'%';
  }
 }
 const cloud=window.MyPilotCloud,uid=cloud?.user?.id,client=cloud?.client;
 const photoWidgets=new Map(),planningWidgets=[],quickPDFWidgets=[];
 for(const [label,sub,groups,isRegistration] of [['By Registration','Podle imatrikulace · malá fotografie každého letadla',registrations,true],['By Type','Podle typu letadla',types,false]]){
  const h=make('div','',d);h.className='mh-heading';make('h2',label,h);const note=make('span',sub,h);note.className='mp-muted';
  const list=make('div','',d);list.className='mh-list';
  if(!groups.length){const empty=block(list);make('h3','Zatím žádné lety',empty);make('p','Importuj Logbook.',empty);continue}
  for(const g of groups){
   const c=block(list,'mh-aircraft'),head=make('div','',c);head.className='mh-header';
   const thumb=make('div','✈',head);thumb.className='mh-thumb';thumb.setAttribute('aria-hidden','true');
   const name=make('div','',head);name.className='mh-name';make('h3',g.name||'Nezadáno',name);
   const detail=make('small',isRegistration?([...g.types].join(' · ')||'Typ nezadán'):'Typ letadla',name);detail.className='mp-muted';
   const numbers=make('div','',c);numbers.className='mh-numbers';
   for(const [k,v] of [['Total Time',fmt(g.total)+' h'],['PIC',fmt(g.pic)+' h'],['DUAL',fmt(g.dual)+' h'],['Letů',g.count],['Přistání',g.landings]]){
    const cell=make('div','',numbers);make('span',k,cell);make('strong',String(v),cell);
   }
   const planSlot=make('small','',c);planSlot.className='mp-muted';planSlot.hidden=true;planningWidgets.push({slot:planSlot,types:isRegistration?[...g.types]:[g.name]});
   if(!isRegistration){
    if(g.name&&g.name!=='Nezadáno'){
     c.classList.add('mh-type-link');
     const openType=()=>{hangarVariant=null;renderHangarType(g.name);d.isConnected||window.scrollTo(0,0)};
     const go=make('button','Otevřít dashboard typu →',c);go.type='button';go.className='mh-open-type';go.setAttribute('aria-label','Otevřít dashboard typu '+g.name);go.onclick=openType;
     const quick=make('button',uid?'Načítám checklist (PDF)…':'Checklist (PDF) – přihlas se',c);quick.type='button';quick.className='mh-open-type';quick.disabled=true;
     quick.setAttribute('aria-label','Otevřít checklist (PDF) – '+g.name);
     const quickNote=make('small','',c);quickNote.className='mh-quick-pdf-note';
     quickPDFWidgets.push({type:g.name,button:quick,note:quickNote});
     c.onclick=e=>{if(!e.target.closest('button'))openType()};
    }
    continue;
   }
   if(!g.name||g.name==='Nezadáno')continue;
   const actions=make('div','',c);actions.className='mh-photo-actions';
   const choose=make('button','+ Přidat fotografii',actions);choose.type='button';choose.className='mp-link';choose.disabled=true;
   const remove=make('button','Odebrat',actions);remove.type='button';remove.className='mp-link';remove.hidden=true;remove.disabled=true;
   const input=make('input','',actions);input.type='file';input.accept='image/*';input.hidden=true;
   const status=make('small',uid?'Načítám fotografii…':'Pro uložení fotografie se přihlas.',c);status.className='mh-photo-status';
   const sameUser=()=>window.MyPilotCloud?.user?.id===uid;
   const paint=value=>{
    thumb.replaceChildren();if(value&&value.startsWith('data:image/jpeg;base64,')){const im=make('img','',thumb);im.src=value;im.alt='';thumb.removeAttribute('aria-hidden');im.alt='Fotografie '+g.name;choose.textContent='Změnit fotografii';remove.hidden=false}
    else{thumb.textContent='✈';thumb.setAttribute('aria-hidden','true');choose.textContent='+ Přidat fotografii';remove.hidden=true}
    choose.disabled=false;remove.disabled=false;status.textContent='';
   };
   photoWidgets.set(g.name,{paint,status,choose,remove});
   if(!uid||!client)continue;
   choose.onclick=()=>input.click();
   input.onchange=async()=>{
    const file=input.files?.[0];input.value='';if(!file||!sameUser())return;
    choose.disabled=true;remove.disabled=true;status.textContent='Ukládám fotografii…';
    try{
     const thumbnail=await hangarThumbnail(file);if(!sameUser())throw Error('Přihlášení se změnilo.');
     const {error}=await client.from('mypilot_aircraft_photos').upsert({user_id:uid,registration:g.name,thumbnail},{onConflict:'user_id,registration'});
     if(error)throw error;if(sameUser()&&d.isConnected)paint(thumbnail);
    }catch(e){if(d.isConnected)status.textContent='Fotografii nelze uložit: '+(e.message||e)}
    finally{if(sameUser()){choose.disabled=false;remove.disabled=false}}
   };
   remove.onclick=async()=>{
    if(!sameUser()||!confirm('Odebrat fotografii letadla '+g.name+'?'))return;
    choose.disabled=true;remove.disabled=true;status.textContent='Odebírám fotografii…';
    try{const {error}=await client.from('mypilot_aircraft_photos').delete().eq('user_id',uid).eq('registration',g.name);if(error)throw error;if(sameUser()&&d.isConnected)paint(null)}
    catch(e){if(d.isConnected)status.textContent='Fotografii nelze odebrat: '+(e.message||e)}
    finally{if(sameUser()){choose.disabled=false;remove.disabled=false}}
   };
  }
 }
 loadHangarPDFLinks(quickPDFWidgets,uid,client,d);
 if(uid&&client&&planningWidgets.length&&window.MyPilotPlanning){(async()=>{try{const {data,error}=await client.from('mypilot_aircraft_type_manuals').select('type_key,source,sections').eq('user_id',uid);if(error||!d.isConnected||window.MyPilotCloud?.user?.id!==uid)return;for(const w of planningWidgets){let profiles=w.types.map(t=>window.MyPilotPlanning.profile(t,data)).filter(Boolean);if(profiles.length!==1||w.types.length!==1)continue;let p=profiles[0];w.slot.textContent='Flight Planning · '+[p.cruiseKias?p.cruiseKias+' KIAS / '+(p.cruiseKias*1.852).toLocaleString('cs-CZ',{maximumFractionDigits:1})+' km/h IAS':'',p.rpm?p.rpm+' RPM':'',p.burnLph+' l/h'].filter(Boolean).join(' · ');w.slot.hidden=false}}catch{}})()}
 if(uid&&client&&photoWidgets.size){
  setTimeout(async()=>{
   if(!d.isConnected||window.MyPilotCloud?.user?.id!==uid)return;
   try{
    const found=new Map();
    for(let start=0;;start+=100){
     const {data,error}=await client.from('mypilot_aircraft_photos').select('registration,thumbnail').eq('user_id',uid).order('registration').range(start,start+99);
     if(error)throw error;for(const p of data||[])found.set(p.registration,p.thumbnail);
     if(!d.isConnected||window.MyPilotCloud?.user?.id!==uid)return;
     if(!data||data.length<100)break;
    }
    for(const [key,w] of photoWidgets)w.paint(found.get(key));
   }catch(e){if(d.isConnected)for(const w of photoWidgets.values())w.status.textContent='Fotografie nelze načíst: '+(e.message||e)}
  },0);
 }
}

function open(name,plannedEvent){
if(name==='Licences & Documents')name='Pilot Records';
const currentLink=location.hash.slice(1);
if((comLinks.includes(currentLink)||currentLink===radioToolLink)&&currentLink!==plannedEvent){
  history.replaceState(history.state,'',name==='Study'?'#study':location.pathname+location.search);
}
if(location.hash==='#'+generalFlying.link&&(name!=='Study'||plannedEvent!==generalFlying.link)){
  history.replaceState(history.state,'',name==='Study'?'#study':location.pathname+location.search);
}
activePage=name;if(name!=='Study')shell.classList.remove('mp-shell');root.replaceChildren();root.hidden=name==='Logbook';log.hidden=name!=='Logbook';for(const b of nav.children)b.classList.toggle('active',b.textContent===name);if(name==='Logbook'){document.querySelector('#nav').hidden=false;render();if(plannedEvent?.kind==='flight'){const form=document.querySelector('#form');document.querySelector('#add').click();form.dataset.profileEventId=plannedEvent.id;const start=new Date(plannedEvent.start),end=new Date(plannedEvent.end),values={category:plannedEvent.category,date:start.toISOString().slice(0,10),type:plannedEvent.type,registration:plannedEvent.registration,dep:plannedEvent.dep,arr:plannedEvent.arr,off:start.toISOString().slice(11,16),on:end.toISOString().slice(11,16),pilot:'',instructor:plannedEvent.instructor,notes:plannedEvent.notes};for(const [k,v] of Object.entries(values))if(form.elements[k])form.elements[k].value=v||'';form.elements.total.value=0;form.scrollIntoView({block:'start'});alert('Před uložením doplň skutečné časy, nálet, PIC/DUAL a přistání. Plánované hodnoty nejsou potvrzené.')}return}if(name!=='Home'&&name!=='Study'&&name!=='MyHangar'&&name!=='Preflight Briefing'&&name!=='My Profile'&&name!=='Pilot Records')make('h2',name,root);
if(name==='Home'){window.renderMyPilotDashboard(root,{flights,navigate:open});}
if(name==='MyHangar'){hangarType=null;hangarVariant=null;renderHangar();}
if(name==='Study'){studyScope=studyLinks.get(plannedEvent)||null;renderStudy();}
if(name==='Preflight Briefing'){shell.classList.add('mp-shell');window.renderMyPilotPreflight(root,flights,plannedEvent);}
if(name==='Meteo')make('article','V procesu',root);
if(name==='Flight Tools'){const e=card('Flight Time Calculator','Zadej každý čas HH:MM na samostatný řádek.');const t=make('textarea','',e);t.placeholder='1:25\n0:48';t.rows=6;const out=make('strong','0:00',e);t.oninput=()=>{let sum=0;for(const l of t.value.split(/\n/).map(x=>x.trim()).filter(Boolean)){const m=l.match(/^(\d+):([0-5]\d)$/);if(!m){out.textContent='Neplatný čas: '+l;return}sum+=Number(m[1])*60+Number(m[2]);}out.textContent=Number.isSafeInteger(sum)?fmt(sum):'Příliš velký součet';};const durationCard=card('Flight Duration Calculator','Rozdíl mezi vzletem a přistáním v HH:MM a desetinných hodinách.');const times=document.createElement('div');times.className='grid';durationCard.append(times);const timeField=label=>{const l=make('label',label,times),i=make('input','',l);i.type='time';return i};const takeoff=timeField('Takeoff time'),landing=timeField('Landing time');const result=make('strong','—',durationCard),decimal=make('p','',durationCard),note=make('small','',durationCard);const calc=()=>{if(!takeoff.value||!landing.value){result.textContent='—';decimal.textContent='';note.textContent='';return}const minutes=v=>{const [h,m]=v.split(':').map(Number);return h*60+m};const a=minutes(takeoff.value),b=minutes(landing.value),n=(b-a+1440)%1440;result.textContent=fmt(n)+' h';decimal.textContent=(n/60).toLocaleString('cs-CZ',{maximumFractionDigits:4})+' h (desetinné)';note.textContent=b<a?'Přistání následující den; výsledek je zaokrouhlen na nejvýše 4 desetinná místa.':'Desetinný výsledek zaokrouhlen na nejvýše 4 desetinná místa.'};takeoff.oninput=landing.oninput=calc;const clear=make('button','Reset',durationCard);clear.onclick=()=>{takeoff.value=landing.value='';calc()};window.ullAssistant(root);if(typeof window.renderMyPilotFlightTools==='function'){const ull=[...root.children].filter(n=>n!==e&&n!==durationCard&&n.tagName!=='H2');window.renderMyPilotFlightTools(root,{time:e,duration:durationCard,ull,getFlights:()=>flights,radio:!!radioToolLink&&plannedEvent===radioToolLink});}}
if(name==='Pilot Records'){
 window.documentVault(root,'licences',null,{tab:plannedEvent?.tab||plannedEvent,record:plannedEvent?.record});
 nav.querySelector('.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
 window.scrollTo(0,0);
}
if(name==='My Profile'){shell.classList.add('mp-shell');window.renderMyPilotProfile(root,{getFlights:()=>flights,navigate:open,focusEvent:plannedEvent?.id});}
if(name==='Settings'){
 const notices=card('Centrum oznámení','Připomínky, týdenní a měsíční souhrny, klidové hodiny a zařízení.');
 make('button','Nastavení oznámení',notices).onclick=()=>window.MyPilotNotices?.open();
 card('Lokální data','Import a export jsou v sekci Logbook. Data se nesynchronizují mezi zařízeními.');}
}
for(const n of ['Home','Logbook','Study','MyHangar','Preflight Briefing','Flight Tools','Meteo','Pilot Records','My Profile','Settings']){const b=make('button',n,nav);b.onclick=()=>open(n)}window.MyPilotNavigate=open;window.addEventListener('mypilot:flights-changed',()=>{if(activePage==='Home')open('Home');else if(activePage==='MyHangar')refreshHangar();else if(activePage==='My Profile')window.MyPilotRefreshProfile?.()});window.addEventListener('mypilot-cloud-ready',()=>{if(activePage==='Home')open('Home');else if(activePage==='My Profile')setTimeout(()=>{if(activePage==='My Profile')open('My Profile')},0);else if(activePage==='Study'&&!comLinks.includes(studyScope))renderStudy();else if(activePage==='MyHangar')refreshHangar();else if(activePage==='Preflight Briefing')open('Preflight Briefing');else if(activePage==='Flight Tools')setTimeout(()=>{if(activePage==='Flight Tools')open('Flight Tools',location.hash.slice(1)===radioToolLink?radioToolLink:undefined)},0)});
const openStudyLink=()=>{const key=location.hash.slice(1);
if(key&&key===radioToolLink){open('Flight Tools',key);window.scrollTo(0,0);return true}
if(key==='study'||studyLinks.has(key)){open('Study',key);window.scrollTo(0,0);return true}return false};
window.addEventListener('hashchange',openStudyLink);
if(!openStudyLink())open('Home');
})();
