import {scenes,observe,clamp,ft} from './model.js';
import {fit,section,map,cockpit,ink,line,text,layers,symbols} from './art.js';
import {guide} from './guide.js';

const formatters=[0,1].map(d=>new Intl.NumberFormat('cs-CZ',{minimumFractionDigits:d,maximumFractionDigits:d}));
const fmt=(n,d=0)=>formatters[d].format(n);
const fts=m=>fmt(ft(m))+' ft';
const risks=['Nízké riziko','Možná','Zvýšené riziko','Vysoké riziko'];
const overAirport={
 warm:['Ci','Cs · As','Ns · St','St · Sc','Sc'],
 slow:['Cu','Cu','Cb · Ns','Ns · St','As · Cs'],
 fast:['Cu','Cu · Cb','Cb','Cu · Sc','Sc'],
 ow:['Ci · As','As · Ns','Ns · St','Ns · St','Sc'],
 oc:['Ci · As','As · Ns','Ns · Cb','Ns · Sc','Sc'],
 still:['As · St','Ns · St','Ns · St','Ns · St','Ns · St']
};
const metrics=[
 ['dew','Teplota',o=>fmt(o.temp,1)+' °C',o=>'Rosný bod '+fmt(o.dew,1)+' °C'],
 ['pressure','QNH',o=>fmt(o.qnh)+' hPa',o=>{
  const diff=o.qnh-observe(o.key,Math.max(0,o.t-.12)).qnh;
  return diff>.05?'↗ Tlak roste':diff<-.05?'↘ Tlak klesá':'→ Beze změny';
 }],
 ['wind','Vítr',o=>String(Math.round(o.dir)).padStart(3,'0')+'° / '+fmt(o.kt)+' kt',o=>'Nárazy '+fmt(o.gust)+' kt'],
 ['visibility','Dohlednost',o=>fmt(o.vis,1)+' km',o=>o.vis<5?'Výrazně snížená':o.vis<10?'Snížená':'Alespoň 10 km'],
 ['cloud','Oblačnost',o=>overAirport[o.key][o.frame],o=>'V okolí letiště'],
 ['rain','Srážky',o=>o.weather,o=>o.snow?'Zimní situace':'U země'],
 ['base','Základna oblačnosti',o=>fmt(o.base)+' ft',o=>fmt(o.base*.3048)+' m AGL'],
 ['ice','Hladina 0 °C',o=>o.temp<0?'Pod 0 °C':fts(o.zero),o=>o.temp<0?'Mráz u povrchu':fmt(o.zero)+' m AGL'],
 ['ice','Námraza',o=>risks[o.icing],o=>o.icing?'V oblaku od cca '+fts(Math.max(o.zero,o.base*.3048)):'Malé riziko v tomto modelu','icing'],
 ['turbulence','Turbulence',o=>['Slabá','Mírná','Zesílená','Silná'][o.turb],o=>o.turb>1?'Pozor na střih větru':'Při zemi a v oblacích','turb'],
 ['Cb','Bouřková činnost',o=>['Bez bouřky','Cb v okolí','Bouřka'][o.storm],o=>['V tomto scénáři','Možné bouřky','Blesky a nárazy'][o.storm],'storm'],
 ['front','Pohyb fronty',o=>o.still?'Nepatrný':o.gap?'Sbližování':fmt(o.scene.km/o.scene.hours)+' km/h',o=>o.still?'U letiště po celý den':o.gap?'Studená dohání teplou':'Směrem na východ']
];
const views=[['Řez atmosférou',section],['Mapa',map],['Kokpit',cockpit]];
const lines=[
 ['QNH','hPa',2,'#83cbff'],['Teplota','°C',0,'#ffb17c'],['Vítr','kt',4,'#67dfc4'],['Dohlednost','km',6,'#ccafff']
];
function graph(el,o){
 const w=el.clientWidth,h=el.clientHeight;
 if(!w||!h)return;
 const g=fit(el,w,h),left=w<540?88:120,right=w-12,step=(h-34)/4;
 g.clearRect(0,0,w,h);
 const pos=t=>left+(right-left)*t,px=pos(o.t);
 for(let i=0;i<5;i++){
  const x=pos(i/4),time=(i/2-(o.still?0:1))*o.scene.hours;
  line(g,[[x,5],[x,h-29]],'#759ab644',1,[4,4]);
  text(g,(time>0&&!o.still?'+':'')+time+' h',x,h-13,i===2?ink.aqua:'#adc5dd',11,500,i===4?'right':i===0?'left':'center');
 }
 if(!o.still)line(g,[[pos(.5),0],[pos(.5),h-26]],'#6ae5d785',1.5,[4,4]);
 lines.forEach(([label,unit,index,color],i)=>{
  const vals=o.scene.data.map(values=>values[index]),min=Math.min(...vals),range=Math.max(.1,Math.max(...vals)-min);
  const a=i*step+6,b=a+step-12;
  const y=v=>b-(v-min)/range*(b-a);
  text(g,label,0,a+8,'#bcd0df',w<540?11:13);
  const v=[o.qnh,o.temp,o.kt,o.vis][i];
  text(g,fmt(v,i===1||i===3?1:0)+' '+unit,0,b-7,color,w<540?12:14,700);
  const pts=vals.map((v,j)=>[pos(j/4),y(v)]);
  line(g,[[left,b+6],[right,b+6]],'#799bb122');
  g.beginPath();g.moveTo(left,b+4);pts.forEach(([x,v])=>g.lineTo(x,v));g.lineTo(right,b+4);
  g.fillStyle=color+'14';g.fill();
  line(g,pts,color,2.1);
  g.beginPath();g.arc(px,y(v),4,0,Math.PI*2);g.fillStyle=color;g.fill();
 });
 line(g,[[px,1],[px,h-28]],'#ffffffcb',1.4);
}
export function mount(main,front,sources){
 const $=selector=>main.querySelector(selector);
 const all=selector=>Array.from(main.querySelectorAll(selector));
 main.innerHTML=`
 <div class="simTitle">
  <div><div class="overline"><a href="./">Meteorologie</a> &nbsp; / &nbsp; <a href="#fronty">Atmosférické fronty</a></div>
  <h1><canvas class="symbol" aria-hidden="true"></canvas>${front.name}</h1></div>
  ${front.keys.length>1?`<div class="seg variants" role="group" aria-label="Varianta fronty">${front.keys.map(k=>'<button type="button" data-key="'+k+'">'+scenes[k].label+'</button>').join('')}</div>`:''}
 </div>
 <div id="deck" class="card">
  <div class="toolbar">
   <div class="seg views" role="group" aria-label="Zobrazení">${views.map(([label],i)=>'<button data-view="'+i+'">'+label+'</button>').join('')}</div>
   <button id="full" title="Celá obrazovka" aria-label="Celá obrazovka">⛶</button>
  </div>
  <div class="workspace">
   <div class="screen">
    <canvas id="sky" role="img"></canvas>
    <div id="caption"></div>
   </div>
   <section class="live" aria-label="Průběh simulace">
    <div class="row"><span id="phase" class="overline"></span><small id="distance"></small></div>
    <h2 id="story"></h2><p id="why"></p>
    <div id="vitals"></div>
   </section>
  </div>
  <div class="player">
   <div class="transport">
    <button id="play"></button><button id="reset" title="Zpět na začátek" aria-label="Zpět na začátek">↺</button>
    <select aria-label="Rychlost přehrávání" id="speed"><option value=".5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select>
    <output id="time" for="seek"></output>
   </div>
   <input id="seek" aria-label="Čas simulace" type="range" min="0" max="1000" step="1" value="0">
   <div id="stages" role="group" aria-label="Vybrat fázi"></div>
  </div>
  <section id="explore">
   <div class="topics"><b>Prozkoumat</b><div id="hotspots"></div></div>
   <div id="inspector" hidden role="status"><div><h3></h3><p></p></div><button id="close" aria-label="Zavřít vysvětlení">×</button></div>
  </section>
 </div>
 <section class="block"><div class="row"><h2>Počasí na letišti A</h2><small>Modelová data</small></div>
  <div id="metrics">${metrics.map(([id,label])=>'<button data-info="'+id+'"><span>'+label+'</span><strong></strong><small></small></button>').join('')}</div>
 </section>
 <section class="card graph"><div class="row"><h2>Vývoj počasí</h2><small id="graphTime"></small></div>
  <canvas id="chart" role="img" aria-label="Časový průběh QNH, teploty, větru a dohlednosti"></canvas><p class="hint" id="graphHint"></p>
 </section>
 <section class="card take"><div class="overline">Teorie PPL(A)</div><h2>Co si zapamatovat</h2>
  <ul id="points"></ul><details id="quiz"><summary></summary><p></p></details>
 </section>
 ${sources}
 <a class="endBack" href="#fronty">← Vybrat jinou frontu</a>`;
 const sky=$('#sky'),chart=$('#chart'),slider=$('#seek'),deck=$('#deck'),inspector=$('#inspector'),play=$('#play');
 const buttons=all('#metrics button').map(el=>[el,el.querySelector('strong'),el.querySelector('small')]);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let key=front.keys[0],view=0,time=0,playing=!reduce,speed=1;
 let raf=0,last=0,alive=true,regions=[],chosen='',shown='',previous='',drag=false;
 function setPlay(on){
  playing=on;last=0;
  play.textContent=on?'Ⅱ  Pauza':time>=1?'↻  Znovu':'▶  Spustit';
  play.setAttribute('aria-label',on?'Pozastavit simulaci':time>=1?'Přehrát znovu':'Spustit simulaci');
  if(on){if(!raf)raf=requestAnimationFrame(loop)}
  else{cancelAnimationFrame(raf);raf=0}
 }
 function seek(t){time=clamp(t);setPlay(false);paint()}
 function loop(now){
  raf=0;if(!playing||!alive)return;
  if(!last||now-last>=33){
   if(last)time=clamp(time+Math.min(now-last,100)*speed/46000);
   last=now;paint();
  }
  if(time>=1)setPlay(false);
  else raf=requestAnimationFrame(loop);
 }
 function explain(id,scroll=true){
  if(!guide[id])return;
  setPlay(false);chosen=id;
  const [title,body]=guide[id];
  inspector.hidden=false;
  $('#inspector h3').textContent=title;$('#inspector p').textContent=body;
  all('#hotspots button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.info===id)));
  if(scroll)inspector.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
 }
 function closeInfo(){
  chosen='';inspector.hidden=true;
  all('#hotspots button').forEach(b=>b.setAttribute('aria-pressed','false'));
 }
 function topics(o){
  const kinds=[...new Set(layers(o).map(l=>l.type))];
  const options=view===0?[...kinds,'warm','cold','flow','front','rain','ice','turbulence']:
   view===1?['map','front','station','wind','rain']:['visibility','base','wind','pressure','turbulence'];
  const labels={warm:'Teplý vzduch',cold:'Studený vzduch',flow:'Šipky',front:'Rozhraní',rain:'Srážky',ice:'0 °C',turbulence:'Turbulence',map:'Značky',station:'Letiště',wind:'Vítr',pressure:'QNH',visibility:'Dohlednost',base:'Základna'};
  const signature=options.join();
  if(shown===signature)return;
  shown=signature;
  $('#hotspots').innerHTML=options.map(k=>'<button data-info="'+k+'" aria-pressed="'+(k===chosen)+'">'+(labels[k]||k)+'</button>').join('');
 }
 function paint(){
  const o=observe(key,time),s=o.scene,w=sky.clientWidth,h=sky.clientHeight;
  if(!w||!h)return;
  const g=fit(sky,w,h);
  regions=views[view][1](g,w,h,o,time*46,false);
  const state=[key,view,o.frame,o.stage].join('/');
  if(previous!==state){
   previous=state;
   const content=s.explain[o.frame];
   $('#story').textContent=content[0];$('#why').textContent=content[1];
   $('#phase').textContent=s.stages[o.stage];
   sky.setAttribute('aria-label',front.name+' · '+views[view][0]+' · '+content.join('. '));
   all('#stages button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===o.stage)));
   $('#caption').textContent=[
    'Výšky nad zemí (AGL) · Sklon zvýrazněn · Klepni na oblak nebo vrstvu.',
    'Přízemní mapa · Zeleně srážky, žlutě silná jádra. Přerušovaná čára vyznačuje řez.',
    'Letadlo stojí na dráze. Sleduj viditelnost kopců a dráhových světel.'
   ][view];
   $('#caption').title=guide[['front','map','visibility'][view]][1];
  }
  topics(o);
  slider.value=String(Math.round(time*1000));slider.style.setProperty('--pos',(100*time)+'%');
  slider.setAttribute('aria-valuetext',o.clock);
  $('#time').textContent=o.clock;$('#graphTime').textContent=o.clock;
  const km=Math.round(Math.abs(o.distance));
  $('#distance').textContent=o.gap?'Dvě čela':km<1?'U letiště':km+' km '+(o.distance<0?'západně':'východně');
  $('#vitals').textContent=fmt(o.temp,1)+' °C   ·   '+fmt(o.qnh)+' hPa   ·   '+fmt(o.vis,1)+' km';
  metrics.forEach(([, ,primary,secondary,level],i)=>{
   const [el,b,small]=buttons[i];
   const value=primary(o),detail=secondary(o);
   if(b.textContent!==value)b.textContent=value;
   if(small.textContent!==detail)small.textContent=detail;
   if(level&&el.dataset.risk!==String(o[level]))el.dataset.risk=o[level];
  });
  graph(chart,o);
 }
 function variant(next,first=false){
  key=next;
  const s=scenes[key];
  all('.variants button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===key)));
  const c=$('.simTitle canvas'),g=fit(c,96,34);g.clearRect(0,0,96,34);symbols(g,key,[[4,17],[92,17]],6.5);
  $('#stages').innerHTML=s.stages.map((label,i)=>'<button data-at="'+s.times[i]+'">'+label+'</button>').join('');
  $('#graphHint').textContent=(key==='still'?'Čas od začátku pozorování.':'Nula označuje přechod přízemní fronty přes letiště.')+' Klepnutím do grafu vybereš okamžik. Každý řádek má vlastní měřítko.';
  $('#points').innerHTML=s.take.map(point=>'<li>'+point+'</li>').join('');
  $('#quiz').open=false;$('#quiz summary').textContent=s.quiz[0];$('#quiz p').textContent=s.quiz[1];
  closeInfo();
  if(!first)setPlay(false);
  paint();
 }
 function changeView(next){
  view=next;closeInfo();
  all('.views button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.view)===view)));
  paint();
 }
 const onClick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const {key:k,view:v,info,at}=b.dataset;
  if(k)variant(k);
  else if(v!=null)changeView(Number(v));
  else if(info)explain(info);
  else if(at!=null)seek(Number(at));
 };
 main.addEventListener('click',onClick);
 sky.onclick=e=>{
  const r=sky.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const target=regions.slice().reverse().find(a=>x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h);
  explain(target?.key||'flow');
 };
 play.onclick=()=>{if(time>=1){time=0;paint()}setPlay(!playing)};
 $('#reset').onclick=()=>seek(0);
 $('#speed').onchange=e=>speed=Number(e.target.value);
 slider.oninput=()=>seek(Number(slider.value)/1000);
 $('#close').onclick=closeInfo;
 function scrub(e){
  const r=chart.getBoundingClientRect(),pad=r.width<540?88:120;
  seek((e.clientX-r.left-pad)/(r.width-pad-12));
 }
 chart.onpointerdown=e=>{drag=true;chart.setPointerCapture?.(e.pointerId);scrub(e)};
 chart.onpointermove=e=>{if(drag)scrub(e)};
 chart.onpointerup=chart.onpointercancel=chart.onlostpointercapture=()=>{drag=false};
 const full=$('#full');
 function expanded(on){
  deck.classList.toggle('expanded',on);document.body.classList.toggle('locked',on);
  const label=on?'Zavřít celou obrazovku':'Celá obrazovka';
  full.title=label;full.setAttribute('aria-label',label);full.textContent=on?'×':'⛶';
  deck.scrollTop=0;paint();
 }
 const syncFull=()=>expanded(document.fullscreenElement===deck);
 full.onclick=async()=>{
  if(document.fullscreenElement===deck){await document.exitFullscreen();return}
  if(deck.classList.contains('expanded')){expanded(false);return}
  try{if(deck.requestFullscreen)await deck.requestFullscreen();else expanded(true)}
  catch{expanded(true)}
 };
 const keydown=e=>{
  if(e.key==='Escape'&&!document.fullscreenElement){
   if(!inspector.hidden)closeInfo();else if(deck.classList.contains('expanded'))expanded(false);
  }
 };
 const visibility=()=>{if(document.hidden)setPlay(false)};
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(paint):null;
 resize?.observe(sky);resize?.observe(chart);
 document.addEventListener('fullscreenchange',syncFull);
 document.addEventListener('keydown',keydown);
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('resize',paint);
 variant(key,true);changeView(0);setPlay(playing);
 return ()=>{
  alive=false;cancelAnimationFrame(raf);resize?.disconnect();
  document.body.classList.remove('locked');
  main.removeEventListener('click',onClick);
  document.removeEventListener('fullscreenchange',syncFull);
  document.removeEventListener('keydown',keydown);
  document.removeEventListener('visibilitychange',visibility);
  window.removeEventListener('resize',paint);
 };
}
