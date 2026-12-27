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
const ink='#111820',rule='#75808a',shade='#e5e9ec';
const row=(s,k,b=false)=>[s,k,b];
const group=s=>[s,null];
const phrase=s=>[s,false];
// Flight entries come exclusively from the editor. Clearance and weather slots
// stay empty on operational cards. Only the Study view supplies example values.
const cols=[
  ['ATIS',[
    row('Informace','letter',true),row('Čas UTC','time'),
    row('Dráha v užívání','rwy',true),row('TRL · FL','trl'),
    group('POČASÍ'),row('Vítr ° / kt','wind'),row('Dohlednost','vis'),
    row('Počasí','wx'),row('Oblačnost','cloud'),row('Další vrstva','cloud2'),
    row('Teplota °C','temp'),row('Rosný bod °C','dew'),row('QNH · hPa','qnh',true),
    group('DALŠÍ INFORMACE'),row('Stav RWY','surface'),row('Omezení','limits'),
    row('Změna ATIS','update'),row('Nové QNH','updatedQnh')
  ]],
  ['PŘÍLET',[
    row('Z','from'),row('Přes','viaIn'),row('VFR','fplIn'),
    row('Poloha','position'),row('Výška','altIn'),row('Vstup','entry',true),
    row('Čas UTC','eta'),row('ATIS / QNH','inInfo'),
    phrase('Žádám vstup do CTR.'),
    group('POVOLENÍ ATC'),row('Trať / bod','routeIn'),row('Výška v CTR','limitIn',true),
    row('QNH','qnhIn'),row('Odpovídač','ssrIn',true),
    row('Okruh / hlásit','circuit'),row('Pořadí','order'),
    row('Finále dráhy','finalRwy',true),
    row('Přistání · RWY','land',true),row('Výjezd','exit'),
    row('Pojíždím po','taxiIn'),row('Stání','parkIn')
  ]],
  ['ODLET',[
    row('Stání','parkOut'),row('Do','to'),row('Přes','viaOut'),row('VFR','fplOut'),
    row('Výstup','leave',true),row('Žádám výšku','request'),row('ATIS / QNH','outInfo'),
    phrase('Žádám letové povolení.'),
    group('POVOLENÍ ATC'),row('Odletová trať','routeOut'),row('Po vzletu','turn'),
    row('Výška v CTR','limitOut',true),row('QNH','qnhOut'),row('Odpovídač','ssrOut',true),
    row('Spouštění','start'),row('Pojíždím po','taxiOut'),row('Vyčkávám u','hold'),
    phrase('Připraven k odletu.'),
    row('Vstup · RWY','lineup',true),row('Vzlet · RWY','takeoff',true),row('Další pokyn','next')
  ]]
];
function draw(canvas,data={},focus=[],study=false){
  const scale=12;
  canvas.width=148*scale;canvas.height=210*scale;
  const g=canvas.getContext('2d',{alpha:false}),errors=[];
  g.scale(scale,scale);
  const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h)};
  const line=(x,y,X,Y,w=.16,color=ink)=>{
    g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  };
  const measure=(s,size,bold)=>{
    g.font=(bold?'bold ':'')+(size*10)+'px Arial, "Liberation Sans", sans-serif';
    return g.measureText(s).width/10;
  };
  function text(s,x,y,size,w,bold=false,color=ink,align='left'){
    if(!s)return;
    measure(s,size,bold);g.fillStyle=color;g.textAlign=align;
    g.save();g.scale(.1,.1);g.fillText(s,x*10,y*10,w*10);g.restore();
  }
  function field(x,y,w,label,k,bold,small=false){
    const value=String(data[k]??'').trim();
    const fs=small?2.45:2.68;
    if(study&&focus.includes(k))rect(x+.3,y-4.1,w-.6,5.45,'#ffecab');
    let lw=Math.min(w*.57,measure(label,fs,bold));
    const maxW=w-lw-4.5;
    text(label,x+1.5,y,fs,lw,bold);
    const start=x+lw+2.55;
    line(start,y+.55,x+w-1.6,y+.55,.145,rule);
    if(value){
      if(measure(value,2.4,true)>maxW*1.16)errors.push(k);
      const marked=study&&value.endsWith(' ✓');
      const output=marked?value.slice(0,-2):value;
      text(output,start+.35,y-.12,small?2.72:2.98,marked?maxW-5:maxW,true,study?'#1a4a89':ink);
      if(marked){
        const x1=start+measure(output,2.98,true)+2;
        line(x1,y-1.1,x1+1,y-.2,.44,'#1a4a89');
        line(x1+1,y-.2,x1+3,y-2.7,.44,'#1a4a89');
      }
    }
  }
  const left=6,right=142,w=136/3;
  rect(0,0,148,210,'#fff');
  field(left,10,26,'ICAO','icao',true,true);
  field(32,10,43,'Stanice','station',true,true);
  field(75,10,35,'Typ','type',true,true);
  field(110,10,32,'Volací znak','call',true,true);
  channels.forEach((k,i)=>field(left+i*34,17,34,k.toUpperCase(),k,true,true));
  const top=20,head=28,bottom=164;
  for(let n=0;n<3;n++){
    const [label,rows]=cols[n],x=left+n*w,h=(bottom-head)/rows.length;
    rect(x,top,w,head-top,shade);
    text(label,x+w/2,25.6,3.8,w-3,true,ink,'center');
    rows.forEach(([s,k,bold],i)=>{
      const y=head+i*h;
      if(k===null){
        rect(x,y,w,h,shade);
        text(s,x+1.6,y+h/2+1,2.55,w-3,true);
      }else if(k===false){
        text(s,x+1.6,y+h/2+1,2.74,w-3,true);
      }else field(x,y+h/2+1,w,s,k,bold);
    });
  }
  for(const y of [top,head,bottom,204])line(left,y,right,y,.3);
  for(let i=0;i<=3;i++)line(left+w*i,top,left+w*i,i%3===0?204:bottom,.3);
  text('POZNÁMKY',8,169.2,2.85,36,true);
  text(study?'VÝUKOVÝ VZOR  /  NEPOUŽÍVAT PRO LET':'Údaje ATC zapisuj až po přijetí. Ověř AIP a NOTAM.',140,169.2,2.36,95,true,ink,'right');
  let lines=[];
  for(const para of (data.notes||'').trim().split('\n')){
    let part='';
    for(const word of para.trim().split(/\s+/)){
      let t=part?part+' '+word:word;
      if(measure(t,2.95,false)>130&&part){lines.push(part);t=word}
      if(measure(t,2.95,false)>130)errors.push('notes');
      part=t;
    }
    lines.push(part);
  }
  if(lines.length>5)errors.push('notes');
  for(let i=0;i<5;i++){
    const y=176.4+i*6.05;
    if(study&&focus.includes('notes')&&lines[i])rect(8,y-4.9,132,5.1,'#ffecab');
    line(8,y,140,y,.145,rule);
    text(lines[i],8.4,y-.8,2.95,130,false,study?'#1a4a89':ink);
  }
  return [...new Set(errors)];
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
    canvas.setAttribute('aria-label',(study?'Výukový vzor. ':'')+'Karta A5, tři sloupce a poznámky. '+
      ['icao','station','type','call',...channels].filter(k=>data[k]).map(k=>k.toUpperCase()+' '+data[k]).join(', ')+'. '+
      cols.map(([label,rows])=>label+'. '+rows.map(([t,k])=>t+(k&&data[k]?' '+data[k]:'')).join(', ')).join('. ')+'. '+(data.notes||''));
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
  add(area,'p','Připrav si jednu kartu pro jedno letiště. Všechna pole jsou volitelná. Pro ruční vyplnění můžeš vytisknout i prázdnou kartu. Po odchodu z nástroje se údaje neuchovávají.','rc-sub');
  const grid=add(area,'div',null,'rc-split');
  const editor=add(grid,'div',null,'rc-editor'),view=add(grid,'div',null,'rc-side');
  const ui={},names={};
  function group(title){
    const sec=add(editor,'div',null,'rc-formgroup');
    add(sec,'h4',title);return add(sec,'div',null,'rc-fields');
  }
  function entry(box,key,label,hint='',options=null,wide=false){
    const l=add(box,'label',label,wide?'rc-wide':'');
    const el=ui[key]=add(l,options?'select':key==='notes'?'textarea':'input');
    el.name='radio-'+key;
    if(options)for(const [v,txt] of options)add(el,'option',txt).value=v;
    else{
      el.autocomplete='off';el.placeholder=hint;
      el.spellcheck=false;el.maxLength=key==='notes'?420:60;
      if(key==='notes')el.rows=4;
      if(channels.includes(key))el.inputMode='decimal';
    }
    names[key]=label;
    return el;
  }
  let box=group('Letiště a letadlo');
  entry(box,'icao','ICAO letiště','Čtyři písmena');
  entry(box,'station','Název stanice','Podle AIP');
  const aircraft=entry(box,'aircraft','Z MyHangar','',[],true);
  entry(box,'type','Typ letadla','Typ / model');
  entry(box,'call','Volací znak','Imatrikulace');
  let planes=[];
  function refresh(){
    const seen=new Set(),existing=aircraft.value;
    planes=[];
    for(const f of getFlights?.()||[]){
      const reg=String(f.registration||'').trim().toUpperCase(),type=String(f.type||'').trim();
      const id=(reg+'|'+type).toUpperCase();
      if((!reg&&!type)||seen.has(id))continue;
      seen.add(id);planes.push({reg,type,id});
    }
    planes.sort((a,b)=>a.id.localeCompare(b.id,'cs'));
    aircraft.replaceChildren();
    add(aircraft,'option',planes.length?'Zvolit letadlo nebo vyplnit ručně':'Ruční zadání · MyHangar je prázdný').value='';
    for(const t of planes)add(aircraft,'option',[t.reg,t.type].filter(Boolean).join(' · ')).value=t.id;
    aircraft.value=seen.has(existing)?existing:'';
  }
  refresh();
  aircraft.onfocus=refresh;
  aircraft.onchange=()=>{
    const choice=planes.find(v=>v.id===aircraft.value);
    ui.type.value=choice?.type||'';ui.call.value=choice?.reg||'';
    update();
  };
  box=group('Kanály podle AIP');
  for(const key of channels)entry(box,key,key.toUpperCase(),'xxx,xxx');
  const help=add(box,'p','ICAO slouží k označení karty. Kanály a body vyplň podle aktuální publikace pro dané letiště. ','rc-sub rc-wide');
  const link=add(help,'a','AIM ČR ↗');link.href='https://aim.rlp.cz/';link.target='_blank';link.rel='noopener noreferrer';
  const plans=[['','Dopíšu ručně'],['s FPL','S letovým plánem'],['bez FPL','Bez letového plánu']];
  box=group('Přílet');
  entry(box,'from','Odkud');entry(box,'viaIn','Přes');
  entry(box,'entry','Vstupní bod');entry(box,'fplIn','Letový plán pro přílet','',plans);
  box=group('Odlet');
  entry(box,'parkOut','Stání');entry(box,'to','Kam');
  entry(box,'viaOut','Přes');entry(box,'leave','Výstupní bod');
  entry(box,'request','Požadovaná výška','Včetně jednotek');
  entry(box,'fplOut','Letový plán pro odlet','',plans);
  box=group('Poznámky');
  entry(box,'notes','Vlastní zápis','Na kartě zbude místo pro ruční zápis.',null,true);
  const reset=button(editor,'Vyprázdnit kartu',()=>{
    if(!Object.values(ui).some(el=>el.value)||!confirm('Vymazat vyplněné údaje na této kartě?'))return;
    for(const el of Object.values(ui))el.value='';
    update();ui.icao.focus();
  });
  const errors=add(view,'p','','rc-alert');errors.setAttribute('role','status');
  const actions=add(view,'div',null,'rc-actions');
  const sheet=preview(view);
  add(view,'p','Tiskni ve skutečné velikosti (100 %) bez záhlaví a zápatí. Na A4 je karta uprostřed s ořezovou linkou. Před letem ověř údaje a místní postupy.','rc-sub');
  let data={},issues=[];
  function update(){
    data={};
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
      if(!bad[k])bad[k]=k==='notes'?'Zkrať poznámky na pět řádků.':'Zkrať pole „'+names[k]+'“, aby zůstalo čitelné.';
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
  update();
}
window.MyPilotRadioCard={mount,preview,toolLink,lessonLink,add,button};
})();

