import {createClient} from 'npm:@supabase/supabase-js@2.49.10'
import webpush from 'npm:web-push@3.6.7'
import {plan,settings} from './notice-rules.mjs'
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}})
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}
const reply=(body:any,status=200)=>Response.json(body,{status,headers})
async function run(q:any){const {error,data}=await q;if(error)throw Error(error.code||'query');return data}
async function keys(){
 const read=()=>run(db.from('mp_push_keys').select('keys').eq('id',1).maybeSingle())
 let row=await read()
 if(!row){
 await run(db.from('mp_push_keys').upsert({id:1,keys:webpush.generateVAPIDKeys()},{ignoreDuplicates:true}))
 row=await read()
 }
 return row.keys
}
function request(sub:any,message:any,pair:any){
 const url=new URL(sub.endpoint)
 if(url.protocol!=='https:'||url.port||url.username||url.password||!(/^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(url.hostname)))throw Error('endpoint')
 return webpush.generateRequestDetails(sub,JSON.stringify(message),{TTL:3600,vapidDetails:{subject:'https://janthomayer.github.io/MyPilot/',...pair}})
}
async function send(d:any,message:any,pair:any){
 const req=request(d.subscription,message,pair)
 const res=await fetch(req.endpoint,{method:'POST',headers:req.headers,body:req.body,redirect:'error',signal:AbortSignal.timeout(9000)})
 await res.body?.cancel()
 if([404,410].includes(res.status))await run(db.from('mp_devices').delete().eq('id',d.id))
 return res.ok
}
async function processUser(row:any,pair:any){
 const {user_id,config,since}=row,c=settings(config)
 if(!c.enabled)return
 const data=await run(db.rpc('mp_sources',{uid:user_id}))
 const {quiet,out}=plan(c,{...data,since:Date.parse(since)})
 if(!out.length)return
 const existing=await run(db.from('mp_notices').select('id,created,seen,removed,event_key').eq('user_id',user_id).gte('created',new Date(Date.now()-172800000).toISOString()))
 const devices=c.push&&!quiet?await run(db.from('mp_devices').select('*').eq('user_id',user_id).eq('enabled',true)):[]
 for(const {push,...a} of out){
 if(!a.inbox&&(!push||!devices.length))continue
 const previous=existing.find((x:any)=>x.event_key===a.event_key)
 const fresh=previous?[previous]:await run(db.from('mp_notices').upsert({...a,user_id},{onConflict:'user_id,event_key',ignoreDuplicates:true}).select('id,created,seen,removed'))
 if(!push||!devices.length)continue
 const n=fresh[0]||await run(db.from('mp_notices').select('id,created,seen,removed').eq('user_id',user_id).eq('event_key',a.event_key).single())
 if(n.seen||n.removed)continue
 const {count,error}=await db.from('mp_notices').select('id',{head:true,count:'exact'}).eq('user_id',user_id).eq('inbox',true).eq('seen',false).eq('removed',false)
 if(error)throw error
 for(const d of devices){
 if(Date.parse(d.added)>Date.parse(n.created))continue
 const key={device:d.id,notice:n.id}
 const {error:claim}=await db.from('mp_delivery').insert({...key,attempts:1})
 if(claim){
 if(claim.code!=='23505')throw claim
 const prev=await run(db.from('mp_delivery').select('*').match(key).maybeSingle())
 if(!prev||prev.done||prev.attempts>=3||Date.now()-Date.parse(prev.claimed)<180000)continue
 const claimed=await run(db.from('mp_delivery').update({attempts:prev.attempts+1,claimed:new Date().toISOString()}).match({...key,attempts:prev.attempts,done:false}).select('notice'))
 if(!claimed.length)continue
 }
 try{
 const sent=await send(d,{id:n.id,title:c.privacy?'MyPilot':a.title.slice(0,120),body:c.privacy?'Máš nové oznámení v MyPilot.':a.body.slice(0,450),badge:c.badge?count:0,kind:a.kind},pair)
 if(sent)await run(db.from('mp_delivery').update({done:true}).match(key))
 }catch{console.warn('Push failed')}
 }
 }
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers})
 if(req.method!=='POST')return reply({},405)
 try{
 const token=req.headers.get('x-mp-job')
 if(token&&token===await run(db.rpc('mp_scheduler_token'))){
 const pair=await keys()
 if((await req.json()).dryRun===true){
 const dummy=webpush.generateVAPIDKeys()
 const probe=request({endpoint:'https://web.push.apple.com/probe',keys:{auth:dummy.privateKey.slice(0,22),p256dh:dummy.publicKey}},{body:'test'},pair)
 return reply({signed:!!probe.headers.Authorization,encrypted:probe.body.length>0})
 }
 const rows=await run(db.from('mp_notice_settings').select('*'))
 let failed=0
 for(const row of rows)try{await processUser(row,pair)}catch{failed++;console.error('Schedule failed')}
 return reply({processed:rows.length,failed},failed?500:200)
 }
 const jwt=req.headers.get('authorization')?.replace(/^Bearer /i,'')
 if(!jwt)return reply({},401)
 const {data:{user}}=await db.auth.getUser(jwt)
 if(!user)return reply({},401)
 const body=await req.json(),pair=await keys()
 if(body.action==='open'){
 const notice=await run(db.from('mp_notices').select('target,removed,title,body').eq('id',body.id).eq('user_id',user.id).maybeSingle())
 return reply(notice||{})
 }
 if(body.action==='key')return reply({publicKey:pair.publicKey})
 if(body.action==='test'){
 const d=await run(db.from('mp_devices').select('*').eq('user_id',user.id).eq('id',body.id).eq('enabled',true).single())
 return reply({sent:await send(d,{title:'MyPilot',body:'Test oznámení proběhl úspěšně.'},pair)})
 }
 return reply({},400)
 }catch(e){console.error('mp-notifications',e.name);return reply({error:'Notification service error'},500)}
})
