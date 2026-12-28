import {readFile} from 'node:fs/promises';
const test=async function test(source,radio){
  class E{constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this._text='';this._value='';this.style={};this.className='';this.parent=null;this.listeners={};this._selectedIndex=0;this.classList={add:()=>{},remove:()=>{}}}set value(v){this._value=String(v);if(this.tagName==='SELECT'){let i=this.children.findIndex(x=>x.value===this._value);if(i>=0)this._selectedIndex=i}}get value(){if(this.tagName==='OPTION')return this._value||this._text;if(this.tagName==='SELECT')return this.children[this._selectedIndex]?.value||'';return this._value}set selectedIndex(n){this._selectedIndex=n}get selectedIndex(){return this._selectedIndex}set textContent(v){this._text=String(v);this.children=[]}get textContent(){return this._text+this.children.map(x=>x.textContent).join('')}get isConnected(){return this===root||this===head||!!this.parent?.isConnected}append(...es){for(let e of es){if(e.parent)e.remove();this.children.push(e);e.parent=this}}replaceChildren(...es){this.children.forEach(e=>e.parent=null);this.children=[];this._text='';this._selectedIndex=0;this.append(...es)}remove(){if(this.parent){this.parent.children=this.parent.children.filter(e=>e!==this);this.parent=null}}addEventListener(n,f){this.listeners[n]=f}get options(){return this.children}getContext(){return new Proxy({},{get:()=>()=>{},set:()=>true})}}
  let root=new E('root'),head=new E('head'),storage=new Map(),localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),key:i=>[...storage.keys()][i],get length(){return storage.size}},win={},document={createElement:t=>new E(t),head,getElementById:()=>null},navigator={clipboard:{writeText:async()=>{}}},walk=(e)=>[e,...e.children.flatMap(walk)],find=(pred)=>walk(root).find(pred);
  // Mount the shared kneeboard in the same simulated document as Flight Tools.
  const location={hash:''};
  E.prototype.focus=function(){this.onfocus?.()};
  E.prototype.setAttribute=function(k,v){(this.attrs??={})[k]=v};
  E.prototype.removeAttribute=function(k){if(this.attrs)delete this.attrs[k]};
  const context={measureText:s=>({width:s.length*14})};
  E.prototype.getContext=()=>new Proxy(context,{get:(t,k)=>t[k]??(()=>{})});
  new Function('window','document','location','Path2D','confirm',radio)(win,document,location,class {},()=>true);
  new Function('window','document','localStorage','navigator','confirm','location',source)(win,document,localStorage,navigator,()=>true,location);
  const aircraft=[
    {type:'BRM Bristell B-23',registration:'OK-AAA'},
    {type:'B23',registration:'ok-aaa'},
    {type:'BRM Bristell NG 5',registration:'OK-ABC01'},
    {type:'Bristell NG5',registration:'OK-XYZ99'}
  ];
  let legacy={getFlights:()=>aircraft,time:new E('article'),duration:new E('article'),ull:[new E('form'),new E('pre'),new E('button'),new E('button')]};await win.renderMyPilotFlightTools(root,legacy);
  const home=()=>find(e=>e.tagName==='BUTTON'&&e._text==='← Flight Tools').onclick();function open(cat,tool){home();let card=walk(root).find(e=>e.className==='ft-cat'&&e.children.some(x=>x._text===cat));card.onclick();let t=walk(root).find(e=>e.className==='ft-tool'&&e.children[0]._text.replace(/^★ /,'')===tool);t.onclick();return walk(root).filter(e=>e.tagName==='OUTPUT')}
  const checks=[];function check(name,condition,actual){checks.push({name,pass:!!condition,actual})}function value(cat,tool){return open(cat,tool)[0]?.textContent}
  let names=walk(root).filter(e=>e.className==='ft-cat').map(e=>e.children[1]._text);let total=0;for(let cat of names){home();walk(root).find(e=>e.className==='ft-cat'&&e.children.some(x=>x._text===cat)).onclick();let tools=walk(root).filter(e=>e.className==='ft-tool').map(e=>e.children[0]._text);for(let t of tools){open(cat,t);total++}}check('All 33 tools mount',total===33,total);
  open('Communication Tools','Komunikační karta do nákoleníku');
  const field=k=>find(e=>e.name==='radio-'+k);
  const label=()=>find(e=>e.tagName==='CANVAS').attrs['aria-label'];
  const select=field('aircraft');
  function choose(n){select.selectedIndex=n;select.onchange()}
  check('Blank card, one option per registration',select.children.length===4&&!label().includes('Bristell')&&!label().includes('OK-'),select.children.length);
  check('CTR crossing replaces the departure footer',label().includes('Žádám průlet CTR, výstupní bod')&&!label().includes('DLE POVOLENÍ ATC'));
  for(const [index,call,type] of [[1,'OK-AAA','Bristell B23'],[2,'OK-ABC01','ultralehký Bristell'],[3,'OK-XYZ99','ultralehký Bristell']]){
    choose(index);
    check('All calls and types for '+call,label().split(call).length===20&&label().split(type).length===6&&field('call').value===call&&field('type').value===type);
  }
  field('call').value='ok-def';field('call').oninput();
  check('Manual callsign replaces the previous registration',!label().includes('OK-XYZ99')&&label().split('OK-DEF').length===20);
  field('ctrExit').value='ECHO';field('ctrExit').oninput();
  check('Exit appears once in the request only',label().includes('výstupní bod ECHO')&&label().split('ECHO').length===2);
  find(e=>e._text==='Vyprázdnit kartu').onclick();
  check('Reset removes all personal and route data',!/(OK-DEF|Bristell|ECHO)/.test(label()));
  let a=value('Navigation Tools','Wind Correction Angle');check('Wind triangle',a.includes('WCA -7,5°')&&a.includes('GS 91,7 kt'),a);
  a=value('Flight Calculators','Fuel Calculator');check('Fuel',a.includes('24 L')&&a.includes('56 L'),a);
  a=value('Flight Calculators','Crosswind Calculator');check('Crosswind',a.includes('9,6 kt zprava')&&a.includes('11,5 kt'),a);
  a=value('Flight Calculators','Descent / Top of Descent');check('Descent',a.includes('10,99 NM')&&a.includes('531 ft/min'),a);
  a=value('Aircraft Performance','Bank Angle / Stall Speed');check('Stall',a.includes('53,51'),a);
  a=value('Aviation Weather','QNH Converter');check('Standard QNH',a.includes('29,9213 inHg'),a);
  a=value('Flight Calculators','Aviation Unit Converter');check('Unit m/km',a==='0,001 km',a);
  a=value('Flight Calculators','Density Altitude');check('Density altitude',a.includes('1 000')&&a.includes('1 838'),a);
  a=value('Flight Planning','Fuel Planning');check('Reserve required',a.includes('Vyplň'),a);
  a=value('Aviation Weather','Sunrise / Sunset');check('Solar calculation',a.includes('Východ / západ')&&a.includes('Civilní'),a);
  a=value('Aircraft Performance','Takeoff / Landing Performance');check('AFM data required',a.includes('Vyplň'),a);
  let output=open('Communication Tools','Transponder Squawk')[0];let inp=walk(root).find(e=>e.tagName==='INPUT'&&e.type==='text');inp.value='7700';inp.oninput();check('Squawk 7700',output.textContent==='Stav nouze',output.textContent);
  output=open('Aviation Weather','METAR / TAF Decoder')[0];let t=walk(root).find(e=>e.tagName==='TEXTAREA');t.value='METAR LKPR 281500Z 27015G25KT 9999 R24/0600U BKN020 05/M01 Q1013 RMK 1234';find(e=>e.tagName==='BUTTON'&&e._text==='Dekódovat').onclick();check('METAR including RVR and RMK',output.textContent.includes('RVR RWY 24')&&output.textContent.includes('2000 ft AGL')&&output.textContent.includes('1234 — Poznámka v originále'),output.textContent);
  let writes=[],uid='test-user',mockWeather={stations:'LKPR',retrieved_at:'2026-01-01T10:00:00Z',metar:{status:'ok',raw:'METAR LKPR TEST'},taf:{status:'empty',raw:''}};
  win.MyPilotCloud={user:{id:uid},client:{from:()=>({select:()=>({eq:async()=>({data:[{tool_key:'favorites',value:['wca']}],error:null})}),upsert:async(row)=>{writes.push(row);return {error:null}}}),functions:{invoke:async()=>({data:mockWeather,error:null})}}};
  await win.renderMyPilotFlightTools(root,legacy);check('Cloud favorites loaded',root.textContent.includes('Oblíbené')&&root.textContent.includes('★ Wind Correction Angle'),root.textContent.includes('Oblíbené'));
  open('Navigation Tools','Wind Correction Angle');find(e=>e.tagName==='BUTTON'&&e._text.includes('Odebrat z oblíbených')).onclick();await win.MyPilotFlightToolsSyncQueues.get(uid);check('Private account sync upsert',writes.some(x=>x.user_id===uid&&x.tool_key==='favorites'&&x.value.length===0),writes.map(x=>x.tool_key));
  let outs=open('Aviation Weather','METAR / TAF Decoder');await find(e=>e.tagName==='BUTTON'&&e._text==='Načíst z Aviation Weather Center').onclick();check('AWC integration response',outs[1].textContent.includes('METAR LKPR TEST')&&outs[1].textContent.includes('Žádná dostupná zpráva'),outs[1].textContent);
  win.MyPilotCloud.user=null;await win.renderMyPilotFlightTools(root,legacy);check('Guest data separated',!root.textContent.includes('★ Wind Correction Angle'),root.textContent.includes('Nepřihlášený režim'));
  return checks;
};
const source=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
const result=await test(await source('flight-tools.js'),await source('radio-card.js'));
for(const c of result) console.log(c.pass?'PASS':'FAIL',c.name,c.pass?'':c.actual);
if(result.some(c=>!c.pass)) process.exitCode=1;
