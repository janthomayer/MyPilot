(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {initial,solve,example,integrate,clamp,views}=MPFlight;
const {ice,sky,gold,aqua,coral,angle,deg}=MPDraw;
const plane=MPDraw.renderer(()=>document.createElement('canvas'));
const lessons=MPLessons;
let s,opts,idx=0,playing=false,slow=false,live=false,last=0,raf=0,drag=null,knob=null;
let watch=[],lastKey='',sizes={};
function make(parent,tag,txt,cls=''){
  const el=document.createElement(tag);el.className=cls;
  if(txt!==undefined)el.textContent=txt;
  parent.append(el);return el;
}
function button(parent,txt,click,cls=''){
  const el=make(parent,'button',txt,cls);el.type='button';el.onclick=click;return el;
}
const pad=i=>String(i).padStart(2,'0');
const fmt=(n,d=1)=>n.toFixed(d).replace('.',',');
const signed=n=>Math.round(n*100)+' %';
const tell=(v,neg,pos,zero='Střed')=>Math.abs(v)<.005?zero:(v<0?neg:pos);
const side=v=>tell(v,'vlevo','vpravo','rovně');
const toggle=(el,b)=>el.setAttribute('aria-pressed',String(!!b));
const put=(el,txt)=>{if(el.textContent!==txt)el.textContent=txt};
const links=[];
let group,selectGroup;
lessons.forEach((l,i)=>{
  if(group!==l.group){
    group=l.group;make($('menu'),'div',group,'eyebrow');
    selectGroup=make($('picker'),'optgroup');selectGroup.label=group;
  }
  const link=make($('menu'),'a');link.href='#'+l.id;
  make(link,'span',pad(i+1));link.append(l.title);links.push(link);
  make(selectGroup,'option',pad(i+1)+' / '+lessons.length+'   ·   '+l.title).value=l.id;
});
function go(i){if(lessons[i])location.hash=lessons[i].id}
$('picker').onchange=e=>{location.hash=e.target.value};
$('prev').onclick=$('previous').onclick=()=>go(idx-1);
$('next').onclick=()=>go(idx+1);
function lesson(){
  idx=Math.max(0,lessons.findIndex(l=>l.id===location.hash.slice(1)));
  const l=lessons[idx];
  links.forEach((a,i)=>i===idx?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
  $('picker').value=l.id;
  $('count').textContent=pad(idx+1)+' / '+lessons.length;
  $('eyebrow').textContent=pad(idx+1)+'  /  '+l.subtitle;
  for(const key of ['title','task','what','why','tip','question'])$(key).textContent=l[key];
  document.title=l.title+' · Základy řízení letadla | MyPilot';
  $('prev').disabled=$('previous').disabled=idx===0;$('next').disabled=idx===lessons.length-1;
  $('fly').hidden=l.id==='sim';
  $('continue').href=lessons[idx+1]?'#'+lessons[idx+1].id:$('exitLesson').href;
  $('continue').textContent=lessons[idx+1]?lessons[idx+1].title+'  ›':'Dokončit lekci  ✓';
  $('choices').replaceChildren();$('feedback').textContent='';
  l.answers.forEach((answer,i)=>{
    const b=button($('choices'),answer,()=>{
      const ok=l.correct===i;
      for(const x of $('choices').children)x.className='';
      b.className=ok?'ok':'no';
      $('feedback').textContent=ok?'Správně. '+l.tip:'Zkus to ještě jednou. '+l.task;
      $('feedback').style.color=ok?aqua:gold;
    });
  });
  reset();
  window.scrollTo(0,0);
  const a=links[idx],rail=a.closest('aside');
  if(rail.offsetHeight&&(a.offsetTop<rail.scrollTop||a.offsetTop+a.offsetHeight>rail.scrollTop+rail.clientHeight))
    rail.scrollTop=a.offsetTop-rail.clientHeight*.5;
}
function camera(name){
  s.camera=name;opts.zoom=false;
  [opts.az,opts.el]=views[name]||views.oblique;
}
function reset(){
  playing=slow=live=false;last=0;drag=null;
  s=initial(lessons[idx].id);
  opts={axes:idx<3,forces:idx>=3,ghost:true,zoom:false};
  camera(s.camera);buildInputs();resize();
}
$('reset').onclick=reset;
$('camera').onchange=e=>{camera(e.target.value);update()};
for(const key of ['axes','forces','ghost','zoom']){
  $(key).onclick=()=>{opts[key]=!opts[key];update()};
}
const canvas=$('air');
canvas.onpointerdown=e=>{
  if(s.camera==='cockpit')return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,az:opts.az,el:opts.el};
};
canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  s.camera='custom';opts.az=(drag.az-(e.clientX-drag.x)*.6)%360;
  opts.el=clamp(drag.el+(e.clientY-drag.y)*.45,-80,90);
  update();
};
canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null};
canvas.ondblclick=()=>{camera(initial(s.id).camera);update()};
function manual(){
  playing=false;
  if(s.auto&&s.type==='sim'){
    const a=solve(s);
    Object.assign(s,{phi:a.phi,theta:a.theta,heading:a.heading,x:a.x,p:a.p,y:a.y,rate:0,coord:0,t:0});
  }
  s.auto=false;
  if(s.id!=='phases')s.time=0;
}
function change(key,value){
  manual();s[key]=value;
  if(s.type==='sim'&&!live&&key!=='v')s.coord=s.p-s.x*(s.diff?.21:.50);
  update();
}
function center(){
  manual();s.x=s.y=s.p=0;
  if(s.id==='trim')s.t=0;
  if(!live)s.coord=0;
  update();
}
$('center').onclick=center;
function range(key,label,min,max,step,display,ends){
  const container=make($('inputs'),'div');
  const top=make(container,'label',undefined,'setting');top.htmlFor='slider-'+key;
  make(top,'span',label);
  const read=make(top,'b');
  const el=make(container,'input');el.type='range';el.min=min;el.max=max;el.step=step;el.id=top.htmlFor;
  el.oninput=()=>change(key,Number(el.value));
  if(ends){const labels=make(container,'div',undefined,'ends');for(const end of ends)make(labels,'span',end)}
  watch.push(a=>{const val=a[key];el.value=val;put(read,display(val))});
}
function segment(options,selected,onchange,classes='',parent=$('inputs')){
  const bar=make(parent,'div',undefined,'segment '+classes);
  for(const [key,name] of options){
    const b=button(bar,name,()=>onchange(key));
    watch.push(a=>toggle(b,selected(a,key)));
  }
  return bar;
}
function stick(horizontal,vertical){
  const holder=make($('inputs'),'div',undefined,'stickWrap');
  const pad=make(holder,'div',undefined,'stick');
  pad.setAttribute('aria-label','Knipl. Tažením nebo šipkami měníš výchylku.');pad.setAttribute('role','group');pad.tabIndex=0;
  const labels=make(pad,'div');
  if(horizontal)for(const d of [-1,1]){
    const t=make(labels,'em',d<0?'L':'P');t.style.left=(50+d*43)+'%';t.style.top='50%';
  }
  if(vertical)for(const d of [-1,1]){
    const t=make(labels,'em',d<0?'Potlačit':'Přitáhnout');t.style.left='50%';t.style.top=(50+d*40)+'%';
  }
  knob=make(pad,'div',undefined,'knob');
  const apply=e=>{
    const r=pad.getBoundingClientRect();manual();
    const snap=n=>Math.abs(n)<.05?0:clamp(n);
    if(horizontal)s.x=snap((e.clientX-r.left-r.width/2)/(r.width/2-19));
    if(vertical)s.y=snap((e.clientY-r.top-r.height/2)/(r.height/2-19));
    if(s.type==='sim'&&!live)s.coord=s.p-s.x*(s.diff?.21:.50);
    update();
  };
  pad.onpointerdown=e=>{pad.focus({preventScroll:true});pad.setPointerCapture(e.pointerId);apply(e)};
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))apply(e)};
  pad.ondblclick=center;
  watch.push(a=>{
    knob.style.left='calc(50% + '+(horizontal?a.x*(pad.clientWidth/2-19):0)+'px)';
    knob.style.top='calc(50% + '+(vertical?a.y*(pad.clientHeight/2-19):0)+'px)';
  });
  if(!(horizontal&&vertical)){
    const k=horizontal?'x':'y';
    segment([[-1,horizontal?'Doleva':'Potlačit'],[0,'Střed'],[1,horizontal?'Doprava':'Přitáhnout']],
      (a,j)=>Math.abs(a[k]-j)<.01,j=>change(k,j),'',holder);
  }
  const read=make(holder,'div','','ends');
  watch.push(a=>put(read,'Knipl  '+[horizontal&&tell(a.x,'← ','→ ','')+signed(Math.abs(a.x)),vertical&&tell(a.y,'↑ ','↓ ','')+signed(Math.abs(a.y))].filter(Boolean).join('   ·   ')));
}
function pedals(){
  const turn=s.type==='turn';
  const bar=segment([[-1,'L · levý pedál'],[1,'P · pravý pedál']],(a,k)=>a.p*k>.01,k=>change('p',s.p*k>.01?0:k*.65),'pedals');
  // Fixed hit areas let a second tap return to neutral even after a large deflection.
  for(const [i,d] of [[0,-1],[1,1]]){
    const button=bar.children[i],label=button.textContent;
    button.textContent='';
    const face=make(button,'span',label);
    watch.push(a=>{
      const travel=d*a.p;
      face.style.transform='translateY('+(-travel*14)+'px)';
      face.dataset.move=Math.abs(travel)<.01?'':travel>0?'↑':'↓';
    });
  }
  range('p',turn?'Odchylka od souhry':'Pedály',-1,1,.01,p=>tell(p,'L ','P ','')+signed(Math.abs(p)));
}
function buildInputs(){
  const inputs=$('inputs');inputs.replaceChildren();watch=[];
  const id=s.id,sim=s.type==='sim';
  $('center').hidden=id==='phases';
  const view=$('simView');
  view.replaceChildren();view.hidden=!(sim||id==='phases');
  if(!view.hidden){
    segment([['flight','Přístroje'],['wings','Křidélka'],['tail','Ocas']],(a,k)=>a.inspector===k,k=>{s.inspector=k;update()},'',view);
  }
  $('effort').hidden=id!=='trim';
  if(id==='trim')watch.push(a=>$('effortMark').style.left=(50+49*clamp(a.effort/2.32))+'%');
  if(sim){
    const free=button(inputs,'▶ Volný let',()=>{manual();live=!live;last=0;if(live)knob.parentElement?.focus({preventScroll:true});update()},'primary');
    watch.push(()=>put(free,live?'Ⅱ Pozastavit let':'▶ Volný let'));
  }
  if(s.type==='roll'||s.type==='pitch'||sim)stick(s.type!=='pitch',s.type!=='roll');
  if(s.type==='yaw'||id==='adverse'||sim)pedals();
  if(['diff','adverse','ailerons','sim'].includes(id)){
    segment([[false,'Souměrná'],[true,'Diferenciální']],(a,k)=>a.diff===k,k=>change('diff',k));
  }
  if(id==='coupling')segment([[false,'Jen vybočení'],[true,'I klonění']],(a,k)=>a.coupled===k,k=>change('coupled',k));
  if(id==='trim'||sim){
    range('t','Trim',-1,1,.01,v=>tell(v,'DOWN ','UP ','')+signed(Math.abs(v)),['NOSE DN','NOSE UP']);
    if(!sim){
      segment([[true,'B23 · anti-servo'],[false,'Klasický trim']],(a,k)=>a.anti===k,k=>change('anti',k));
      button(inputs,'Odlehčit knipl',()=>change('t',clamp(s.y*(s.anti?1.32:1))));
    }
  }
  if(s.type==='turn'){
    segment([[-1,'↶ Levá'],[1,'Pravá ↷']],(a,k)=>a.dir===k,k=>{
      if(s.dir!==k)s.p=-s.p;
      change('dir',k);
    });
    range('bank',id==='phases'?'Cílový náklon':'Náklon',5,60,1,n=>Math.round(n)+'°');
    if(id!=='phases'){
      pedals();
      segment([[-1,'Skluz'],[0,'Souhra'],[1,'Výkluz']],(a,k)=>Math.sign(Math.abs(a.p)<.04?0:a.p*a.dir)===k,k=>change('p',s.dir*k*.56));
    }else{
      const panel=make(inputs,'div',undefined,'phaseInputs');
      const pad=make(panel,'div','', 'miniStick');
      const head=make(pad,'span');
      make(panel,'small','Knipl');
      const feet=make(panel,'div','','miniPedals');
      const left=make(feet,'span','L'),right=make(feet,'span','P');
      make(panel,'small','Pedály');
      watch.push(a=>{
        head.style.transform='translate('+a.x*23+'px,'+a.y*22+'px)';
        left.style.transform='translateY('+a.p*34+'px)';
        right.style.transform='translateY('+(-a.p*34)+'px)';
      });
      segment([[.15,'Uvedení'],[.5,'Ustálení'],[.85,'Vybrání']],(a,k)=>k===.15?a.time<.3:k===.5?a.time>=.3&&a.time<=.7:a.time>.7,
        k=>{playing=false;example(s,k);update()});
    }
  }
  if(sim||s.type==='turn'){
    range('v','Rychlost TAS',60,135,1,v=>v+' kt · '+Math.round(v*1.852)+' km/h');
  }
  if(sim)make(inputs,'p','Páka zůstává v nastavené poloze. Šipky ovládají knipl, A a D pedály, mezerník vycentruje řízení.','hint');
  if(id==='adverse')button(inputs,'Vyrovnat vybočení',()=>change('p',s.x*(s.diff?.21:.50)));
}
function legend(a){
  const items=[];
  if(a.camera==='cockpit')items.push([gold,'Příď'],[aqua,'Dráha letu']);
  else{
    if(opts.axes)items.push([coral,'Podélná'],['#6ce5a5','Příčná'],[sky,'Svislá']);
    if(!opts.axes||opts.forces)items.push([gold,'Řídicí plocha']);
    if(a.id==='trim')items.push([aqua,'Ploška']);
    if(opts.forces){
      if(a.turn)items.push([aqua,'Vztlak'],[sky,'Svislá složka'],[gold,'Vodorovná složka'],[coral,'Tíha']);
      else if(a.type==='roll'){
        if(Math.abs(opts.el)<78)items.push([aqua,'Vztlak']);
        items.push([coral,'Odpor']);
        if(a.id==='adverse')items.push([aqua,'Dráha'],[gold,'Příď']);
      }
      else if(a.type==='yaw')items.push([coral,'Síla na ocas'],[aqua,'Dráha'],[gold,'Příď']);
      else items.push([coral,'Změna síly'],[aqua,'Dráha'],[gold,'Osa trupu']);
    }
    if(opts.ghost)items.push([ice,'Neutrál']);
  }
  const k=JSON.stringify(items);if(k===lastKey)return;
  lastKey=k;$('key').replaceChildren();
  for(const [color,t] of items){const span=make($('key'),'span');make(span,'i').style.background=color;span.append(t)}
}
function describe(a){
  const rows=[],row=(title,value)=>rows.push([title,value]);
  let label='Co se děje',response='';
  if(a.turn){
    const {n,vs,radius,omega}=a.ref;
    const steady=Math.abs(a.phi)>.4&&a.type==='turn'&&!a.phase&&Math.abs(a.err)<.04;
    row('Náklon',angle(a.phi,true));
    if(a.phase||a.type==='sim'){
      row('Křidélka L / P',angle(a.left)+' / '+angle(a.right));
      row('Výškovka / směrovka',angle(a.elev)+' / '+angle(a.rud,true));
      row('Změna kurzu',angle(a.heading,true));
      if(a.type==='sim'){
        row('Rychlost klonění',angle(a.rate,true)+'/s');
        row('Sklon přídě',angle(a.theta));
      }else{
        row('Knipl do strany',tell(a.x,'L ','P ','')+signed(Math.abs(a.x)));
        row('Pedály',tell(a.p,'L ','P ','')+signed(Math.abs(a.p)));
      }
    }
    rows.push([null,steady?'Ustálená vodorovná zatáčka':'Pro srovnání při koordinované vodorovné zatáčce']);
    row('Poloměr',Number.isFinite(radius)&&radius<99999?Math.round(radius)+' m':'∞');
    row('Rychlost zatáčení',fmt(Math.abs(omega))+' °/s');
    row('Násobek',fmt(n,2)+' g');
    row('Pádová rychlost','+'+fmt((vs-1)*100)+' %');
    label=a.phase||(Math.abs(a.phi)<.3&&Math.abs(a.err)<.04?'Přímý směr':a.balance+(Math.abs(a.phi)<.3?'':' zatáčka'));
    if(a.phase)response=({
      'Uvedení':'Křidélka vytvářejí náklon, směrovka tlumí nežádoucí vybočení. Přitažení s náklonem roste.',
      'Ustálená zatáčka':'Křidélka jsou v modelu na středu. Náklon zůstává a směr letu se mění dál.',
      'Vybrání':'Knipl jde proti původnímu náklonu. Křídla se vrací do roviny, přitažení se zmenšuje.',
      'Přímý let':'Křídla jsou opět v rovině. Kurz je jiný než před zatáčkou.'
    })[a.phase];
    else if(a.type==='sim'&&!live)response='Nastav řízení a spusť Volný let. Pro automatický průlet použij Ukázku. V pauze lze prohlížet výchylky.';
    else if(Math.abs(a.err)<.04)response=Math.abs(a.phi)<.3?'Křídla jsou téměř vodorovně, kulička je uprostřed.':'Kulička je uprostřed. Vodorovná složka vztlaku zakřivuje dráhu '+side(a.phi)+'.';
    else if(Math.abs(a.phi)<.3)response='Příď je vybočená '+side(a.err)+'. Kulička je '+side(a.ball)+'.';
    else response='Kulička je '+side(a.ball)+(a.err*a.phi<0?', uvnitř zatáčky. Příď míří ven z oblouku.':', vně zatáčky. Příď míří dovnitř oblouku.');
  }else if(a.type==='roll'){
    row('Levé křidélko',angle(a.left));row('Pravé křidélko',angle(a.right));
    row('Náklon v ukázce',angle(a.phi,true));
    if(a.id==='adverse'||a.id==='diff')row('Vybočení přídě',angle(a.psi,true));
    response=Math.abs(a.x)<.005?'Křidélka jsou v neutrálu. Přesuň knipl na jednu stranu.':
      (a.x>0?'Pravé':'Levé')+' křidélko jde nahoru, ale '+(a.x>0?'pravé':'levé')+' křídlo klesá. Na druhém křídle vztlak roste.';
    if(Math.abs(a.x)>.005&&a.id==='diff')response+=a.diff?' Výchylka nahoru je větší.':' Obě výchylky mají stejnou velikost.';
    if(a.id==='adverse')response=Math.abs(a.err)<.015?'Příď je v ose původního směru. Účinek směrovky a rozdílu odporu se vyrovnává.':
      'Příď míří '+side(a.err)+'. '+(a.err*a.x<0?'Větší odpor na stoupajícím křídle stáčí příď proti klonění. Přidávej postupně '+(a.x>0?'pravý':'levý')+' pedál.':'Nyní převládá účinek směrovky.');
  }else if(a.type==='pitch'){
    row('Výškovka',angle(a.elev));row('Poloha přídě',angle(a.theta));
    response=tell(a.y,'Potlačení sklopí odtokovou hranu dolů. Ocas jde nahoru a příď dolů.','Přitažení zvedne odtokovou hranu. Ocas jde dolů a příď se zvedá.','Výškovka je v neutrálu. Přitáhni tahem dolů na obrazovce.');
    if(a.id==='trim'){
      row('Ploška vůči výškovce',angle(a.tab));
      row('Síla v ruce',Math.abs(a.effort)<.02?'Vyváženo':a.effort>0?'Táhnout':'Tlačit');
      const mag=Math.abs(a.effort);
      response=mag<.02?'Knipl je v této poloze silově vyvážený.':(mag>.65?'Výrazně ':mag>.25?'Stále ':'Lehce ')+(a.effort>0?'táhneš. Posuň trim k NOSE UP.':'tlačíš. Posuň trim k NOSE DN.');
      if(mag>=.02&&Math.abs(a.t)>.99&&a.t*a.effort>0)response='Při této poloze kniplu už rozsah modelového trimu nestačí. Zkus menší výchylku.';
      response+=a.anti?' Ploška reaguje na knipl i na trim.':' Ploška vůči výškovce reaguje jen na trim.';
    }
  }else{
    row('Směrovka',angle(a.rud,true));row('Příď',angle(a.psi,true));row('Pohyb ocasu',side(-a.psi));
    if(a.id==='coupling')row('Vedlejší náklon',angle(a.phi,true));
    response=Math.abs(a.p)<.005?'Pedály jsou vyrovnané, směrovka je v neutrálu.':
    (a.p>0?'Pravý':'Levý')+' pedál vychýlí směrovku '+side(a.p)+'. Ocas se posune '+side(-a.p)+' a příď se stočí '+side(a.p)+'.';
    if(a.id==='coupling'&&a.coupled&&Math.abs(a.p)>.005)response+=' Navíc vzniká náklon '+side(a.phi)+'.';
  }
  const box=$('readings');
  if(box.children.length!==rows.length||rows.some(([key],i)=>box.children[i]?.dataset.label!==(key||''))){
    box.replaceChildren();
    for(const [key] of rows){
      const el=make(box,'div',undefined,key?'row':'hint');el.dataset.label=key||'';
      if(key){make(el,'span',key);make(el,'b')}
    }
  }
  rows.forEach(([key,value],i)=>put(key?box.children[i].lastChild:box.children[i],value));
  put($('stateLabel'),label);put($('response'),response);
  $('detail').setAttribute('aria-label',rows.map(([k,v])=>[k,v].join(' ')).join('. '));
}
function resize(){
  for(const id of ['air','detail']){
    const el=$(id),r=el.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,2.25);
    if(!r.width||!r.height)return;
    const h=el.clientHeight;
    el.width=Math.round(r.width*dpr);el.height=Math.round(h*dpr);
    const g=el.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
    g.lineJoin='round';g.lineCap='round';sizes[id]=[g,r.width,h];
  }
  update();
}
function update(){
  if(!sizes.air||!sizes.detail)return;
  const a=solve(s);
  for(const fn of watch)fn(a);
  for(const key of ['axes','forces','ghost','zoom']){
    toggle($(key),opts[key]);$(key).disabled=s.camera==='cockpit';
  }
  $('camera').value=s.camera;$('orbit').hidden=s.camera==='cockpit'||opts.zoom;
  $('scrub').value=1000*s.time;
  put($('play'),playing?'Ⅱ Pauza':s.time>0&&s.time<1?'▶ Pokračovat':'▶ Ukázka');
  toggle($('slow'),slow);
  legend(a);describe(a);
  const [g,w,h]=sizes.air;
  g.clearRect(0,0,w,h);plane(g,w,h,a,opts);
  const [q,dw,dh]=sizes.detail;
  q.clearRect(0,0,dw,dh);MPInstruments.details(q,dw,dh,a,opts.ghost);
  if((live||playing)&&!raf)raf=requestAnimationFrame(tick);
}
function tick(now){
  raf=0;if(!live&&!playing)return;
  if(last&&now-last<31){raf=requestAnimationFrame(tick);return}
  const dt=last?Math.min(.1,(now-last)/1000)*(slow?.25:1):0;last=now;
  if(live)integrate(s,dt);
  else{
    const f=Math.min(1,s.time+dt/((s.id==='phases'||s.id==='sim')?16:9));
    example(s,f);if(f===1)playing=false;
  }
  update();
}
function seek(f){
  live=playing=false;s.auto=true;last=0;
  example(s,f);update();
}
$('scrub').oninput=e=>seek(Number(e.target.value)/1000);
$('play').onclick=()=>{
  live=false;
  if(playing)playing=false;
  else{
    s.auto=true;
    if(s.time>=1||!s.time)example(s,0);
    playing=true;last=0;
  }
  update();
};
$('step').onclick=()=>seek(s.time>=1?0:Math.min(1,s.time+.025));
$('slow').onclick=()=>{slow=!slow;update()};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea,a,summary'))return;
  if(e.target.matches('button')&&e.code==='Space')return;
  const sim=s.type==='sim';
  if(e.code==='Space'&&s.id!=='phases'){e.preventDefault();center();return}
  let axis,step;
  if((sim||s.type==='roll')&&['ArrowLeft','ArrowRight'].includes(e.key)){axis='x';step=e.key==='ArrowRight'?.1:-.1}
  if((sim||s.type==='pitch')&&['ArrowUp','ArrowDown'].includes(e.key)){axis='y';step=e.key==='ArrowDown'?.1:-.1}
  if((sim||s.type==='yaw'||s.id==='adverse'||s.type==='turn'&&s.id!=='phases')&&['KeyA','KeyD'].includes(e.code)){axis='p';step=e.code==='KeyD'?.1:-.1}
  if(axis){e.preventDefault();change(axis,clamp(Math.round((s[axis]+step)*100)/100))}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){playing=live=false;last=0;update()}
});
window.addEventListener('resize',resize);
window.addEventListener('hashchange',lesson);
lesson();
if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe($('viewport'));
})();
