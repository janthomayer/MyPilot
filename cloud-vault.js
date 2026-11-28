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
async function refresh(){const {data,error}=await db.from('mypilot_documents').select('*').eq('kind',kind).order('updated_at',{ascending:false});
if(error){msg.textContent='Nelze načíst: '+error.message;return}
msg.textContent='✓ Uloženo soukromě v cloudu · '+data.length+' položek';items.replaceChildren();
if(kind==='study')data.sort((a,b)=>a.category.localeCompare(b.category,'cs'));
for(const d of data){const study=(d.files||[]).find(f=>f.type==='study_cards');if(kind==='study'&&study){const chapter=add('details','',items);chapter.style.cssText='padding:16px;margin:12px 0;border:1px solid #64748b;border-radius:12px';const heading=add('summary',d.category+' · '+study.cards.length+' otázek',chapter);heading.style.cursor='pointer';add('p','Zdroj: '+study.source,chapter);add('small','Převzato z podkladů; odborná správnost a aktuálnost předpisů zatím neověřena.',chapter);const search=add('input','',chapter);search.placeholder='Hledat v kapitole';search.style.width='100%';const toggle=add('button','Režim: procvičování',chapter);toggle.type='button';const count=add('p','',chapter),body=add('section','',chapter);let reveal=false;function draw(){body.replaceChildren();const term=search.value.toLocaleLowerCase('cs');const cards=study.cards.filter(c=>[c.question,c.answer,c.explanation].join(' ').toLocaleLowerCase('cs').includes(term));count.textContent=cards.length+' / '+study.cards.length+' otázek';for(const c of cards){const item=add('article','',body);add('h3',c.question,item);const detail=add('details','',item);detail.open=reveal;add('summary','Zobrazit odpověď',detail);add('p',c.answer,detail);add('p',c.explanation,detail)}}search.oninput=draw;toggle.onclick=()=>{reveal=!reveal;toggle.textContent=reveal?'Režim: výuka':'Režim: procvičování';draw()};draw();continue}const box=add('article','',items);add('h3',d.title,box);add('p',d.category,box);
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