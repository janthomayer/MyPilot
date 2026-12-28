/* Private Study reads. Only the small summary runs on the landing page. */
(()=>{
'use strict';
const cache=new Map(), lifetime=120000;
const owner=()=>window.MyPilotCloud?.user?.id||null;
let account=owner();
function invalidate(){
  for(const entry of cache.values())clearTimeout(entry.timer);
  cache.clear();
  account=owner();
}
window.addEventListener('mypilot-cloud-ready',invalidate);

function cached(key,load){
  if(owner()!==account)invalidate();
  const prior=cache.get(key);
  if(prior&&prior.expires>Date.now())return prior.promise;
  const entry={expires:Infinity};
  const evict=()=>{if(cache.get(key)===entry)cache.delete(key)};
  entry.promise=Promise.resolve().then(load).then(value=>{
    if(cache.get(key)===entry){
      entry.expires=Date.now()+lifetime;
      entry.timer=setTimeout(evict,lifetime);
    }
    return value;
  },err=>{evict();throw err});
  cache.set(key,entry);
  return entry.promise;
}
async function request(query,ms=20000){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),ms);
  try{
    const {data,error}=await query.abortSignal(controller.signal);
    if(error)throw error;
    return data;
  }finally{clearTimeout(timer)}
}
function localRows(){
  return cached('local',()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('mypilot-vault',1);
    req.onupgradeneeded=()=>{
      if(!req.result.objectStoreNames.contains('documents'))req.result.createObjectStore('documents',{keyPath:'id'});
    };
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;
      const q=db.transaction('documents').objectStore('documents').getAll();
      q.onsuccess=()=>resolve(q.result.filter(r=>r.kind==='study'));
      q.onerror=()=>reject(q.error);
      db.close();
    };
  }));
}
const matches=(row,scope)=>window.MyPilotStudyMatchesScope(row.category,scope);
async function summary(){
  if(!owner())return (await localRows()).filter(r=>!window.MyPilotIsTextbookContentRecord(r)&&
    !window.MyPilotStudyIsTextbook(window.MyPilotStudyTrack(r.category)));
  const {client}=window.MyPilotCloud;
  return cached('summary',()=>request(client.rpc('mypilot_study_summary'),12000));
}
function index(){
  if(!owner())return localRows();
  const {client,user}=window.MyPilotCloud;
  return cached('index',async()=>{
    const rows=[];
    for(let start=0;;start+=500){
      const page=await request(client.from('mypilot_documents').select('id,category,updated_at')
        .eq('user_id',user.id).eq('kind','study').order('id').range(start,start+499));
      rows.push(...page);
      if(page.length<500)return rows;
    }
  });
}
function documents(scope,exclude){
  const uid=owner();
  const client=window.MyPilotCloud?.client;
  return cached('documents:'+scope+':'+(exclude||''),async()=>{
    const ids=(await index()).filter(r=>matches(r,scope)&&r.id!==exclude);
    if(owner()!==uid)throw Error('Změna přihlášení');
    if(!uid)return ids.filter(r=>!window.MyPilotIsTextbookContentRecord(r));
    const rows=[];
    // Keep URLs short even when many subjects have been imported.
    for(let i=0;i<ids.length;i+=75){
      const batch=await request(client.from('mypilot_documents').select('id,title,category,files,updated_at')
        .eq('user_id',uid).eq('kind','study').in('id',ids.slice(i,i+75).map(r=>r.id)),45000);
      rows.push(...batch.filter(r=>matches(r,scope)&&!window.MyPilotIsTextbookContentRecord(r)));
    }
    return rows.sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at)));
  });
}
async function book(scope){
  const uid=owner();
  if(!uid)return (await localRows()).filter(r=>matches(r,scope));
  const {client}=window.MyPilotCloud;
  return cached('book:'+scope,async()=>{
    const ids=(await index()).filter(r=>matches(r,scope)).map(r=>r.id);
    if(owner()!==uid)throw Error('Změna přihlášení');
    if(!ids.length)return [];
    const result=await request(client.rpc('mypilot_study_book',{p_ids:ids}));
    if(!result)return [];
    const {id,updated_at,book,keys}=result;
    return [{id,updated_at,files:[book],pictureKeys:new Set(keys),uid}];
  });
}
// Batch pictures approaching the viewport. The queue lives only as long as
// the open reader. Rejected requests are removed so the same key can retry.
function pictures(record,root){
  if(!record?.pictureKeys)return null;
  const {client}=window.MyPilotCloud;
  const waiting=new Map(),pending=new Map();
  let running=false;
  async function flush(){
    while(waiting.size){
      const keys=Array.from(waiting.keys()).slice(0,16);
      const tasks=keys.map(k=>waiting.get(k));
      keys.forEach(k=>waiting.delete(k));
      try{
        if(!root.isConnected||owner()!==record.uid)throw Error('Učebnice byla zavřena.');
        const data=await request(client.rpc('mypilot_study_book',{
          p_ids:[record.id],p_keys:keys,p_revision:record.updated_at
        }));
        if(!data)throw Error('Otevři učebnici znovu.');
        tasks.forEach(({resolve,reject},i)=>{
          const src=data[keys[i]];
          if(/^data:image\/(jpeg|png|webp);base64,/.test(src||''))resolve(src);
          else reject(Error('Obrázek není dostupný.'));
        });
      }catch(error){tasks.forEach(t=>t.reject(error))}
      finally{keys.forEach(k=>pending.delete(k))}
    }
    running=false;
  }
  return {
    has:key=>record.pictureKeys.has(key),
    get(key){
      if(!pending.has(key)){
        pending.set(key,new Promise((resolve,reject)=>waiting.set(key,{resolve,reject})));
        if(!running){running=true;setTimeout(flush,16)}
      }
      return pending.get(key);
    }
  };
}
window.MyPilotStudyData={summary,index,documents,book,pictures,invalidate};
})();
