import {settings,types} from './notice-rules.mjs'
const el=(p,tag,t='',cls='')=>{const x=document.createElement(tag);x.textContent=t;x.className=cls;p.append(x);return x}
const box=(p,cls='nc-box')=>el(p,'div','',cls),line=p=>box(p,'nc-line'),hint=(p,t)=>el(p,'small',t)
const button=(p,t,fn)=>{const b=el(p,'button',t);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){fail(e)}finally{b.disabled=false}};return b}
const bell=document.querySelector('#mp-bell'),badge=el(bell,'b'),dialog=el(document.body,'dialog')
dialog.id='mp-center';dialog.setAttribute('aria-label','Centrum oznámení')
const head=box(dialog,'nc-top'),row=line(head),title=el(row,'h2','Centrum oznámení')
button(row,'Zavřít',()=>closeCenter())
const tabs=box(head,'nc-tabs'),status=box(head,'nc-status'),main=box(dialog,'nc-main')
status.setAttribute('role','status')
let db,uid,c,tab='Vše',dirty=false,unread=0,version=0,ready,reg
const worker=navigator.serviceWorker
if(worker)reg=worker.register('./mp-worker.js').then(()=>worker.ready).catch(()=>null)
const message=t=>status.textContent=t
const fail=e=>message(e.name==='NotAllowedError'?'Oznámení jsou zakázaná. Povol je v nastavení zařízení.':e.userMessage||'Akce se nezdařila. Zkontroluj připojení a zkus to znovu.')
function error(t){throw Object.assign(Error(),{userMessage:t})}
async function run(q){const a=uid,{data,error:e}=await q;if(a!==uid||e)throw e||Error();return data}
const own=t=>db.from(t)
const updateBadge=()=>{
 badge.textContent=unread?(unread>99?'99+':unread):''
 bell.setAttribute('aria-label','Oznámení · nepřečteno '+unread)
 ;(c?.enabled&&c.badge&&unread?navigator.setAppBadge?.(unread):navigator.clearAppBadge?.())?.catch(()=>{})
}
async function count(){
 if(!uid)return
 const owner=uid,r=await own('mp_notices').select('id',{head:true,count:'exact'}).eq('inbox',true).eq('removed',false).eq('seen',false)
 if(!r.error&&owner===uid){unread=r.count;updateBadge()}
}
async function init(){
 const cloud=window.MyPilotCloud,owner=cloud?.user?.id
 if(uid!==owner){dialog.close();dirty=false;c=null;unread=0;updateBadge();version++}
 uid=owner;db=cloud?.client
 if(!uid)return
 let r=await run(own('mp_notice_settings').select('config').maybeSingle())
 if(!r){
 const {error:e}=await own('mp_notice_settings').insert({config:{}})
 if(e&&e.code!=='23505')throw e
 r=await run(own('mp_notice_settings').select('config').single())
 }
 if(owner!==uid)return
 c=settings(r.config);await count()
}
function boot(){ready=init().then(()=>{if(uid&&location.hash.startsWith('#notice=')){
 const id=location.hash.slice(8);history.replaceState(null,'',location.pathname+location.search)
 setTimeout(()=>follow(id).catch(fail),100)
 }}).catch(()=>{c=null;message('Oznámení se nepodařilo načíst.')})}
function leave(){return !dirty||confirm('Zahodit neuložené změny oznámení?')}
function closeCenter(){if(leave()){dirty=false;dialog.close();version++}}
dialog.oncancel=e=>{e.preventDefault();closeCenter()}
const names=['Vše','Nepřečtené','Nastavení','Zařízení']
const buttons=names.map(n=>button(tabs,n,()=>show(n)))
async function show(n='Vše'){
 if(!leave())return
 dirty=false
 if(!dialog.open)dialog.showModal()
 tab=n;const v=++version
 message('');main.replaceChildren();dialog.scrollTop=0
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(names[i]===n)))
 if(!c&&uid)boot()
 await ready
 if(v!==version)return
 if(!uid){el(main,'p','Pro oznámení se přihlas v MyPilot Cloud.');return}
 if(!c){button(main,'Zkusit znovu',()=>show(n));return}
 if(n==='Nastavení'){
 const r=await run(own('mp_notice_settings').select('config').single())
 if(v!==version)return
 c=settings(r.config);preferences(settings(c));return
 }
 if(n==='Zařízení')return devices(v)
 await inbox(v)
}
bell.onclick=()=>show().catch(fail)
window.MyPilotNotices={open:()=>show('Nastavení').catch(fail)}
async function inbox(v){
 const top=line(main);el(top,'h3','Historie · 180 dní')
 button(top,'Přečíst vše',async()=>{await run(own('mp_notices').update({seen:true}).eq('seen',false).eq('removed',false));await count();await show(tab)})
 let offset=0
 async function more(){
 let q=own('mp_notices').select('*').eq('removed',false).eq('inbox',true).order('created',{ascending:false}).order('id')
 if(tab==='Nepřečtené')q=q.eq('seen',false)
 const items=await run(q.range(offset,offset+29))
 if(v!==version)return
 if(!items.length&&!offset){
 const empty=box(main,'nc-empty')
 el(empty,'b',tab==='Vše'?'Zatím tu žádná oznámení nejsou':'Všechno přečteno')
 el(empty,'p',c.enabled?'Uprav si připomínky v Nastavení. Pro doručení i při zavřené aplikaci aktivuj toto zařízení.':'Oznámení jsou vypnutá.')
 button(empty,'Nastavení oznámení',()=>show('Nastavení'));return
 }
 for(const a of items){
 const card=box(main,'nc-box'+(a.seen?'':' nc-new'))
 hint(card,(types[a.kind]?.[0]||'MyPilot')+' · '+new Date(a.created).toLocaleString('cs-CZ',{dateStyle:'short',timeStyle:'short',timeZone:c.zone}))
 el(card,'h3',a.title);el(card,'p',a.body)
 const actions=line(card)
 button(actions,'Otevřít →',()=>follow(a.id,a))
 button(actions,a.seen?'Nepřečtené':'Přečteno',()=>modify(a,{seen:!a.seen}))
 button(actions,'Smazat',async()=>{if(confirm('Odstranit toto oznámení?'))await modify(a,{removed:true,seen:true})})
 }
 offset+=items.length
 if(items.length===30){const b=button(main,'Načíst další',async()=>{b.remove();await more()})}
 }
 await more()
}
async function modify(a,patch){
 await run(own('mp_notices').update(patch).eq('id',a.id));await count();await show(tab)
}
const invoke=body=>run(db.functions.invoke('mp-notifications',{body}))
async function follow(id,a){
 if(!uid||!id)return show();if(!leave())return
 if(!a)a=await run(own('mp_notices').select('*').eq('id',id).maybeSingle())
 if(!a)a=await invoke({action:'open',id})
 if(!a?.target||a.removed)return show()
 if(!a.inbox&&a.body){if(!confirm(a.title+'\n\n'+a.body+'\n\nOtevřít v MyPilot?'))return}
 if(a.inbox)await run(own('mp_notices').update({seen:true}).eq('id',id))
 await count()
 const t=a.target
 let event
 if(t.event){
 const r=await run(own('mypilot_flight_tools').select('value').eq('tool_key','profile.event.'+t.event).maybeSingle())
 if(r?.value?.status==='planned')event=r.value
 }
 dirty=false;dialog.close();version++
 window.MyPilotNavigate(t.page,t.record?t:event)
 window.scrollTo(0,0)
}
function field(p,label,obj,key,type='checkbox',options){
 const l=el(p,'label',label),i=el(l,options?'select':'input')
 if(options)for(const [v,t] of options)i.add(new Option(t,v))
 else i.type=type
 if(type==='checkbox')i.checked=!!obj[key]
 else i.value=obj[key]
 i.oninput=()=>{dirty=true;obj[key]=type==='checkbox'?i.checked:i.value;message('Neuložené změny')}
 return i
}
function preferences(d){
 const g=box(main)
 field(g,'Povolit oznámení',d,'enabled')
 field(g,'V aplikaci',d,'inbox')
 field(g,'Push na aktivní zařízení',d,'push')
 field(g,'Číslo na ikoně aplikace',d,'badge')
 field(g,'Skrýt obsah všech push zpráv',d,'privacy')
 el(g,'p','Zařízení aktivuješ na kartě Zařízení. Vypnutím oznámení se zachová historie.')
 field(g,'Časové pásmo',d,'zone','select',[...new Set(['Europe/Prague','UTC',...(Intl.supportedValuesOf?.('timeZone')||[])])].map(z=>[z,z]))
 field(g,'Klidové hodiny pro push',d,'quiet')
 field(g,'Začátek klidu',d,'from','time')
 field(g,'Konec klidu',d,'to','time')
 hint(g,'V době klidu se push odloží. Upozornění, které mezitím ztratí platnost, se vynechá.')
 const inputs=[]
 const weekdays=['Pondělí','Úterý','Středa','Čtvrtek','Pátek','Sobota','Neděle'].map((t,i)=>[i+1,t])
 for(const [k,[label,unit]] of Object.entries(types)){
 const heading={licence:'Platnost dokladů',flight:'Lety a kalendář',activity:'Rozlétanost',study:'Studium a milníky',week:'Pravidelné souhrny'}[k]
 if(heading)el(main,'h3',heading)
 const r=d.rules[k],card=el(main,'details'),s=el(card,'summary',label),sub=hint(s,'')
 const refresh=()=>sub.textContent=!d.enabled||!r.on?'Vypnuto':([r.inbox&&d.inbox?'V aplikaci':'',r.push&&d.push?'Push':''].filter(Boolean).join(' + ')||'Bez doručení')+' · '+(unit?r.values.join(', ')+' '+unit:r.time)
 refresh();card.addEventListener('input',refresh);g.addEventListener('input',refresh)
 field(card,'Povolit kategorii',r,'on')
 field(card,'V aplikaci',r,'inbox')
 field(card,'Push',r,'push')
 if(unit){
 const tmp={list:r.values.join(', ')},i=field(card,unit[0].toUpperCase()+unit.slice(1),tmp,'list','text')
 i.style.width='155px'
 hint(card,'Odděl čárkou. '+(unit==='dní před'?'Nula znamená v den události.':'Zadej celá kladná čísla.'))
 inputs.push(()=>{const a=tmp.list.split(',').map(v=>v.trim())
 if(a.length>20||a.some(v=>!/^\d+$/.test(v)||+v>3650||(!+v&&unit!=='dní před'))){card.open=true;i.focus();error('Zkontroluj intervaly u položky '+label+'.')}
 r.values=[...new Set(a.map(Number))]})
 }
 if(!unit?.startsWith('hodin'))field(card,'Čas',r,'time','time')
 if(k==='week'||k==='month'){
 field(card,'Den doručení',r,'day','select',k==='week'?weekdays:Array.from({length:28},(_,i)=>[i+1,(i+1)+'. den']))
 hint(card,k==='week'?'Za minulý týden od pondělí do neděle.':'Za celý předchozí měsíc.')
 }
 if(k==='study'){
 const days=r.days||[1,2,3,4,5,6,7],flags={}
 for(const [v,t] of weekdays){flags[v]=days.includes(v);field(card,t,flags,v)}
 inputs.push(()=>{r.days=Object.keys(flags).filter(k=>flags[k]).map(Number);if(r.on&&!r.days.length){card.open=true;error('Vyber dny pro studium.')}})
 }
 if(k==='milestone')for(const [key,text] of [['hours','Interval v hodinách'],['landings','Počet přistání'],['airports','Počet letišť']]){
 const i=field(card,text,r,key,'number');i.min=1;i.max=100000;i.style.width='110px'
 inputs.push(()=>{if(!i.value||!i.checkValidity()){card.open=true;i.focus();error('Zkontroluj hodnotu milníku.')}})
 }
 if(k==='activity')hint(card,'Osobní připomínka podle Logbooku. Neověřuje zákonné podmínky letu.')
 }
 const footer=box(main,'nc-footer')
 const save=button(footer,'Uložit nastavení',async()=>{
 inputs.forEach(f=>f())
 if([...main.querySelectorAll('input[type=time]')].some(i=>!i.value)||d.quiet&&d.from===d.to)error('Zkontroluj časy a délku klidu.')
 await run(own('mp_notice_settings').update({config:d}).eq('user_id',uid).select('config').single())
 dirty=false;c=settings(d);updateBadge();await show('Nastavení');message('Nastavení uloženo.')
 })
 save.className='nc-save'
}
async function devices(v){
 const registration=await reg,sub=await registration?.pushManager?.getSubscription()
 const list=await run(own('mp_devices').select('name,id,enabled,endpoint').order('added'))
 if(v!==version)return
 const here=list.find(d=>d.endpoint===sub?.endpoint)
 const top=box(main)
 el(top,'h3','Toto zařízení')
 if(!c.enabled||!c.push)el(top,'p','Push zprávy jsou v Nastavení vypnuté. Test můžeš odeslat samostatně.')
 if(!registration?.pushManager||!window.Notification)el(top,'p','Na iPhonu otevři MyPilot z plochy. V Safari zvol Sdílet → Přidat na plochu. Je potřeba iOS 16.4 nebo novější a podpora Web Push.')
 else if(Notification.permission==='denied')el(top,'p','Povol oznámení pro MyPilot v nastavení zařízení.')
 else if(here&&Notification.permission==='granted'){
 el(top,'p',here.name+(here.enabled?' · Aktivní':' · Pozastaveno'))
 if(here.enabled)button(top,'Odeslat test',async()=>{
 const r=await invoke({action:'test',id:here.id})
 message(r.sent?'Test přijat k doručení. Zkontroluj oznámení.':'Test se nepodařil. Zkus zařízení aktivovat znovu.')
 })
 }else{
 const name=el(top,'input');name.value=navigator.userAgent.match(/iPhone|iPad|Android|Macintosh|Windows/)?.[0]||'Moje zařízení';name.maxLength=60;name.setAttribute('aria-label','Název zařízení')
 button(top,'Aktivovat oznámení',async()=>{
 const result=await Notification.requestPermission()
 if(result!=='granted')error('Oznámení nebyla povolena.')
 const {publicKey}=await invoke({action:'key'})
 const key=Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/')),ch=>ch.charCodeAt(0))
 const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 const data={name:name.value.trim()||'MyPilot',subscription:subscription.toJSON()}
 try{await run(here?own('mp_devices').update({...data,enabled:true}).eq('id',here.id):own('mp_devices').insert(data))}
 catch(e){if(!here)await subscription.unsubscribe();throw e}
 await show('Zařízení');message('Zařízení aktivováno. Můžeš odeslat test.')
 })
 }
 el(main,'h3','Moje zařízení · '+list.length)
 for(const d of list){
 const b=box(main),r=line(b)
 el(r,'b',d.name);hint(r,(d===here?'Toto zařízení · ':'')+(d.enabled?'Aktivní':'Pozastaveno'))
 const actions=line(b)
 button(actions,d.enabled?'Pozastavit':'Zapnout',async()=>{await run(own('mp_devices').update({enabled:!d.enabled}).eq('id',d.id));await show('Zařízení')})
 button(actions,'Přejmenovat',async()=>{const name=prompt('Název zařízení',d.name)?.trim().slice(0,60);if(name){await run(own('mp_devices').update({name}).eq('id',d.id));await show('Zařízení')}})
 button(actions,'Odebrat',async()=>{if(confirm('Odebrat zařízení '+d.name+'?')){await run(own('mp_devices').delete().eq('id',d.id));if(d===here)await sub.unsubscribe();await show('Zařízení')}})
 }
}
window.MyPilotNotices.disconnect=async()=>{
 const sub=await (await reg)?.pushManager?.getSubscription()
 if(sub&&uid){await run(own('mp_devices').delete().eq('endpoint',sub.endpoint));await sub.unsubscribe()}
}
worker?.addEventListener('message',e=>{if(typeof e.data?.notice==='string')follow(e.data.notice).catch(fail)})
window.addEventListener('mypilot-cloud-ready',boot)
window.addEventListener('focus',()=>count().catch(()=>{}))
setInterval(()=>{if(!document.hidden)count().catch(()=>{})},60000)
boot()
