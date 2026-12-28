/* Private qualifications and certificates. Existing licence/archive views stay intact. */
(() => {
  'use strict';
  const TABLE = 'mypilot_qualifications', BUCKET = 'mypilot-private';
  const categories = [
    ['aircraft','Letadla a provozní výcvik','Seznámení s typem, provozní výcvik','#63b6ff'],
    ['theory','Teoretický výcvik','Kurzy a potvrzení o absolvování','#75d8be'],
    ['exam','Letecké zkoušky','Termíny a výsledky zkoušek','#e8bc78'],
    ['rating','Kvalifikace a oprávnění','NIGHT, IR, BIR, SEP, MEP','#bba6ff'],
    ['other','Další osvědčení','Jazyková a další potvrzení','#9fb4ca']
  ];
  const aviationGroups = [
    ['ga','GA / PPL','Všeobecné letectví','#8dccff'],
    ['ull','ULL','Ultralehké létání','#75d8be'],
    ['general','Společné / ostatní','Doklady bez konkrétní kategorie létání','#bba6ff']
  ];
  const aviationGroup = row => aviationGroups.some(([key])=>key===row?.aviation_group) ? row.aviation_group : 'general';
  const types = {pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
  const dateLabel = value => value ? value.split('-').reverse().join('.') : 'Nezadáno';
  const today = () => {const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const hoursLabel = n => Number(n).toLocaleString('cs-CZ',{maximumFractionDigits:2})+' h';
  const describeStatus = row => row.status==='planned' ? ['Plánováno','planned'] : row.expires_on && row.expires_on<today() ? ['Po zadané platnosti','expired'] : row.expires_on && (Date.parse(row.expires_on)-Date.parse(today()))/86400000<=60 ? ['Končí do 60 dní','planned'] : ['Absolvováno','done'];
  function element(tag, parent, text, cls) {
    const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; if(parent)parent.append(n); return n;
  }
  function button(parent,text,fn,cls) {const b=element('button',parent,text,cls);b.type='button';b.onclick=fn;return b;}
  function jump(node){node.scrollIntoView({block:'start',behavior:'auto'});}
  let mounted;
  const original=window.documentVault;
  window.documentVault=function(root,kind,scope,options={}){
    if(kind!=='licences') return original(root,kind,scope,options);
    // Two distinct evidence categories, with independent views and storage.
    const switcher=element('nav',root,undefined,'mp-record-switcher');
    switcher.setAttribute('aria-label','Kategorie pilotní evidence');
    function choice(title,description,symbol,controls){
      const entry=element('button',switcher,undefined,'mp-qual-entry');
      entry.type='button';entry.setAttribute('aria-controls',controls);
      const icon=element('span',entry,symbol,'mp-qual-entry-icon');icon.setAttribute('aria-hidden','true');
      const copy=element('span',entry,undefined,'mp-qual-entry-copy');
      element('b',copy,title);element('small',copy,description);
      const arrow=element('span',entry,'›','mp-qual-entry-arrow');arrow.setAttribute('aria-hidden','true');
      return entry;
    }
    const licenceEntry=choice('Licence a dokumenty','Průkazy, zdravotní osvědčení, pojištění a platnost dokladů','▤','mp-licence-records');
    const entry=choice('Kvalifikace a osvědčení','Výcviky, zkoušky, typy letadel a certifikáty','✦','mp-qualification-records');
    const archive=element('div',root,undefined,'mp-licence-archive'),page=element('section',root,undefined,'mp-qual-page mp-dashboard');
    archive.id='mp-licence-records';archive.setAttribute('aria-label','Licence a dokumenty');
    page.id='mp-qualification-records';page.hidden=true;page.setAttribute('aria-label','Kvalifikace a osvědčení');
    const state={root,archive,page,entry,licenceEntry,uid:window.MyPilotCloud?.user?.id};
    mounted=state;
    const setActive=qualifications=>{licenceEntry.setAttribute('aria-pressed',String(!qualifications));entry.setAttribute('aria-pressed',String(qualifications));};
    const showArchive=()=>{page.hidden=true;page.replaceChildren();archive.hidden=false;setActive(false);licenceEntry.focus({preventScroll:true});jump(switcher);};
    state.open=()=>{archive.hidden=true;page.hidden=false;setActive(true);render(page,showArchive);jump(switcher);};
    licenceEntry.onclick=()=>{if(!page.hidden)showArchive();};
    entry.onclick=()=>{if(page.hidden)state.open();};
    setActive(false);
    return original(archive,kind,scope,options);
  };
  // Direct navigation from the profile after the licence module is mounted.
  window.MyPilotOpenQualifications=()=>{
    if(!mounted?.page.isConnected)return false;
    if(mounted.page.hidden)mounted.open();
    return true;
  };
  window.addEventListener('mypilot-cloud-ready',()=>{
    const s=mounted;if(!s?.page.isConnected)return;
    const uid=window.MyPilotCloud?.user?.id;
    if(s.uid===uid)return;
    s.uid=uid;s.archive.replaceChildren();original(s.archive,'licences');
    if(!s.page.hidden)s.open();
  });
  function render(page,back){
    page.replaceChildren();
    button(page,'← Zpět na Licence a dokumenty',back,'mp-qual-back');
    const hero=element('div',page,undefined,'mp-hero mp-qual-hero'),copy=element('div',hero,undefined,'mp-hero-copy');
    element('h2',copy,'Kvalifikace a osvědčení');
    element('p',copy,'Výcviky, zkoušky, kvalifikace na typy letadel a získaná osvědčení.');
    const ctx=window.MyPilotCloud,uid=ctx?.user?.id,db=ctx?.client;
    if(!uid||!db){element('p',page,'Přihlas se k MyPilot Cloud, abys mohl bezpečně zobrazit a spravovat svou evidenci.','mp-card');return;}
    const valid=()=>hero.isConnected&&!page.hidden&&window.MyPilotCloud?.user?.id===uid;
    const metadata=()=>db.from(TABLE);
    let rows=[],aviationFilter='',filter='',status='',editing=null,oldFiles=[],busy=false,request=0,loaded=false;
    const actions=element('div',copy,undefined,'mp-qual-actions');
    const openForm=button(actions,'+ Přidat záznam',()=>edit(null),'mp-qual-primary');openForm.disabled=true;
    element('small',copy,'Soukromá evidence v MyPilot Cloud','mp-qual-source');
    const feedback=element('p',page,'Načítám kvalifikace a osvědčení…','mp-qual-feedback');feedback.setAttribute('role','status');
    const metrics=element('div',page,undefined,'mp-qual-kpis'),chart=element('div',page,undefined,'mp-card mp-qual-chart');
    metrics.hidden=chart.hidden=true;
    metrics.setAttribute('role','group');metrics.setAttribute('aria-label','Výběr druhu létání a celkový souhrn');
    element('h3',chart,'Typy kvalifikací a osvědčení');
    const categoriesGrid=element('div',chart,undefined,'mp-qual-categories');
    const form=element('form',page,undefined,'mp-qual-form');form.hidden=true;
    const formTitle=element('h3',form,'Přidat záznam');
    const fields=element('div',form,undefined,'mp-qual-fields');
    function field(parent,label,type,required=false){
      const l=element('label',parent,label),x=element(type==='textarea'?'textarea':type==='select'?'select':'input',l);
      if(type!=='textarea'&&type!=='select')x.type=type;x.required=required;return x;
    }
    const addOption=(s,v,t)=>{const o=element('option',s,t);o.value=v;return o;};
    const title=field(form,'Název','text',true);title.maxLength=250;form.insertBefore(title.parentElement,fields);
    const aviation=field(fields,'Druh létání','select',true);
    addOption(aviation,'','Vyber druh létání');
    aviationGroups.forEach(([key,name])=>addOption(aviation,key,name));
    const category=field(fields,'Kategorie','select',true);
    categories.forEach(([key,name])=>addOption(category,key,name));
    const state=field(fields,'Stav','select',true);addOption(state,'completed','Absolvováno / získáno');addOption(state,'planned','Plánováno');
    const date=field(fields,'Datum získání / absolvování','date',true),dateText=date.parentElement.firstChild;
    const expiry=field(fields,'Platnost do (nepovinné)','date');
    const hours=field(fields,'Hodiny výcviku (nepovinné)','number');hours.min='0';hours.max='999999.99';hours.step='0.01';
    const issuer=field(fields,'Vydavatel / organizace','text');
    const notes=field(form,'Poznámky','textarea');notes.rows=3;
    const attachments=element('div',form,undefined,'mp-qual-attachments');
    const file=field(form,'Přílohy (PDF, JPG, PNG, WEBP; max. 25 MB na soubor)','file');
    file.accept='.pdf,.jpg,.jpeg,.png,.webp';file.multiple=true;
    const formActions=element('div',form,undefined,'mp-qual-actions');
    const save=element('button',formActions,'Uložit do cloudu','mp-qual-primary');save.type='submit';
    const cancel=button(formActions,'Zrušit',()=>{form.hidden=true;editing=null;oldFiles=[];});
    const formMessage=element('p',form,'','mp-qual-feedback');formMessage.setAttribute('role','status');
    function setDateLabel(){dateText.textContent=state.value==='planned'?'Plánovaný termín':'Datum získání / absolvování';expiry.min=date.value;}
    state.onchange=date.onchange=setDateLabel;
    function drawOld(){
      attachments.replaceChildren();
      if(oldFiles.length)element('small',attachments,'Uložené přílohy');
      oldFiles.forEach((f,i)=>{const r=element('div',attachments,undefined,'mp-qual-attachment');element('span',r,f.name);button(r,'Odebrat',()=>{oldFiles.splice(i,1);drawOld();});});
    }
    function edit(row){
      if(busy)return;editing=row;oldFiles=[...(row?.files||[])];form.reset();
      formTitle.textContent=row?'Upravit záznam':'Přidat záznam';
      title.value=row?.title||'';aviation.value=row?aviationGroup(row):aviationFilter;
      category.value=row?.category||filter||'aircraft';state.value=row?.status||'completed';
      date.value=row?.event_date||today();expiry.value=row?.expires_on||'';hours.value=row?.training_hours??'';
      issuer.value=row?.issuer||'';notes.value=row?.notes||'';setDateLabel();drawOld();formMessage.textContent='';form.hidden=false;jump(form);title.focus({preventScroll:true});
    }
    const library=element('section',page,undefined,'mp-card mp-qual-library');library.hidden=true;
    const heading=element('div',library,undefined,'mp-qual-list-head');const listTitle=element('h3',heading,'Moje záznamy');
    const count=element('small',heading,'');
    const controls=element('div',library,undefined,'mp-qual-filters');
    const search=field(controls,'Hledat','search');search.placeholder='Název, organizace…';
    const select=field(controls,'Stav','select');addOption(select,'','Všechny stavy');addOption(select,'completed','Absolvováno / získáno');addOption(select,'planned','Plánováno');
    search.oninput=drawList;select.onchange=()=>{status=select.value;drawList();};
    const list=element('div',library,undefined,'mp-qual-list');
    const owned=f=>typeof f?.path==='string'&&f.path.startsWith(uid+'/');
    async function download(f,btn){
      if(!valid()||!owned(f))return;btn.disabled=true;
      try{const res=await db.storage.from(BUCKET).download(f.path);if(res.error)throw res.error;if(!valid())return;const a=document.createElement('a'),url=URL.createObjectURL(res.data);a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);}
      catch(e){if(valid())feedback.textContent='Přílohu nelze stáhnout: '+e.message;}finally{btn.disabled=false;}
    }
    const scopeRows = () => rows.filter(r=>!aviationFilter||aviationGroup(r)===aviationFilter);
    function drawDashboard(){
      metrics.replaceChildren();categoriesGrid.replaceChildren();
      const scoped=scopeRows();
      const generalCount=rows.filter(r=>aviationGroup(r)==='general').length;
      const groupCards=[['','Všechny záznamy','Celkový souhrn','#eef5ff'],...aviationGroups.filter(([key])=>key!=='general'||generalCount>0||aviationFilter==='general')];
      // The summary always includes all areas; the selected area filters the detail below.
      for(const [key,label,desc,color] of groupCards){
        const n=key?rows.filter(r=>aviationGroup(r)===key).length:rows.length;
        const c=button(metrics,'',()=>{
          aviationFilter=key;filter='';drawDashboard();drawList();
          const active=Array.from(metrics.children).find(b=>b.getAttribute('aria-pressed')==='true');active?.focus({preventScroll:true});
        },'mp-card mp-qual-kpi '+(key||'total'));
        c.setAttribute('aria-pressed',String(aviationFilter===key));
        element('small',c,label);element('strong',c,String(n)).style.color=color;
        element('span',c,desc,'mp-qual-kpi-caption');
      }
      function card(key,name,desc,color,n){
        const b=button(categoriesGrid,'',()=>{filter=key;drawDashboard();drawList();},'mp-qual-category');
        b.setAttribute('aria-pressed',String(filter===key));
        const top=element('span',b,undefined,'mp-qual-category-top');element('b',top,name);element('strong',top,String(n)).style.color=color;
        element('small',b,desc);
        const track=element('span',b,undefined,'mp-qual-track');const fill=element('span',track);fill.style.width=(scoped.length?n/scoped.length*100:0)+'%';fill.style.background=color;
      }
      card('','Všechny typy','Bez dalšího filtrování','#69b7ff',scoped.length);
      categories.forEach(([key,name,desc,color])=>card(key,name,desc,color,scoped.filter(r=>r.category===key).length));
    }
    function drawList(){
      list.replaceChildren();const q=search.value.trim().toLocaleLowerCase('cs'),scoped=scopeRows();
      const shown=scoped.filter(r=>(!filter||r.category===filter)&&(!status||r.status===status)&&(!q||[r.title,r.issuer,r.notes].join(' ').toLocaleLowerCase('cs').includes(q)));
      listTitle.textContent=aviationFilter?'Moje záznamy · '+aviationGroups.find(([key])=>key===aviationFilter)[1]:'Moje záznamy';
      count.textContent=shown.length+' z '+scoped.length;
      if(!shown.length){element('p',list,'Žádné záznamy v tomto výběru.','mp-muted');return;}
      // In the overview, keep aviation areas visually separate rather than mixing them by date.
      const groups=aviationGroups.filter(([key])=>!aviationFilter||key===aviationFilter);
      for(const [key,label] of groups){
        const groupRows=shown.filter(r=>aviationGroup(r)===key);
        if(!groupRows.length)continue;
        if(!aviationFilter)element('h4',list,label,'mp-qual-group-heading');
        for(const row of groupRows){
        const item=element('div',list,undefined,'mp-qual-record'),head=element('div',item,undefined,'mp-qual-record-head'),name=element('div',head);
        element('small',name,categories.find(x=>x[0]===row.category)?.[1]||row.category);
        element('h4',name,row.title);
        const [label,cls]=describeStatus(row);element('span',head,label,'mp-qual-status '+cls);
        const facts=element('dl',item,undefined,'mp-qual-facts');
        const fact=(l,v)=>{const div=element('div',facts);element('dt',div,l);element('dd',div,v);};
        fact(row.status==='planned'?'Termín':'Získáno / absolvováno',dateLabel(row.event_date));
        if(row.training_hours!==null&&row.training_hours!==undefined)fact('Výcvik',hoursLabel(row.training_hours));
        if(row.expires_on)fact('Platnost do',dateLabel(row.expires_on));
        if(row.issuer)fact('Vydavatel',row.issuer);
        if(row.notes)element('p',item,row.notes,'mp-qual-notes');
        const tools=element('div',item,undefined,'mp-qual-actions');
        for(const f of row.files||[]){const b=button(tools,'↓ '+f.name,()=>download(f,b));b.disabled=!owned(f);}
        button(tools,'Upravit',()=>edit(row));button(tools,'Smazat',()=>remove(row),'mp-qual-delete');
        }
      }
    }
    async function refresh(message){
      const token=++request;
      try{
        const {data,error}=await metadata().select('*').eq('user_id',uid).order('event_date',{ascending:false}).order('updated_at',{ascending:false});
        if(error)throw error;if(!valid()||token!==request)return;
        rows=data||[];loaded=true;metrics.hidden=chart.hidden=library.hidden=false;openForm.disabled=false;drawDashboard();drawList();
        feedback.textContent=message||'✓ Evidence načtena ze soukromého cloudu.';
      }catch(e){if(valid()&&token===request){feedback.textContent='Načtení selhalo: '+e.message+' ';button(feedback,'Zkusit znovu',()=>refresh());if(!loaded)openForm.disabled=true;}}
    }
    async function cleanup(files){
      const paths=[...new Set(files.filter(owned).map(f=>f.path))];
      if(!paths.length)return '';
      try{const {error}=await db.storage.from(BUCKET).remove(paths);return error?' Přílohy se nepodařilo odstranit: '+error.message:'';}catch(e){return ' Přílohy se nepodařilo odstranit: '+e.message;}
    }
    form.onsubmit=async ev=>{
      ev.preventDefault();if(busy||!valid())return;
      const name=title.value.trim();if(!name){formMessage.textContent='Vyplň název.';return;}
      if(!aviationGroups.some(([key])=>key===aviation.value)){formMessage.textContent='Vyber druh létání.';return;}
      if(expiry.value&&expiry.value<date.value){formMessage.textContent='Platnost nesmí předcházet zadanému datu.';return;}
      const blobs=Array.from(file.files),uploads=[];
      for(const blob of blobs){const ext=blob.name.split('.').pop().toLowerCase();if(!types[ext]||blob.size>25*1024*1024){formMessage.textContent='Nepodporovaný nebo příliš velký soubor: '+blob.name;return;}}
      busy=true;save.disabled=cancel.disabled=openForm.disabled=true;formMessage.textContent='Ukládám…';
      const previous=editing,keep=[...oldFiles];
      const payload={user_id:uid,title:name,category:category.value,aviation_group:aviation.value,status:state.value,event_date:date.value,expires_on:expiry.value||null,training_hours:hours.value===''?null:Number(hours.value),issuer:issuer.value.trim(),notes:notes.value.trim(),updated_at:new Date().toISOString()};
      let persisted=false;
      try{
        for(const blob of blobs){
          if(!valid())throw Error('Zobrazení nebo přihlášení se změnilo.');
          const ext=blob.name.split('.').pop().toLowerCase(),path=uid+'/qualifications/'+crypto.randomUUID()+'.'+ext;
          const {error}=await db.storage.from(BUCKET).upload(path,blob,{contentType:types[ext],upsert:false});if(error)throw error;
          uploads.push({name:blob.name,path,size:blob.size,type:types[ext]});
        }
        if(!valid())throw Error('Zobrazení nebo přihlášení se změnilo.');
        payload.files=[...keep,...uploads];
        const query=previous?metadata().update(payload).eq('id',previous.id).eq('user_id',uid):metadata().insert(payload);
        const {error}=await query.select('id').single();if(error)throw error;persisted=true;
        const warning=await cleanup((previous?.files||[]).filter(f=>!keep.some(k=>k.path===f.path)));
        if(valid()){
          if(aviationFilter&&aviationFilter!==payload.aviation_group)aviationFilter=payload.aviation_group;
          if(filter&&filter!==payload.category)filter='';
          form.hidden=true;editing=null;oldFiles=[];await refresh('✓ Záznam uložen.'+warning);
        }
      }catch(e){const warning=persisted?'':await cleanup(uploads);if(valid())formMessage.textContent='Uložení selhalo: '+e.message+warning;}
      finally{busy=false;save.disabled=cancel.disabled=false;openForm.disabled=!loaded;}
    };
    async function remove(row){
      if(busy||!valid()||!confirm('Opravdu smazat tento záznam včetně jeho příloh?'))return;
      busy=true;openForm.disabled=true;
      try{const {error}=await metadata().delete().eq('id',row.id).eq('user_id',uid).select('id').single();if(error)throw error;
        const warning=await cleanup(row.files||[]);if(valid()){if(editing?.id===row.id){form.hidden=true;editing=null;oldFiles=[];}await refresh('✓ Záznam smazán.'+warning);}
      }catch(e){if(valid())feedback.textContent='Smazání selhalo: '+e.message;}finally{busy=false;openForm.disabled=!loaded;}
    }
    element('small',page,'Evidence nenahrazuje údaje v pilotním průkazu ani ověření skutečné platnosti oprávnění.','mp-qual-source');
    refresh();
  }
})();
