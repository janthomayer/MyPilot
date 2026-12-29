import {root,heading,all} from './ui.js';
import {diagram} from './drawing.js';
import {flight} from './math.js';

const topics=[
 ['zaklady','Základy navigace','Otoč letadlo na kompasu a přeleť hranici ATZ. Rozlišíš, kde právě jsi a kam letíš.','Kompas a letiště',()=>import('./basics.js').then(m=>m.basics)],
 ['kurz','Od mapy ke kompasu','Vyzkoušej boční vítr. Sleduj snos a převeď trať na kurz s deklinací a deviací.','Vítr a tři severy',()=>import('./course.js').then(m=>m.course)],
 ['e6b','Mechanický Flight Computer','Nastav první výpočet a nauč se pracovat s oběma stranami mechanického E6-B.','15 lekcí a simulátor',()=>import('./computer.js').then(m=>m.computer)]
];
function dashboard(){
 heading('Základy letecké navigace','Od světových stran přes první let ve větru až po výpočet vlastního navigačního úseku.');
 root.insertAdjacentHTML('beforeend','<div class="topics">'+topics.map(([key,title,desc,sub],i)=>`
  <a class="card topic" href="#${key}">
   <div class="preview"><canvas aria-hidden="true"></canvas></div>
   <div class="description"><div class="overline">0${i+1} &nbsp; / &nbsp; ${sub}</div>
   <h2>${title}</h2><p>${desc}</p><strong>Otevřít téma <span>→</span></strong></div>
  </a>`).join('')+'</div>');
 const [one,two,three]=all('canvas');
 const o={mode:'track',course:60,from:330,tas:92,speed:40,variation:4,deviation:-2,progress:.4,tab:'triangle'};
 // A lightweight vector thumbnail keeps the E6-B simulator off the initial load.
 const dial=(g,r,offset,inside)=>{
  for(let i=100;i<1000;i+=i<300?2:5){
   const a=2*Math.PI*Math.log10(i/100)+offset;
   g.save();g.rotate(a);
   const major=i<200?i%10===0:i<400?i%20===0:i%50===0;
   g.fillStyle=inside&&i===600?'#af3a1c':'#192e3e';
   g.fillRect(-1,-r,major?3:1.6,(major?22:10)*(inside?1:-1));
   if(major){g.font='bold 17px sans-serif';g.fillText(i/10,0,-r+(inside?39:-39))}
   g.restore();
  }
 };
 const preview=()=>{
  diagram(one,'rose',{heading:46});diagram(two,'wind',{...o,result:flight(o)});
  three.width=three.height=600;const g=three.getContext('2d');g.translate(300,300);
  g.textAlign='center';g.textBaseline='middle';
  for(const [r,col] of [[290,'#b3b4a9'],[282,'#fff8e4'],[225,'#dcd7c5'],[174,'#f3edda']]){
   g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle=col;g.fill();g.strokeStyle='#756f5b';g.lineWidth=2;g.stroke();
  }
  dial(g,227,0,false);dial(g,223,1.02,true);
  g.font='bold 64px sans-serif';g.fillStyle='#102239';g.fillText('E6-B',0,-66);
  g.font='bold 24px sans-serif';g.fillStyle='#b44225';g.fillText('▲  60   /   1 h',0,80);
  g.fillStyle='#b19157';g.beginPath();g.arc(0,0,19,0,Math.PI*2);g.fill();g.stroke();
  g.rotate(1.7);g.fillStyle='#008f744d';g.fillRect(-17,-297,34,136);g.fillStyle='#008171';g.fillRect(-1,-297,3,136);
 };
 preview();window.addEventListener('resize',preview);
 return ()=>window.removeEventListener('resize',preview);
}
let dispose,version=0;
async function render(){
 const id=++version,topic=topics.find(([k])=>location.hash==='#'+k);
 dispose?.();dispose=null;
 const back=document.querySelector('#back');
 back.textContent=topic?'← Zpět na navigaci':'← Přehled Study';back.href=topic?'./':'../../#study';
 document.title=(topic?topic[1]:'Základy letecké navigace')+' · MyPilot';
 window.scrollTo(0,0);
 if(!topic){dispose=dashboard();return}
 root.innerHTML='<p role="status">Načítám téma…</p>';
 try{
  const open=await topic[4]();
  if(id===version)dispose=open();
 }catch(err){
  if(id===version)root.innerHTML='<p>Téma se nepodařilo načíst. <a class="next" href="">Zkusit znovu</a></p>';
  console.error(err);
 }
}
window.addEventListener('hashchange',render);
render();
