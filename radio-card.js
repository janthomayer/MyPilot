/* Shared A5 layout for the communication lesson and the flight preparation tool. */
(()=>{
'use strict';
const add=(p,tag,txt,cls)=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(txt!=null)el.textContent=txt;
  p.append(el);
  return el;
};
function button(p,txt,action,cls){
  const b=add(p,'button',txt,cls);b.type='button';b.onclick=action;return b;
}
const channels=['atis','gnd','twr','app'];
const ink='#13171b',rule='#52595f',shade='#e6e9eb',dark='#1d252c',blue='#164f86';
const points=25.4/72;

// The hangar lists aircraft from the logbook. Keep the saved model intact and
// normalize the spoken name only on the card, never from a registration.
function spokenType(model){
  const name=String(model||'').trim();
  const t=name.normalize('NFKC').toUpperCase().replace(/[-‐‑–]/g,' ').replace(/\s+/g,' ');
  if(/\bBRISTELL\b/.test(t)||/^(?:(?:GA|ULL|BRM) )?(?:B ?23|NG ?5)\b/.test(t)){
    if(/\bNG ?5\b/.test(t))return 'ultralehký Bristell';
    if(/\bB ?23\b/.test(t))return 'Bristell B23';
  }
  return name;
}

// Coordinates in mm, type sizes in points. Preview, PDF and both print modes
// use the very same canvas. The three exercise views never read the hangar.
function draw(canvas,data={},focus=[],study=false){
  const scale=12,errors=new Set(),description=[];
  canvas.width=148*scale;canvas.height=210*scale;
  const g=canvas.getContext('2d',{alpha:false});
  g.scale(scale,scale);
  const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h)};
  function line(x,y,X,Y,w=.16,color=ink,dash=false){
    g.beginPath();g.strokeStyle=color;g.lineWidth=w;
    if(dash)g.setLineDash([.84,.44]);
    g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
    if(dash)g.setLineDash([]);
  }
  function font(pt,bold){
    g.font=(bold?'bold ':'')+(pt*points*10)+'px Arial, "Liberation Sans", sans-serif';
  }
  function width(s,pt,bold=false){
    font(pt,bold);return g.measureText(s).width/10;
  }
  function text(s,x,y,pt,maxW,bold=false,color=ink,align='left'){
    if(!s)return;
    font(pt,bold);g.fillStyle=color;g.textAlign=align;
    g.save();g.scale(.1,.1);g.fillText(s,x*10,y*10,maxW*10);g.restore();
  }
  // Format only trusted layout literals. Slot values are always plain text,
  // even when a user types braces, asterisks or other formatting characters.
  // {name} binds a field, {} reserves a handwritten slot, :N weights its width.
  function row(x,cy,w,pattern,pt=8.35){
    let bold=false,fixed=0,spaces=0;
    const runs=[];
    for(const token of pattern.split(/(\*|\{\w*(?::\d+)?\})/)){
      if(!token)continue;
      if(token==='*'){bold=!bold;continue}
      const field=token[0]==='{';
      const [key,weight]=field?token.slice(1,-1).split(':'):[null];
      const s=field?(key?String(data[key]??'').trim():''):token;
      const strong=bold||field;
      const flex=s?0:Number(weight||(key==='call'?1.25:1));
      const size=s?width(s,pt,strong):0;
      fixed+=size;spaces+=flex;
      runs.push({key,s,flex,size,strong});
    }
    const ratio=fixed?Math.min(1,(w-Math.min(w*.68,spaces*5.7))/fixed):1;
    const unit=spaces?(w-fixed*ratio)/spaces:0;
    const y=cy+pt*points*.345;
    const filled=runs.filter(t=>t.key&&t.s);
    if(!study&&ratio<.75&&filled.length){
      const longest=filled.reduce((a,b)=>a.size>b.size?a:b);
      errors.add(longest.key);
    }
    description.push(runs.map(t=>t.s||(t.key==='call'?'[volací znak]':'…')).join(''));
    for(const r of runs){
      const span=r.flex?r.flex*unit:r.size*ratio;
      if(r.flex){
        const dash=r.key==='call';
        line(x+.12,y+.14,x+span-.12,y+.14,dash ? .215 : .175,rule,dash);
      }else{
        if(study&&r.key&&focus.includes(r.key))rect(x-.15,cy-1.6,span+.3,3.2,'#ffecab');
        text(r.s,x,y,pt,span,r.strong,study&&r.key?blue:ink);
      }
      x+=span;
    }
  }
  function rows(column,y,end,lines,pt=8.35){
    const dy=(end-y)/lines.length;
    lines.forEach((s,i)=>{
      const [pattern,size]=Array.isArray(s)?s:[s,pt];
      const w=pattern==='{call}.'&&!data.call?19:42.8;
      row(6.6+46*column,y+(i+.5)*dy,w,pattern,size);
    });
  }
  function bar(column,y,label,wide=false){
    const x=5+column*46;
    rect(x,y,wide?138:46,4.52,shade);
    text(label,x+1.6,y+3.18,7.75,42.8,true);
    description.push(label);
  }
  function divider(col,y){
    line(6.6+col*46,y,49.4+col*46,y,.16,'#a2aab0');
  }
  function icon(x,y,d,angle=0,color='white'){
    g.save();g.translate(x,y);g.rotate(angle*Math.PI/180);
    g.fillStyle=color;g.fill(new Path2D(d));g.restore();
  }
  const station=(suffix)=>/(?:^|\s)(?:TWR|APP|GROUND|GND|RADAR|VĚŽ)$/iu.test(data.station||'')?
    '{station},':'{station} *'+suffix+'*,';
  const aircraft=data.type?'{type},':'Typ {type}';
  const vfr=k=>data[k]?'{'+k+'}.':'VFR s letovým plánem / bez plánu.';
  const max=k=>'*V CTR     (MAX)*     {'+k+'} ft';
  const mark=study?'VZOR  /  A5':'VFR  /  A5';
  rect(0,0,148,210,'white');
  icon(8,6.53,'M-3.1 2.4 L0 -3.1 L3.1 2.4 L0 1.08 Z',0,dark);
  icon(8,6.53,'M-.15 1.65 L0 -1.2 L.15 1.65 Z');
  text('MyPilot',12.4,7.88,11.3,25,true);
  text('ŘÍZENÁ LETIŠTĚ',74,8,13.8,70,true,ink,'center');
  g.strokeStyle=rule;g.lineWidth=.24;g.strokeRect(112,3.55,31,5.3);
  text(mark,127.5,7.15,7.6,29,true,rule,'center');
  for(const [x,w,s] of [[5,22,'*ICAO* {icao}'],[30,31,'*Stanice* {station}'],
    [64,39,'*Typ*  {type}'],[106,37,'*Volací znak*  {call}']])row(x,12.25,w,s,8.75);
  channels.forEach((k,i)=>row(5+i*35.25,17.42,32.25,'*'+k.toUpperCase()+'* {'+k+'}',8.55));
  rect(5,20.7,138,6.55,dark);
  ['ATIS','PŘÍLET','ODLET'].forEach((label,i)=>{
    const x=28+46*i-(width(label,11.3,true)+8.5)/2;
    if(i===0){
      [1.25,2.7,4,2.35,3.3,1.35].forEach((h,j)=>rect(x+.82+j*.86,24-h/2,.45,h,'white'));
    }else{
      icon(x+3.1,23.52,'M-2.78 -1.18 L-2.24 -1.18 L-1.6 -.26 L-.32 -.26 L-1.28 -2.14 L-.63 -2.14 L1.12 -.26 L2.37 -.26 Q3 -.25 3.32 .19 Q3.47 .54 2.76 .54 L-1.72 .54 L-2.42 .25 Z',i===1?16:-16);
      line(x,25.86,x+6.3,25.86,.34,'white');
    }
    text(label,x+8.5,25.42,11.3,31,true,'white');
    if(i)line(5+46*i,21.5,5+46*i,26.5,.18,'#d7dbde');
  });

  description.push('ATIS');
  rows(0,27.85,48.76,['*Informace* {letter}  (kód)','Čas {time} UTC','*Dráha v užívání* {rwy}','Převodní hladina   FL {trl}'],8.94);
  bar(0,49.12,'POČASÍ');
  rows(0,54.1,95.17,['*Vítr* {windDir}° / {windKt} kt','Dohlednost {vis}','Počasí {wx}',
    'Oblačnost {cloud}','Další vrstva {cloud2}','Teplota {temp} °C','Rosný bod {dew} °C','*QNH* {qnh} hPa'],8.88);
  bar(0,95.74,'AKTIVACE LETOVÉHO PLÁNU');
  row(6.6,103.62,42.8,'Čechy West      *126,100*',8.75);
  divider(0,106.53);
  rows(0,107.37,147.44,['*Praha INFORMATION,*','{call}, dobrý den.',aircraft,
    'z {} do {}.','Momentálně po vzletu','z {} v {} UTC.','Výška {} ft, QNH {}.','*Prosím o aktivaci*'],8.64);
  row(6.6,150.03,42.8,'*letového plánu.*',8.64);

  description.push('PŘÍLET');
  rows(1,27.83,60.09,[station('VĚŽ / APP'),'{call}, dobrý den.',aircraft,[vfr('fplIn'),8.05],
    'Z {from} do {toIn} přes {viaIn}.','Vstupní bod {entry} očekávám','do {} min / v {eta} UTC.',
    'Informaci {infoIn} přijal.','QNH {incomingQnh}  Odpovídač {}.'],8.34);
  divider(1,60.67);
  rows(1,60.94,68.42,['*Žádám vstup do CTR*','za účelem plného přistání.']);
  line(52.6,69.28,68.4,69.28,.15,rule);line(79.6,69.28,95.4,69.28,.15,rule);
  text('NEBO',74,70.08,6.6,10,true,rule,'center');
  description.push('nebo');
  rows(1,70.26,77.57,['*Žádám vstup do CTR*','*a nízké přiblížení* dráhy {}.'],8.4);
  bar(1,78.17,'POVOLENÍ ATC · OPAKUJI');
  rows(1,83.17,94.82,['Příletová trať {routeIn}','Po vstupu {afterEntry}','Ohlásím {reportIn}.'],8.43);
  rows(1,94.82,106.32,[max('limitIn'),'QNH {qnhIn}  Odpovídač {ssrIn}','Další pokyny {}, {call}.'],8.26);
  bar(1,107.19,'OKRUH A FINÁLE');
  rows(1,111.99,128.22,['Pokračuji do {pattern}.',data.side?'Okruh   {side}':'Okruh   levý / pravý',
    'Pořadí {order}    Dráha {circuitRwy}',data.traffic?'Provoz {traffic}.':'Provoz vidím / nevidím.',
    '{call}, finále dráhy {finalRwy}.'],8.25);
  bar(1,128.64,'PO POVOLENÍ ATC');
  rows(1,133.45,153.51,['*Dráha {land}, přistání povoleno,*','{call}.','Uvolním dráhu po {exit}.',
    '{call}, dráha uvolněna.','Pojíždím po {taxiIn}','na stání {parkIn}, {call}.'],8.2);

  description.push('ODLET');
  rows(2,27.83,60.09,[station('VĚŽ / GROUND'),'{call}, dobrý den.',
    (data.type?'{type}':'Typ {type:2}')+', na stání {parkOut}.',[vfr('fplOut'),8.05],
    'Z {fromOut} do {to} přes {viaOut}.','Výstupní bod {leave}.','Informaci {infoOut} přijal.',
    data.request?'QNH {outgoingQnh}. Žádám {request}.':'QNH {outgoingQnh}.','*Žádám letové povolení.*'],8.34);
  bar(2,60.65,'PŘEVZETÍ POVOLENÍ');
  text('ATC',98.6,68.47,6.8,8,true,rule);
  description.push('ATC');
  row(107.25,67.6,34.4,'{call}, vaše letové',8.03);
  row(107.25,71.19,34.4,'povolení.',8.03);
  text('PILOT',98.6,76.18,6.8,8,true,rule);
  description.push('Pilot');
  row(107.25,75.31,34.4,'Vysílejte pro {call}.',8.03);
  bar(2,78.17,'POVOLENÍ ATC · OPAKUJI');
  rows(2,83.17,94.82,['Povolen let z {clearedFrom} do {clearedTo}','přes {clearedVia}.','Odletová trať {routeOut}'],8.43);
  rows(2,94.82,102.49,[max('limitOut'),'QNH {qnhOut}  Odpovídač {ssrOut}'],8.26);
  rows(2,102.42,109,['Z dráhy {departureRwy} '+(data.turn?'{turn}':'vlevo / vpravo'),'na {turnTo}, {call}.'],8.24);
  bar(2,109.14,'SPOUŠTĚNÍ');
  row(98.6,115.57,42.8,'{call}, žádám spouštění.',8.22);
  text('ATC',98.6,120.46,6.95,8,true,rule);
  description.push('ATC');
  row(106.75,119.51,34.7,data.start?'({start})':'*(Spouštění schváleno)*',8.58);
  rows(2,121.42,128.11,['Při spouštění budu','mimo frekvenci, {call}.'],8.11);
  bar(2,128.64,'PO SPUŠTĚNÍ · POJÍŽDĚNÍ');
  rows(2,133.45,146.46,['{call}, na stání {parkOut}, připraven','k pojíždění. *Žádám pojíždění.*',
    'Pojíždím po {taxiOut} na vyčkávací','místo dráhy {hold}, {call}.'],8.1);
  divider(2,146.8);
  rows(2,147.08,153.52,['{call}, na vyčkávacím místě','dráhy {hold}, *připraven k odletu.*'],8.1);
  for(const x of [5,51,97,143])line(x,27.25,x,153.75,.29,dark);

  rect(4.855,153.75,138.29,5.85,dark);
  icon(57.15,156.69,'M-3.1 -.28 L-2.95 -1.23 L-2.51 -1.23 L-1.95 -.35 L-.68 -.35 L-1.45 -2 L-.86 -2 L.85 -.35 L2.36 -.35 Q3.28 -.35 3.28 0 Q3.28 .35 2.36 .35 L.85 .35 L-.86 2 L-1.45 2 L-.68 .35 L-1.95 .35 L-2.51 1.23 L-2.95 1.23 L-3.1 .28 Z');
  text('PRŮLET CTR',62,157.98,10.2,45,true,'white');
  description.push('PRŮLET CTR');
  row(6.6,162.06,134.8,station('VĚŽ / APP')+' {call}, dobrý den.   '+(data.type?'{type}':'Typ {type}')+', '+vfr('fplCtr'),8.47);
  row(6.6,166.05,134.8,'Z {ctrFrom:2} do {ctrTo:2}.    Vstupní bod {ctrEntry:2} očekávám do {} min / v {} UTC.',8.44);
  row(6.6,170.04,134.8,'Informaci {} přijal, QNH {}.     *Žádám průlet CTR, výstupní bod* {ctrExit:2}.',8.47);
  bar(0,172.39,'POVOLENÍ ATC · OPAKUJI',true);
  row(6.6,179.5,134.8,'*Průlet CTR povolen po trati* {}.',8.58);
  row(6.6,183.86,134.8,'*V CTR     (MAX)*     {} ft       QNH {}      Odpovídač {}      Ohlásím {:2}.',8.58);
  row(6.6,188.22,134.8,'Další pokyny {:5}.     {call}.',8.58);
  for(const x of [5,143])line(x,159.6,x,190.7,.29,dark);
  line(4.855,190.7,143.145,190.7,.32,dark);

  text('POZNÁMKY',5,195.55,8,19,true);
  description.push('Poznámky',data.notes||'');
  const notes=[];
  const maxLine=()=>notes.length?137:117;
  for(const paragraph of (data.notes||'').trim().split('\n')){
    let part='';
    for(const word of paragraph.trim().split(/\s+/)){
      let t=part?part+' '+word:word;
      if(width(t,8.35)>maxLine()&&part){notes.push(part);t=word}
      if(width(t,8.35)>maxLine())errors.add('notes');
      part=t;
    }
    notes.push(part);
  }
  if(notes.length>3)errors.add('notes');
  for(let i=0;i<3;i++){
    const y=196+i*4.97,x=i?5:25;
    if(study&&focus.includes('notes')&&notes[i])rect(x,y-3.95,143-x,4,'#ffecab');
    line(x,y,143,y,.17,'#78818a');
    text(notes[i],x+.5,y-.64,8.35,142-x,false,study?blue:ink);
  }
  canvas.setAttribute('aria-label',(study?'Výukový vzor. ':'')+'Řízená letiště, karta A5. '+description.join(' '));
  return [...errors];
}
function preview(p){
  const outer=add(p,'div',null,'rc-view');
  const bar=add(outer,'div',null,'rc-bar');
  add(bar,'span','A5  ·  148 × 210 mm','rc-kicker');
  const scroll=add(outer,'div',null,'rc-sheet');
  const canvas=add(scroll,'canvas');canvas.setAttribute('role','img');
  const zoom=button(bar,'Zvětšit',()=>{
    const large=scroll.classList.toggle('rc-zoom');
    zoom.textContent=large?'Celá karta':'Zvětšit';
    zoom.setAttribute('aria-pressed',String(large));scroll.scrollLeft=0;
  });
  zoom.setAttribute('aria-pressed','false');
  return {canvas,scroll,render(data,focus,study=false){
    return draw(canvas,data,focus,study);
  }};
}
// One high resolution JPEG on a native A5 page. No network upload, external
// font dependency or change to the application's other print actions.
function pdf(canvas){
  const jpg=atob(canvas.toDataURL('image/jpeg',.98).split(',')[1]);
  const content='q\n419.52756 0 0 595.27559 0 0 cm\n/Sheet Do\nQ\n';
  const objects=[
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Count 1/Kids[3 0 R]>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 419.52756 595.27559]/Resources<</XObject<</Sheet 4 0 R>>>>/Contents 5 0 R>>',
    '<</Type/XObject/Subtype/Image/Width '+canvas.width+'/Height '+canvas.height+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+jpg.length+'>>\nstream\n'+jpg+'\nendstream',
    '<</Length '+content.length+'>>\nstream\n'+content+'endstream'
  ];
  let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n',offsets=[];
  objects.forEach((o,i)=>{offsets.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});
  const start=out.length;
  out+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+
    'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n'+start+'\n%%EOF\n';
  const bytes=new Uint8Array(out.length);
  for(let i=0;i<out.length;i++)bytes[i]=out.charCodeAt(i);
  return new Blob([bytes],{type:'application/pdf'});
}
let cleanupPrint=null;
function printCard(canvas,a4){
  cleanupPrint?.();
  const sheet=add(document.body,'div',null,'rc-print');
  const copy=add(sheet,'canvas');copy.width=canvas.width;copy.height=canvas.height;
  copy.getContext('2d').drawImage(canvas,0,0);
  const css=add(document.head,'style');
  css.textContent='.rc-print{display:none}@media print{@page{size:'+(a4?'210mm 297mm':'148mm 210mm')+';margin:0}'+
    'html,body{margin:0!important;padding:0!important;background:white!important;display:block!important;height:auto!important;overflow:visible!important}'+
    'body>*:not(.rc-print){display:none!important}.rc-print{display:block!important;position:absolute;left:'+(a4?'31mm':'0')+';top:'+(a4?'43.5mm':'0')+';width:148mm;height:210mm;'+(a4?'outline:0.15mm dashed #888':'')+'}'+
    '.rc-print canvas{display:block;width:148mm!important;height:210mm!important;max-width:none!important}}';
  function done(){cleanupPrint=null;sheet.remove();css.remove();window.removeEventListener('afterprint',done)}
  cleanupPrint=done;
  window.addEventListener('afterprint',done);
  try{window.print()}catch(e){done();throw e}
}

const toolLink='flight-tools-radiokomunikace',lessonLink='study-rizena-letiste';
function mount(p,getFlights){
  const area=add(p,'div',null,'rc-area');
  const top=add(area,'div',null,'rc-bar');
  add(top,'span','VFR  /  Řízené letiště','rc-kicker');
  button(top,'← Učebnice Řízená letiště',()=>{location.hash=lessonLink});
  add(area,'p','Vyber letadlo z My Hangar, nebo vytiskni prázdný tahák. Přerušované linky patří volacímu znaku. Vyplnění je dobrovolné a údaje po odchodu z nástroje zmizí.','rc-sub');
  const grid=add(area,'div',null,'rc-split');
  const editor=add(grid,'div',null,'rc-editor'),view=add(grid,'div',null,'rc-side');
  const ui={},names={};
  function jump(target){
    const y=target.getBoundingClientRect().top+window.scrollY;
    window.scrollTo(0,y-(document.getElementById('sections')?.offsetHeight||0)-12);
  }
  button(editor,'Zobrazit náhled a tisk ↓',()=>jump(view),'rc-jump');
  function group(title){
    const sec=add(editor,'div',null,'rc-formgroup');
    add(sec,'h4',title);return add(sec,'div',null,'rc-fields');
  }
  function entry(box,key,label,hint='',options=null,wide=false){
    const l=add(box,'label',label,wide?'rc-wide':'');
    const el=ui[key]=add(l,options?'select':key==='notes'?'textarea':'input');
    el.name='radio-'+key;
    el.autocomplete='off';
    if(options)for(const [v,txt] of options)add(el,'option',txt).value=v;
    else{
      el.placeholder=hint;
      el.spellcheck=false;el.maxLength=key==='notes'?420:60;
      if(key==='notes')el.rows=4;
      if(channels.includes(key))el.inputMode='decimal';
    }
    names[key]=label;
    return el;
  }
  let box=group('Letiště a letadlo');
  entry(box,'icao','ICAO letiště','Čtyři písmena');
  entry(box,'station','Stanice bez přípony','Název dle AIP');
  const aircraft=entry(box,'aircraft','Letadlo z My Hangar','',[],true);
  entry(box,'type','Typ pro vysílání','Typ letadla');
  entry(box,'call','Volací znak','Imatrikulace');
  let planes;
  function refresh(){
    const next=new Map();
    for(const f of getFlights?.()||[]){
      const reg=String(f.registration||'').trim().toUpperCase();
      const model=String(f.type||'').trim();
      if(!reg||reg.toLowerCase()==='nezadáno')continue;
      const type=spokenType(model);
      const id=reg+'|'+type.toUpperCase();
      if(!next.has(id))next.set(id,{reg,type,model,id});
    }
    // Avoid rebuilding an open native picker on focus (especially on iOS).
    if(planes&&planes.size===next.size&&[...next.keys()].every(id=>planes.has(id)))return;
    const existing=aircraft.value;
    planes=next;
    aircraft.replaceChildren();
    add(aircraft,'option',planes.size?'Bez výběru · ruční zadání':'Ruční zadání · My Hangar je prázdný').value='';
    for(const t of [...planes.values()].sort((a,b)=>a.id.localeCompare(b.id,'cs'))){
      add(aircraft,'option',[t.reg,t.model].filter(Boolean).join(' · ')).value=t.id;
    }
    aircraft.value=planes.has(existing)?existing:'';
    if(existing&&!aircraft.value){
      ui.type.value=ui.call.value='';
      update();
    }
  }
  aircraft.onfocus=refresh;
  aircraft.onchange=()=>{
    const choice=planes.get(aircraft.value);
    ui.type.value=choice?.type||'';ui.call.value=choice?.reg||'';
    update();
  };
  box=group('Kanály podle AIP');
  for(const key of channels)entry(box,key,key.toUpperCase(),'xxx,xxx');
  const help=add(box,'p','ICAO slouží k označení karty. Kanály a body vyplň podle aktuální publikace pro dané letiště. ','rc-sub rc-wide');
  const link=add(help,'a','AIM ČR ↗');link.href='https://aim.rlp.cz/';link.target='_blank';link.rel='noopener noreferrer';
  const plans=[['','Dopíšu ručně'],['VFR s letovým plánem','S letovým plánem'],['VFR bez letového plánu','Bez letového plánu']];
  box=group('Přílet');
  entry(box,'from','Odkud');entry(box,'toIn','Kam');
  entry(box,'viaIn','Přes');
  entry(box,'entry','Vstupní bod');
  entry(box,'fplIn','Letový plán pro přílet','',plans,true);
  box=group('Odlet');
  entry(box,'fromOut','Odkud');entry(box,'to','Kam');
  entry(box,'viaOut','Přes');entry(box,'leave','Výstupní bod');
  entry(box,'parkOut','Stání');entry(box,'request','Požadovaná výška','Včetně jednotek');
  entry(box,'fplOut','Letový plán pro odlet','',plans,true);
  box=group('Průlet CTR');
  entry(box,'ctrFrom','Odkud');entry(box,'ctrTo','Kam');
  entry(box,'ctrEntry','Vstupní bod');entry(box,'ctrExit','Výstupní bod');
  entry(box,'fplCtr','Letový plán pro průlet','',plans,true);
  box=group('Poznámky');
  entry(box,'notes','Vlastní zápis','Nejvýše tři řádky.',null,true);
  const reset=button(editor,'Vyprázdnit kartu',()=>{
    if(!Object.values(ui).some(el=>el.value)||!confirm('Vymazat vyplněné údaje na této kartě?'))return;
    for(const el of Object.values(ui))el.value='';
    update();ui.icao.focus();
  });
  const errors=add(view,'p','','rc-alert');errors.setAttribute('role','status');
  const actions=add(view,'div',null,'rc-actions');
  const sheet=preview(view);
  add(view,'p','Tiskni ve skutečné velikosti (100 %) bez záhlaví a zápatí. Na A4 je karta uprostřed s ořezovou linkou. Před letem ověř údaje a místní postupy.','rc-sub');
  add(view,'p','Při příletu a průletu ohlas také polohu a hladinu letu. U nízkého přiblížení uveď důvod. Přerušení poslechu při spouštění předem koordinuj s ATC. Kanál 126,100 patří sektoru Čechy West.','rc-sub');
  button(view,'↑ Zpět k údajům',()=>jump(editor),'rc-jump');
  let issues=[];
  function update(){
    const data={};
    const bad={};
    for(const [k,el] of Object.entries(ui)){
      if(k==='aircraft')continue;
      let v=el.value.trim();
      if(k==='icao'||k==='call')v=v.toUpperCase();
      if(k==='icao'&&v&&!/^[A-Z]{4}$/.test(v))bad[k]='Označení ICAO má čtyři písmena.';
      if(channels.includes(k)&&v){
        v=v.replace('.',',');
        if(!/^\d{3},\d{1,3}$/.test(v))bad[k]=names[k]+' zadej ve formátu xxx,xxx.';
        else{
          v=v.padEnd(7,'0');
          const val=Number(v.replace(',',''));
          if(val<118000||val>136990||val%5!==0||val%25===20)bad[k]='Zkontroluj označení VKV kanálu '+names[k]+'.';
        }
      }
      data[k]=v;
    }
    for(const k of sheet.render(data,[],false)){
      if(!bad[k])bad[k]=k==='notes'?'Zkrať poznámky na tři řádky.':'Zkrať pole „'+names[k]+'“, aby zůstalo čitelné.';
    }
    for(const [k,el] of Object.entries(ui)){
      if(bad[k])el.setAttribute('aria-invalid','true');else el.removeAttribute('aria-invalid');
    }
    issues=Object.keys(bad);
    errors.textContent=Object.values(bad).join(' ');errors.hidden=!issues.length;
    for(const b of actions.children)b.disabled=!!issues.length;
    reset.disabled=!Object.values(ui).some(x=>x.value);
  }
  function output(kind){
    update();if(issues.length)return;
    try{
      if(kind!=='pdf'){printCard(sheet.canvas,kind==='a4');return}
      const url=URL.createObjectURL(pdf(sheet.canvas));
      const a=add(view,'a');a.href=url;a.download='MyPilot-'+(data.icao||'VFR')+'-A5.pdf';
      a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch{
      errors.hidden=false;errors.textContent='Výstup se nezdařil. Zkus druhou možnost tisku nebo stažení PDF.';
    }
  }
  button(actions,'Stáhnout PDF A5',()=>output('pdf'),'rc-primary');
  button(actions,'Tisk A5',()=>output('a5'));
  button(actions,'A5 na A4',()=>output('a4'));
  for(const [k,el] of Object.entries(ui))if(k!=='aircraft'){
    const edit=()=>{
      if(k==='type'||k==='call')aircraft.value='';
      update();
    };
    if(el.tagName==='SELECT')el.onchange=edit;else el.oninput=edit;
  }
  refresh();
  update();
}
window.MyPilotRadioCard={mount,preview,toolLink,lessonLink,add,button};
})();

