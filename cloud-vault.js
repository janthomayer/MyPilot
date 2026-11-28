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
  add('p','Základ studia: původní otázky ÚCL a dodané výklady. Autorské lekce a praktická laboratoř jsou doplňkem.',top);

  const importBox=add('details','',top);importBox.style.marginTop='12px';add('summary','Doplnit originální materiály a obrázky',importBox);
  add('p','Jednorázový import balíčku MyPilot PPL. Originální soubory a obrázky se ukládají do tvého soukromého cloudu, nikoli do veřejného GitHubu.',importBox);
  const packInput=add('input','',importBox);packInput.type='file';packInput.accept='.json,application/json';
  const importButton=add('button','Importovat balíček PPL',importBox);importButton.type='button';
  const importStatus=add('p','',importBox);importStatus.setAttribute('aria-live','polite');
  const storage=db.storage.from('mypilot-private');
  importButton.onclick=async()=>{
    const f=packInput.files[0];if(!f){importStatus.textContent='Vyber připravený JSON balíček.';return}
    if(f.size>150*1024*1024){importStatus.textContent='Soubor překračuje 150 MB.';return}
    importButton.disabled=true;
    try{
      importStatus.textContent='Kontroluji obsah balíčku…';
      const pack=JSON.parse(await f.text());
      if(pack.format!=='mypilot-ppl-source-pack-v1'||!Array.isArray(pack.documents)||!pack.assets||typeof pack.assets!=='object'||pack.documents.length>40)throw Error('Neplatný formát balíčku.');
      const allowed=new Set(['source_native_text','source_word_quiz','source_pdf_native']);
      const assetEntries=Object.entries(pack.assets);
      if(assetEntries.length>1000)throw Error('Příliš mnoho obrázků.');
      const assetIds=new Set(assetEntries.map(([id])=>id));
      for(const [id,a] of assetEntries){if(!/^[a-f0-9]{64}$/.test(id)||a.mime!=='image/jpeg'||typeof a.base64!=='string'||a.base64.length>10*1024*1024||!/^[A-Za-z0-9+/]+={0,2}$/.test(a.base64))throw Error('Neplatná obrazová příloha.');}
      const refs=c=>[...(c.figure_assets||[]),...(c.explanation_figure_assets||[]),...(c.blocks||[]).flatMap(b=>b.figure_assets||[])];
      for(const d of pack.documents){const st=d.files?.[0];if(typeof d.title!=='string'||!/^PPL\(A\) \/ GA \/ 0[1-9] /.test(d.category)||!allowed.has(st?.review_status)||!Array.isArray(st.cards)||st.cards.length>400||d.files.length!==1)throw Error('Neplatný studijní dokument.');for(const c of st.cards){if(typeof c.question!=='string'||typeof c.answer!=='string'||refs(c).some(id=>!assetIds.has(id)))throw Error('Neplatná studijní položka či odkaz na obrázek.');}}
      // Pack illustrations into private text objects; avoids hundreds of separate uploads.
      const assetPaths=new Map(),parts=[];let chunk={},size=0;
      const flush=()=>{if(Object.keys(chunk).length){parts.push(chunk);chunk={};size=0}};
      for(const [id,a] of assetEntries){if(size+a.base64.length>5*1024*1024)flush();chunk[id]=a.base64;size+=a.base64.length+100}flush();
      for(let i=0;i<parts.length;i++){
        const obj=parts[i],json=JSON.stringify(obj),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(json)))).map(x=>x.toString(16).padStart(2,'0')).join('');
        const path=user.id+'/ppl-assets-'+hash+'.txt';const {error}=await storage.upload(path,new Blob([json],{type:'text/plain'}),{contentType:'text/plain',upsert:false});
        if(error&&!/already exists|duplicate/i.test(error.message||''))throw error;
        for(const id of Object.keys(obj))assetPaths.set(id,path);
        importStatus.textContent='Soukromé obrázky: '+(i+1)+' / '+parts.length+' balíků';
      }
      const {data:existing,error:readError}=await db.from('mypilot_documents').select('id,title,category').eq('user_id',user.id).eq('kind','study');if(readError)throw readError;
      for(let i=0;i<pack.documents.length;i++){
        const d=pack.documents[i],st=d.files[0],copy={...st,cards:st.cards.map(c=>{const paths=Object.fromEntries(refs(c).map(id=>[id,assetPaths.get(id)]));return {...c,asset_paths:paths}})};
        const existingDoc=existing.find(x=>x.title===d.title&&x.category===d.category);
        const payload={user_id:user.id,kind:'study',category:d.category,title:d.title,files:[copy],updated_at:new Date().toISOString()};
        if(existingDoc)payload.id=existingDoc.id;
        const {error}=await db.from('mypilot_documents').upsert(payload);if(error)throw error;
        importStatus.textContent='Studijní dokumenty: '+(i+1)+' / '+pack.documents.length;
      }
      importStatus.textContent='Import dokončen: '+pack.documents.length+' dokumentů, '+assetEntries.length+' obrázků.';await refresh();
    }catch(e){importStatus.textContent='Import se nepodařilo dokončit: '+(e.message||e)+'. Je možné jej spustit znovu; již uložené objekty se neduplikují.';}finally{importButton.disabled=false}
  };
  const assetCache=new Map();
  async function showAsset(id,paths,img){
    const path=paths?.[id];if(!path||!path.startsWith(user.id+'/ppl-assets-'))return;
    try{
      if(!assetCache.has(path)){const pending=storage.download(path).then(async({data,error})=>{if(error)throw error;return JSON.parse(await data.text())});assetCache.set(path,pending);if(assetCache.size>5)assetCache.delete(assetCache.keys().next().value)}
      const assetData=await assetCache.get(path),base64=assetData[id];if(typeof base64!=='string')throw Error('Chybí obrázek');img.src='data:image/jpeg;base64,'+base64;
    }catch(e){assetCache.delete(path);img.replaceWith(document.createTextNode('Obrázek nelze načíst.'))}
  }
  function showFigures(ids,paths,parent){
    for(const id of ids||[]){const box=add('details','',parent);add('summary','Zobrazit originální obrázek / graf',box);let loaded=false;box.ontoggle=()=>{if(!box.open||loaded)return;loaded=true;const img=add('img','',box);img.alt='Originální obrazová příloha';img.style.cssText='max-width:100%;height:auto;background:white;border-radius:6px;display:block;margin:10px auto';showAsset(id,paths,img)}}
  }

  const groups=new Map();
  for(const d of records){
    const subject=d.category.replace(/^PPL\(A\) \/ GA \/ /,'');
    if(!groups.has(subject))groups.set(subject,[]);
    const study=(d.files||[]).find(f=>f.type==='study_cards');
    if(study)groups.get(subject).push({doc:d,study});
  }
  const subjects=[...groups.keys()].sort((a,b)=>a.localeCompare(b,'cs'));
  let selected=subjects[0],mode='questions',page=0;const pageSize=8;
  const progressKey='mypilot-ppl-progress-v1:'+user.id;let progress={};
  try{const saved=JSON.parse(localStorage.getItem(progressKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))progress=saved}catch{}
  const subjectList=add('div','',academy);subjectList.className='ppl-subjects';
  const subjectButtons=new Map();
  const heading=add('h3','',academy),meta=add('p','',academy),bar=add('div','',academy);bar.className='ppl-progress';const fill=add('span','',bar);
  const notice=add('p','Hlavní klíč je převzat z vizuálně zatržených možností v původních PDF ÚCL. Zachovává verzi dodaného dokumentu, nikoli potvrzení aktuálnosti všech pravidel. Otázky vyžadující nedostupnou přílohu nejsou součástí hodnocené zkoušky. Dodané výklady a vlastní lekce jsou doplňkem.',academy);notice.className='ppl-note';
  const modes=add('div','',academy);modes.className='ppl-tools';
  const modeButtons=new Map();
  const tools=add('div','',academy);tools.className='ppl-tools';
  const search=add('input','',tools);search.type='search';search.placeholder='Hledat v předmětu…';search.setAttribute('aria-label','Hledat v předmětu');
  const filter=add('select','',tools);filter.setAttribute('aria-label','Filtr studia');for(const [v,t] of [['all','Vše'],['new','Neprostudované'],['review','K opakování'],['keyed','S doloženým klíčem'],['nokey','Bez doloženého klíče / chybí obrázek']]){const o=add('option',t,filter);o.value=v;}
  const count=add('p','',academy),body=add('section','',academy),footer=add('div','',academy);footer.className='ppl-footer';
  const prev=add('button','← Předchozí',footer),position=add('small','',footer),next=add('button','Další →',footer);
  for(const b of [prev,next])b.type='button';
  function classify(d,study){
    if(study.review_status==='source_pdf_native')return 'questions';
    if(study.review_status==='source_word_quiz')return 'wordquiz';
    if(study.review_status==='source_native_text')return 'native';
    if(study.review_status==='editorial_lesson')return 'lessons';
    if(study.review_status==='editorial_quiz')return 'quiz';
    if(d.title.startsWith('Učebnice – '))return 'source';
    if(d.title.startsWith('Výklad k otázkám – '))return 'explanations';
    if(d.title.endsWith(' – zdrojové otázky k ověření'))return 'questions';
    return study.review_status==='partial_editorial_review'?'practice':'lessons';
  }
  const entries=subject=> {const group=groups.get(subject)||[],hasNative=group.some(x=>x.study.review_status==='source_pdf_native');return group.filter(x=>!hasNative||!x.doc.title.endsWith(' – zdrojové otázky k ověření')).flatMap(({doc,study})=>(Array.isArray(study.cards)?study.cards:[]).map((card,i)=>({doc,study,card,key:doc.id+':'+(card.source_question_number??card.source_page??i)+':'+i,mode:classify(doc,study)})));};
  const all=subjects.flatMap(entries);
  const quizAnswers=new Map();
  const sourceKey=c=>['pdf_visual_check','word_green_highlight_matched'].includes(c.source_key_status)&&Array.isArray(c.source_options)&&c.source_options.length===4&&Number.isInteger(c.source_correct_index)&&c.source_correct_index>=0&&c.source_correct_index<4;
  const needsFigure=c=>/\bobr\.|obráz|příloh|grafu|diagramu|\b(?:AGK|PFP|NAV|POF|MET|OPS|HPL|COM|ALW)-\d+/i.test(c.question||'');
  const canScoreSource=c=>sourceKey(c)&&!needsFigure(c);
  const validQuiz=c=>Array.isArray(c.options)&&c.options.length>=3&&Number.isInteger(c.correct_index)&&c.correct_index>=0&&c.correct_index<c.options.length&&c.options[c.correct_index]===c.answer;
  const canScoreWord=c=>validQuiz(c)&&(!needsFigure(c)||(c.figure_assets||[]).length>0);
  const summary=add('small','',top);
  summary.textContent=subjects.length+' předmětů · '+all.filter(e=>e.mode==='questions').length+' původních otázek · '+all.filter(e=>e.mode==='questions'&&sourceKey(e.card)).length+' doložených klíčů odpovědí · '+all.filter(e=>e.mode==='lessons').length+' doplňkových lekcí';
  function updateProgress(){
    const a=entries(selected),done=a.filter(e=>progress[e.key]==='done').length;
    meta.textContent=done+' / '+a.length+' položek označeno jako prostudované na tomto zařízení';
    fill.style.width=(a.length?done/a.length*100:0)+'%';
  }
  function mark(key,value){progress[key]=progress[key]===value?undefined:value;try{localStorage.setItem(progressKey,JSON.stringify(progress))}catch{}draw();}
  const modeNames=[['questions','Otázky ÚCL · hlavní studium'],['wordquiz','Originální Word testy'],['native','Originální učební text a obrázky'],['explanations','Dodané výklady'],['source','Dodané učebnice'],['lessons','Doplňkové lekce'],['quiz','Doplňkový trénink'],['practice','Kartičky']];
  for(const [v,t] of modeNames){const b=add('button',t,modes);b.type='button';b.onclick=()=>{mode=v;page=0;filter.value='all';draw()};modeButtons.set(v,b);}
  for(const subject of subjects){const b=add('button','',subjectList);b.type='button';add('span',subject,b);add('small',entries(subject).filter(e=>e.mode==='questions').length+' otázek',b);b.onclick=()=>{selected=subject;search.value='';filter.value='all';page=0;const a=entries(subject);mode=a.some(e=>e.mode==='questions')?'questions':a.some(e=>e.mode==='explanations')?'explanations':'lessons';draw()};subjectButtons.set(subject,b);}
  function paragraph(text,parent){if(!text)return;const p=add('p',text,parent);p.className='ppl-body';}
  function draw(){
    heading.textContent=selected||'Žádný předmět';updateProgress();
    for(const [k,b] of subjectButtons)b.setAttribute('aria-pressed',String(k===selected));
    const a=entries(selected);
    for(const [k,b] of modeButtons){const n=a.filter(e=>e.mode===k).length;b.textContent=modeNames.find(x=>x[0]===k)[1]+' ('+n+')';b.setAttribute('aria-pressed',String(k===mode));}
    const term=search.value.trim().toLocaleLowerCase('cs');const matches=a.filter(e=>e.mode===mode&&[e.card.question,e.card.answer,e.card.explanation,e.doc.title,...(e.card.blocks||[]).map(b=>b.text)].join(' ').toLocaleLowerCase('cs').includes(term)&&(filter.value==='all'||(filter.value==='new'&&!progress[e.key])||(filter.value==='review'&&progress[e.key]==='review')||(filter.value==='keyed'&&e.mode==='questions'&&canScoreSource(e.card))||(filter.value==='nokey'&&e.mode==='questions'&&!canScoreSource(e.card))));
    const pages=Math.max(1,Math.ceil(matches.length/pageSize));page=Math.max(0,Math.min(page,pages-1));body.replaceChildren();
    count.textContent=matches.length+' položek · '+(mode==='questions'?'původní otázky · hodnocení pouze s doloženým klíčem':mode==='quiz'?'autorský trénink, nikoli oficiální zkouška ÚCL':mode==='practice'?'dílčí odborná revize':'studijní text');
    if(mode==='quiz'||mode==='questions'||mode==='wordquiz'){const scorable=mode==='questions'?matches.filter(e=>canScoreSource(e.card)):matches.filter(e=>mode==='wordquiz'?canScoreWord(e.card):validQuiz(e.card));const answered=scorable.filter(e=>quizAnswers.has(e.key)),correct=answered.filter(e=>quizAnswers.get(e.key)===(mode==='questions'?e.card.source_correct_index:e.card.correct_index)).length;add('p','Výsledek: '+correct+' / '+answered.length+' zodpovězených · zbývá '+(scorable.length-answered.length)+' hodnotitelných'+(mode==='questions'?' · '+(matches.length-scorable.length)+' bez hodnocení':''),body);const reset=add('button','Začít trénink znovu',body);reset.type='button';reset.onclick=()=>{for(const e of a)quizAnswers.delete(e.key);draw()};}
    if(!matches.length)add('p','V tomto režimu nejsou žádné položky odpovídající filtru. Vyber jinou záložku nebo změň hledání.',body);
    for(const e of matches.slice(page*pageSize,(page+1)*pageSize)){
      const c=e.card,item=add('section','',body);item.className='ppl-item';add('h3',c.question,item);
      add('small',(e.mode==='questions'?'ÚCL · '+(c.source||e.study.source||'původní PDF'):e.doc.title)+(c.source_page?' · str. '+c.source_page:''),item);
      if(e.mode==='native'){for(const block of c.blocks||[]){if(block.heading)add('h3',block.text,item);else if(block.highlighted){const p=add('p',block.text,item);p.className='ppl-body';p.style.borderLeft='3px solid #65d6a5';p.style.paddingLeft='10px';}else paragraph(block.text,item);showFigures(block.figure_assets,c.asset_paths,item);}}
      else if((e.mode==='quiz'&&validQuiz(c))||(e.mode==='wordquiz'&&canScoreWord(c))){showFigures(c.figure_assets,c.asset_paths,item);const opts=add('div','',item);opts.className='ppl-tools';opts.style.flexDirection='column';const chosen=quizAnswers.get(e.key);for(let i=0;i<c.options.length;i++){const b=add('button',c.options[i],opts);b.type='button';b.style.textAlign='left';if(chosen!==undefined){b.disabled=true;if(i===c.correct_index)b.style.borderColor='#65d6a5';if(i===chosen&&chosen!==c.correct_index)b.style.borderColor='#fb8d8d';}b.onclick=()=>{quizAnswers.set(e.key,i);draw()};}if(chosen!==undefined){paragraph(chosen===c.correct_index?'Správně.':'Nesprávně. Správná odpověď: '+c.answer,item);paragraph(c.explanation,item);showFigures(c.explanation_figure_assets,c.asset_paths,item);}else add('small','Vyber jednu odpověď.',item);}
      else if(e.mode==='quiz'||e.mode==='wordquiz'){paragraph('Otázka se nehodnotí: klíč či potřebný obrázek není bezpečně dostupný.',item);for(const o of c.options||[])paragraph(o,item);showFigures(c.figure_assets,c.asset_paths,item);}
      else if(e.mode==='practice'){const d=add('details','',item);add('summary','Odhalit odpověď',d);paragraph(c.answer,d);paragraph(c.explanation,d);}
      else if(e.mode==='questions'){showFigures(c.figure_assets,c.asset_paths,item);if(canScoreSource(c)){const opts=add('div','',item);opts.className='ppl-tools';opts.style.flexDirection='column';const chosen=quizAnswers.get(e.key);for(let i=0;i<c.source_options.length;i++){const b=add('button',c.source_options[i],opts);b.type='button';b.style.textAlign='left';if(chosen!==undefined){b.disabled=true;if(i===c.source_correct_index)b.style.borderColor='#65d6a5';if(i===chosen&&chosen!==c.source_correct_index)b.style.borderColor='#fb8d8d';}b.onclick=()=>{quizAnswers.set(e.key,i);draw()};}if(chosen!==undefined){paragraph(chosen===c.source_correct_index?'Shoda s dodaným klíčem.':'Podle dodaného klíče: '+c.source_options[c.source_correct_index],item);paragraph(c.source_key_explanation,item);showFigures(c.explanation_figure_assets,c.asset_paths,item);}else add('small','Vyber odpověď · původní možnosti ze zdroje.',item);add('small','Klíč: '+(c.source_key_origin||c.source||'dodaný podklad')+(c.source_key_status==='pdf_visual_check'?' · vizuální zatržení v PDF':' · zvýraznění ve Wordu'),item);const original=add('details','',item);add('summary','Původní pořadí možností v PDF',original);paragraph(c.answer,original);}else{paragraph(c.answer,item);const warning=add('p',needsFigure(c)?'Otázka vyžaduje kontrolu obrazové přílohy; není zařazena do hodnoceného testu.':'Zatím bez bezpečně propojeného klíče z dodaných zdrojů.',item);warning.className='ppl-note';if(needsFigure(c)){const link=add('a','Obrazové přílohy k předmětům na ÚCL',item);link.href='https://www.caa.cz/zkusebni-otazky-pro-zkousky-teoretickych-znalosti-ppl-lapl/';link.target='_blank';link.rel='noopener noreferrer';link.style.color='#76bdff';}if(sourceKey(c)){const key=add('details','',item);add('summary','Zobrazit zatrženou odpověď z originálu',key);paragraph(c.source_options[c.source_correct_index],key);}}const d=add('details','',item);add('summary',c.linked_source?'Zobrazit dodaný výklad':'Informace o zdroji',d);paragraph(c.explanation,d);if(c.linked_source)add('small',c.linked_source,d);if(!canScoreSource(c)&&c.source_key_explanation)paragraph(c.source_key_explanation,d);showFigures(c.explanation_figure_assets,c.asset_paths,d);}
      else {paragraph(c.answer,item);if(e.mode==='lessons'){paragraph(c.explanation,item);}if(e.mode==='explanations'){const d=add('details','',item);add('summary','Původní možnosti a doplňující text',d);paragraph(c.explanation,d);}}
      if(e.mode==='lessons'||e.mode==='quiz'){const warning=add('small','Autorský výukový obsah · dílčí redakční kontrola; není schválenou provozní dokumentací.',item);warning.className='ppl-note';if(c.source){const refs=add('details','',item);add('summary','Doporučené zdroje a reference',refs);paragraph(c.source,refs);}}else if(e.mode!=='practice'){const warning=add('small',e.mode==='questions'&&sourceKey(c)?(c.source_key_status==='pdf_visual_check'?'Původní otázka · klíč z vizuálního zatržení v PDF; aktuálnost předpisů se ověřuje samostatně.':'Původní otázka · klíč z dodaného Wordu; aktuálnost není ověřena.'):'Zdrojový obsah · k odborné revizi',item);warning.className='ppl-note';}
      if(c.source_key_conflict){const w=add('p',c.source_key_conflict,item);w.className='ppl-note';if(c.word_answer)paragraph('Dodaný Word uvádí: '+c.word_answer,item);}
      const actions=add('div','',item);actions.className='ppl-tools';
      for(const [v,t] of [['done','✓ Prostudováno'],['review','↻ Zopakovat']]){const b=add('button',t,actions);b.type='button';b.setAttribute('aria-pressed',String(progress[e.key]===v));b.onclick=()=>mark(e.key,v);}
    }
    prev.disabled=page===0;next.disabled=page>=pages-1;position.textContent=(page+1)+' / '+pages;
  }
  search.oninput=()=>{page=0;draw()};filter.onchange=()=>{page=0;draw()};prev.onclick=()=>{page--;draw();heading.scrollIntoView({block:'nearest'})};next.onclick=()=>{page++;draw();heading.scrollIntoView({block:'nearest'})};

  

  const exam=add('details','',academy);exam.className='ppl-item';add('summary','Zkouška nanečisto · ÚCL',exam);
  const examNote=add('p','Trénink z veřejných dodaných PDF, nikoli skutečná zkouška. Přednastavení podle ÚCL: 9 předmětů, 120 otázek, celkem 240 minut. Hranice 75 % pro každý předmět. Vybírá pouze otázky s doloženým klíčem bez závislosti na chybějící příloze.',exam);examNote.className='ppl-note';
  const official=add('a','Oficiální struktura a obrazové přílohy ÚCL',exam);official.href='https://www.caa.cz/zkusebni-otazky-pro-zkousky-teoretickych-znalosti-ppl-lapl/';official.target='_blank';official.rel='noopener noreferrer';official.style.color='#76bdff';
  const examTools=add('div','',exam);examTools.className='ppl-tools';
  const examSubject=add('select','',examTools);
  const allOption=add('option','Celá zkouška · 120 otázek / 240 min',examSubject);allOption.value='all';
  const limits=[[12,20],[12,20],[12,20],[12,25],[12,25],[12,25],[16,35],[16,35],[16,35]];
  const preset=name=>limits[Number(name.slice(0,2))-1];
  for(const name of subjects){const limit=preset(name);if(!limit)continue;const o=add('option',name+' · '+limit[0]+' ot. / '+limit[1]+' min',examSubject);o.value=name}
  const examNumber=add('select','',examTools);for(const n of [10,12,16,20,30]){const o=add('option',n+' otázek',examNumber);o.value=n}
  const examTime=add('select','',examTools);for(const n of [15,20,25,30,35,45]){const o=add('option',n+' minut',examTime);o.value=n}
  const examStart=add('button','Spustit zkoušku',examTools);examStart.type='button';
  const examClock=add('p','',exam);examClock.setAttribute('aria-live','polite');
  const examBody=add('section','',exam);let timer=null,session=null;
  function setPreset(){const all=examSubject.value==='all';examNumber.disabled=all;examTime.disabled=all;if(!all){const p=preset(examSubject.value);examNumber.value=p[0];examTime.value=p[1]}}
  examSubject.onchange=setPreset;setPreset();
  const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
  function examDraw(){
    if(!session||session.waiting)return;examBody.replaceChildren();const block=session.blocks[session.blockIndex],e=block.questions[session.index],c=e.card;
    add('small','Předmět '+(session.blockIndex+1)+' / '+session.blocks.length+' · '+block.name,examBody);
    add('h3','Otázka '+(session.index+1)+' / '+block.questions.length,examBody);paragraph(c.question,examBody);
    const opts=add('div','',examBody);opts.className='ppl-tools';opts.style.flexDirection='column';
    for(const choice of e.choices){const b=add('button',choice.text,opts);b.type='button';b.style.textAlign='left';b.setAttribute('aria-pressed',String(session.answers.get(e.key)===choice.index));b.onclick=()=>{session.answers.set(e.key,choice.index);examDraw()};}
    const controls=add('div','',examBody);controls.className='ppl-tools';
    const back=add('button','← Předchozí',controls),next=add('button','Další →',controls),end=add('button','Odevzdat předmět',controls);
    for(const b of [back,next,end])b.type='button';back.disabled=session.index===0;next.disabled=session.index===block.questions.length-1;
    back.onclick=()=>{session.index--;examDraw()};next.onclick=()=>{session.index++;examDraw()};end.onclick=()=>{if(confirm('Odevzdat tento předmět?'))finishBlock()};
    add('small','Zodpovězeno '+block.questions.filter(x=>session.answers.has(x.key)).length+' / '+block.questions.length,examBody);
  }
  function finishBlock(){
    if(timer){clearInterval(timer);timer=null}if(!session||session.waiting)return;
    const block=session.blocks[session.blockIndex],correct=block.questions.filter(e=>session.answers.get(e.key)===e.card.source_correct_index).length;
    session.results.push({name:block.name,correct,total:block.questions.length});session.waiting=true;
    if(session.blockIndex+1<session.blocks.length){
      examBody.replaceChildren();examClock.textContent='Předmět odevzdán.';
      add('p','Dokončeno '+(session.blockIndex+1)+' z '+session.blocks.length+' předmětů. Rozbor bude po dokončení celé simulace.',examBody);
      const next=add('button','Zahájit další předmět',examBody);next.type='button';next.onclick=()=>{session.blockIndex++;startBlock()};return;
    }
    const final=session;session=null;examStart.disabled=false;examSubject.disabled=false;setPreset();examBody.replaceChildren();
    const correctAll=final.results.reduce((n,x)=>n+x.correct,0),totalAll=final.results.reduce((n,x)=>n+x.total,0),passed=final.results.every(x=>x.correct/x.total>=.75);
    examClock.textContent='Výsledek: '+correctAll+' / '+totalAll+' · '+(passed?'Splněno v každém předmětu':'Některý předmět pod 75 %');
    for(const r of final.results){add('p',r.name+' · '+r.correct+'/'+r.total+' ('+(100*r.correct/r.total).toFixed(1)+' %) · '+(r.correct/r.total>=.75?'splněno':'opakovat'),examBody)}
    add('h3','Rozbor odpovědí',examBody);
    for(const block of final.blocks){const group=add('details','',examBody);add('summary',block.name,group);
      for(const e of block.questions){const c=e.card,chosen=final.answers.get(e.key),ok=chosen===c.source_correct_index;const d=add('details','',group);add('summary',(ok?'✓ ':chosen===undefined?'– ':'× ')+c.question,d);paragraph('Tvoje odpověď: '+(chosen===undefined?'Nezodpovězeno':c.source_options[chosen]),d);paragraph('Zatržená odpověď v původním PDF: '+c.source_options[c.source_correct_index],d);paragraph(c.source_key_explanation,d);if(!ok)progress[e.key]='review';}
    }
    try{localStorage.setItem(progressKey,JSON.stringify(progress));const k='mypilot-ppl-exam-history:'+user.id;let h=JSON.parse(localStorage.getItem(k)||'[]');if(!Array.isArray(h))h=[];localStorage.setItem(k,JSON.stringify([...h,{date:new Date().toISOString(),results:final.results,passed}].slice(-50)))}catch{}updateProgress();
  }
  function startBlock(){
    session.waiting=false;session.index=0;const block=session.blocks[session.blockIndex];session.deadline=Date.now()+block.minutes*60000;
    const tick=()=>{if(!exam.isConnected){clearInterval(timer);timer=null;session=null;return}if(!session||session.waiting)return;const left=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));examClock.textContent=block.name+' · zbývá '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(left===0)finishBlock()};
    timer=setInterval(tick,1000);tick();examDraw();
  }
  examStart.onclick=()=>{
    if(session)return;const whole=examSubject.value==='all';const names=whole?subjects.filter(x=>preset(x)):[examSubject.value];if(whole&&names.length!==9){examClock.textContent='Celá zkouška vyžaduje všech devět předmětů.';return}
    const blocks=[];
    for(const name of names){const [n,minutes]=whole?preset(name):[Number(examNumber.value),Number(examTime.value)];const pool=entries(name).filter(e=>e.mode==='questions'&&canScoreSource(e.card)&&e.card.source_key_status==='pdf_visual_check');
      if(pool.length<n){examClock.textContent=name+': dostupných pouze '+pool.length+' hodnotitelných otázek. Zvol méně otázek.';return}
      blocks.push({name,minutes,questions:shuffle(pool).slice(0,n).map(e=>({...e,choices:shuffle(e.card.source_options.map((text,index)=>({text,index})))}))});
    }
    session={blocks,blockIndex:0,index:0,answers:new Map(),results:[],waiting:false};examStart.disabled=true;examSubject.disabled=true;examNumber.disabled=true;examTime.disabled=true;startBlock();
  };
  const trainerPanel=add('details','',academy);trainerPanel.className='ppl-item';add('summary','Praktická laboratoř · výpočty a navigační pomůcky',trainerPanel);
  const trainerInfo=add('p','Modelové výpočty pro studium, nikoliv provozní plánování. Používej AFM/POH a aktuální meteorologické a navigační údaje.',trainerPanel);trainerInfo.className='ppl-note';
  const trainerNav=add('div','',trainerPanel);trainerNav.className='ppl-tools';
  const trainerBody=add('div','',trainerPanel);
  function trainer(kind){
    trainerBody.replaceChildren();let fields=[];
    const field=(name,value,min,max,step=1)=>{const label=add('label',name,trainerBody),input=add('input','',label);input.type='number';input.value=value;input.min=min;input.max=max;input.step=step;fields.push(input);return input;};
    const output=add('p','',trainerBody);output.className='ppl-body';output.setAttribute('aria-live','polite');
    let calculate,diagram;
    const valid=()=>fields.every(i=>i.value!==''&&i.validity.valid&&Number.isFinite(i.valueAsNumber));
    if(kind==='stall'){
      add('h3','Pádová rychlost a náklon',trainerBody);const vs=field('Základní pádová rychlost VS0 (kt)',50,1,300,0.1),bank=field('Náklon (°)',45,0,75,1);
      calculate=()=>{const n=1/Math.cos(bank.valueAsNumber*Math.PI/180);return 'Násobek: '+n.toFixed(2)+' g\nModelová pádová rychlost: '+(vs.valueAsNumber*Math.sqrt(n)).toFixed(1)+' kt\nPlatí pro koordinovanou ustálenou vodorovnou zatáčku, stejnou hmotnost a konfiguraci.';};
    }else if(kind==='wind'){
      add('h3','Složky větru na dráze',trainerBody);const runway=field('Směr osy dráhy (°)',230,0,360),wind=field('Směr, ODKUD vítr vane (°)',270,0,360),speed=field('Rychlost větru (kt)',15,0,150,0.1);
      calculate=()=>{const d=(wind.valueAsNumber-runway.valueAsNumber)*Math.PI/180,h=speed.valueAsNumber*Math.cos(d),x=speed.valueAsNumber*Math.sin(d);return (h>=0?'Protivítr: ':'Zadní vítr: ')+Math.abs(h).toFixed(1)+' kt\nBoční vítr: '+Math.abs(x).toFixed(1)+' kt'+(Math.abs(x)<0.05?'':x>0?' zprava':' zleva')+'\nOba směry musí používat stejnou referenci (magnetickou nebo zeměpisnou).';};
    }else if(kind==='fuel'){
      add('h3','Čas a spotřeba na úseku',trainerBody);const nm=field('Vzdálenost (NM)',90,0,3000,0.1),gs=field('GS (kt)',100,1,500,0.1),burn=field('Spotřeba (l/h)',20,0,500,0.1);
      calculate=()=>{const h=nm.valueAsNumber/gs.valueAsNumber;return 'Čas: '+(h*60).toFixed(1)+' min\nPalivo na úsek: '+(h*burn.valueAsNumber).toFixed(1)+' l\nNezahrnuje pojíždění, jiné fáze, odchylky ani předepsané rezervy.';};
    }else if(kind==='cg'){
      add('h3','Model hmotnosti a centráže',trainerBody);const m1=field('Prázdný letoun (kg)',500,1,10000,0.1),a1=field('Rameno prázdného letounu (m)',0.8,-20,20,0.01),m2=field('Dodatečná hmotnost (kg)',150,0,10000,0.1),a2=field('Rameno dodatečné hmotnosti (m)',1.2,-20,20,0.01);
      calculate=()=>{const m=m1.valueAsNumber+m2.valueAsNumber,mom=m1.valueAsNumber*a1.valueAsNumber+m2.valueAsNumber*a2.valueAsNumber;return 'Celková hmotnost: '+m.toFixed(1)+' kg\nCelkový moment: '+mom.toFixed(2)+' kg·m\nPoloha CG: '+(mom/m).toFixed(3)+' m\nModel neověřuje schválenou obálku letounu.';};
    }else {
      add('h3','VOR · radiál a příletový kurz',trainerBody);const radial=field('Radiál OD stanice (°)',90,0,360);
      const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 240 240');svg.setAttribute('width','240');svg.setAttribute('role','img');svg.setAttribute('aria-label','Schéma radiálu VOR');trainerBody.append(svg);
      const el=(name,attrs)=>{const e=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));svg.append(e);return e;};
      el('circle',{cx:120,cy:120,r:86,fill:'#142235',stroke:'#9fb4ca'});for(const [t,x,y] of [['N',120,25],['E',219,124],['S',120,225],['W',21,124]]){const e=el('text',{x,y,fill:'#eef5ff','text-anchor':'middle','font-size':12});e.textContent=t;}
      el('circle',{cx:120,cy:120,r:6,fill:'#eef5ff'});const line=el('line',{x1:120,y1:120,x2:206,y2:120,stroke:'#69b7ff','stroke-width':3});const dot=el('circle',{cx:206,cy:120,r:6,fill:'#69b7ff'});
      calculate=()=>{const a=radial.valueAsNumber%360,angle=a*Math.PI/180,x=120+86*Math.sin(angle),y=120-86*Math.cos(angle);line.setAttribute('x2',x);line.setAttribute('y2',y);dot.setAttribute('cx',x);dot.setAttribute('cy',y);const fmt=v=>String(v%360===0?360:v%360).padStart(3,'0')+'°';return 'Radiál FROM: '+fmt(a)+'\nPříletový kurz TO po stejném radiálu: '+fmt(a+180)+'\nSchéma v referenci stanice, bez větru a odchylek indikace.';};
    }
    trainerBody.append(output);const run=()=>{output.textContent=valid()?calculate():'Zkontroluj rozsah a jednotky vstupů.'};for(const f of fields)f.oninput=run;run();
  }
  for(const [v,t] of [['stall','Pádová rychlost'],['wind','Vítr na dráze'],['fuel','Čas a palivo'],['cg','Těžiště'],['vor','VOR radiál']]){const b=add('button',t,trainerNav);b.type='button';b.onclick=()=>trainer(v);}
  trainer('stall');

  if(selected){const a=entries(selected);mode=a.some(e=>e.mode==='questions')?'questions':a.some(e=>e.mode==='explanations')?'explanations':'lessons';}draw();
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