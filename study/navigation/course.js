import {angle,norm,num,signed,ew,flight} from './math.js';
import {diagram} from './drawing.js';
import {root,$,all,group,onGroup,range,showRange,heading,panel,select,fullButton,setup,pointer,animation} from './ui.js';

const defaults={mode:'track',course:90,from:0,speed:20,tas:100,variation:4,deviation:-2};
const modes=[['track','Držet trať'],['heading','Držet kurz'],['compass','Podle kompasu']];
const titles={track:'Zeměpisná trať · TT',heading:'Zeměpisný kurz · TH',compass:'Kompasový kurz · CH'};
const labelSide=a=>Math.abs(a)<.05?'bez odchylky':num(Math.abs(a))+'° '+(a<0?'vlevo':'vpravo');
const op=a=>a<0?' − '+num(-a)+'°':' + '+num(a)+'°';
export function course(){
 heading('Od mapy ke kompasu','Na mapě si nakreslíš trať. Vítr rozhodne, kam musíš namířit nos. Nakonec si převedeš kurz na údaj svého kompasu.','02');
 root.insertAdjacentHTML('beforeend',`
 <section class="card deck" id="deck">
  <div class="toolbar">${group('view',[['motion','Let ve větru'],['triangle','Trojúhelník'],['north','Tři severy']],'motion','Pohled')}${fullButton}</div>
  <div class="workspace">
   <div class="visual"><canvas id="plot" role="img"></canvas><div class="legend" id="legend"></div>
    <div class="row"><button id="play">▶ Přelet</button><button id="drift">Vypnout opravu větru</button><button id="reset">Obnovit</button></div>
   </div>
   <div class="controls">
    ${group('mode',modes,'track','Co určuji')}
    ${range('course',titles.track,90)}
    <div id="weather">
     ${range('from','Vítr odkud · zeměpisně',0)}
     ${range('speed','Rychlost větru',20,0,45)}
     ${range('tas','Pravá vzdušná rychlost · TAS',100,55,160)}
     <div class="chips" id="winds">${['Bezvětří','Zleva','Zprava','Protivítr','Zezadu'].map((v,i)=>'<button data-wind="'+i+'">'+v+'</button>').join('')}</div>
    </div>
    <div id="north" hidden>
     <p>Modrá nula leží na zeměpisném severu. Změň deklinaci a posuneš magnetický sever. Deviace posune navíc nulu kompasu. Pokud kurz neřídíš podle kompasu, nos se ani nepohne.</p>
     ${range('variation','Deklinace · VAR',4,-30,30)}
     ${range('deviation','Deviace · DEV',-2,-15,15)}
     <div class="chips"><button id="east">Obě na východ</button><button id="west">Obě na západ</button><button id="zero">Vynulovat</button></div>
    </div>
    <div class="tip" id="meaning"></div>
    <div class="stats" id="stats"></div>
   </div>
  </div>
 </section>
 <section class="card info convert">
   <div class="toolbar"><h2>Převod krok za krokem</h2>${group('path',[['to','Mapa → kompas'],['back','Kompas → mapa']],'to','Směr převodu')}</div>
   <p id="context"></p>
   <div id="steps" class="steps"></div>
   <div id="explain" class="tip" aria-live="polite"></div>
   <div class="row"><button id="previous">← Zpět</button><button class="primary" id="next">Další krok →</button><button id="adjust">Upravit VAR a DEV</button></div>
 </section>
 <div class="twocol">
  ${panel('Trať je stopa na zemi','<p><b>Trať (Track)</b> je směr pohybu nad zemí. Spojnice výchozího a cílového bodu na mapě určuje požadovanou trať. <b>Kurz (Heading)</b> je směr podélné osy letadla, tedy kam míří nos.</p><p>Při bočním větru si představ řeku. Loď míří přímo na druhý břeh, proud ji ale unáší stranou. Když namíříš příď proti proudu, dopluješ přesně naproti.</p>')}
  ${panel('Snos a oprava o vítr','<p><b>Snos</b> měříme od nosu ke skutečné trati. <b>Opravu o vítr (WCA)</b> měříme od požadované trati k potřebnému kurzu. V ustáleném letu po požadované trati mají opačná znaménka. Doprava je zde plus, doleva minus.</p><p>V trojúhelníku přičti k modré šipce rychlosti vůči vzduchu (TAS) oranžovou šipku větru. Zelená výslednice ukáže trať a rychlost vůči zemi (GS). Vítr zadáváš odkud fouká, šipka ukazuje, kam tě nese.</p>')}
  ${panel('Zeměpisný a magnetický sever','<p><b>T (True)</b> znamená směr měřený od zeměpisného severu. <b>M (Magnetic)</b> používá magnetický sever. Úhel mezi těmito dvěma směry je <b>deklinace</b>. Závisí na místě a čase. Stejně převádíš trať TT na MT i kurz TH na MH.</p><p>Při převodu ze zeměpisného na magnetický směr východní deklinaci odečti, západní přičti. Přes sever počítej dokola. Například 002° minus 5° je 357°.</p>')}
  ${panel('Co ukáže kompas','<p><b>C (Compass)</b> je údaj palubního kompasu. <b>Deviace</b> vzniká místními magnetickými vlivy v letadle. Při převodu z MH na CH odečti východní deviaci a přičti západní. Při cestě zpět obrať znaménka.</p><p>V modelu nastavuješ jednu hodnotu pro daný příklad. Ve skutečnosti se deviace může s kurzem měnit. Použij kompenzační tabulku daného letadla podle jejího popisu.</p>')}
 </div>
 <p class="source">K dalšímu čtení · <a href="https://www.faa.gov/sites/faa.gov/files/18_phak_ch16.pdf">FAA · Navigation</a></p>
 <a class="next" href="#e6b">Další téma · Mechanický Flight Computer →</a>`);
 const c=$('#plot'),o={...defaults};
 let tab='motion',direction='to',index=0,progress=.54,stop;
 const stats=(...args)=>args.map(([name,v,col=''])=>'<div><small>'+name+'</small><b class="'+col+'">'+v+'</b></div>').join('');
 function conversion(f){
  const {track,heading,magHeading,ch,wca}=f,v=o.variation,d=o.deviation;
  const forward=direction==='to';
  const steps=forward?[
   ['TT',track,'Trať na mapě','Začni směrem od startu k cíli, měřeným od zeměpisného severu.'],
   ['TH',heading,'Oprava o vítr','K trati přidej opravu WCA se znaménkem. Nos natoč do bočního větru.',wca],
   ['MH',magHeading,'Deklinace','Odečti podepsanou deklinaci ('+ew(v)+'). Tím změníš sever, od kterého kurz měříš.',-v],
   ['CH',ch,'Deviace','Odečti podepsanou deviaci ('+ew(d)+'). Výsledkem je kurz na kompasu.',-d]
  ]:[
   ['CH',ch,'Údaj kompasu','Začni údajem na palubním kompasu. Chceš zjistit, kam letíš nad zemí.'],
   ['MH',magHeading,'Deviace','Přičti podepsanou deviaci ('+ew(d)+'). Získáš magnetický kurz.',d],
   ['TH',heading,'Deklinace','Přičti podepsanou deklinaci ('+ew(v)+'). Nos teď popisuješ vůči zeměpisnému severu.',v],
   ['TT',track,'Snos','Připočti snos z vektorového součtu TAS a větru. Získáš skutečnou zeměpisnou trať.',-wca]
  ];
  $('#context').textContent='Východ (E) ber jako plus, západ (W) jako minus. VAR '+ew(v)+' · DEV '+ew(d)+' · WCA '+signed(wca)+'. Počítáme s plnou přesností, směry zaokrouhlujeme na celé stupně.';
  const row=$('#steps');
  if(!row.children.length)row.innerHTML=steps.map(()=>'<button><small></small><b></b></button>').join('');
  steps.forEach(([k,a,name],i)=>{
   const b=row.children[i];b.firstChild.textContent=(i+1)+' · '+name;b.lastChild.textContent=k+' '+angle(a);b.setAttribute('aria-pressed',String(i===index));
  });
  const [k,a,,description,x]=steps[index];
  const highlight=row.children[index];
  if(highlight!==row.lastActive&&highlight.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   highlight.animate([{transform:'translateY(4px)',opacity:.6},{transform:'translateY(0)',opacity:1}],{duration:260});
  }
  row.lastActive=highlight;
  $('#explain').innerHTML='<b>'+ (index?steps[index-1][0]+' '+angle(steps[index-1][1])+op(x)+' ≈ ':'')+k+' '+angle(a)+'</b><br>'+description;
  $('#previous').disabled=index===0;$('#next').textContent=index===3?'Od začátku ↻':'Další krok →';
 }
 function paint(){
  diagram(c,'wind',{...o,result:flight(o),tab,progress});
 }
 function redraw(){
  const f=flight(o),n=tab==='north',wca=f.wca;
  select('mode',o.mode);select('view',tab);
  $('#course').parentNode.firstChild.textContent=titles[o.mode];
  for(const key of ['course','from','tas','speed','variation','deviation']){
   const v=o[key];showRange(key,v,['tas','speed'].includes(key)?v+' kt':['variation','deviation'].includes(key)?ew(v):angle(v));
  }
  $('#weather').hidden=n;$('#north').hidden=!n;$('#play').hidden=tab!=='motion';$('#drift').hidden=n;
  $('#drift').textContent=o.mode==='track'?'Vypnout opravu větru':'Držet zvolenou trať';
  $('#legend').innerHTML=n?'<i class="blue">T · zeměpisný</i><i class="orange">M · magnetický</i><i class="lav">C · kompasový</i><i class="mint">Nos</i>':'<i class="blue">Nos · TAS</i><i class="mint">Trať · GS</i><i class="orange">Vítr</i>';
  $('#stats').innerHTML=stats(['Trať TT',angle(f.track),'mint'],['Kurz TH',angle(f.heading),'blue'],['Kurz CH',angle(f.ch),'lav'],['Trať MT',angle(f.magTrack)],['Kurz MH',angle(f.magHeading),'orange'],['GS',num(f.gs)+' kt']);
  const hint=n?'Nos míří na '+angle(f.heading)+' zeměpisně. Po započtení VAR '+ew(o.variation)+' je to '+angle(f.magHeading)+' magneticky. S DEV '+ew(o.deviation)+' přečteš na kompasu '+angle(f.ch)+'.':
   'Snos '+labelSide(-wca)+' · WCA '+signed(wca)+'. '+(Math.abs(wca)<.05?'Nos a trať souhlasí. '+(o.speed?'Vítr mění jen rychlost vůči zemi.':'Bez větru se TAS rovná GS.'):o.mode==='track'?'Pro trať '+angle(f.track)+' namiř nos '+labelSide(wca)+' od trati.':'Nos míří na '+angle(f.heading)+', ale nad zemí letíš po trati '+angle(f.track)+'.');
  $('#meaning').textContent=hint;c.setAttribute('aria-label',hint);
  conversion(f);paint();
 }
 function pause(){stop?.();stop=null;$('#play').textContent='▶ Přelet'}
 function mode(k){
  const f=flight(o);o.course=norm(Math.round(k==='track'?f.track:k==='compass'?f.ch:f.heading));o.mode=k;redraw();
 }
 function view(k){
  tab=k;pause();progress=.54;if(tab==='north'&&o.mode==='compass')mode('heading');else redraw();
 }
 onGroup('view',view);onGroup('mode',mode);
 onGroup('path',k=>{direction=k;index=0;conversion(flight(o))});
 for(const key of Object.keys(o).slice(1))$('#'+key).oninput=e=>{o[key]=+e.target.value;redraw()};
 for(const b of all('#winds button'))b.onclick=()=>{
  const i=+b.dataset.wind,ref=o.mode==='compass'?flight(o).heading:o.course;
  o.from=norm(Math.round(ref+[0,-90,90,0,180][i]));o.speed=i?(o.speed||20):0;redraw();
 };
 for(const [id,v] of [['east',1],['west',-1],['zero',0]])$('#'+id).onclick=()=>{o.variation=14*v;o.deviation=8*v;redraw()};
 $('#drift').onclick=()=>{
  if(o.mode==='compass')o.course=norm(Math.round(flight(o).heading));
  o.mode=o.mode==='track'?'heading':'track';redraw();
 };
 $('#steps').onclick=e=>{const b=e.target.closest('button');if(b){index=all('#steps button').indexOf(b);conversion(flight(o))}};
 $('#previous').onclick=()=>{index=Math.max(0,index-1);conversion(flight(o))};
 $('#next').onclick=()=>{index=(index+1)%4;conversion(flight(o))};
 $('#adjust').onclick=()=>{view('north');$('#deck').scrollIntoView()};
 $('#reset').onclick=()=>{Object.assign(o,defaults);direction='to';select('path',direction);index=0;view('motion')};
 $('#play').onclick=()=>{
  if(stop){pause();return}
  if(progress===.54||progress>=1)progress=0;
  $('#play').textContent='Ⅱ Pauza';stop=animation(dt=>{progress=Math.min(1,progress+dt*flight(o).gs/750);paint();if(progress>=1)pause()});
 };
 function aim(p){if(p.r>8){o.course=norm(Math.round(p.a-(o.mode==='compass'?o.variation+o.deviation:0)));redraw()}}
 pointer(c,aim,aim);redraw();const cleanup=setup(redraw);
 return ()=>{stop?.();cleanup()};
}
