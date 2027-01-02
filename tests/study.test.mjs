import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';

const tick=()=>delay(0);
const run=(name,ctx)=>vm.runInContext(readFileSync(new URL('../'+name,import.meta.url),'utf8'),ctx,{filename:name});
const index=[
  {id:'p',category:'Učebnice PPL(A) / Základy letu / Učebnice'},
  {id:'u',category:'Učebnice ULL / Spojovací předpisy / Učebnice'},
  {id:'s',category:'Učebnice ULL / Spojovací předpisy / Podklady'},
  {id:'a',category:'ULL(A) / A'},
  {id:'b',category:'PPL(A) / GA / B'},
  {id:'c',category:'Letecká komunikace / C'}
];
const summary=[{category:index[3].category,card_count:8,key_count:2},{category:index[5].category,card_count:7,key_count:6}];
const lesson={subject:'ULL_COM',track:'ULL',type:'textbook_content',format:'illustrated-v1',intro:'Intro',
  sections:[{title:'Radio',items:[{kind:'image',key:'diagram',s:'Diagram'}],
    questions:[{n:1,code:'K1',scan:'scan',q:'Question',a:'Answer'}]}]};
function app(answer){
  const calls=[],counts=[],observers=[],events={};
  class Element{
    constructor(tag){this.tagName=tag;this.children=[];this.style={setProperty(){}};this.className='';this.classList={add:()=>{},remove:()=>{},toggle:()=>{}}}
    set textContent(value){this._text=value;this.replaceChildren()}
    get textContent(){return (this._text||'')+this.children.map(c=>c.textContent??c).join('')}
    get isConnected(){return this===shell||this===head||!!this.parent?.isConnected}
    append(...children){for(const c of children){if(typeof c==='object')c.parent=this;this.children.push(c)}}
    replaceChildren(...children){for(const c of this.children)if(typeof c==='object')c.parent=null;this.children=[];this.append(...children)}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null}
    setAttribute(k,v){this[k]=v}
    removeAttribute(k){delete this[k]}
    getBoundingClientRect(){return {height:0,top:200}}
    showModal(){this.open=true}
    focus(){}
    walk(){return [this,...this.children.flatMap(c=>c.walk?.()||[])]}
  }
  const shell=new Element('main'),root=new Element('section'),nav=new Element('nav'),head=new Element('head'),log=new Element('div');
  shell.append(root,nav,log);
  const elements={'#module':root,'#sections':nav,'#logbook':log,main:shell};
  const document={head,querySelector:k=>elements[k],getElementById:k=>elements['#'+k],createElement:t=>new Element(t),documentElement:{scrollHeight:900}};
  const query=(name,args)=>({
    name,args,filters:{},select(columns){this.columns=columns;return this},
    eq(k,v){this.filters[k]=v;return this},in(k,v){return this.eq(k,Array.from(v))},order(){return this},range(){return this},
    then(resolve,reject){
      counts.push(this);
      if(name!=='mypilot_ppl_materials')return reject(new Error('Unexpected metadata read'));
      const data=this.filters.user_id==='guest-test'?[{question_count:110},{question_count:11},{question_count:1},{question_count:1}]:[];
      return Promise.resolve({data}).then(resolve,reject);
    },
    async abortSignal(signal){
      calls.push(this);
      if(answer){const reply=await answer(this,signal);if(reply)return reply}
      if(name==='mypilot_study_summary')return {data:summary};
      if(name==='mypilot_study_book'){
        if(args.p_keys)return {data:Object.fromEntries(args.p_keys.map(k=>[k,'data:image/jpeg;base64,QQ==']))};
        return {data:{book:lesson,id:'u',updated_at:'v1',keys:['diagram','scan']}};
      }
      if(!this.filters.id)return {data:index};
      return {data:index.filter(x=>this.filters.id.includes(x.id)).map(x=>({...x,title:'Chosen '+x.id,
        files:[{type:'study_cards',cards:[{question:'Q',answer:'A',options:['A'],correct_index:0}]}]}))};
    }
  });
  const win={
    document,location:{hash:'#study'},scrollTo(){},matchMedia:()=>({matches:false}),
    MyPilotCloud:{client:{from:query,rpc:query},user:{id:'guest-test'}},
    addEventListener:(k,fn)=>(events[k]??=[]).push(fn),removeEventListener(){},
    setTimeout:(fn,ms)=>setTimeout(fn,ms).unref(),clearTimeout,AbortController,
    innerWidth:1024,innerHeight:650,scrollY:0,
    MutationObserver:class {observe(){} disconnect(){}},
    IntersectionObserver:class {constructor(cb){this.cb=cb;observers.push(this)}observe(el){this.target=el}unobserve(){}disconnect(){}}
  };
  win.window=win;
  const ctx=vm.createContext(win);
  head.append=function(node){
    Element.prototype.append.call(this,node);
    if(node.src?.startsWith('study/reader.js')){run('study/reader.js',ctx);node.onload()}
  };
  for(const name of ['study/data.js','vault.js','cloud-vault.js','radio-card.js','study/communication.js','modules.js'])run(name,ctx);
  const button=label=>root.walk().find(e=>e.tagName==='button'&&e.textContent.includes(label));
  return {win,root,calls,counts,button,click:label=>{const b=button(label);assert.ok(b,label);return b.onclick()},
    emit:k=>events[k].forEach(fn=>fn()),observers,home:()=>win.MyPilotNavigate('Study')};
}

test('all routes are clickable before statistics arrive and a late response cannot replace a subject',async()=>{
  let finish;
  const {root,click,calls,button,win,home}=app(q=>q.name==='mypilot_study_summary'?new Promise(r=>finish=r):null);
  for(const label of ['Učebnice PPL(A)','Učebnice ULL','Učebnice letecké komunikace','Testy PPL(A)','Základy létání','ULL(A) · Q&A'])assert.ok(button(label),label);
  await tick();
  assert.deepEqual(calls.map(q=>q.name),['mypilot_study_summary']);
  click('Učebnice PPL(A)');
  assert.ok(button('Základy letu'));
  assert.equal(win.MyPilotIllustratedReader,undefined);
  await tick();
  assert.equal(calls[1].columns,'id,category,updated_at');
  finish({data:summary});await tick();
  assert.ok(button('Základy letu'));assert.doesNotMatch(root.textContent,/Přehled procvičování/);
  home();await tick();
  assert.match(root.textContent,/Studijní položky15/);
  assert.equal(calls.length,2);
});
test('failed statistics leave menu usable, retry refreshes the counts without replacing buttons',async()=>{
  let attempt=0;
  const {root,button,click}=app(q=>q.name==='mypilot_study_summary'&&!attempt++?{error:{message:'timeout'}}:null);
  const original=button('Testy PPL(A)');await tick();
  assert.match(root.textContent,/Nepodařilo/);click('Zkusit znovu');await tick();
  assert.equal(button('Testy PPL(A)'),original);
  assert.match(root.textContent,/Položky s klíčem8/);
  assert.doesNotMatch(root.textContent,/Nepodařilo/);
});
test('practice and charts share one scoped fetch, and cache is isolated between accounts',async()=>{
  const {click,win,home,calls,root,emit}=app();
  click('ULL(A) · Q&A');await tick();
  const reads=()=>calls.filter(q=>q.filters.id);
  assert.deepEqual(reads().map(q=>q.filters.id),[['a']]);
  assert.match(root.textContent,/Chosen a/);assert.match(root.textContent,/Položky s klíčem1/);
  home();click('ULL(A) · Q&A');await tick();assert.equal(reads().length,1);
  win.MyPilotCloud.user={id:'account-two'};emit('mypilot-cloud-ready');await tick();
  assert.equal(reads().length,2);assert.equal(reads()[1].filters.user_id,'account-two');
  home();click('Letecká komunikace · Q&A');await tick();
  assert.deepEqual(reads()[2].filters.id,['c']);
});
test('reader defers illustrations and scans, preserves zoom, and excludes the book from source files',async()=>{
  const {click,root,calls,observers,button}=app();
  click('Učebnice ULL');click('Spojovací předpisy');await tick();
  const books=()=>calls.filter(q=>q.name==='mypilot_study_book');
  assert.equal(books().length,1);assert.deepEqual(Array.from(books()[0].args.p_ids),['u','s']);
  assert.ok(button('Původní zadání K1'));assert.match(root.textContent,/Intro/);
  const obs=observers[0];obs.cb([{target:obs.target,isIntersecting:true}]);await delay(35);
  assert.deepEqual(Array.from(books()[1].args.p_keys),['diagram']);assert.equal(books()[1].args.p_revision,'v1');
  click('← Učebnice ULL');
  assert.ok(button('Spojovací předpisy'));
  click('Spojovací předpisy');await tick();
  assert.equal(books().length,2);
  const scan=click('Původní zadání K1');await delay(35);await scan;
  assert.deepEqual(Array.from(books()[2].args.p_keys),['scan']);
  assert.ok(root.walk().some(e=>e.tagName==='dialog'&&e.open));
  const sources=root.walk().find(e=>e.tagName==='details'&&e.textContent.startsWith('Podklady učebnice'));
  sources.open=true;sources.ontoggle();await tick();
  assert.deepEqual(calls.find(q=>q.filters.id).filters.id,['s']);
});
test('failed pictures can retry and still open in the zoom view',async()=>{
  let fails=true;
  const {click,root,observers,calls}=app(q=>q.args?.p_keys&&fails?{error:{message:'offline'}}:null);
  click('Učebnice ULL');click('Spojovací předpisy');await tick();
  const obs=observers[0];obs.cb([{target:obs.target,isIntersecting:true}]);await delay(35);
  fails=false;click('Načíst obrázek znovu');await delay(35);
  const zoom=root.walk().find(e=>e['aria-label']==='Zvětšit obrázek. Diagram');
  assert.ok(zoom);zoom.onclick();assert.ok(root.walk().some(e=>e.tagName==='dialog'&&e.open));
  assert.equal(calls.filter(q=>q.args?.p_keys).length,2);
});
test('the request deadline releases a hung summary and allows another attempt',async()=>{
  let tries=0;
  const {win,button,click,root}=app((q,signal)=>{
    if(q.name==='mypilot_study_summary'&&!tries++){
      return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted'))));
    }
  });
  const timer=win.setTimeout;
  win.setTimeout=(fn,ms)=>timer(fn,ms===12000?1:ms);
  await delay(15);
  assert.ok(button('Testy PPL(A)'));
  click('Zkusit znovu');await tick();
  assert.match(root.textContent,/Studijní položky15/);
});
test('parallel reads coalesce and pictures are batched by revision in groups of at most 16',async()=>{
  const {win,root,calls}=app();
  const data=win.MyPilotStudyData;
  await Promise.all([data.documents('ULL'),data.documents('ULL')]);
  assert.equal(calls.filter(q=>q.filters.id).length,1);
  const pictures=data.pictures({pictureKeys:new Set(),id:'u',updated_at:'v1',uid:'guest-test'},root);
  const tasks=Array.from({length:18},(_,i)=>pictures.get(String(i)));
  assert.equal(tasks[0],pictures.get('0'));
  await delay(35);await Promise.all(tasks);
  assert.deepEqual(calls.filter(q=>q.args?.p_keys).map(q=>q.args.p_keys.length),[16,2]);
});
test('a direct communication lesson link does not request textbook data',async()=>{
  const {win,root,calls}=app();
  win.MyPilotNavigate('Study','study-komunikace-cs');
  await tick();
  assert.match(root.textContent,/Řízená letiště/);
  assert.equal(calls.filter(q=>q.name!=='mypilot_study_summary').length,0);
});
test('meteorology has its own entry without starting a book or practice read',async()=>{
  const {win,button,click,calls}=app();
  assert.ok(button('Základy létání'));
  click('Základy meteorologie');
  assert.equal(win.location.href,'study/meteo/');
  await tick();
  assert.equal(calls.filter(q=>q.name!=='mypilot_study_summary').length,0);
});
test('general navigation starts without opening the private library or practice bank',async()=>{
  const {win,button,click,calls}=app();
  for(const name of ['Základy létání','Základy meteorologie','Učebnice PPL(A)','Učebnice ULL'])assert.ok(button(name));
  click('Základy letecké navigace');
  assert.equal(win.location.href,'study/navigation/');
  await tick();
  assert.equal(calls.filter(q=>q.name!=='mypilot_study_summary').length,0);
});

test('Study adds only the active user’s private exam count without reading questions or maps',async()=>{
  const {win,button,counts,emit}=app();
  await tick();
  assert.equal(counts.length,1);
  assert.equal(counts[0].name,'mypilot_ppl_materials');
  assert.equal(counts[0].columns,'question_count');
  assert.deepEqual(counts[0].filters,{user_id:'guest-test',material_key:['law-supplement','com-ucl-2020','pof-ucl-2021','opr-ucl-2020']});
  assert.match(button('Testy PPL(A)').textContent,/1007 otázek/);
  win.MyPilotCloud.user={id:'account-two'};
  emit('mypilot-cloud-ready');await tick();
  assert.match(button('Testy PPL(A)').textContent,/884 otázek/);
});

test('PFP uses the exam title and still finds books under their original category',()=>{
  const {win,click,button}=app();
  click('Učebnice PPL(A)');
  assert.ok(button('Provedení a plánování letu'));
  const subject='TEXTBOOK_PPL:PFP';
  assert.equal(win.MyPilotStudyPrefix(subject),'Učebnice PPL(A) / Provedení a plánování letu / ');
  for(const name of ['Provedení a plánování letu','Letová výkonnost a plánování letů']){
    assert.ok(win.MyPilotStudyMatchesScope('Učebnice PPL(A) / '+name+' / Učebnice',subject));
  }
});
