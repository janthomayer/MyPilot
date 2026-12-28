/* Signed-in cloud document vault; keeps legacy IndexedDB intact. */
window.cloudVault=async function(root,kind,scope,options={}){
const ctx=window.MyPilotCloud,db=ctx.client,user=ctx.user;
const add=(tag,text,parent=root)=>{const a=document.createElement(tag);a.textContent=text||'';parent.append(a);return a};
const dash=kind==='licences'?add('section',''):null;
const isTextbook=kind==='study'&&window.MyPilotStudyIsTextbook?.(scope),isPplChapter=kind==='study'&&window.MyPilotStudyIsPplChapter?.(scope);
const article=add('article','');add('h3',kind==='study'?(isPplChapter?'Podklady učebnice · Cloud':isTextbook?'Podklady učebnic · Cloud':'Study · Cloud'):'Licences & Documents · Cloud',article);
const msg=add('p','Načítám dokumenty…',article),items=add('section','',article);
const backup=add('button','Zobrazit lokální archív na tomto zařízení',article);
backup.onclick=()=>{root.replaceChildren();window.localDocumentVault(root,kind,scope,options)};
const form=add('form','',article);
const field=(label,type,required=false)=>{const l=add('label',label,form),v=add('input','',l);v.type=type;v.required=required;return v};
const title=field('Název','text',true),category=field(kind==='study'?'Kategorie / předmět':'Druh dokladu','text',true);
if(kind==='study'&&scope)category.value=window.MyPilotStudyPrefix?.(scope)||'';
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
  style.textContent="\n.ppl-academy{--pa-line:rgba(151,192,233,.16);--pa-blue:#69b7ff;--pa-muted:#a8bdd1;display:grid;gap:14px;color:#eaf3ff;min-width:0;font-variant-numeric:tabular-nums}\n.ppl-academy *{box-sizing:border-box}.ppl-academy [hidden]{display:none!important}.ppl-academy button,.ppl-academy input,.ppl-academy select{font:inherit;border:1px solid var(--pa-line);background:#192f48;border-radius:11px;color:#eef5ff;padding:11px 13px;min-width:0;line-height:1.35}.ppl-academy button:disabled{cursor:default;opacity:.65}.ppl-academy button:focus-visible,.ppl-academy input:focus-visible,.ppl-academy select:focus-visible,.ppl-academy summary:focus-visible{outline:2px solid #8bd1ff;outline-offset:3px}.ppl-academy button[aria-pressed=true]{background:#214c75;border-color:#5094c8;color:#fff}.ppl-academy small{font-size:12px;color:var(--pa-muted);line-height:1.5}.ppl-academy .pa-card{min-width:0;background:linear-gradient(150deg,#14283f,#102035 85%);border:1px solid var(--pa-line);border-radius:16px;padding:18px;box-shadow:0 10px 24px rgba(0,0,0,.1)}\n.ppl-academy .ppl-top{position:relative;overflow:hidden;padding:32px 38px;min-height:180px;border:1px solid rgba(135,180,230,.2);border-radius:20px;background:linear-gradient(90deg,rgba(9,24,42,.83),rgba(17,45,73,.34)),#132b46 url('dashboard-hero.svg') center/cover no-repeat;display:flex;justify-content:center;flex-direction:column;gap:8px}.ppl-academy .ppl-top::after{content:\"\";position:absolute;right:5%;top:9%;height:82%;width:30%;background:url('icon.svg') center/contain no-repeat;opacity:.10;pointer-events:none;transform:rotate(25deg)}.ppl-academy .ppl-top>*{position:relative;z-index:1}.ppl-academy .pa-eyebrow{font-size:11px;font-weight:700;letter-spacing:1.8px;color:#a6d9fc}.ppl-academy .ppl-top h2{font-size:clamp(28px,3vw,40px);font-weight:730;letter-spacing:-1.1px;margin:0}.ppl-academy .ppl-top p{color:#d9e7f5;font-size:15px;max-width:620px;margin:0;line-height:1.6}.ppl-academy .pa-hero-line{width:63px;height:3px;border-radius:4px;background:#67c4ff;margin:8px 0}\n.ppl-academy .pa-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.ppl-academy .pa-kpi{padding:17px;display:grid;gap:8px;align-content:center;min-height:106px}.ppl-academy .pa-kpi:first-child{background:linear-gradient(125deg,#1b598a,#235d92 60%,#18385b);border-color:#3376b3}.ppl-academy .pa-kpi strong{font-size:clamp(25px,3vw,39px);line-height:1.1;letter-spacing:-.9px}.ppl-academy .pa-kpi-label{font-size:12px;color:#c4d6e8}.ppl-academy .pa-kpi small{font-size:11px}\n.ppl-academy .pa-workspaces{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;background:#0e1e31;border:1px solid var(--pa-line);border-radius:15px;padding:6px}.ppl-academy .pa-workspaces button{border:0;background:transparent;display:flex;align-items:center;gap:10px;justify-content:center;min-height:54px;font-weight:650;font-size:14px}.ppl-academy .pa-workspaces button[aria-pressed=true]{background:#173957;box-shadow:inset 0 0 0 1px #3375a7}.ppl-academy .pa-icon{width:21px;height:21px;flex-shrink:0;stroke:#9dd6ff;stroke-width:1.65;fill:none;stroke-linecap:round;stroke-linejoin:round}\n.ppl-academy .pa-study-layout{display:grid;grid-template-columns:minmax(232px,.7fr) minmax(0,2fr);gap:14px;align-items:start}.ppl-academy .pa-side{padding:14px;min-width:0}.ppl-academy .pa-side h3{font-size:17px;margin:0 0 12px}.ppl-academy .ppl-subjects{display:grid;gap:7px;margin:0}.ppl-academy .ppl-subjects button{text-align:left;white-space:normal;display:grid;grid-template-columns:34px minmax(0,1fr);align-items:center;gap:9px;padding:10px;background:#15273d;border:1px solid transparent;min-height:64px}.ppl-academy .ppl-subjects button[aria-pressed=true]{background:#1b3d5e;border-color:#397eaf}.ppl-academy .pa-sub-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:linear-gradient(135deg,#244c70,#1a314a);font-size:12px;color:#b9dcff;font-weight:700}.ppl-academy .pa-sub-name{display:block;font-weight:600;font-size:13px;line-height:1.35}.ppl-academy .pa-sub-meta{display:block;margin-top:3px;font-size:11px;color:var(--pa-muted)}.ppl-academy .pa-mini-bar{height:3px;background:#304157;border-radius:3px;overflow:hidden;margin-top:6px}.ppl-academy .pa-mini-bar span{height:100%;display:block;background:var(--pa-blue)}.ppl-academy .pa-sub-select{display:none;width:100%}.ppl-academy .pa-content{min-width:0;display:grid;gap:12px}.ppl-academy .pa-subhead{display:grid;gap:8px}.ppl-academy .pa-subhead h3{margin:0;font-size:clamp(20px,2.4vw,27px);letter-spacing:-.55px}.ppl-academy .pa-subhead p{margin:0;font-size:13px;color:var(--pa-muted)}.ppl-academy .ppl-progress{height:7px;border-radius:9px;background:#304157;overflow:hidden;margin:3px 0}.ppl-academy .ppl-progress span{display:block;height:100%;background:linear-gradient(90deg,#4fa9f3,#93ddf6)}\n.ppl-academy .ppl-tools{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.ppl-academy .ppl-tools input{flex:1;min-width:min(100%,190px)}.ppl-academy .pa-modes{display:flex;flex-wrap:wrap;gap:7px;padding:0;margin:0}.ppl-academy .pa-modes button{font-size:12px;padding:9px 11px;background:#15283e;color:#bcd1e7;min-height:40px}.ppl-academy .pa-modes button[aria-pressed=true]{color:white;background:#23527e;border-color:#4b91c6}.ppl-academy .pa-filters{margin:0}.ppl-academy .pa-filters select{max-width:100%;font-size:13px}.ppl-academy .pa-count{font-size:12px;color:var(--pa-muted);margin:0}.ppl-academy .ppl-item{margin:0 0 12px;padding:20px;border:1px solid var(--pa-line);border-radius:15px;background:linear-gradient(145deg,#14283f,#102035);overflow-wrap:anywhere;min-width:0}.ppl-academy .ppl-item h3{font-size:17px;line-height:1.5;font-weight:650;margin:0 0 7px;letter-spacing:-.15px}.ppl-academy .ppl-body{white-space:pre-wrap;line-height:1.75;margin:10px 0;font-size:15px;max-width:85ch}.ppl-academy .ppl-note{color:#d9c6a0;font-size:12px;line-height:1.6}.ppl-academy .ppl-item>small{display:block;margin:7px 0}.ppl-academy summary{cursor:pointer;color:#a6d4ff;font-size:13px;font-weight:600;padding:7px 0}.ppl-academy .ppl-item details{border-top:1px solid var(--pa-line);margin-top:10px;padding-top:5px}\n.ppl-academy .pa-options{display:grid!important;grid-template-columns:1fr;gap:9px!important;align-items:stretch}.ppl-academy .pa-options button{background:#192f48;min-height:48px;display:flex;align-items:center;gap:12px;line-height:1.55;border:1px solid #36506d;font-size:15px}.ppl-academy .pa-options button:disabled{opacity:1}.ppl-academy .pa-letter{flex:0 0 29px;height:29px;display:grid;place-items:center;background:#243f5c;border-radius:8px;font-size:12px;color:#b9d8f4;font-weight:700}.ppl-academy .pa-option-text{flex:1;min-width:0;overflow-wrap:anywhere}.ppl-academy .pa-options button.pa-correct{background:#173b36!important;border-color:#65d6a5!important}.ppl-academy .pa-options button.pa-wrong{background:#432b3a!important;border-color:#fb8d8d!important}.ppl-academy .pa-feedback{border-radius:10px;padding:11px 13px;background:#19354b;border:1px solid #395a75;font-size:14px;line-height:1.5;margin:10px 0}.ppl-academy .pa-feedback.good{background:#163e36;color:#b3f0d7;border-color:#357b66}.ppl-academy .pa-feedback.bad{background:#422c37;color:#ffccd1;border-color:#855263}.ppl-academy .pa-actions{padding-top:10px;border-top:1px solid var(--pa-line);margin-top:14px}.ppl-academy .pa-actions button{font-size:12px;padding:8px 11px;min-height:38px}.ppl-academy .pa-actions button[aria-pressed=true]{background:#1a4a42;border-color:#45987d}.ppl-academy .pa-session{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;margin:0 0 12px;border-radius:12px;background:#16314a;border:1px solid var(--pa-line);flex-wrap:wrap}.ppl-academy .pa-session p{font-size:13px;margin:0}.ppl-academy .pa-session button{font-size:12px;background:transparent}\n.ppl-academy .ppl-footer{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0}.ppl-academy .ppl-footer button{font-size:13px}.ppl-academy .pa-work-panel{display:grid;gap:12px;min-width:0}.ppl-academy .pa-work-panel>.ppl-item{margin:0}.ppl-academy .pa-work-panel>.ppl-item>summary{font-size:20px;color:#eef5ff}.ppl-academy .pa-exam-clock{font-size:20px;font-weight:700;background:#173957;border-radius:12px;padding:15px}.ppl-academy .pa-exam-clock:empty{display:none}.ppl-academy .pa-admin{padding:14px 18px}.ppl-academy .pa-admin input{max-width:100%;display:block;margin:10px 0}.ppl-academy .pa-admin p{font-size:13px;line-height:1.6}.ppl-academy .pa-info{border:1px solid var(--pa-line);border-radius:12px;padding:10px 13px;background:#112236}.ppl-academy .pa-info p{margin:5px 0}.ppl-academy .pa-lab label{margin:12px 0;max-width:450px;color:#bfd0e3;font-size:13px}.ppl-academy .pa-lab input{width:100%;margin-top:5px}.ppl-academy .pa-lab svg{display:block;max-width:100%;margin:12px auto}.ppl-academy .pa-result{background:#173957;padding:16px;border-radius:12px;border:1px solid #3978a4;color:#d9edff;font-size:17px!important}.ppl-academy .pa-progress-row{display:flex;align-items:center;gap:14px;margin:14px 0 0}.ppl-academy .pa-donut{display:grid;place-items:center;flex:0 0 78px;height:78px;border-radius:50%;background:#304157}.ppl-academy .pa-donut-hole{display:grid;place-items:center;background:#13243a;width:61px;height:61px;border-radius:50%;font-weight:700;font-size:17px}.ppl-academy .pa-progress-copy{display:grid;gap:4px;min-width:0;font-size:12px;color:var(--pa-muted)}.ppl-academy .pa-progress-copy b{font-size:14px;color:#eef5ff}.ppl-academy .pa-history-row{padding:10px 0;border-bottom:1px solid var(--pa-line);font-size:13px}\n@media(min-width:1000px){.ppl-academy .pa-side{position:sticky;top:82px;max-height:calc(100vh - 100px);overflow:auto}}\n@media(max-width:900px){.ppl-academy .pa-study-layout{grid-template-columns:minmax(0,1fr)}.ppl-academy .ppl-subjects{grid-template-columns:repeat(3,minmax(0,1fr))}.ppl-academy .pa-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.ppl-academy .ppl-top{padding:25px 24px}}\n@media(max-width:640px){.ppl-academy{gap:10px}.ppl-academy .ppl-top{min-height:140px;padding:20px 17px;border-radius:16px}.ppl-academy .ppl-top h2{font-size:29px}.ppl-academy .ppl-top p{font-size:13px}.ppl-academy .pa-card{padding:13px;border-radius:13px}.ppl-academy .pa-kpis{gap:8px}.ppl-academy .pa-kpi{min-height:87px;padding:12px;gap:5px}.ppl-academy .pa-kpi strong{font-size:27px}.ppl-academy .pa-kpi-label{font-size:11px}.ppl-academy .pa-workspaces{gap:4px;padding:4px}.ppl-academy .pa-workspaces button{flex-direction:column;gap:5px;padding:10px 3px;min-height:64px;font-size:11px}.ppl-academy .pa-study-layout{gap:10px}.ppl-academy .ppl-subjects{display:none}.ppl-academy .pa-sub-select{display:block;font-size:16px}.ppl-academy .pa-progress-row{gap:12px;margin:10px 0 0}.ppl-academy .pa-donut{flex-basis:58px;height:58px}.ppl-academy .pa-donut-hole{width:45px;height:45px;font-size:13px}.ppl-academy .pa-modes{flex-wrap:nowrap;overflow-x:auto;padding:2px 1px 6px;scrollbar-width:thin}.ppl-academy .pa-modes button{flex:0 0 auto;white-space:nowrap;min-height:44px}.ppl-academy .pa-filters{display:grid;grid-template-columns:1fr}.ppl-academy .pa-filters input,.ppl-academy .pa-filters select{font-size:16px;width:100%}.ppl-academy .ppl-item{padding:15px;border-radius:13px}.ppl-academy .ppl-item h3{font-size:16px}.ppl-academy .ppl-body,.ppl-academy .pa-options button{font-size:15px}.ppl-academy .pa-actions button,.ppl-academy .ppl-footer button{min-height:44px}.ppl-academy .pa-work-panel>.ppl-item>summary{font-size:18px}.ppl-academy .pa-lab input,.ppl-academy .pa-work-panel select{font-size:16px}}\n";
  const top=add('div','',academy);top.className='ppl-top';
  const eyebrow=add('div','STUDY  /  GENERAL AVIATION',top);eyebrow.className='pa-eyebrow';
  add('h2','PPL(A) / GA – Studium Q&A',top);add('p','PPL(A) · Od teorie přes otázky ÚCL až po praktický výcvik.',top);
  const heroLine=add('div','',top);heroLine.className='pa-hero-line';
  const kpis=add('div','',academy);kpis.className='pa-kpis';const kpiValues=new Map(),kpiNotes=new Map();
  for(const [id,label,description] of [['questions','Otázky ÚCL','Původní databáze'],['subjects','Předměty','PPL(A) · GA'],['done','Prostudováno','Na tomto zařízení'],['review','K opakování','Označené položky']]){const card=add('section','',kpis);card.className='pa-card pa-kpi';const l=add('span',label,card);l.className='pa-kpi-label';kpiValues.set(id,add('strong','—',card));kpiNotes.set(id,add('small',description,card));}
  const workspaces=add('nav','',academy);workspaces.className='pa-workspaces';workspaces.setAttribute('aria-label','Režimy studia');
  const icons={book:['M4 5h6a2 2 0 0 1 2 2v13a4 4 0 0 0-3-2H4z','M20 5h-6a2 2 0 0 0-2 2v13a4 4 0 0 1 3-2h5z'],exam:['M8 4h8v4H8z','M6 6H4v15h16V6h-2','M8 12h8','M8 16h6'],lab:['M9 3h6','M10 3v7L4 20h16l-6-10V3','M7 15h10']};
  function paIcon(name,parent){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','pa-icon');svg.setAttribute('aria-hidden','true');for(const d of icons[name]){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p)}parent.append(svg);}
  const workspaceButtons=new Map(),workspacePanels=new Map();
  for(const [id,label,ico] of [['study','Studium','book'],['exam','Zkouška nanečisto','exam'],['lab','Praktická laboratoř','lab']]){const b=add('button','',workspaces);b.type='button';paIcon(ico,b);add('span',label,b);workspaceButtons.set(id,b);}
  const studyLayout=add('section','',academy);studyLayout.className='pa-study-layout';workspacePanels.set('study',studyLayout);
  const side=add('aside','',studyLayout);side.className='pa-card pa-side';add('h3','Předměty PPL',side);
  const subjectSelect=add('select','',side);subjectSelect.className='pa-sub-select';subjectSelect.setAttribute('aria-label','Vybrat předmět');
  const content=add('section','',studyLayout);content.className='pa-content';
  const subhead=add('div','',content);subhead.className='pa-card pa-subhead';
  const examPanel=add('section','',academy);examPanel.className='pa-work-panel';workspacePanels.set('exam',examPanel);
  const labPanel=add('section','',academy);labPanel.className='pa-work-panel pa-lab';workspacePanels.set('lab',labPanel);
  function switchWorkspace(id){for(const [key,panel] of workspacePanels)panel.hidden=key!==id;for(const [key,b] of workspaceButtons)b.setAttribute('aria-pressed',String(key===id));}
  for(const [id,b] of workspaceButtons)b.onclick=()=>switchWorkspace(id);
  switchWorkspace('study');


  const importBox=add('details','',academy);importBox.className='pa-card pa-admin';add('summary','Správa podkladů · Doplnit originální materiály a obrázky',importBox);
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
        window.MyPilotStudyData.invalidate();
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
  const subjectList=add('div','',side);subjectList.className='ppl-subjects';
  const subjectButtons=new Map(),subjectMeta=new Map();
  const progressRow=add('div','',side);progressRow.className='pa-progress-row';const donut=add('div','',progressRow);donut.className='pa-donut';const donutHole=add('span','0 %',donut);donutHole.className='pa-donut-hole';const progressCopy=add('div','',progressRow);progressCopy.className='pa-progress-copy';add('b','Pokrok ve studiu',progressCopy);const progressText=add('span','',progressCopy);
  const heading=add('h3','',subhead),meta=add('p','',subhead),bar=add('div','',subhead);bar.className='ppl-progress';const fill=add('span','',bar);bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Prostudováno v předmětu');
  const info=add('details','',academy);info.className='pa-info';add('summary','Zdroje a odborná správnost',info);const notice=add('p','Hlavní klíč je převzat z vizuálně zatržených možností v původních PDF ÚCL. Zachovává verzi dodaného dokumentu, nikoli potvrzení aktuálnosti všech pravidel. Otázky vyžadující nedostupnou přílohu nejsou součástí hodnocené zkoušky. Dodané výklady a vlastní lekce jsou doplňkem.',info);notice.className='ppl-note';
  const modes=add('div','',content);modes.className='pa-modes';modes.setAttribute('aria-label','Studijní materiály předmětu');
  const modeButtons=new Map();
  const tools=add('div','',content);tools.className='ppl-tools pa-filters';
  const search=add('input','',tools);search.type='search';search.placeholder='Hledat v předmětu…';search.setAttribute('aria-label','Hledat v předmětu');
  const filter=add('select','',tools);filter.setAttribute('aria-label','Filtr studia');for(const [v,t] of [['all','Vše'],['new','Neprostudované'],['review','K opakování'],['keyed','S doloženým klíčem'],['nokey','Bez doloženého klíče / chybí obrázek']]){const o=add('option',t,filter);o.value=v;}
  const count=add('p','',content);count.className='pa-count';const body=add('section','',content),footer=add('div','',content);footer.className='ppl-footer';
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
    const a=entries(selected),done=a.filter(e=>progress[e.key]==='done').length,pct=a.length?Math.round(done/a.length*100):0;
    meta.textContent=done+' z '+a.length+' studijních položek · '+pct+' % prostudováno';fill.style.width=pct+'%';bar.setAttribute('aria-valuenow',String(pct));bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');
    const original=all.filter(e=>e.mode==='questions'),totalDone=all.filter(e=>progress[e.key]==='done').length,review=all.filter(e=>progress[e.key]==='review').length,overall=all.length?Math.round(100*totalDone/all.length):0;
    kpiValues.get('questions').textContent=String(original.length);kpiNotes.get('questions').textContent=original.filter(e=>sourceKey(e.card)).length+' doložených klíčů';
    kpiValues.get('subjects').textContent=String(subjects.length);kpiValues.get('done').textContent=overall+' %';kpiNotes.get('done').textContent=totalDone+' / '+all.length+' položek · lokálně';kpiValues.get('review').textContent=String(review);
    donut.style.background='conic-gradient(#4fa9f3 0% '+overall+'%,#304157 '+overall+'% 100%)';donutHole.textContent=overall+' %';progressText.textContent=totalDone+' / '+all.length+' položek · toto zařízení';
    for(const [name,obj] of subjectMeta){const list=entries(name),completed=list.filter(e=>progress[e.key]==='done').length;obj.label.textContent=list.filter(e=>e.mode==='questions').length+' ot. · '+completed+'/'+list.length+' hotovo';obj.fill.style.width=(list.length?completed/list.length*100:0)+'%';}
  }
  function mark(key,value){progress[key]=progress[key]===value?undefined:value;try{localStorage.setItem(progressKey,JSON.stringify(progress))}catch{}draw();}
  const modeNames=[['questions','Otázky ÚCL · hlavní studium'],['wordquiz','Originální Word testy'],['native','Originální učební text a obrázky'],['explanations','Dodané výklady'],['source','Dodané učebnice'],['lessons','Doplňkové lekce'],['quiz','Doplňkový trénink'],['practice','Kartičky']];
  for(const [v,t] of modeNames){const b=add('button',t,modes);b.type='button';b.onclick=()=>{mode=v;page=0;filter.value='all';draw()};modeButtons.set(v,b);}
  function selectSubject(subject){selected=subject;subjectSelect.value=subject;search.value='';filter.value='all';page=0;const a=entries(subject);mode=a.some(e=>e.mode==='questions')?'questions':a.some(e=>e.mode==='explanations')?'explanations':'lessons';draw();}
  for(const subject of subjects){const o=add('option',subject,subjectSelect);o.value=subject;const b=add('button','',subjectList);b.type='button';const ico=add('span',subject.slice(0,2),b);ico.className='pa-sub-icon';const copy=add('div','',b),name=add('span',subject.slice(3),copy);name.className='pa-sub-name';const label=add('small','',copy);label.className='pa-sub-meta';const mini=add('div','',copy);mini.className='pa-mini-bar';const miniFill=add('span','',mini);subjectMeta.set(subject,{label,fill:miniFill});b.onclick=()=>selectSubject(subject);subjectButtons.set(subject,b);}
  subjectSelect.value=selected;subjectSelect.onchange=()=>selectSubject(subjectSelect.value);
  function answerButton(text,index,parent){const b=add('button','',parent);b.type='button';b.style.textAlign='left';const l=add('span',String.fromCharCode(65+index),b);l.className='pa-letter';const t=add('span',text,b);t.className='pa-option-text';return b;}
  function feedback(text,ok,parent){const p=add('p',text,parent);p.className='pa-feedback '+(ok?'good':'bad');}

  function paragraph(text,parent){if(!text)return;const p=add('p',text,parent);p.className='ppl-body';}
  function draw(){
    heading.textContent=selected||'Žádný předmět';updateProgress();
    for(const [k,b] of subjectButtons)b.setAttribute('aria-pressed',String(k===selected));
    const a=entries(selected);
    for(const [k,b] of modeButtons){const n=a.filter(e=>e.mode===k).length;b.textContent=modeNames.find(x=>x[0]===k)[1]+' ('+n+')';b.setAttribute('aria-pressed',String(k===mode));b.hidden=n===0&&k!==mode;}
    const term=search.value.trim().toLocaleLowerCase('cs');const matches=a.filter(e=>e.mode===mode&&[e.card.question,e.card.answer,e.card.explanation,e.doc.title,...(e.card.blocks||[]).map(b=>b.text)].join(' ').toLocaleLowerCase('cs').includes(term)&&(filter.value==='all'||(filter.value==='new'&&!progress[e.key])||(filter.value==='review'&&progress[e.key]==='review')||(filter.value==='keyed'&&e.mode==='questions'&&canScoreSource(e.card))||(filter.value==='nokey'&&e.mode==='questions'&&!canScoreSource(e.card))));
    const pages=Math.max(1,Math.ceil(matches.length/pageSize));page=Math.max(0,Math.min(page,pages-1));body.replaceChildren();
    count.textContent=matches.length+' položek · '+(mode==='questions'?'původní otázky · hodnocení pouze s doloženým klíčem':mode==='quiz'?'autorský trénink, nikoli oficiální zkouška ÚCL':mode==='practice'?'dílčí odborná revize':'studijní text');
    if(mode==='quiz'||mode==='questions'||mode==='wordquiz'){const scorable=mode==='questions'?matches.filter(e=>canScoreSource(e.card)):matches.filter(e=>mode==='wordquiz'?canScoreWord(e.card):validQuiz(e.card));const answered=scorable.filter(e=>quizAnswers.has(e.key)),correct=answered.filter(e=>quizAnswers.get(e.key)===(mode==='questions'?e.card.source_correct_index:e.card.correct_index)).length;const sessionBox=add('div','',body);sessionBox.className='pa-session';add('p','Výsledek: '+correct+' / '+answered.length+' zodpovězených · zbývá '+(scorable.length-answered.length)+' hodnotitelných'+(mode==='questions'?' · '+(matches.length-scorable.length)+' bez hodnocení':''),sessionBox);const reset=add('button','Začít trénink znovu',sessionBox);reset.type='button';reset.onclick=()=>{for(const e of a)quizAnswers.delete(e.key);draw()};}
    if(!matches.length)add('p','V tomto režimu nejsou žádné položky odpovídající filtru. Vyber jinou záložku nebo změň hledání.',body);
    for(const e of matches.slice(page*pageSize,(page+1)*pageSize)){
      const c=e.card,item=add('section','',body);item.className='ppl-item';add('h3',c.question,item);
      add('small',(e.mode==='questions'?'ÚCL · '+(c.source||e.study.source||'původní PDF'):e.doc.title)+(c.source_page?' · str. '+c.source_page:''),item);
      if(e.mode==='native'){for(const block of c.blocks||[]){if(block.heading)add('h3',block.text,item);else if(block.highlighted){const p=add('p',block.text,item);p.className='ppl-body';p.style.borderLeft='3px solid #65d6a5';p.style.paddingLeft='10px';}else paragraph(block.text,item);showFigures(block.figure_assets,c.asset_paths,item);}}
      else if((e.mode==='quiz'&&validQuiz(c))||(e.mode==='wordquiz'&&canScoreWord(c))){showFigures(c.figure_assets,c.asset_paths,item);const opts=add('div','',item);opts.className='ppl-tools pa-options';const chosen=quizAnswers.get(e.key);for(let i=0;i<c.options.length;i++){const b=answerButton(c.options[i],i,opts);if(chosen!==undefined){b.disabled=true;if(i===c.correct_index)b.className='pa-correct';if(i===chosen&&chosen!==c.correct_index)b.className='pa-wrong';}b.onclick=()=>{quizAnswers.set(e.key,i);draw()};}if(chosen!==undefined){feedback(chosen===c.correct_index?'✓ Správně.':'Nesprávně. Správná odpověď: '+c.answer,chosen===c.correct_index,item);paragraph(c.explanation,item);showFigures(c.explanation_figure_assets,c.asset_paths,item);}else add('small','Vyber jednu odpověď.',item);}
      else if(e.mode==='quiz'||e.mode==='wordquiz'){paragraph('Otázka se nehodnotí: klíč či potřebný obrázek není bezpečně dostupný.',item);for(const o of c.options||[])paragraph(o,item);showFigures(c.figure_assets,c.asset_paths,item);}
      else if(e.mode==='practice'){const d=add('details','',item);add('summary','Odhalit odpověď',d);paragraph(c.answer,d);paragraph(c.explanation,d);}
      else if(e.mode==='questions'){showFigures(c.figure_assets,c.asset_paths,item);if(canScoreSource(c)){const opts=add('div','',item);opts.className='ppl-tools pa-options';const chosen=quizAnswers.get(e.key);for(let i=0;i<c.source_options.length;i++){const b=answerButton(c.source_options[i],i,opts);if(chosen!==undefined){b.disabled=true;if(i===c.source_correct_index)b.className='pa-correct';if(i===chosen&&chosen!==c.source_correct_index)b.className='pa-wrong';}b.onclick=()=>{quizAnswers.set(e.key,i);draw()};}if(chosen!==undefined){feedback(chosen===c.source_correct_index?'✓ Shoda s dodaným klíčem.':'Podle dodaného klíče: '+c.source_options[c.source_correct_index],chosen===c.source_correct_index,item);paragraph(c.source_key_explanation,item);showFigures(c.explanation_figure_assets,c.asset_paths,item);}else add('small','Vyber odpověď · původní možnosti ze zdroje.',item);add('small','Klíč: '+(c.source_key_origin||c.source||'dodaný podklad')+(c.source_key_status==='pdf_visual_check'?' · vizuální zatržení v PDF':' · zvýraznění ve Wordu'),item);const original=add('details','',item);add('summary','Původní pořadí možností v PDF',original);paragraph(c.answer,original);}else{paragraph(c.answer,item);const warning=add('p',needsFigure(c)?'Otázka vyžaduje kontrolu obrazové přílohy; není zařazena do hodnoceného testu.':'Zatím bez bezpečně propojeného klíče z dodaných zdrojů.',item);warning.className='ppl-note';if(needsFigure(c)){const link=add('a','Obrazové přílohy k předmětům na ÚCL',item);link.href='https://www.caa.cz/zkusebni-otazky-pro-zkousky-teoretickych-znalosti-ppl-lapl/';link.target='_blank';link.rel='noopener noreferrer';link.style.color='#76bdff';}if(sourceKey(c)){const key=add('details','',item);add('summary','Zobrazit zatrženou odpověď z originálu',key);paragraph(c.source_options[c.source_correct_index],key);}}const d=add('details','',item);add('summary',c.linked_source?'Zobrazit dodaný výklad':'Informace o zdroji',d);paragraph(c.explanation,d);if(c.linked_source)add('small',c.linked_source,d);if(!canScoreSource(c)&&c.source_key_explanation)paragraph(c.source_key_explanation,d);showFigures(c.explanation_figure_assets,c.asset_paths,d);}
      else {paragraph(c.answer,item);if(e.mode==='lessons'){paragraph(c.explanation,item);}if(e.mode==='explanations'){const d=add('details','',item);add('summary','Původní možnosti a doplňující text',d);paragraph(c.explanation,d);}}
      if(e.mode==='lessons'||e.mode==='quiz'){const warning=add('small','Autorský výukový obsah · dílčí redakční kontrola; není schválenou provozní dokumentací.',item);warning.className='ppl-note';if(c.source){const refs=add('details','',item);add('summary','Doporučené zdroje a reference',refs);paragraph(c.source,refs);}}else if(e.mode!=='practice'){const warning=add('small',e.mode==='questions'&&sourceKey(c)?(c.source_key_status==='pdf_visual_check'?'Původní otázka · klíč z vizuálního zatržení v PDF; aktuálnost předpisů se ověřuje samostatně.':'Původní otázka · klíč z dodaného Wordu; aktuálnost není ověřena.'):'Zdrojový obsah · k odborné revizi',item);warning.className='ppl-note';}
      if(c.source_key_conflict){const w=add('p',c.source_key_conflict,item);w.className='ppl-note';if(c.word_answer)paragraph('Dodaný Word uvádí: '+c.word_answer,item);}
      const actions=add('div','',item);actions.className='ppl-tools pa-actions';
      for(const [v,t] of [['done','✓ Prostudováno'],['review','↻ Zopakovat']]){const b=add('button',t,actions);b.type='button';b.setAttribute('aria-pressed',String(progress[e.key]===v));b.onclick=()=>mark(e.key,v);}
    }
    prev.disabled=page===0;next.disabled=page>=pages-1;position.textContent=(page+1)+' / '+pages;
  }
  search.oninput=()=>{page=0;draw()};filter.onchange=()=>{page=0;draw()};prev.onclick=()=>{page--;draw();heading.scrollIntoView({block:'nearest'})};next.onclick=()=>{page++;draw();heading.scrollIntoView({block:'nearest'})};

  

  const exam=add('details','',examPanel);exam.className='ppl-item';exam.open=true;add('summary','Zkouška nanečisto · ÚCL',exam);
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
  const examClock=add('p','',exam);examClock.className='pa-exam-clock';examClock.setAttribute('aria-live','polite');
  const examBody=add('section','',exam);let timer=null,session=null;
  function setPreset(){const all=examSubject.value==='all';examNumber.disabled=all;examTime.disabled=all;if(!all){const p=preset(examSubject.value);examNumber.value=p[0];examTime.value=p[1]}}
  examSubject.onchange=setPreset;setPreset();
  const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
  function examDraw(){
    if(!session||session.waiting)return;examBody.replaceChildren();const block=session.blocks[session.blockIndex],e=block.questions[session.index],c=e.card;
    add('small','Předmět '+(session.blockIndex+1)+' / '+session.blocks.length+' · '+block.name,examBody);
    add('h3','Otázka '+(session.index+1)+' / '+block.questions.length,examBody);paragraph(c.question,examBody);
    const opts=add('div','',examBody);opts.className='ppl-tools pa-options';
    for(const [i,choice] of e.choices.entries()){const b=answerButton(choice.text,i,opts);b.setAttribute('aria-pressed',String(session.answers.get(e.key)===choice.index));b.onclick=()=>{session.answers.set(e.key,choice.index);examDraw()};}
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
  const trainerPanel=add('details','',labPanel);trainerPanel.className='ppl-item';trainerPanel.open=true;add('summary','Praktická laboratoř · výpočty a navigační pomůcky',trainerPanel);
  const trainerInfo=add('p','Modelové výpočty pro studium, nikoliv provozní plánování. Používej AFM/POH a aktuální meteorologické a navigační údaje.',trainerPanel);trainerInfo.className='ppl-note';
  const trainerNav=add('div','',trainerPanel);trainerNav.className='ppl-tools';
  const trainerBody=add('div','',trainerPanel);
  function trainer(kind){
    trainerBody.replaceChildren();let fields=[];
    const field=(name,value,min,max,step=1)=>{const label=add('label',name,trainerBody),input=add('input','',label);input.type='number';input.value=value;input.min=min;input.max=max;input.step=step;fields.push(input);return input;};
    const output=add('p','',trainerBody);output.className='ppl-body pa-result';output.setAttribute('aria-live','polite');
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

let refreshNumber=0;
async function refresh(){
const current=++refreshNumber;
let data;
if(kind==='study'){
  msg.textContent='Načítám dokumenty…';
  try{
    data=[...await window.MyPilotStudyData.documents(scope,options.exclude)];
  }catch{
    if(current!==refreshNumber||!article.isConnected)return;
    msg.textContent='Studijní materiály se nepodařilo načíst. ';
    const retry=add('button','Zkusit znovu',msg);retry.type='button';
    retry.onclick=()=>{window.MyPilotStudyData.invalidate();refresh()};
    return;
  }
  if(current!==refreshNumber||!article.isConnected||window.MyPilotCloud?.user?.id!==user.id)return;
  options.onRows?.(data);
}else{
  const result=await db.from('mypilot_documents').select('*').eq('kind',kind).order('updated_at',{ascending:false});
  if(result.error){msg.textContent='Nelze načíst: '+result.error.message;return}
  data=result.data||[];
}
msg.textContent='✓ Uloženo soukromě v cloudu · '+data.length+' položek';items.replaceChildren();
if(dash)window.MyPilotLicenceDashboard?.(dash,data,false,form,items);
if(kind==='study')data.sort((a,b)=>String(a.category||'').localeCompare(String(b.category||''),'cs'));
const ppl=kind==='study'?data.filter(d=>d.category?.startsWith('PPL(A) / GA / ')&&(d.files||[]).some(f=>f.type==='study_cards')):[];
if(ppl.length)renderPplAcademy(ppl);
const pplIds=new Set(ppl.map(d=>d.id));
for(const d of data){if(pplIds.has(d.id))continue;const study=(d.files||[]).find(f=>f.type==='study_cards');if(kind==='study'&&study){const chapter=add('details','',items);chapter.className='mp-study-chapter';chapter.style.cssText='padding:16px;margin:12px 0;border:1px solid rgba(151,192,233,.16);border-radius:14px;background:linear-gradient(150deg,#14283f,#102035)';const heading=add('summary',d.title+' · '+study.cards.length+' položek',chapter);heading.style.cursor='pointer';add('small',d.category,chapter);add('p','Zdroj: '+(study.source||'Dodaný studijní materiál'),chapter);add('small','Převzato z podkladů; odborná správnost a aktuálnost předpisů zatím neověřena.',chapter);const search=add('input','',chapter);search.placeholder='Hledat v kapitole';search.style.width='100%';const toggle=add('button','Režim: procvičování',chapter);toggle.type='button';const count=add('p','',chapter),body=add('section','',chapter);let reveal=false;function draw(){body.replaceChildren();const term=search.value.toLocaleLowerCase('cs');const cards=study.cards.filter(c=>[c.question,c.answer,c.explanation].join(' ').toLocaleLowerCase('cs').includes(term));count.textContent=cards.length+' / '+study.cards.length+' otázek';for(const c of cards){const item=add('article','',body);add('h3',c.question,item);const detail=add('details','',item);detail.open=reveal;add('summary','Zobrazit odpověď',detail);add('p',c.answer,detail);add('p',c.explanation,detail)}}search.oninput=draw;toggle.onclick=()=>{reveal=!reveal;toggle.textContent=reveal?'Režim: výuka':'Režim: procvičování';draw()};let loaded=false;chapter.ontoggle=()=>{if(chapter.open&&!loaded){loaded=true;draw()}};continue}const box=add('article','',items);add('h3',d.title,box);add('p',d.category,box);
if(kind==='licences'){add('p','Vystavení průkazu: '+(d.issued_at||'Nezadáno'),box);add('p','Platnost do: '+(d.unlimited?'Bez omezení':(d.expiry||'Nezadáno')+' · '+status(d.expiry)),box)}
for(const f of d.files||[]){const btn=add('button',f.name,box);btn.onclick=async()=>{btn.disabled=true;const {data,error}=await db.storage.from('mypilot-private').download(f.path);btn.disabled=false;if(error){alert(error.message);return}const link=document.createElement('a'),u=URL.createObjectURL(data);link.href=u;link.download=f.name;link.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}}
const edit=add('button','Upravit',box);edit.onclick=()=>{edited=d;oldFiles=d.files||[];title.value=d.title;category.value=d.category;if(expiry){issued.value=d.issued_at||'';expiry.value=d.expiry||'';unlimited.checked=d.unlimited}form.scrollIntoView()};
const del=add('button','Smazat',box);del.onclick=async()=>{if(!confirm('Smazat dokument i jeho cloudové přílohy?'))return;
const {error}=await db.from('mypilot_documents').delete().eq('id',d.id);if(error){alert(error.message);return}
if(kind==='study')window.MyPilotStudyData.invalidate();
if(d.files?.length){const rm=await db.storage.from('mypilot-private').remove(d.files.map(x=>x.path));if(rm.error)alert('Metadata smazána, ale soubory se nepodařilo odstranit: '+rm.error.message)}refresh()}
}}
form.onsubmit=async ev=>{ev.preventDefault();submit.disabled=true;msg.textContent='Nahrávám do soukromého úložiště…';
try{if(kind==='study'&&scope&&!window.MyPilotStudyMatchesScope?.(category.value,scope))throw Error('Kategorie musí patřit do zvolené studijní oblasti: '+window.MyPilotStudyPrefix(scope));const files=[...oldFiles];for(const blob of file.files){if(blob.size>25*1024*1024)throw Error('Soubor překročil limit 25 MB: '+blob.name);
const ext=blob.name.split('.').pop().toLowerCase(),types={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',txt:'text/plain',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
if(!types[ext])throw Error('Nepodporovaný typ: '+ext);
const path=user.id+'/'+crypto.randomUUID()+'.'+ext;
const upload=await db.storage.from('mypilot-private').upload(path,blob,{contentType:types[ext],upsert:false});if(upload.error)throw upload.error;
files.push({name:blob.name,size:blob.size,path,type:types[ext]})}
const payload={user_id:user.id,kind,title:title.value,category:category.value,issued_at:issued?.value||null,expiry:unlimited?.checked?null:(expiry?.value||null),unlimited:!!unlimited?.checked,files,updated_at:new Date().toISOString()};
if(edited)payload.id=edited.id;
const {error}=await db.from('mypilot_documents').upsert(payload);if(error)throw error;
if(kind==='study')window.MyPilotStudyData.invalidate();
edited=null;oldFiles=[];form.reset();if(kind==='study'&&scope)category.value=window.MyPilotStudyPrefix(scope);await refresh();
}catch(e){msg.textContent='Uložení selhalo: '+e.message}finally{submit.disabled=false}};
await refresh();
};
window.localDocumentVault=window.documentVault;
window.documentVault=function(root,kind,scope,options={}){return window.MyPilotCloud?.user?window.cloudVault(root,kind,scope,options):window.localDocumentVault(root,kind,scope,options)};