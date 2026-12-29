import {angle,norm,clamp,direction,compass,bearing,polar,sum,intersections} from './math.js';
import {diagram} from './drawing.js';
import {root,$,all,group,onGroup,range,showRange,heading,panel,select,fullButton,setup,pointer,animation} from './ui.js';

export function basics(){
 heading('Základy navigace','Začni světovými stranami. Potom si na mapě vyzkoušej, odkud do zóny přilétáš a kudy ji opouštíš.','01');
 root.insertAdjacentHTML('beforeend',`
 <section class="card deck" id="deck">
  <div class="toolbar">${group('page',[['rose','Kompas'],['atz','Letiště a ATZ']],'rose','Výběr ukázky')}${fullButton}</div>
  <div class="workspace">
   <div class="visual"><canvas id="plot" role="img"></canvas><div class="legend" id="legend"></div></div>
   <div class="controls">
    <div id="rose">
     <div class="overline">Kompasová růžice</div>
     <h2 id="roseName"></h2>
     <p>Chyť letadlo a táhni prstem po kruhu. Nahoře je sever. Stupně počítáš po směru hodinových ručiček.</p>
     ${range('nose','Směr nosu',45)}
     <div class="octants">${compass.map(([id,n],i)=>'<button data-az="'+i*45+'"><b>'+id+' · '+angle(i*45)+'</b><small>'+n+'</small></button>').join('')}</div>
     <div class="tip" id="reciprocal"></div>
     <button id="toAtz" class="primary">Vyzkoušet na letišti →</button>
    </div>
    <div id="atz" hidden>
      ${group('mode',[['in','Přílet'],['out','Odlet'],['free','Volně']],'in','Pohyb v ATZ')}
      <h2 id="loc"></h2><p id="where"></p>
      <div id="preset">${range('az','Bod na hranici ATZ',0)}${range('skew','Odchylka od přímého směru',0,-65,65)}
      <div class="chips" id="examples"><button data-in="0">Ze severu</button><button data-out="225">Na jihozápad</button><button data-in="90" data-skew="-35">Šikmo z východu</button></div>
      </div>
      <div id="manual" hidden>${range('track','Směr letu',180)}<p>Posouvej letadlo po mapě. Posuvníkem změň, kam poletí. Značky ukazují průsečíky přímky s hranicí ATZ.</p></div>
      <div class="tip" id="event"></div>
      <div class="row"><button id="run" class="primary">▶ Přehrát</button><button id="reset">Na začátek</button></div>
    </div>
   </div>
  </div>
 </section>
 <div class="twocol">
  ${panel('Jak si směry zapamatovat','<p>Na mapě se severem nahoře máš vpravo východ (E), dole jih (S) a vlevo západ (W). Sever můžeš zapsat jako 000° i 360°. Úhel 090° čti jako devadesát stupňů.</p><p>Při letu na jih máš východ po levé ruce. Otáčíš se ty, světové strany zůstávají na místě.</p>')}
  ${panel('Poloha a směr letu','<p>Poloha odpovídá na „kde jsem vůči letišti“. Směr letu říká, kam se pohybuji. Když jsi přesně severně od letiště a letíš přímo k němu, tvoje trať je 180°.</p><p>Pro názornost tu letíme bez větru a s nulovou deklinací i deviací. Ve skutečnosti může kompas ukazovat jiné číslo.</p>')}
 </div>
 ${panel('ATZ · letištní provozní zóna','<p>Kruh představuje modelovou ATZ kolem neřízeného letiště. U příletu rozliš polohu před vstupem do zóny a místo zamýšleného vstupu do okruhu. U odletu rozliš opuštění okruhu a opuštění ATZ. V ukázce sledujeme jen hranici zóny.</p><p>Trajektorie slouží k výuce orientace. Skutečné hranice, okruhy a postupy ověř pro konkrétní letiště ve <a href="https://aim.rlp.cz/vfrmanual/actual/enr_2_cz.html">VFR příručce ČR</a>.</p>')}
 <a class="next" href="#kurz">Další téma · Od mapy ke kompasu →</a>`);
 let tab='rose',nose=45,mode='in',az=0,skew=0,track=180,pos=[0,1.3],t=0,stop;
 const c=$('#plot');
 function redraw(){
  if(tab==='rose'){
   const [id,name]=direction(nose);
   $('#roseName').textContent=angle(nose)+' · '+name+' ('+id+')';
   $('#reciprocal').textContent='Opačný směr je '+angle(nose+180)+' · '+direction(nose+180)[1]+'. Otočíš se o půl kruhu, tedy o 180°.';
   showRange('nose',nose,angle(nose));
   all('.octants button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.az===nose)));
   c.setAttribute('aria-label','Kompas. Letadlo míří '+direction(nose)[4]+', '+angle(nose));
   diagram(c,'rose',{heading:nose});
   return;
  }
  if(mode!=='free'){
   const inbound=mode==='in';
   track=norm(az+(inbound?180:0)+skew);
   const shift=inbound?-.36+t*1.08:-.7+t*1.08;
   pos=sum(polar(az),polar(track,shift));
  }
  const d=Math.hypot(...pos),a=bearing(pos),hits=intersections(pos,track);
  const title=d<.02?'Nad letištěm':direction(a)[2]+' od letiště';
  $('#loc').textContent=title[0].toUpperCase()+title.slice(1);
  $('#where').textContent=(d<.02?'':('Poloha '+angle(a)+' · '+(Math.abs(d-1)<.01?'hranice ATZ':d<1?'uvnitř ATZ':'vně ATZ')+'. '))+'Letíš '+direction(track)[4]+' po trati '+angle(track)+'.';
  const hit=hits.find(v=>mode==='free'?v.s>=-.002:v.entry===(mode==='in'));
  $('#event').textContent=hit?(hit.entry?'Vstup '+direction(hit.az)[3]:'Výstup '+direction(hit.az)[4])+' · '+angle(hit.az)+' od letiště. '+(mode==='free'?'Směr nosu můžeš měnit nezávisle na poloze.':skew?'Trať protíná hranici šikmo. Samotný kurz proto k určení polohy nestačí.':mode==='in'?'Při přímém příletu se směr letu a směr od letiště liší o 180°.':'Při přímém odletu oba směry souhlasí.'):'Při tomto směru před tebou není žádné překročení hranice ATZ.';
  c.setAttribute('aria-label',$('#where').textContent+' '+$('#event').textContent);
  showRange('az',az,angle(az));showRange('skew',skew,skew===0?'Přímo':Math.abs(skew)+'° '+(skew>0?'vpravo':'vlevo'));
  showRange('track',track,angle(track));diagram(c,'atz',{mode,track,pos});
 }
 function pause(){
  stop?.();stop=null;$('#run').textContent=mode!=='free'&&t>=1?'↻ Znovu':'▶ Přehrát';
 }
 function changeMode(m){
  pause();mode=m;t=0;select('mode',m);$('#preset').hidden=m==='free';$('#manual').hidden=m!=='free';
  if(m==='free'){pos=[.77,1.05];track=195}
  $('#run').textContent='▶ Přehrát';redraw();
 }
 function page(n){
  pause();tab=n;select('page',n);$('#rose').hidden=tab!=='rose';$('#atz').hidden=tab!=='atz';
  $('#legend').innerHTML=tab==='rose'?'<i class="mint">Směr nosu</i><i>Sever nahoře</i>':'<i class="mint">Hranice ATZ</i><i class="blue">Poloha</i><i class="orange">Směr letu</i>';
  redraw();
 }
 onGroup('page',page);onGroup('mode',changeMode);
 $('#toAtz').onclick=()=>{page('atz');$('#deck').scrollIntoView({block:'start'})};
 $('#nose').oninput=e=>{nose=+e.target.value;redraw()};
 $('#az').oninput=e=>{pause();az=+e.target.value;t=0;redraw()};
 $('#skew').oninput=e=>{pause();skew=+e.target.value;t=0;redraw()};
 $('#track').oninput=e=>{track=+e.target.value;redraw()};
 all('.octants button').forEach(b=>b.onclick=()=>{nose=+b.dataset.az;redraw()});
 all('#examples button').forEach(b=>b.onclick=()=>{
  az=+(b.dataset.in||b.dataset.out);skew=+(b.dataset.skew||0);changeMode(b.dataset.in!=null?'in':'out');
 });
 function drag(p){
  if(tab==='rose'){if(p.r>6)nose=norm(Math.round(p.a))}
  else if(mode==='free'){pause();pos=polar(p.a,Math.min(p.r/157,1.29))}
  else if(p.r>10){pause();az=norm(Math.round(p.a));t=0}
  redraw();
 }
 pointer(c,drag,drag);
 $('#run').onclick=()=>{
  if(stop){pause();return}
  if(t>=1)t=0;
  if(mode==='free'&&Math.hypot(...pos)>1.30)pos=polar(track,-1.29);
  $('#run').textContent='Ⅱ Pauza';
  stop=animation(dt=>{
   if(mode==='free'){
    pos=sum(pos,polar(track,dt*.24));if(Math.hypot(...pos)>1.31)pause();
   }else{t=clamp(t+dt/7,0,1);if(t>=1)pause()}
   redraw();
  });
 };
 $('#reset').onclick=()=>{if(mode==='free')changeMode(mode);else{t=0;pause();redraw()}};
 page('rose');const cleanup=setup(redraw);
 return ()=>{stop?.();cleanup()};
}
