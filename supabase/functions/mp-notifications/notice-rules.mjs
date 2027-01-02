export const types={
 licence:['Průkazy a dokumenty','dní před',[30,14,7]],
 medical:['Medical','dní před',[30,14,7]],
 insurance:['Pojištění','dní před',[30,14,7]],
 qualification:['Kvalifikace a osvědčení','dní před',[30,14,7]],
 flight:['Plánované lety','hodin před',[24,3,1]],
 brief:['Předletová příprava','hodin před',[3]],
 log:['Zápis do Logbooku','hodin po konci',[2]],
 exam:['Teoretické a praktické zkoušky','dní před',[30,14,7,3,1]],
 calendar:['Výcvik a další události','dní před',[7,1]],
 activity:['Od posledního letu','dní od letu',[30,60,90]],
 pic:['Od posledního letu PIC','dní od letu',[30,60,90]],
 aircraft:['Rozlétanost podle typu','dní od letu',[30,60,90]],
 study:['Procvičování PPL'],milestone:['Letecké milníky'],
 week:['Týdenní souhrn'],month:['Měsíční souhrn']
}
export function settings(c={}){
 const x={enabled:true,push:true,inbox:true,badge:true,privacy:true,quiet:true,from:'22:00',to:'07:00',zone:'Europe/Prague',...c,rules:{}}
 for(const [k,[,unit,values]] of Object.entries(types)){
 const r=x.rules[k]={hours:50,landings:100,airports:25,on:!['study','milestone','pic','aircraft'].includes(k),push:true,inbox:true,time:k==='study'?'18:00':'08:00',day:1,values,...c.rules?.[k]}
 if(unit)r.values=(Array.isArray(r.values)?r.values:values).filter(v=>Number.isInteger(v)&&v>=0&&v<=3650).slice(0,20)
 }
 return x
}
const D=86400000,iso=t=>new Date(t).toISOString().slice(0,10),add=(d,n)=>iso(Date.parse(d)+n*D)
const date=d=>d.split('-').reverse().join('. '),h=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const sum=(a,k)=>a.reduce((s,f)=>s+(Number(f[k])||0),0)
const lands=a=>a.reduce((s,f)=>s+(f.landings!=null&&f.landings!==''?Number(f.landings)||0:sum([f],'dayLand')+sum([f],'nightLand')),0)
const airports=a=>new Set(a.flatMap(f=>[f.dep,f.arr]).filter(Boolean))
export function plan(c,data,now=Date.now()){
 const {docs=[],quals=[],events=[],flights=[],tests=[],since=now}=data
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:c.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const wall=t=>fmt.format(new Date(t)),today=wall(now).slice(0,10),clock=wall(now).slice(11),out=[]
 const quiet=c.quiet&&(c.from<c.to?clock>=c.from&&clock<c.to:clock>=c.from||clock<c.to)
 const emit=(k,key,title,body,page,extra={})=>{
 const r=c.rules[k],inbox=c.inbox&&r.inbox,push=c.push&&r.push
 if(c.enabled&&r.on&&(inbox||push))out.push({kind:k,event_key:JSON.stringify([k,key]),title,body,inbox,push,target:{page,...extra}})
 }
 for(const [k,r] of Object.entries(c.rules)){
 if(!r.on)continue
 if(['flight','brief','log'].includes(k)){
 for(const e of events.filter(e=>e.kind==='flight'&&e.status==='planned')){
 const end=k==='log',t=Date.parse(end?e.end:e.start)
 if(!Number.isFinite(t)||(!end&&now>=t))continue
 if(flights.some(f=>f.profileEventId===e.id||(e.flightKey&&JSON.stringify([f.category,f.date,f.registration,f.off,f.on])===e.flightKey)))continue
 const n=r.values.filter(n=>now>=t+(end?1:-1)*n*3600000&&now-t-(end?1:-1)*n*3600000<D).sort((a,b)=>end?b-a:a-b)[0]
 if(n==null)continue
 emit(k,[e.id,t,n],end?'Je let zapsaný?':k==='brief'?'Připrav si briefing':'Plánovaný let',[e.title,e.registration,wall(e.start),e.dep].filter(Boolean).join(' · '),end?'Logbook':k==='brief'?'Preflight Briefing':'My Profile',{event:e.id})
 }
 continue
 }
 const day=clock>=r.time?today:add(today,-1)
 if(day<wall(since).slice(0,10))continue
 const weekday=new Date(day).getUTCDay()||7
 if(['licence','insurance','medical','qualification'].includes(k)){
 for(const d of k==='qualification'?quals:docs){
 const label=d.category+' '+d.title
 if(k!=='qualification'&&(d.unlimited||k!==(/pojišt|insurance/i.test(label)?'insurance':/zdravot|medical/i.test(label)?'medical':'licence')))continue
 const exp=k==='qualification'?d.expires_on:d.expiry
 const n=(Date.parse(exp)-Date.parse(day))/D,remaining=(Date.parse(exp)-Date.parse(today))/D
 if(r.values.includes(n)&&exp>=today)emit(k,[d.id,exp,n],d.title,remaining?'Platnost končí '+date(exp)+' (za '+remaining+' '+(remaining===1?'den':remaining<5?'dny':'dní')+').':'Dnes končí platnost.','Pilot Records',{tab:k==='qualification'?'qualifications':'licences',record:d.id})
 }}
 if(k==='exam'||k==='calendar')for(const e of events){
 if(e.status!=='planned'||e.kind==='flight'||(k==='exam')!==['theory','practical'].includes(e.kind)||Date.parse(e.end)<=now)continue
 const start=wall(e.start),n=(Date.parse(start.slice(0,10))-Date.parse(day))/D
 if(r.values.includes(n))emit(k,[e.id,start,n],e.title,date(start.slice(0,10))+(e.allDay?'':' · '+start.slice(11))+' '+(e.location||''),'My Profile',{event:e.id})
 }
 const rows=flights.filter(f=>f.date&&f.date<=day).sort((a,b)=>a.date.localeCompare(b.date))
 if(['activity','aircraft','pic'].includes(k)){
 const last=new Map()
 for(const f of rows)if(k!=='pic'||+f.pic>0)last.set(k==='aircraft'?f.type:types[k][0],f.date)
 for(const [label,d] of last){const n=(Date.parse(day)-Date.parse(d))/D
 if(label&&r.values.includes(n))emit(k,[label,d,n],label,'Poslední let '+date(d)+' · uplynulo '+n+' dní.','Logbook')}
 }
 const performance=(start,end)=>{
 const scores=new Map()
 for(const t of tests)if(t.finished&&t.ended&&wall(t.ended).slice(0,10)>=start&&wall(t.ended).slice(0,10)<end){
 const a=scores.get(t.category)||[0,0]
 for(const ans of Object.values(t.answers||{}))if(typeof ans?.ok==='boolean'){a[0]+=+ans.ok;a[1]++}
 if(a[1])scores.set(t.category,a)
 }
 const list=[...scores].sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1])
 if(!list.length)return ''
 const pct=([a,b])=>Math.round(100*a/b)+' %'
 return 'PPL '+pct([sum([...scores.values()],0),sum([...scores.values()],1)])+' · zopakuj si '+list[0][0]+' ('+pct(list[0][1])+')'
 }
 if(k==='study'&&r.days?.includes(weekday)!==false)emit(k,day,'Čas na procvičování',performance(add(day,-30),add(day,1))||'Vyber si předmět a zkus krátký test.','Study')
 if(k==='milestone'){
 const before=rows.filter(f=>f.date<day)
 for(const [label,step,measure] of [['hodin',+r.hours,a=>sum(a,'total')/60],['přistání',+r.landings,lands],['letišť',+r.airports,a=>airports(a).size]]){
 const n=Math.floor(measure(rows)/step)*step
 if(n>measure(before))emit(k,[label,n],'Nový milník',n+' '+label+' v Logbooku.','Logbook')
 }}
 if((k==='week'&&weekday===+r.day)||(k==='month'&&+day.slice(-2)===+r.day)){
 const end=k==='week'?add(day,1-weekday):day.slice(0,8)+'01',start=k==='week'?add(end,-7):add(end,-1).slice(0,8)+'01'
 const a=rows.filter(f=>f.date>=start&&f.date<end),old=airports(rows.filter(f=>f.date<start))
 emit(k,start,types[k][0],date(start)+' – '+date(add(end,-1))+'\n'+a.length+' letů · '+h(sum(a,'total'))+' h · '+lands(a)+' přistání\nPIC '+h(sum(a,'pic'))+' · DUAL '+h(sum(a,'dual'))+' · nová letiště '+[...airports(a)].filter(x=>!old.has(x)).length+'\n'+performance(start,end),'Logbook')
 }
 }
 return {quiet,out}
}
