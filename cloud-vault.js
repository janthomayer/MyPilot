/* Signed-in cloud document vault; keeps legacy IndexedDB intact. */
window.cloudVault=async function(root,kind){
const ctx=window.MyPilotCloud,db=ctx.client,user=ctx.user;
const add=(tag,text,parent=root)=>{const a=document.createElement(tag);a.textContent=text||'';parent.append(a);return a};
const article=add('article','');add('h3',kind==='study'?'Study · Cloud':'Licences & Documents · Cloud',article);
const msg=add('p','Načítám dokumenty…',article),items=add('section','',article);
const backup=add('button','Zobrazit lokální archív na tomto zařízení',article);
backup.onclick=()=>window.localDocumentVault(root,kind);
const form=add('form','',article);
const field=(label,type,required=false)=>{const l=add('label',label,form),v=add('input','',l);v.type=type;v.required=required;return v};
const title=field('Název','text',true),category=field(kind==='study'?'Kategorie / předmět':'Druh dokladu','text',true);
const issued=kind==='licences'?field('Vystavení průkazu','date'):null;
const expiry=kind==='licences'?field('Platnost do','date'):null;
const unlimited=kind==='licences'?field('Neomezená platnost','checkbox'):null;
const file=field('Přílohy (PDF, obrázky, TXT, DOCX; max. 25 MB na soubor)','file');
file.multiple=true;file.accept='.pdf,.jpg,.jpeg,.png,.webp,.txt,.docx';
let edited=null,oldFiles=[];
const submit=add('button','Uložit do cloudu',form);
const status=d=>{if(!d)return 'Nezadáno';const today=new Date(),date=new Date(d+'T00:00:00');const days=Math.round((date-today)/86400000);return days<0?'🔴 Po termínu':days<=30?'🟠 Do 30 dní':days<=60?'🟡 Do 60 dní':'🟢 Platné'};

function renderPplAcademy(records){
  const academy=add('section','',items);
  academy.className='ppl-academy';
  const style=add('style','',academy);
  style.textContent='.ppl-academy{--ppl-accent:#76bdff;min-width:0}.ppl-academy .ppl-top{padding:18px;border:1px solid #40536a;border-radius:16px;background:linear-gradient(140deg,#172e48,#142235)}.ppl-academy .ppl-top h2{margin:0 0 6px;font-size:24px}.ppl-academy .ppl-subjects{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:8px;margin:14px 0}.ppl-academy .ppl-subjects button{text-align:left;white-space:normal;min-height:62px}.ppl-academy .ppl-subjects button small{display:block;margin-top:5px}.ppl-academy button[aria-pressed=true]{background:#2468b5;border-color:#76bdff}.ppl-academy .ppl-tools{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.ppl-academy .ppl-tools input{flex:1;min-width:min(100%,190px)}.ppl-academy .ppl-item{margin:10px 0;padding:16px;border:1px solid #40536a;border-radius:12px;background:#101d2e;overflow-wrap:anywhere}.ppl-academy .ppl-item h3{font-size:17px;margin:0 0 10px}.ppl-academy .ppl-body{white-space:pre-wrap;line-height:1.65;margin:10px 0}.ppl-academy .ppl-note{color:#e6c891;font-size:13px;line-height:1.5}.ppl-academy .ppl-progress{height:6px;border-radius:4px;background:#304157;overflow:hidden;margin:10px 0}.ppl-academy .ppl-progress span{display:block;height:100%;background:#76bdff}.ppl-academy summary{cursor:pointer;color:#a6d4ff}.ppl-academy .ppl-footer{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:12px 0}';
  const top=add('div','',academy);top.className='ppl-top';
  add('h2','MyPilot Academy · PPL(A) / GA',top);
  add('p','Teorie, souvislosti a procvičování v devíti předmětech.',top);
  const groups=new Map();
  for(const d of records){
    const subject=d.category.replace(/^PPL\(A\) \/ GA \/ /,'');
    if(!groups.has(subject))groups.set(subject,[]);
    const study=(d.files||[]).find(f=>f.type==='study_cards');
    if(study)groups.get(subject).push({doc:d,study});
  }
  const subjects=[...groups.keys()].sort((a,b)=>a.localeCompare(b,'cs'));
  let selected=subjects[0],mode='lessons',page=0;const pageSize=8;
  const progressKey='mypilot-ppl-progress-v1:'+user.id;let progress={};
  try{const saved=JSON.parse(localStorage.getItem(progressKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))progress=saved}catch{}
  const subjectList=add('div','',academy);subjectList.className='ppl-subjects';
  const subjectButtons=new Map();
  const heading=add('h3','',academy),meta=add('p','',academy),bar=add('div','',academy);bar.className='ppl-progress';const fill=add('span','',bar);
  const notice=add('p','Zdrojové materiály nejsou úplně odborně ověřeny. Otázky bez ověřeného klíče se nehodnotí. Pro skutečný let používej aktuální předpisy, AFM/POH a postupy instruktora.',academy);notice.className='ppl-note';
  const modes=add('div','',academy);modes.className='ppl-tools';
  const modeButtons=new Map();
  const tools=add('div','',academy);tools.className='ppl-tools';
  const search=add('input','',tools);search.type='search';search.placeholder='Hledat v předmětu…';search.setAttribute('aria-label','Hledat v předmětu');
  const filter=add('select','',tools);filter.setAttribute('aria-label','Filtr studia');for(const [v,t] of [['all','Vše'],['new','Neprostudované'],['review','K opakování']]){const o=add('option',t,filter);o.value=v;}
  const count=add('p','',academy),body=add('section','',academy),footer=add('div','',academy);footer.className='ppl-footer';
  const prev=add('button','← Předchozí',footer),position=add('small','',footer),next=add('button','Další →',footer);
  for(const b of [prev,next])b.type='button';
  function classify(d,study){
    if(d.title.startsWith('Učebnice – '))return 'lessons';
    if(d.title.startsWith('Výklad k otázkám – '))return 'explanations';
    if(d.title.endsWith(' – zdrojové otázky k ověření'))return 'questions';
    return study.review_status==='partial_editorial_review'?'practice':'lessons';
  }
  const entries=subject=> (groups.get(subject)||[]).flatMap(({doc,study})=>(Array.isArray(study.cards)?study.cards:[]).map((card,i)=>({doc,study,card,key:doc.id+':'+(card.source_question_number??card.source_page??i)+':'+i,mode:classify(doc,study)})));
  const all=subjects.flatMap(entries);
  const summary=add('small','',top);
  summary.textContent=subjects.length+' předmětů · '+all.filter(e=>e.mode==='questions').length+' zdrojových otázek · soukromé cloudové učivo';
  function updateProgress(){
    const a=entries(selected),done=a.filter(e=>progress[e.key]==='done').length;
    meta.textContent=done+' / '+a.length+' položek označeno jako prostudované na tomto zařízení';
    fill.style.width=(a.length?done/a.length*100:0)+'%';
  }
  function mark(key,value){progress[key]=progress[key]===value?undefined:value;try{localStorage.setItem(progressKey,JSON.stringify(progress))}catch{}draw();}
  const modeNames=[['lessons','Učebnice'],['explanations','Výklady'],['questions','Testové otázky'],['practice','Kartičky · dílčí revize']];
  for(const [v,t] of modeNames){const b=add('button',t,modes);b.type='button';b.onclick=()=>{mode=v;page=0;draw()};modeButtons.set(v,b);}
  for(const subject of subjects){const b=add('button','',subjectList);b.type='button';add('span',subject,b);add('small',entries(subject).filter(e=>e.mode==='questions').length+' otázek',b);b.onclick=()=>{selected=subject;search.value='';filter.value='all';page=0;const a=entries(subject);mode=a.some(e=>e.mode==='lessons')?'lessons':a.some(e=>e.mode==='explanations')?'explanations':'questions';draw()};subjectButtons.set(subject,b);}
  function paragraph(text,parent){if(!text)return;const p=add('p',text,parent);p.className='ppl-body';}
  function draw(){
    heading.textContent=selected||'Žádný předmět';updateProgress();
    for(const [k,b] of subjectButtons)b.setAttribute('aria-pressed',String(k===selected));
    const a=entries(selected);
    for(const [k,b] of modeButtons){const n=a.filter(e=>e.mode===k).length;b.textContent=modeNames.find(x=>x[0]===k)[1]+' ('+n+')';b.setAttribute('aria-pressed',String(k===mode));}
    const term=search.value.trim().toLocaleLowerCase('cs');const matches=a.filter(e=>e.mode===mode&&[e.card.question,e.card.answer,e.card.explanation,e.doc.title].join(' ').toLocaleLowerCase('cs').includes(term)&&(filter.value==='all'||(filter.value==='new'?!progress[e.key]:progress[e.key]==='review')));
    const pages=Math.max(1,Math.ceil(matches.length/pageSize));page=Math.max(0,Math.min(page,pages-1));body.replaceChildren();
    count.textContent=matches.length+' položek · '+(mode==='questions'?'zdrojová banka, bez hodnocení':mode==='practice'?'dílčí odborná revize':'studijní text');
    if(!matches.length)add('p','V tomto režimu nejsou žádné položky odpovídající filtru. Vyber jinou záložku nebo změň hledání.',body);
    for(const e of matches.slice(page*pageSize,(page+1)*pageSize)){
      const c=e.card,item=add('section','',body);item.className='ppl-item';add('h3',c.question,item);
      add('small',e.doc.title+(c.source_page?' · str. '+c.source_page:''),item);
      if(e.mode==='practice'){const d=add('details','',item);add('summary','Odhalit odpověď',d);paragraph(c.answer,d);paragraph(c.explanation,d);}
      else if(e.mode==='questions'){paragraph(c.answer,item);const d=add('details','',item);add('summary',c.linked_source?'Zobrazit propojený výklad':'Informace o zdroji',d);paragraph(c.explanation,d);if(c.linked_source)add('small',c.linked_source,d);}
      else {paragraph(c.answer,item);if(e.mode==='explanations'){const d=add('details','',item);add('summary','Původní možnosti a doplňující text',d);paragraph(c.explanation,d);}}
      if(e.mode!=='practice'){const warning=add('small','Zdrojový obsah · k odborné revizi',item);warning.className='ppl-note';}
      const actions=add('div','',item);actions.className='ppl-tools';
      for(const [v,t] of [['done','✓ Prostudováno'],['review','↻ Zopakovat']]){const b=add('button',t,actions);b.type='button';b.setAttribute('aria-pressed',String(progress[e.key]===v));b.onclick=()=>mark(e.key,v);}
    }
    prev.disabled=page===0;next.disabled=page>=pages-1;position.textContent=(page+1)+' / '+pages;
  }
  search.oninput=()=>{page=0;draw()};filter.onchange=()=>{page=0;draw()};prev.onclick=()=>{page--;draw();heading.scrollIntoView({block:'nearest'})};next.onclick=()=>{page++;draw();heading.scrollIntoView({block:'nearest'})};
  if(selected){const a=entries(selected);mode=a.some(e=>e.mode==='lessons')?'lessons':a.some(e=>e.mode==='explanations')?'explanations':'questions';}draw();
}

async function refresh(){const {data,error}=await db.from('mypilot_documents').select('*').eq('kind',kind).order('updated_at',{ascending:false});
if(error){msg.textContent='Nelze načíst: '+error.message;return}
msg.textContent='✓ Uloženo soukromě v cloudu · '+data.length+' položek';items.replaceChildren();
if(kind==='study')data.sort((a,b)=>a.category.localeCompare(b.category,'cs'));
const ppl=kind==='study'?data.filter(d=>d.category.startsWith('PPL(A) / GA / ')&&(d.files||[]).some(f=>f.type==='study_cards')):[];
if(ppl.length)renderPplAcademy(ppl);
const pplIds=new Set(ppl.map(d=>d.id));
for(const d of data){if(pplIds.has(d.id))continue;const study=(d.files||[]).find(f=>f.type==='study_cards');if(kind==='study'&&study){const chapter=add('details','',items);chapter.style.cssText='padding:16px;margin:12px 0;border:1px solid #64748b;border-radius:12px';const heading=add('summary',d.category+' · '+study.cards.length+' otázek',chapter);heading.style.cursor='pointer';add('p','Zdroj: '+study.source,chapter);add('small','Převzato z podkladů; odborná správnost a aktuálnost předpisů zatím neověřena.',chapter);const search=add('input','',chapter);search.placeholder='Hledat v kapitole';search.style.width='100%';const toggle=add('button','Režim: procvičování',chapter);toggle.type='button';const count=add('p','',chapter),body=add('section','',chapter);let reveal=false;function draw(){body.replaceChildren();const term=search.value.toLocaleLowerCase('cs');const cards=study.cards.filter(c=>[c.question,c.answer,c.explanation].join(' ').toLocaleLowerCase('cs').includes(term));count.textContent=cards.length+' / '+study.cards.length+' otázek';for(const c of cards){const item=add('article','',body);add('h3',c.question,item);const detail=add('details','',item);detail.open=reveal;add('summary','Zobrazit odpověď',detail);add('p',c.answer,detail);add('p',c.explanation,detail)}}search.oninput=draw;toggle.onclick=()=>{reveal=!reveal;toggle.textContent=reveal?'Režim: výuka':'Režim: procvičování';draw()};draw();continue}const box=add('article','',items);add('h3',d.title,box);add('p',d.category,box);
if(kind==='licences'){add('p','Vystavení průkazu: '+(d.issued_at||'Nezadáno'),box);add('p','Platnost do: '+(d.unlimited?'Bez omezení':(d.expiry||'Nezadáno')+' · '+status(d.expiry)),box)}
for(const f of d.files||[]){const btn=add('button',f.name,box);btn.onclick=async()=>{btn.disabled=true;const {data,error}=await db.storage.from('mypilot-private').download(f.path);btn.disabled=false;if(error){alert(error.message);return}const link=document.createElement('a'),u=URL.createObjectURL(data);link.href=u;link.download=f.name;link.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}}
const edit=add('button','Upravit',box);edit.onclick=()=>{edited=d;oldFiles=d.files||[];title.value=d.title;category.value=d.category;if(expiry){issued.value=d.issued_at||'';expiry.value=d.expiry||'';unlimited.checked=d.unlimited}form.scrollIntoView()};
const del=add('button','Smazat',box);del.onclick=async()=>{if(!confirm('Smazat dokument i jeho cloudové přílohy?'))return;
const {error}=await db.from('mypilot_documents').delete().eq('id',d.id);if(error){alert(error.message);return}
if(d.files?.length){const rm=await db.storage.from('mypilot-private').remove(d.files.map(x=>x.path));if(rm.error)alert('Metadata smazána, ale soubory se nepodařilo odstranit: '+rm.error.message)}refresh()}
}}
form.onsubmit=async ev=>{ev.preventDefault();submit.disabled=true;msg.textContent='Nahrávám do soukromého úložiště…';
try{const files=[...oldFiles];for(const blob of file.files){if(blob.size>25*1024*1024)throw Error('Soubor překročil limit 25 MB: '+blob.name);
const ext=blob.name.split('.').pop().toLowerCase(),types={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',txt:'text/plain',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
if(!types[ext])throw Error('Nepodporovaný typ: '+ext);
const path=user.id+'/'+crypto.randomUUID()+'.'+ext;
const upload=await db.storage.from('mypilot-private').upload(path,blob,{contentType:types[ext],upsert:false});if(upload.error)throw upload.error;
files.push({name:blob.name,size:blob.size,path,type:types[ext]})}
const payload={user_id:user.id,kind,title:title.value,category:category.value,issued_at:issued?.value||null,expiry:unlimited?.checked?null:(expiry?.value||null),unlimited:!!unlimited?.checked,files,updated_at:new Date().toISOString()};
if(edited)payload.id=edited.id;
const {error}=await db.from('mypilot_documents').upsert(payload);if(error)throw error;
edited=null;oldFiles=[];form.reset();await refresh();
}catch(e){msg.textContent='Uložení selhalo: '+e.message}finally{submit.disabled=false}};
await refresh();
};
window.localDocumentVault=window.documentVault;
window.documentVault=function(root,kind){return window.MyPilotCloud?.user?window.cloudVault(root,kind):window.localDocumentVault(root,kind)};