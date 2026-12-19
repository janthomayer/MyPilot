/* Rich single-chapter rendering. Book text and images are loaded from the signed-in user's study records. */
(()=>{
'use strict';
const add=(parent,tag,cls='',text='')=>{
  const e=document.createElement(tag);if(cls)e.className=cls;
  if(text)e.textContent=text;parent.append(e);return e;
};
function prose(parent,value){
  for(const [i,t] of String(value||'').split('**').entries()){
    const dst=i%2?add(parent,'b'):parent;
    for(const [j,part] of t.split('C_L').entries()){
      if(j){dst.append('C');add(dst,'sub','','L')}
      dst.append(part);
    }
  }
}
function button(parent,label,fn,cls=''){
  const b=add(parent,'button',cls,label);b.type='button';b.onclick=fn;return b;
}
const fmt=(n,d=1)=>n.toLocaleString('cs-CZ',{maximumFractionDigits:d});
function paper(canvas,h){
  const W=600,k=2;
  canvas.width=W*k;canvas.height=h*k;
  const g=canvas.getContext('2d');g.scale(k,k);
  g.lineCap='round';g.lineJoin='round';
  function line(a,b,x,y,color,width=2,dash=[]){
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.moveTo(a,b);g.lineTo(x,y);g.stroke();g.setLineDash([]);
  }
  function arrow(a,b,x,y,color,width=3){
    line(a,b,x,y,color,width);const angle=Math.atan2(y-b,x-a);
    for(const da of [-.48,.48])line(x,y,x-11*Math.cos(angle+da),y-11*Math.sin(angle+da),color,width);
  }
  function label(t,x,y,color='#e7f2ff',align='left',size=21){
    g.fillStyle=color;g.textAlign=align;g.font='600 '+size+'px system-ui';g.fillText(t,x,y);
  }
  function dot(x,y,c,r=5){g.beginPath();g.fillStyle=c;g.arc(x,y,r,0,Math.PI*2);g.fill()}
  return {g,line,arrow,label,dot};
}
const blue='#7eceff',mint='#6ee7c4',gold='#ffd082',gray='#849fbb',red='#ff9f91';
function control(p,t,min,max,step,v,unit,update){
  const l=add(p,'label','tb-slider');add(l,'span','',t);const o=add(l,'output');
  const i=add(l,'input');i.type='range';i.min=min;i.max=max;i.step=step;i.value=v;
  i.setAttribute('aria-label',t);
  const show=()=>{o.textContent=fmt(+i.value,2)+unit;i.setAttribute('aria-valuetext',o.textContent)};
  i.oninput=()=>{show();update()};show();
  return {get value(){return +i.value},set value(x){i.value=x;show()}};
}
function demo(el,kind){
  const names={incidence:'Jak se mění úhel náběhu',drag:'Kdy se oba odpory vyrovnají?',bank:'Co s pádovou rychlostí udělá náklon?',flaps:'Co mění klapka na profilu?'};
  if(!names[kind])return;
  const box=add(el,'figure','tb-demo');add(box,'h5','',names[kind]);
  const c=add(box,'canvas');c.setAttribute('role','img');
  const inputs=add(box,'div','tb-controls'),out=add(box,'figcaption');
  const report=t=>{out.textContent=t;c.setAttribute('aria-label',names[kind]+'. '+t)};
  const rad=Math.PI/180;
  if(kind==='incidence'){
    const {g,line,arrow,label,dot}=paper(c,286);
    const chord=control(inputs,'Sklon tětivy',-5,17,1,-1,'°',paint);
    const path=control(inputs,'Sklon dráhy',-12,12,1,-9,'°',paint);
    const actions=add(inputs,'div','tb-presets');
    for(const [t,a,b] of [['Stoupání · 3°',11,8],['Klesání · 8°',-1,-9],['Pomalý let v horizontu · 12°',12,0]]){
      button(actions,t,()=>{chord.value=a;path.value=b;paint()});
    }
    function paint(){
      const a=chord.value,b=path.value,alpha=a-b;
      g.clearRect(0,0,600,286);
      label('Tětiva',18,29,gold);label('Nabíhající proud',580,29,blue,'right');
      const x=140,y=133;
      line(15,y,579,y,gray,1.4,[5,6]);
      g.save();g.translate(x,y);g.rotate(a*rad);
      g.beginPath();g.moveTo(0,0);g.bezierCurveTo(8,-42,134,-53,390,0);
      g.bezierCurveTo(215,-4,30,31,0,0);g.closePath();g.fillStyle='#324e68';g.fill();g.strokeStyle='#cee6fa';g.lineWidth=2;g.stroke();
      line(0,0,403,0,gold,3);g.restore();
      g.save();g.translate(x,y);g.rotate(b*rad);
      arrow(-119,0,-12,0,blue,4);line(0,0,430,0,blue,2.4,[9,5]);g.restore();
      if(alpha){
        g.beginPath();g.arc(x,y,118,b*rad,a*rad,alpha<0);g.lineWidth=4;g.strokeStyle=mint;g.stroke();
      }
      dot(x,y,'#fff',4);
      label('α = '+a+'° − ('+b+'°) = '+alpha+'°',300,271,mint,'center',24);
      report((alpha===0?'Proud je rovnoběžný s tětivou. ':alpha<0?'Úhel je záporný. ':alpha>=15?'U mnoha profilů už může být proud výrazně odtržený. ':'')+
        'Úhel náběhu je '+alpha+'°. Změň jen sklon dráhy a sleduj rozdíl. Schéma ukazuje geometrii, samo neurčuje mez přetažení.');
    }
    paint();
  }else if(kind==='drag'){
    const {g,line,label,dot}=paper(c,321);
    const speed=control(inputs,'Rychlost vůči optimu',60,180,5,100,' %',paint);
    function paint(){
      const r=speed.value/100,di=1/(r*r),dp=r*r;
      const X=x=>44+(x-.6)*440,Y=y=>270-63*y;
      g.clearRect(0,0,600,321);
      label('Indukovaný',22,28,blue);label('Škodlivý',290,28,gold,'center');label('Celkový',575,28,mint,'right');
      for(const v of [1,2,3])line(X(.6),Y(v),X(1.8),Y(v),'#29415b',1.2);
      line(44,40,44,270,gray);line(44,270,578,270,gray);
      for(const v of [.6,1,1.4,1.8])label(Math.round(v*100)+' %',X(v),304,gray,'center',18);
      line(X(1),42,X(1),270,gray,1.5,[4,6]);line(X(r),41,X(r),270,'#fff',1.5);
      for(const [f,col] of [[x=>1/x**2,blue],[x=>x*x,gold],[x=>1/x**2+x*x,mint]]){
        g.strokeStyle=col;g.lineWidth=3.5;g.beginPath();
        for(let i=0;i<=120;i++){const x=.6+i/100;g.lineTo(X(x),Y(f(x)))}g.stroke();dot(X(r),Y(f(r)),col,6);
      }
      report('Při '+speed.value+' % rychlosti nejmenšího odporu je celkový odpor '+fmt(50*(di+dp))+' % minima. '+(r===1?'Obě složky se rovnají.':r<1?'Převažuje indukovaný odpor.':'Převažuje škodlivý odpor.')+' Jde o model pro stálý vztlak bez omezení pádem.');
    }
    paint();
  }else if(kind==='bank'){
    const {g,line,arrow,label}=paper(c,282);
    const bank=control(inputs,'Náklon',0,60,1,45,'°',paint);
    const vs=control(inputs,'Příklad Vₛ při 1 g',30,75,1,50,' kt',paint);
    function paint(){
      const phi=bank.value*rad,n=1/Math.cos(phi),x=225,y=161,dx=(y-59)*Math.tan(phi);
      g.clearRect(0,0,600,282);line(20,y,580,y,gray,1,[5,6]);
      if(dx>2){arrow(x,y,x,59,blue,2.8);arrow(x,59,x+dx,59,gold,2.8);line(x+dx,59,x+dx,y,gray,1,[4,5])}
      arrow(x,y,x+dx,59,mint,4);arrow(x,y,x,y+(y-59),red,4);
      g.save();g.translate(x,y);g.rotate(phi);line(-89,0,89,0,'#e1efff',8);g.beginPath();g.arc(0,0,12,0,Math.PI*2);g.fillStyle='#e1efff';g.fill();g.restore();
      label('Vztlak L',x+dx,36,mint,'center');label('Tíha W',x-17,261,red,'right');
      label('Násobek',461,143,gray,'center',18);label(fmt(n,2)+' g',461,193,'#fff','center',36);
      report('Při náklonu '+bank.value+'° vychází Vₛ přibližně '+fmt(vs.value*Math.sqrt(n))+' kt ('+fmt(vs.value*Math.sqrt(n)*1.852)+' km/h), tedy o '+fmt(100*(Math.sqrt(n)-1))+' % víc. Svislá složka vztlaku vyrovnává tíhu, vodorovná zatáčí. Hodnoty slouží jen k výuce.');
    }
    paint();
  }else{
    const {g,line,arrow,label}=paper(c,255);
    const actions=add(inputs,'div','tb-presets');
    const options=['Zasunuto','Jednoduchá','Fowlerova'];const buttons=options.map((t,i)=>button(actions,t,()=>paint(i)));
    function paint(k){
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
      g.clearRect(0,0,600,255);label('Příčný řez křídlem',22,30,blue);arrow(28,114,94,114,blue);
      line(104,114,562,114,gray,1.4,[7,5]);
      g.beginPath();g.moveTo(110,114);g.bezierCurveTo(118,62,255,60,395,95);g.lineTo(395,117);g.bezierCurveTo(282,118,123,145,110,114);g.fillStyle='#86bddf';g.fill();
      g.save();g.translate(k===2?440:397,k===2?122:96);g.rotate(k?31*rad:0);
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(55,4,125,18);g.quadraticCurveTo(53,21,0,21);g.closePath();g.fillStyle=gold;g.fill();g.restore();
      if(k===2)arrow(397,77,444,77,mint,3);
      label(options[k]+(k?' klapka':''),300,238,gold,'center');
      report(['Původní profil má malý odpor. Modrá šipka ukazuje směr proudu.','Odtoková část se vychyluje dolů a zvětšuje prohnutí profilu.','Pohyb dozadu zvětší plochu křídla. Výchylka dolů zároveň zvětšuje prohnutí.'][k]+' Nákres je schematický.');
    }
    paint(0);
  }
}
window.MyPilotIllustratedReader=function(root,book){
  root.classList.add('tb-reader');
  const controls=add(root,'aside','tb-toc');
  const head=add(controls,'div','tb-controls-head');
  const select=add(head,'select');select.setAttribute('aria-label','Přejít na téma');
  const find=add(head,'div','tb-find'),input=add(find,'input');
  input.placeholder='Č. otázky';input.inputMode='numeric';input.type='text';input.maxLength=4;input.setAttribute('aria-label','Číslo otázky z Wordu');
  const go=button(find,'Najít',lookup);
  const info=add(controls,'div','tb-info');info.setAttribute('role','status');
  const list=add(controls,'div','tb-index');
  const body=add(root,'div','tb-body');
  add(body,'p','tb-intro',book.intro);
  const content=new Map(),locations=[],pictures=new Map(),links=[];
  function navigate(elem){
    const y=n=>n?.getBoundingClientRect().height||0;
    const nav=y(document.getElementById('sections')),bar=window.matchMedia('(max-width: 930px)').matches?y(controls)+10:0;
    window.scrollBy({top:elem.getBoundingClientRect().top-nav-bar-18,behavior:'auto'});
  }
  function lookup(){
    const match=content.get(Number(input.value));
    if(!match){info.textContent='Zadej číslo otázky od 1 do '+content.size+'.';return}
    info.textContent='';input.blur();go.blur();
    const [details,row,topic,index]=match;
    details.open=true;select.selectedIndex=index;
    body.querySelectorAll('.tb-match').forEach(e=>e.classList.remove('tb-match'));
    row.classList.add('tb-match');
    navigate(row);
  }
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup()}};
  select.onchange=()=>{info.textContent='';navigate(locations[select.selectedIndex])};
  function anchor(name,elem){
    const i=locations.length;locations.push(elem);
    const opt=add(select,'option','',name);opt.value=String(i);
    links.push(button(list,name,()=>{info.textContent='';select.selectedIndex=i;navigate(elem)}));
  }
  for(const [index,s] of book.sections.entries()){
    const topic=add(body,'section','tb-topic');
    const title=add(topic,'h3','',s.title);anchor(s.title,title);
    for(const it of s.items){
      if(it.kind==='heading')add(topic,'h4','',it.s);
      else if(it.kind==='demo')demo(topic,it.key);
      else if(it.kind==='image'){
        const src=book.figures?.[it.key];if(!/^data:image\/(jpeg|png|webp);base64,/.test(src||''))continue;
        const fig=add(topic,'figure','tb-original');pictures.set(it.key,fig);
        const zoom=button(fig,'',()=>{const dialog=add(root,'dialog','tb-zoom');
          const close=button(dialog,'Zavřít',()=>dialog.close());const big=add(dialog,'img');big.src=src;big.alt=it.s;
          dialog.onclick=e=>{if(e.target===dialog)dialog.close()};dialog.onclose=()=>dialog.remove();dialog.showModal();close.focus();
        });zoom.setAttribute('aria-label','Zvětšit obrázek. '+it.s);
        const img=add(zoom,'img');img.src=src;img.alt=it.s;
        add(fig,'figcaption','',it.s);
      }else if(['note','formula','example'].includes(it.kind)){
        const box=add(topic,'div','tb-callout tb-'+it.kind);prose(add(box,'b'),it.label);prose(add(box,'p'),it.s);
      }else if(it.kind==='p')prose(add(topic,'p'),it.s);
    }
    if(!s.questions?.length)continue;
    const details=add(topic,'details','tb-questions');
    add(details,'summary','','Otázky z podkladu ('+s.questions.length+')');
    for(const q of s.questions){
      const row=add(details,'div','tb-question');content.set(q.n,[details,row,title,index]);
      add(row,'b','',q.n+'. '+q.q);add(row,'p','',q.a);
      if(q.figure)button(row,'K obrázku ↑',()=>{if(pictures.has(q.figure))navigate(pictures.get(q.figure))});
      button(row,'K výkladu ↑',()=>navigate(title));
    }
  }
  const sources=add(body,'section','tb-topic tb-sources');
  const heading=add(sources,'h3','','Zdroje a poznámky');anchor(heading.textContent,heading);
  add(sources,'p','',book.source);add(sources,'p','',book.sourceNote);
  for(const [name,url] of book.references||[]){
    if(!/^https:\/\//.test(url))continue;
    const a=add(sources,'a','',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  }
  add(sources,'p','tb-safety','Výukový materiál pro teorii PPL(A). Modelové příklady nejsou provozní údaje pro konkrétní letoun. Při výcviku používej platnou letovou příručku a postupy instruktora.');
  button(sources,'Zpět na začátek',()=>navigate(body));
  let last=-1;
  function track(){
    const threshold=(document.getElementById('sections')?.getBoundingClientRect().height||0)+(innerWidth<=930?controls.offsetHeight:0)+55;
    let active=0;
    for(let i=1;i<locations.length;i++){if(locations[i].getBoundingClientRect().top>threshold)break;active=i}
    if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4)active=locations.length-1;
    if(last===active)return;
    if(last>=0)links[last].removeAttribute('aria-current');
    select.selectedIndex=active;const link=links[active];link.setAttribute('aria-current','location');
    if(list.clientHeight&&link.offsetTop<list.scrollTop)list.scrollTop=link.offsetTop;
    else if(list.clientHeight&&link.offsetTop+link.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=link.offsetTop+link.offsetHeight-list.clientHeight;
    last=active;
  }
  const nav=document.getElementById('sections');
  const resize=()=>{root.style.setProperty('--tb-nav',(nav?.offsetHeight||0)+8+'px');track()};
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
  if(nav)observer?.observe(nav);
  const watch=new MutationObserver(()=>{if(!root.isConnected){window.removeEventListener('scroll',track);observer?.disconnect();watch.disconnect()}});
  watch.observe(document.getElementById('module'),{childList:true});
  window.addEventListener('scroll',track,{passive:true});resize();
};
})();
