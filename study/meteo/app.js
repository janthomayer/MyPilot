import {fronts,scenes,observe} from './model.js';
import {fit,section,symbols} from './art.js';

const main=document.getElementById('app'),back=document.getElementById('back');
const home='./',catalog='#fronty';
let dispose,revision=0;
function heading(title,body,overline){
 document.title=title+' · MyPilot';
 main.innerHTML='<header class="heading"><div class="overline">'+overline+'</div><h1>'+title+'</h1><p>'+body+'</p></header>';
}
const sources='<details class="sources"><summary>Jak číst model a odkud vychází</summary>'+
 '<p>Používáme zjednodušené situace pro mírné šířky severní polokoule. Údaje letiště jsou zvolené pro výuku a mezi pěti okamžiky se plynule mění. Rozsah oblaků, proudění a srážek je schematický. Skutečný vývoj ovlivňuje vlhkost, stabilita vzduchu, reliéf i dráha tlakové níže.</p>'+
 '<p>Okluze je znázorněná klasickým modelem spojení dvou čel. Označení I. a II. druhu používáme pro porovnání dvou typických podob studené fronty. Oba typy se na běžné mapě značí stejně.</p>'+
 '<ul><li><a href="https://slovnik.ufa.cas.cz/heslo/948">ČMeS · studená fronta prvního druhu</a></li><li><a href="https://slovnik.ufa.cas.cz/heslo/947">ČMeS · studená fronta druhého druhu</a></li><li><a href="https://slovnik.ufa.cas.cz/heslo/936">ČMeS · okluzní fronta</a></li><li><a href="https://weather.metoffice.gov.uk/learn-about/weather/atmosphere/weather-fronts">Met Office · atmosférické fronty</a></li><li><a href="https://www.faa.gov/sites/faa.gov/files/FAA-H-8083-28B.pdf">FAA · Aviation Weather Handbook</a></li></ul></details>';
function preview(el,key,time){
 const w=el.clientWidth,h=el.clientHeight;
 if(!w||!h)return;
 const g=fit(el,w,h);
 section(g,w,h,observe(key,time),.12,true);
}
function marker(el,key){
 const g=fit(el,96,34);
 symbols(g,key,[[4,17],[92,17]],6.5);
}
function bindPreviews(){
 const redraw=()=>main.querySelectorAll('canvas').forEach(el=>{
  const {symbol,key,time}=el.dataset;
  if(symbol)marker(el,symbol);else preview(el,key,Number(time));
 });
 redraw();window.addEventListener('resize',redraw);
 dispose=()=>window.removeEventListener('resize',redraw);
}
function landing(){
 heading('Základy meteorologie','Poznej počasí, které vidíš z letiště i za letu.','Všeobecné létání');
 main.insertAdjacentHTML('beforeend',`
  <a class="landing card" href="${catalog}">
   <div class="vista"><canvas data-key="fast" data-time=".51" aria-hidden="true"></canvas></div>
   <div class="landingCopy">
    <div class="overline">4 typy front &nbsp; / &nbsp; 6 simulací</div>
    <h2>Atmosférické fronty</h2>
    <p>Co se stane, když se setká teplý a studený vzduch? Sleduj vývoj oblohy, změny tlaku a větru i to, jak se mění dohlednost na dráze.</p>
    <div class="chips"><span>Řez atmosférou</span><span>Mapa</span><span>Kokpit</span></div>
    <strong class="cta">Otevřít téma <span>→</span></strong>
   </div>
  </a>`);
 bindPreviews();
}
function catalogue(){
 heading('Atmosférické fronty','Fronta je přechodová zóna mezi dvěma vzduchovými hmotami. Na přízemní mapě ji vidíš jako čáru. V řezu je dobře vidět, že rozhraní pokračuje šikmo do výšky.','<a href="./">Základy meteorologie</a> &nbsp; / &nbsp; 01');
 main.insertAdjacentHTML('beforeend',`
  <section class="intro card"><h2>Proč na frontě vznikají mraky?</h2>
   <ol><li><b>Vzduch stoupá</b>Studenější a hustší vzduch se drží níž. Teplejší vzduch nad ním může vystupovat.</li>
    <li><b>Výstup ho ochladí</b>S výškou klesá okolní tlak. Stoupající vzduch se rozpíná a tím se ochlazuje.</li>
    <li><b>Voda kondenzuje</b>Při nasycení vznikají drobné kapky nebo ledové krystalky. Když dostatečně narostou, začnou vypadávat srážky.</li></ol>
  </section>
  <div class="row"><h2>Vyber frontu</h2><small>4 typy &nbsp; / &nbsp; 6 simulací</small></div>
  <div class="catalog">${fronts.map((f,i)=>`
    <a class="card lesson" href="#${f.id}" style="--accent:${f.color}">
     <div class="cover"><canvas class="art" data-key="${f.keys[0]}" data-time="${[.35,.61,.53,.45][i]}" aria-hidden="true"></canvas>
      <canvas class="symbol" data-symbol="${f.keys[0]}" aria-hidden="true"></canvas></div>
     <div class="copy"><h3>${f.name}</h3><b>${f.lead}</b><p>${f.short}</p>
     ${f.keys.length>1?'<div class="chips">'+f.keys.map(k=>'<span>'+scenes[k].label+'</span>').join('')+'</div>':''}
     <strong class="cta">Spustit simulaci <span>→</span></strong></div>
    </a>`).join('')}</div>
  ${sources}`);
 bindPreviews();
}
async function route(){
 const id=++revision;
 dispose?.();dispose=null;
 const hash=location.hash.slice(1),front=fronts.find(f=>f.id===hash);
 back.href=front?catalog:hash==='fronty'?home:'../../#study';
 back.textContent='← '+(front?'Všechny fronty':hash==='fronty'?'Meteorologie':'Přehled Study');
 if(front){
  document.title=front.name+' · MyPilot';
  main.innerHTML='<p role="status">Načítám simulaci…</p>';
  try{
   const {mount}=await import('./player.js');
   if(id!==revision)return;
   dispose=mount(main,front,sources);
  }catch(e){
   if(id!==revision)return;
   main.innerHTML='<p>Simulaci se nepodařilo načíst. <a href="#fronty">Přejít na výběr front</a></p><button>Načíst znovu</button>';
   main.querySelector('button').onclick=()=>location.reload();
   console.error(e);
  }
 }else if(hash==='fronty')catalogue();else landing();
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();
