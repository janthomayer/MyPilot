import {clamp,delta,norm} from './math.js';
export const root=document.querySelector('#app');
export const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
export const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const group=(id,items,active,label)=>'<div class="seg" id="'+id+'" role="group" aria-label="'+label+'">'+items.map(([k,v])=>'<button data-value="'+k+'" aria-pressed="'+(k===active)+'">'+v+'</button>').join('')+'</div>';
export function select(id,key){
 all('#'+id+' button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===String(key))));
}
export function onGroup(id,fn){
 $('#'+id).onclick=e=>{const b=e.target.closest('button');if(b){select(id,b.dataset.value);fn(b.dataset.value)}};
}
export function range(key,label,value,min=0,max=359,step=1){
 return '<label class="control"><span>'+label+'</span><output id="out-'+key+'" for="'+key+'"></output><input type="range" id="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
}
export function showRange(k,n,value){
 const slider=$('#'+k);slider.value=n;
 slider.style.setProperty('--pos',(100*(n-slider.min)/(slider.max-slider.min))+'%');
 $('#out-'+k).textContent=value;slider.setAttribute('aria-valuetext',value);
}
export function heading(title,body,section){
 root.innerHTML='<header class="heading"><div class="overline">'+(section?'<a href="./">Navigace</a> &nbsp; / &nbsp; '+section:'Všeobecné létání')+'</div><h1>'+title+'</h1><p>'+body+'</p></header>';
}
export const panel=(name,body)=>'<section class="card info"><h2>'+name+'</h2>'+body+'</section>';
export const fullButton='<button id="full" aria-label="Celá obrazovka" title="Celá obrazovka">⛶</button>';
export function setup(draw){
 const deck=$('#deck'),full=$('#full'),c=$('#plot');
 function expand(on){
  deck.classList.toggle('expanded',on);
  document.body.classList.toggle('locked',on);
  full.setAttribute('aria-label',on?'Zavřít celou obrazovku':'Celá obrazovka');
  full.title=full.getAttribute('aria-label');full.textContent=on?'×':'⛶';deck.scrollTop=0;draw();
 }
 const sync=()=>expand(document.fullscreenElement===deck);
 const escape=e=>{if(e.key==='Escape'&&!document.fullscreenElement&&deck.classList.contains('expanded'))expand(false)};
 full.onclick=async()=>{
  if(document.fullscreenElement===deck)return document.exitFullscreen();
  if(deck.classList.contains('expanded'))return expand(false);
  try{if(deck.requestFullscreen)await deck.requestFullscreen();else expand(true)}
  catch{expand(true)}
 };
 const observer=window.ResizeObserver?new ResizeObserver(draw):null;
 observer?.observe(c);window.addEventListener('resize',draw);
 document.addEventListener('fullscreenchange',sync);document.addEventListener('keydown',escape);
 return ()=>{
  observer?.disconnect();window.removeEventListener('resize',draw);
  document.removeEventListener('fullscreenchange',sync);document.removeEventListener('keydown',escape);
  document.body.classList.remove('locked');
 };
}
// Pointer coordinates use the same normalized square as the canvas drawing.
export function pointer(c,onStart,onMove,onEnd=()=>{}){
 let id=null;
 const point=e=>{
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*600/r.width-300,y=(e.clientY-r.top)*600/r.height-300;
  return {x,y,a:norm(Math.atan2(x,-y)*180/Math.PI),r:Math.hypot(x,y)};
 };
 c.onpointerdown=e=>{
  if(id!==null||e.button!==0)return;
  id=e.pointerId;c.setPointerCapture(id);onStart(point(e));
 };
 c.onpointermove=e=>{if(e.pointerId===id)onMove(point(e))};
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(e.pointerId===id){id=null;onEnd()}};
}
export function animation(step){
 let frame,last=0,active=true;
 function loop(now){
  if(!last||now-last>=30){const dt=last?Math.min((now-last)/1000,.25):0;last=now;step(dt)}
  if(active)frame=requestAnimationFrame(loop);
 }
 frame=requestAnimationFrame(loop);
 return ()=>{active=false;cancelAnimationFrame(frame)};
}
