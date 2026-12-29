import {norm,delta,angle,clamp,num,signed,scaleValue,logAngle,setting,solve,atmosphere,densityAt,pressureAltitude,windRead} from './math.js';
import {wheel,windScale,hubState} from './wheel.js';
import {point} from './drawing.js';
import {lessons,matches} from './lessons.js';
import {root,$,all,group,onGroup,range,showRange,heading,panel,select,fullButton,setup,pointer,animation,reduced} from './ui.js';

const names={rot:'Kotouč',cursor:'Pravítko',dial:'Obvod',dot:'Větrný bod',gs:'Síť',side:'Otočit počítadlo'};
const windActions=['dial','dot','gs'],calcActions=['rot','cursor'];
const buttons=(id,keys)=>group(id,keys.map(k=>[k,names[k]]),keys[0],'Ovládání modelu');
const field=(id,label,v,min,max,step=1)=>'<label>'+label+'<input id="'+id+'" type="number" step="'+step+'" min="'+min+'" max="'+max+'" value="'+v+'"></label>';
const precise=n=>String(Number(n.toFixed(2))).replace('.',',');
const guides={
 rot:'Táhni po kruhu a otáčej vnitřním kotoučem.',
 cursor:'Klepni na stupnici nebo táhni zeleným pravítkem.',
 dial:'Táhni po kruhu. Směr čti nahoře pod trojúhelníkem.',
 dot:'Klepni do sítě. Bod můžeš posunout tažením nebo upřesnit posuvníky.',
 gs:'Posouvej síť nahoru nebo dolů. Ve středovém otvoru čteš GS.',
 side:'Přepni stranu počítadla nad obrázkem.'
};
export function computer(){
 heading('Mechanický Flight Computer','Začni prvním otočením. Nech si ukázat postup, pak si ho vyzkoušej s nápovědou a nakonec nastav vlastní hodnoty.','03');
 root.insertAdjacentHTML('beforeend',`
 <section class="card deck e6" id="deck">
  <div class="toolbar">${group('mode',[['demo','Ukázka'],['guide','Proveď mě'],['free','Volný simulátor']],'demo','Režim')}${fullButton}</div>
  <div class="workspace">
   <div class="visual">
    <div class="toolbar">
     ${group('side',[['calc','Výpočty'],['wind','Vítr']],'calc','Strana počítadla')}
     <div class="row"><button id="minus" aria-label="Oddálit">−</button><button id="zoom" aria-label="Obnovit velikost">1×</button><button id="plus" aria-label="Přiblížit">+</button></div>
    </div>
    <canvas id="plot" role="img"></canvas>
    <div id="readout" class="stats"></div>
   </div>
   <div class="controls">
    <div id="tutorial">
     <label class="picker">Lekce<select id="lesson">${lessons.map((l,i)=>'<option value="'+i+'">'+(i+1)+' · '+l.name+'</option>').join('')}</select></label>
     <p id="subtitle"></p>
     <div id="progress"></div>
     <div class="overline" id="count"></div>
     <h2 id="title"></h2><p id="instruction"></p>
     <div class="row" id="walk"><button id="prev">← Zpět</button><button id="auto" class="primary">▶ Přehrát</button><button id="next">Dále →</button></div>
     <div class="row" id="help"><button id="repeat">Zopakovat krok</button><button id="show">Ukázat nastavení</button></div>
    </div>
    <div id="manual">
     <div id="actions">${buttons('calcAction',calcActions)}${buttons('windAction',windActions)}</div>
     <p id="hint"></p>
     <div id="precision">
      ${range('fine','Natočení',0,0,359.95,.05)}
      <div class="row"><button id="less">−</button><button id="more">+</button><button id="reset">Vynulovat</button></div>
     </div>
     <div id="mark">${range('source','Vítr odkud',0)}${range('windSpeed','Rychlost větru',0,0,60)}
      <div class="row"><button id="place">Označit nad středem</button><button id="erase">Smazat bod</button></div>
     </div>
    </div>
    <div id="status" role="status" class="tip"></div>
    <div id="custom">
     <div id="freeCalc">
      ${group('calcType',[['log','Poměry a čas'],['atm','Výška a TAS']],'log','Výpočetní okénko')}
      <div id="ratio">
       <div class="fields">${field('outer','Vnější',90,.01,99999,.01)}${field('inner','Vnitřní',60,.01,99999,.01)}${field('target','Číst vně',45,.01,99999,.01)}</div>
       <button id="setRatio">Srovnat a odečíst</button>
       <p>Například pro GS 90 kt dej 90 proti 60 a čti vně 45 NM. Vnitřní údaj je čas v minutách. Při jiných úlohách doplň řád výsledku odhadem.</p>
      </div>
      <div id="atm">
       <div class="fields">${field('elev','Výška ft',1500,-1000,12000)}${field('qnh','QNH hPa',1000,930,1060,.1)}</div>
       <button id="computePA">Odvodit tlakovou výšku</button>
       <div class="fields">${field('pa','Tlaková ft',5000,-3000,16000)}${field('oat','OAT °C',20,-50,50)}${field('cas','CAS kt',90,35,180)}</div>
       <button id="setAtm">Nastavit okénko a CAS</button>
       <p>Oranžová čárka vyznačuje tlakovou výšku, zelená teplotu. Srovnej je otáčením nebo tlačítkem. Potom najdi CAS uvnitř a TAS odečti venku.</p>
      </div>
     </div>
     <div id="freeWind">
      <div class="fields">${field('desired','Trať °T',60,0,360)}${field('tas','TAS kt',100,55,165)}</div>
      <button id="solveWind">Nastavit trať a síť podle bodu</button>
      <p>Nejprve označ vítr. Potom nastav trať na horním indexu a posuň síť pod bodem na TAS. Tlačítko provede poslední dvě nastavení za tebe.</p>
     </div>
     <p id="freeNote" role="status"></p>
    </div>
   </div>
  </div>
 </section>
 <div class="twocol">
  ${panel('Výpočetní strana','<p>Vně čti rychlost nebo vzdálenost, uvnitř čas. Červená 60 označuje hodinu. Nastav proti ní hodinovou rychlost a pootoč zelené pravítko na známou hodnotu. Na druhé stupnici přečteš výsledek.</p><p>Při násobení a dělení používáš vnitřní 10 jako jednotku. Čísla se každou otáčkou opakují v jiném řádu. Pomůže ti jednoduchý odhad.</p>')}
  ${panel('Větrná strana','<p>1. Nahoru dej směr, odkud fouká. Vyznač rychlost větru nad otvorem.</p><p>2. Nahoru natoč požadovanou trať. Posuň síť tak, aby oblouk TAS procházel bodem.</p><p>3. V otvoru čti GS. Od osy k bodu odečti opravu, vlevo minus a vpravo plus. Přičti ji k trati a získáš kurz.</p>')}
 </div>
 ${panel('Jak pracovat s modelem','<p>Zvětšení sleduje právě používanou značku. Na dotykovém displeji táhni jedním prstem. Posuvníky a tlačítka umožňují přesné doladění. V režimu Proveď mě se po přechodu na další krok nastavení zpřesní na vzorovou hodnotu.</p><p>Jde o výukový model klasického E6-B s přidaným pravítkem, zvětšenou stupnicí teploty a digitálním odečtem. Rozložení se u různých výrobců liší. Tlaková a hustotní výška vycházejí ze standardní atmosféry pro suchý vzduch. Při nízkých rychlostech bereme CAS přibližně jako EAS. Vítr a trať tu mají zeměpisnou referenci. Podrobnosti najdeš v <a href="https://asa2fly.com/content/support-files/product-manuals/E6B_Manual.pdf">návodu k mechanickému E6-B od ASA</a>.</p>')}
 <a class="next" href="./">← Zpět na Základy letecké navigace</a>`);
 const c=$('#plot');
 let mode='demo',n=0,i=0,o=hubState(),action='rot',zoom=1,center=[0,0],drag,stop,run,paused=false;
 const lesson=()=>lessons[n],step=()=>lesson().steps[i],last=()=>i+1===lesson().steps.length;
 function focus(){
  if(zoom===1)return [0,0];
  const r=1-1/zoom;
  if(o.side==='wind')return action==='dial'?[0,-245*r]:o.mark?point(o.from-o.dial,o.speed*windScale*r):[0,0];
  if(o.window&&action==='rot')return [0,-80*r];
  const rate=mode==='free'||step().focusRate;
  return point(action==='rot'&&rate?o.rot+logAngle(60):o.cursor,245*r);
 }
 function draw(){
  if(!drag)center=focus();
  wheel(c,o,zoom,center);
  $('#zoom').textContent=zoom+'×';$('#minus').disabled=zoom<=1;$('#plus').disabled=zoom>=3;
  const wind=o.side==='wind',w=windRead(o.dial,o.gs,o.from,o.speed);
  if(wind&&!o.mark)o.from=o.dial;
  const a=scaleValue(o.cursor),b=scaleValue(o.cursor-o.rot);
  const pairs=wind?[['Horní index',angle(o.dial)],['Bod větru',o.mark?angle(o.from)+' / '+num(o.speed):'—'],['Otvor · GS',num(o.gs)+' kt'],['Bod · TAS',o.mark?num(w.tas)+' kt':'—'],['WCA',o.mark&&w.tas>.01?signed(w.wca):'—'],['Kurz TH',o.mark&&w.tas>.01?angle(w.heading):'—']]:
   [['Vnější',precise(a)],['Vnitřní',precise(b)],['Proti 60',precise(scaleValue(logAngle(60)+o.rot))]];
  $('#readout').innerHTML=pairs.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('');
  c.setAttribute('aria-label',(wind?'Větrná':'Výpočetní')+' strana. '+pairs.map(([k,v])=>k+' '+v).join(', '));
  select('side',o.side);
  const guide=mode==='guide',free=mode==='free',task=step().task;
  const ready=matches(o,step());
  $('#next').disabled=guide&&(!ready||!!stop);
  $('#status').hidden=!guide||!task;
  $('#status').classList.toggle('success',ready);
  if(guide&&task){
   const goal=step().state;
   const difference=task==='gs'?goal.gs-o.gs:delta(goal[task],o[task]);
   $('#status').textContent=ready?'✓ Nastavení sedí. Můžeš pokračovat.':task==='dot'?'Vyznač vítr z '+angle(goal.from)+' o rychlosti '+goal.speed+' kt.':task==='side'?'Zvol stranu '+(goal.side==='wind'?'Vítr.':'Výpočty.'):task==='gs'?'Posuň síť '+(difference>0?'dolů.':'nahoru.'):'Pootoč '+(difference>0?'po směru':'proti směru')+' hodinových ručiček asi o '+num(Math.abs(difference))+'°.';
  }
  if(mode==='demo')return;
  select(wind?'windAction':'calcAction',action);
  if(action==='dot'){
   showRange('source',o.from,angle(o.from));showRange('windSpeed',o.speed,num(o.speed)+' kt');
  }else if(action&&action!=='side'){
   const v=o[action];showRange('fine',v,action==='gs'?num(v)+' kt':action==='cursor'?precise(a)+' / '+precise(b):action==='dial'?angle(v):num(delta(v))+'°');
  }
  if(free&&o.window&&!wind){
   const da=densityAt(o.rot);
   $('#freeNote').textContent= Math.abs(delta(o.rot,atmosphere(o.pa,o.oat,o.cas).rot))<.2?
    'Pro CAS '+o.cas+' kt je TAS '+num(o.cas*10**(delta(o.rot)/360))+' kt. Hustotní výška '+num(Math.round(da))+' ft.':'Srovnej značku OAT s tlakovou výškou.';
  }
 }
 function layout(){
  const free=mode==='free',demo=mode==='demo',wind=o.side==='wind',t=step();
  $('#tutorial').hidden=free;$('#custom').hidden=!free;$('#freeCalc').hidden=wind;$('#freeWind').hidden=!wind;
  $('#manual').hidden=demo||!free&&(!t.task||t.task==='side');
  $('#actions').hidden=!free;$('#calcAction').hidden=wind;$('#windAction').hidden=!wind;
  $('#mark').hidden=action!=='dot';$('#precision').hidden=action==='dot';
  $('#hint').textContent=guides[action]||'';
  $('#reset').hidden=!free;$('#erase').hidden=!free;
  $('#atm').hidden=!o.window;$('#ratio').hidden=o.window;select('calcType',o.window?'atm':'log');
  $('#side').querySelectorAll('button').forEach(b=>b.disabled=!free&&(demo||t.task!=='side'));
  const k=action==='gs'?'gs':action==='dial'?'dial':'other';
  const unit=k==='gs'?'0,5 kt':k==='dial'?'1°':'0,1°';
  $('#less').textContent='− '+unit;$('#more').textContent='+ '+unit;
  const slider=$('#fine');slider.min=k==='gs'?10:0;slider.max=k==='gs'?230:k==='dial'?359:359.95;slider.step=k==='gs'?.5:k==='dial'?1:.05;
  slider.parentNode.firstChild.textContent=action==='cursor'?'Vně / uvnitř':action==='dial'?'Horní index':action==='gs'?'Rychlost v otvoru':'Natočení kotouče';
  if(!free){
   $('#lesson').value=n;$('#subtitle').textContent=lesson().summary;$('#title').textContent=t.title;$('#instruction').textContent=t.text;
   $('#count').textContent='Krok '+(i+1)+' z '+lesson().steps.length;
   $('#progress').style.setProperty('--pos',(i+1)/lesson().steps.length*100+'%');
   $('#prev').disabled=!i;$('#auto').hidden=!demo;$('#help').hidden=demo||!t.task;
   $('#next').textContent=last()?n===lessons.length-1?'Na začátek ↻':'Další lekce →':'Dále →';
   $('#next').classList.toggle('primary',!demo);
  }
  draw();
 }
 function halt(){
  stop?.();run?.();stop=run=null;paused=false;$('#auto').textContent='▶ Přehrát';
 }
 function prior(){
  const t=step(),before=i?lesson().steps[i-1].state:hubState();
  if(!t.task)return {...t.state};
  if(t.task==='side')return {...before};
  const u={...t.state,[t.task]:before[t.task]};
  if(t.task==='dot')Object.assign(u,{from:before.dial,speed:0,mark:false});
  return u;
 }
 function demonstrate(){
  const t=step(),a={...o},b=t.state;
  if(reduced()||!t.task||t.task==='side'){o={...b};layout();return}
  let elapsed=0;
  stop=animation(dt=>{
   if(paused)return;
   elapsed+=dt;
   const z=Math.min(1,elapsed/1.35),v=z*z*(3-2*z);
   if(t.task==='dot'){o.mark=true;o.speed=b.speed*v;o.from=b.from}
   else o[t.task]=t.task==='gs'?a.gs+v*(b.gs-a.gs):norm(a[t.task]+v*delta(b[t.task],a[t.task]));
   if(z===1){stop();stop=null;o={...b}}
   draw();
  });
 }
 function go(idx,play=false,animate=true){
  halt();i=idx;
  const t=step();action=t.task||'';
  o=mode==='guide'||animate?prior():{...t.state};
  layout();if(mode==='demo'&&animate)demonstrate();
  if(play){
   let time=0;$('#auto').textContent='Ⅱ Pauza';
   run=animation(dt=>{
    if(paused||stop)return;
    time+=dt;
    if(time>=Math.max(5,t.text.length/17)){
     if(last())halt();else go(i+1,true);
    }
   });
  }
 }
 function chooseMode(k){
  halt();mode=k;zoom=1;
  if(k==='free'){
   o={...step().state};action=o.side==='wind'?'dial':'rot';
   for(const name of ['pa','oat','cas'])$('#'+name).value=o[name];
   $('#freeNote').textContent='';layout();
  }else go(0,false,false);
 }
 onGroup('mode',chooseMode);
 $('#lesson').onchange=e=>{n=+e.target.value;zoom=1;go(0,false,mode==='demo')};
 $('#prev').onclick=()=>go(Math.max(0,i-1),false,false);
 $('#next').onclick=()=>{if(last()){n=(n+1)%lessons.length;zoom=1;go(0)}else go(i+1)};
 $('#repeat').onclick=()=>go(i);
 $('#show').onclick=()=>{halt();demonstrate()};
 $('#auto').onclick=()=>{
  if(run){paused=!paused;$('#auto').textContent=paused?'▶ Pokračovat':'Ⅱ Pauza'}
  else go(last()?0:i,true);
 };
 for(const [id,d] of [['plus',1],['minus',-1],['zoom',0]])$('#'+id).onclick=()=>{zoom=d?clamp(zoom+d,1,3):1;draw()};
 onGroup('side',k=>{
  if(mode==='guide'){o=k===step().state.side?{...step().state}:prior()}
  else{o.side=k;action=k==='wind'?'dial':'rot';if(k==='wind'&&!o.mark)o.from=o.dial}
  $('#freeNote').textContent='';zoom=1;layout();
 });
 for(const key of ['calcAction','windAction'])onGroup(key,k=>{action=k;layout()});
 function set(v){
  if(mode==='free'&&(o.side==='wind'||!o.window))$('#freeNote').textContent='';
  if(stop||!['gs','rot','dial','cursor'].includes(action))return;
  o[action]=action==='gs'?clamp(Math.round(v*2)/2,10,230):norm(action==='dial'?Math.round(v):v);
  draw();
 }
 $('#fine').oninput=e=>set(+e.target.value);
 for(const [id,d] of [['less',-1],['more',1]])$('#'+id).onclick=()=>set(o[action]+d*(action==='gs'?.5:action==='dial'?1:.1));
 $('#reset').onclick=()=>{o={...hubState(),side:o.side};for(const id of ['pa','oat','cas'])$('#'+id).value=o[id];zoom=1;$('#freeNote').textContent='';layout()};
 function mark(from,speed){
  if(mode==='free')$('#freeNote').textContent='';
  o.mark=true;o.from=norm(Math.round(from));o.speed=clamp(Math.round(speed),0,60);draw();
 }
 $('#source').oninput=e=>mark(+e.target.value,o.speed);
 $('#windSpeed').oninput=e=>mark(o.from,+e.target.value);
 $('#place').onclick=()=>mark(o.dial,o.speed||20);
 $('#erase').onclick=()=>{o.mark=false;o.speed=0;o.from=o.dial;draw()};
 function local(p){
  const x=p.x/zoom+center[0],y=p.y/zoom+center[1];
  return {a:norm(Math.atan2(x,-y)*180/Math.PI),r:Math.hypot(x,y),y};
 }
 function move(p){
  if(!drag)return;
  const q=local(p);
  if(action==='dot')mark(o.dial+q.a,q.r/windScale);
  else if(action==='gs')set(drag.initial+(q.y-drag.y)/windScale);
  else if(q.r>10)set(action==='cursor'?q.a:drag.initial+delta(q.a,drag.a));
 }
 pointer(c,p=>{
  if(stop||mode==='demo'||!action||action==='side')return;
  drag={...local(p),initial:o[action]};move(p);
 },move,()=>{drag=null;draw()});
 onGroup('calcType',k=>{o.window=k==='atm';action='rot';$('#freeNote').textContent='';layout()});
 function value(id){
  const el=$('#'+id);let v=el.valueAsNumber;
  v=clamp(Number.isFinite(v)?v:+el.defaultValue,+el.min,+el.max);
  if(el.step==='1')v=Math.round(v);
  el.value=v;return v;
 }
 $('#setRatio').onclick=()=>{
  o.rot=setting(value('outer'),value('inner'));o.cursor=logAngle(value('target'));action='cursor';
  $('#freeNote').textContent='Pravítko ukazuje hodnoty v rámci jedné otáčky. Zvaž správný řád.';layout();
 };
 $('#computePA').onclick=()=>{$('#pa').value=Math.round(pressureAltitude(value('elev'),value('qnh')));$('#setAtm').click()};
 $('#setAtm').onclick=()=>{
  o.pa=value('pa');o.cas=value('cas');o.oat=value('oat');
  const r=atmosphere(o.pa,o.oat,o.cas);o.rot=norm(r.rot);o.cursor=logAngle(r.tas);action='cursor';layout();
 };
 for(const id of ['pa','oat','cas'])$('#'+id).onchange=()=>{
  o[id]=value(id);action='rot';layout();
 };
 $('#solveWind').onclick=()=>{
  const note=$('#freeNote');
  if(!o.mark){note.textContent='Nejprve vyznač bod větru na síti.';return}
  const r=solve(value('desired'),value('tas'),o.from,o.speed);
  if(!r||r.gs<10||r.gs>230){note.textContent='Trať s těmito údaji nelze udržet nebo GS leží mimo rozsah sítě 10 až 230 kt.';return}
  o.dial=r.track;o.gs=r.gs;action='gs';note.textContent='Síť je nastavena na zadanou TAS. Kurz i trať jsou zeměpisné.';layout();
 };
 go(0,false,false);
 const cleanup=setup(draw);
 return ()=>{halt();cleanup()};
}
