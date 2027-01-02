/* MyPilot Cloud – private per-user flight and track synchronization.
   Publishable key is intentionally public. NEVER use service_role here. */
(async()=>{
const area=document.createElement('article');
area.id='mypilot-cloud-panel';
area.innerHTML='<h3>MyPilot Cloud</h3><p id="cloud-status">Připojuji službu…</p><div id="cloud-actions"></div>';
document.querySelector('#module').after(area);
const status=area.querySelector('#cloud-status'),actions=area.querySelector('#cloud-actions');
const add=(tag,txt,parent=actions)=>{const a=document.createElement(tag);a.textContent=txt;parent.append(a);return a};
const url='https://ftcyirljbvioylrtmcrc.supabase.co';
const publishable='sb_publishable_O9vZmusMkpqzkc4LSMSCug_CR8wv8nt';
let db, user=null, version=null, enabled=false, syncing=false, pending=false, timer;
const syncKey='mypilot.cloud.syncMarker';
function fingerprint(x){const str=JSON.stringify(x);let hash=2166136261;for(let i=0;i<str.length;i++)hash=Math.imul(hash^str.charCodeAt(i),16777619);return (hash>>>0).toString(16)+':'+str.length}
function remember(){if(user&&version!==null)localStorage.setItem(syncKey,JSON.stringify({user:user.id,version,hash:fingerprint(snapshot())}))}
function marker(){try{const m=JSON.parse(localStorage.getItem(syncKey)||'null');return m?.user===user?.id?m:null}catch{return null}}
function snapshot(){return {flights:JSON.parse(localStorage.getItem('mypilot.flights.v1')||'[]'),...JSON.parse(localStorage.getItem('mypilot.sharedTracks.v1')||'{"tracks":{},"links":{}}')}}
function applySnapshot(x){if(!Array.isArray(x?.flights)||!x?.tracks||!x?.links)throw Error('Cloud data invalid');
const oldFlights=localStorage.getItem('mypilot.flights.v1'),oldTracks=localStorage.getItem('mypilot.sharedTracks.v1');
try{localStorage.setItem('mypilot.flights.v1',JSON.stringify(x.flights));localStorage.setItem('mypilot.sharedTracks.v1',JSON.stringify({tracks:x.tracks,links:x.links}));flights=x.flights;window.MyPilotTracks?.setSnapshot({tracks:x.tracks,links:x.links});render();window.dispatchEvent(new Event('mypilot:flights-changed'));}catch(e){if(oldFlights!==null)localStorage.setItem('mypilot.flights.v1',oldFlights);if(oldTracks!==null)localStorage.setItem('mypilot.sharedTracks.v1',oldTracks);throw e}}
const fill=async()=>{if(!user)return;let {data,error}=await db.from('mypilot_state').select('payload,version,updated_at').eq('user_id',user.id).maybeSingle();if(error)throw error;return data};
async function push(){if(!enabled||!user||syncing){pending=true;return}syncing=true;try{const {data,error}=await db.rpc('mypilot_save',{expected_version:version,new_payload:snapshot()});if(error)throw error;version=Number(data);remember();status.textContent='✓ Cloud synchronizován ('+new Date().toLocaleTimeString('cs-CZ')+')';}catch(e){enabled=false;status.textContent='Synchronizace zastavena: '+e.message+' — lokální data zůstala zachována.';await controls()}finally{syncing=false;if(pending&&enabled){pending=false;queue()}}}
function queue(){if(!enabled)return;clearTimeout(timer);timer=setTimeout(()=>{timer=null;push()},1000)}
const originalSet=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){const r=originalSet.call(this,k,v);if(this===localStorage&&['mypilot.flights.v1','mypilot.sharedTracks.v1'].includes(k))queue();return r};
window.addEventListener('storage',e=>{if(['mypilot.flights.v1','mypilot.sharedTracks.v1'].includes(e.key))queue()});
async function controls(){actions.replaceChildren();if(!user){status.textContent='Přihlas se e-mailem a heslem.';const form=add('form',''),label=add('label','E-mail',form),input=add('input','',label);input.type='email';input.autocomplete='username';input.required=true;const pl=add('label','Heslo',form),pw=add('input','',pl);pw.type='password';pw.autocomplete='current-password';pw.required=true;const button=add('button','Přihlásit se',form);button.type='submit';form.onsubmit=async ev=>{ev.preventDefault();button.disabled=true;try{const {error}=await db.auth.signInWithPassword({email:input.value.trim(),password:pw.value});if(error)status.textContent='Přihlášení se nezdařilo. Zkontroluj údaje nebo nastav heslo.'}catch(e){status.textContent='Připojení se nezdařilo.'}finally{button.disabled=false}};const reset=add('button','Nastavit / obnovit heslo');reset.type='button';reset.onclick=async()=>{if(!input.checkValidity()){input.reportValidity();return}reset.disabled=true;try{const {error}=await db.auth.resetPasswordForEmail(input.value.trim(),{redirectTo:location.origin+location.pathname});status.textContent=error?'Chyba: '+error.message:'Pokud účet existuje, zkontroluj e-mail.'}finally{reset.disabled=false}};return}
const signout=add('button','Odhlásit se');signout.onclick=async()=>{try{await window.MyPilotNotices?.disconnect()}catch{alert('Odpojení oznámení se nezdařilo. Zkontroluj zařízení v Centru oznámení.')}await db.auth.signOut()};
const change=add('button','Nastavit / změnit heslo');change.onclick=()=>passwordForm();
const record=await fill();if(!record){status.textContent='Přihlášen: '+user.email+'. Cloud zatím neobsahuje lety.';const upload=add('button','Nahrát lokální Logbook a GPS trasy do cloudu');upload.onclick=async()=>{if(!confirm('Vytvořit cloudovou kopii aktuálních lokálních letů?'))return;version=0;enabled=true;await push();if(enabled)controls()};return}
version=Number(record.version);
const current=snapshot(),remote=record.payload;
if(JSON.stringify(current)===JSON.stringify(remote)){enabled=true;remember();status.textContent='✓ Synchronizace aktivní · '+user.email;return}
const last=marker();if(last&&last.hash===fingerprint(current)&&last.version<=version){applySnapshot(remote);enabled=true;remember();status.textContent='✓ Novější cloudová data automaticky stažena · '+user.email;return}
enabled=false;status.textContent='Cloud obsahuje data ('+(remote.flights?.length||0)+' letů), toto zařízení má '+current.flights.length+'. Vyber směr přenosu. Automaticky nic nepřepíšu.';
const pull=add('button','Stáhnout cloud do tohoto zařízení');pull.onclick=()=>{if(!confirm('Nahradit lokální lety cloudovými? Nejprve exportuj lokální zálohu.'))return;applySnapshot(remote);enabled=true;remember();status.textContent='✓ Cloud načten. Automatická synchronizace zapnutá.';actions.replaceChildren(signout,change)};
const force=add('button','Nahradit cloud lokálními daty');force.onclick=async()=>{if(!confirm('Opravdu nahradit cloudová data současným Logbookem v tomto zařízení?'))return;enabled=true;await push();if(enabled)controls()};
}
function passwordForm(){actions.replaceChildren();status.textContent='Nastav nové heslo ke stávajícímu účtu.';const form=add('form',''),label=add('label','Nové heslo',form),pw=add('input','',label);pw.type='password';pw.autocomplete='new-password';pw.minLength=12;pw.required=true;const label2=add('label','Zopakuj heslo',form),pw2=add('input','',label2);pw2.type='password';pw2.autocomplete='new-password';pw2.required=true;const save=add('button','Uložit heslo',form);form.onsubmit=async e=>{e.preventDefault();if(pw.value!==pw2.value){status.textContent='Hesla se neshodují.';return}save.disabled=true;try{const {error}=await db.auth.updateUser({password:pw.value});if(error){status.textContent='Chyba: '+error.message;return}await controls();status.textContent='Heslo uloženo. '+status.textContent}finally{save.disabled=false}}}
try{
const mod=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.10/+esm');
db=mod.createClient(url,publishable,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.MyPilotCloud={client:db,get user(){return user}};
window.dispatchEvent(new Event('mypilot-cloud-ready'));
db.auth.onAuthStateChange((_event,session)=>{const next=session?.user||null;if(_event==='PASSWORD_RECOVERY'){user=next;enabled=false;version=null;window.dispatchEvent(new Event('mypilot-cloud-ready'));setTimeout(passwordForm,0);return}if(next?.id!==user?.id){user=next;enabled=false;version=null;window.dispatchEvent(new Event('mypilot-cloud-ready'));setTimeout(()=>controls().catch(e=>status.textContent='Chyba: '+e.message),0)}});
setInterval(async()=>{if(!user||!enabled||syncing||pending||timer)return;try{
const last=marker();if(!last||last.hash!==fingerprint(snapshot())){queue();return}
const row=await fill();if(row&&Number(row.version)>version){enabled=false;applySnapshot(row.payload);version=Number(row.version);remember();enabled=true;status.textContent='✓ Novější data synchronizována z cloudu ('+new Date().toLocaleTimeString('cs-CZ')+')'}
}catch(e){enabled=false;status.textContent='Synchronizace pozastavena: '+e.message;controls().catch(()=>{})}},30000);
const {data}=await db.auth.getUser();if(data.user){user=data.user;await controls()}else await controls();
}catch(e){status.textContent='Připojení ke cloudu není dostupné: '+e.message}
})();