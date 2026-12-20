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
// Standalone visual exercises for the operational procedures reader.
// Any values used in the drawings are illustrative, never aircraft performance data.
const opNames={
 reach:'Vyjde dokluz na ostrov?',
 smoke:'Odkud se do kabiny dostávají zplodiny?',
 shear:'Co udělá změna větru s rychloměrem?',
 burst:'Sleduj letoun od bodu 1 k bodu 3',
 wake:'Který vír zůstane u dráhy?',
 fields:'Co z výšky snadno přehlédneš?',
 thirds:'Která část dráhy je zasažená?'
};
function trainingFigure(el,name){
  const box=add(el,'figure','tb-demo');add(box,'h5','',name);
  const c=add(box,'canvas');c.setAttribute('role','img');
  const controls=add(box,'div','tb-controls'),out=add(box,'figcaption');
  const {g,line,arrow,label,dot}=paper(c,320);
  const white='#e6f4ff',light='#b1cce1',slate='#294860',dark='#0b1a2c';
  const reset=()=>g.clearRect(0,0,600,320);
  const center=(s,x,y,color=white,size=21)=>label(s,x,y,color,'center',size);
  const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h)};
  const poly=(points,color)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=color;g.fill()};
  const report=t=>{out.textContent=t;c.setAttribute('aria-label',name+' '+t)};
  function plane(x,y,scale,angle=0){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);
    poly([[-35,1],[-46,-19],[-37,-19],[-24,-6],[-4,-8],[4,-17],[15,-17],[25,-7],[39,-5],[44,1],[36,6],[0,6]],white);
    poly([[0,-8],[7,-15],[14,-15],[21,-8]],'#2a7499');
    poly([[-7,1],[17,1],[0,14],[-21,14]],gold);
    line(44,-10,44,12,light,2);dot(44,0,mint,3);g.restore();
  }
  function options(names,paint,initial=0){
    const row=add(controls,'div','tb-presets');
    const choose=i=>{buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));paint(i)};
    const buttons=names.map((s,i)=>button(row,s,()=>choose(i)));choose(initial);
  }
  return {out,g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options};
}
function operations(el,kind){
  const {out,g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,opNames[kind]);
  if(kind==='reach'){
    const height=control(controls,'Výška nad břehem',1000,6000,250,3000,' ft',paint);
    const wind=control(controls,'Vítr (+ proti, − do zad)',-20,25,5,0,' kt',paint);
    function paint(){
      reset();
      const h=height.value,w=wind.value,v=65,ratio=10,d=h*ratio/6076*(v-w)/v;
      const X=nm=>50+nm*37,Y=ft=>238-0.029*ft;
      label('Břeh ve vzdálenosti 6 NM',10,26,light);
      label(fmt(d,2)+' NM',589,28,mint,'right',26);
      for(const z of [2000,4000,6000])line(14,Y(z),572,Y(z),slate,1,[3,7]);
      rect(0,238,600,34,'#1b5778');for(let x=6;x<270;x+=31)line(x,255,x+12,255,blue,2);
      poly([[X(6),238],[507,238],[553,208],[600,208],[600,272],[X(6),272]],'#31705d');
      line(X(6),238,X(6),59,gold,2,[7,6]);
      line(X(0),Y(h),X(d),238,mint,3,[8,6]);
      plane(X(0),Y(h),.87,Math.atan2(238-Y(h),X(d)-X(0)));
      dot(X(d),238,mint,6);dot(X(6),238,gold,4);
      for(const z of [0,3,6,9,12])center(z+' NM',X(z),301,z===6?gold:light,18);
      const note=d<6?'K břehu schází '+fmt(6-d,2)+' NM.':'Teoretický dosah sahá o '+fmt(d-6,2)+' NM za břeh.';
      report('Modelová klouzavost 10 : 1, vodorovná rychlost vůči vzduchu 65 kt a GS '+(v-w)+' kt. '+note+' Výška je na obrázku zvětšená. Výpočet nepočítá se zatáčkou ani rezervou.');
    }
    paint();return;
  }
  if(kind==='smoke'){
    options(['Kouř od motoru','Kabeláž','Únik CO'],i=>{
      reset();
      const elec=i===1,gas=i===2,col=gas?gold:red;
      center('Motorový prostor',130,33,light);center('Kabina',436,33,light);
      rect(14,53,246,209,'#142d42');rect(267,53,317,209,'#163449');
      line(263,53,263,262,light,4);
      rect(56,87,130,76,'#335167');
      for(let j=0;j<4;j++)rect(65+j*30,78,21,30,'#6a8da4');
      center('Motor',120,141);
      line(123,163,123,214,gray,11);line(42,214,235,214,gray,11);
      rect(79,192,132,43,'#5b5540');line(80,214,210,214,light,5);
      line(212,197,389,197,elec?slate:col,8);
      rect(293,92,55,80,'#537089');
      for(let j=0;j<3;j++)dot(320,106+24*j,dark,8);
      dot(477,119,light,23);line(477,153,487,212,light,26);line(482,164,437,168,light,14);
      line(437,168,414,148,light,12);line(521,155,521,233,gray,10);line(521,233,450,233,gray,10);
      if(elec){line(276,109,292,109,red,4);line(276,109,276,150,red,4);arrow(348,111,425,105,col)}
      else{arrow(183,196,386,196,col);arrow(389,196,436,139,col);if(gas)center('CO',236,178,gold,19)}
      if(!gas)for(let j=0;j<5;j++)dot(392+j*10,(elec?106:168)-j*8,'rgba(230,235,255,.32)',8+j);
      center('Výměník topení',134,296,gold,19);
      center(['Cesta kouře','Zdroj za panelem','CO není vidět'][i],440,296,col,20);
      report(['Přes přívod topení může do kabiny proudit kouř z motorového prostoru. Izolace přívodu řeší vstup kouře, samotný požár trvá.','Závada může být přímo za panelem. Cílem je odpojit zdroj elektrické energie podle nouzového postupu typu.','Netěsnost výfuku ve výměníku může přivést CO do kabiny bez jakéhokoli kouře. Žlutá šipka ukazuje jeho možnou cestu.'][i]+' Schéma ukazuje princip, konkrétní zástavby se liší.');
    });return;
  }
  if(kind==='shear'){
    const a=control(controls,'Před změnou (+ proti, − do zad)',-20,20,1,15,' kt',paint);
    const b=control(controls,'Po změně (+ proti, − do zad)',-20,20,1,5,' kt',paint);
    const row=add(controls,'div','tb-presets');
    for(const [t,x,y] of [['Slábne protivítr',15,5],['Sílí protivítr',5,15],['Slábne zadní vítr',-12,-2]]){
      button(row,t,()=>{a.value=x;b.value=y;paint()});
    }
    function paint(){
      reset();const gs=70-a.value,v=gs+b.value,change=v-70;
      center('GS v prvním okamžiku   '+gs+' kt',300,30,light);
      for(const [i,w] of [a.value,b.value].entries()){
        const y=95+123*i,airspeed=gs+w;
        label(i?'Potom':'Předtím',6,y-11,white,'left',19);
        plane(155,y-17,.68);
        if(w)arrow(354+w*5,y-17,354-w*5,y-17,gold,4);
        center(!w?'Bezvětří':Math.abs(w)+' kt '+(w>0?'proti':'do zad'),354,y-38,gold,18);
        rect(7,y+16,582,35,'#193951');rect(7,y+16,airspeed*5.25,35,i?mint:blue);
        label('IAS ≈ '+airspeed+' kt',16,y+41,dark,'left',20);
      }
      center('Změna IAS   '+(change>0?'+':'')+change+' kt',300,308,change<0?red:mint,24);
      report('Na začátku je IAS přibližně 70 kt. '+(change===0?'Bez změny větru se v modelu IAS nemění.':change>0?'IAS vzroste. Bez korekce má letoun tendenci vychýlit se nad původní dráhu.':'IAS klesne. Bez korekce má letoun tendenci vychýlit se pod původní dráhu.')+' Model u země bez svislého proudu, IAS ≈ TAS.');
    }
    paint();return;
  }
  if(kind==='burst'){
    options(['1 · Protivítr','2 · Sestupný proud','3 · Zadní vítr'],i=>{
      reset();
      for(const [x,y,r] of [[225,49,39],[280,45,46],[337,43,38],[383,55,26],[300,63,38]])dot(x,y,'#2c465c',r);
      rect(0,262,600,10,'#43675e');
      for(const s of [-1,1]){
        for(let j=0;j<3;j++){
          const x=300+s*(28+j*17),y=248-24*j,edge=300+s*(205+28*j);
          g.beginPath();g.moveTo(x,69);g.bezierCurveTo(x,194,300+s*107,y,edge-s*26,y);
          const col=(s<0?i===0:i===2)?gold:'#668ba8';g.strokeStyle=col;g.lineWidth=3;g.stroke();
          arrow(edge-s*26,y,edge,y,col);
        }
      }
      arrow(299,88,299,236,i===1?red:blue,5);
      const points=[[109,199],[299,151],[491,178]];
      for(let j=0;j<3;j++){
        const [x,y]=points[j];dot(x,y-54,j===i?gold:slate,18);center(String(j+1),x,y-47,j===i?dark:white,20);
        if(j===i){dot(x,y,dark,31);plane(x,y,.94,-.07)}
      }
      line(24,277,125,277,light,4);arrow(32,301,110,301,white);
      center(['IAS roste','Stoupavost klesá','IAS klesá'][i],322,307,i?red:mint,23);
      report(['1. Proti letounu míří sílící proud vzduchu. Krátké zlepšení výkonu v letu může předcházet prudkému propadu.','2. Proud míří dolů. Stoupavost vůči zemi klesne, někdy až do klesání. Tady hledej odpověď k otázce 25.','3. Proud se obrací do zad letounu. Klesá rychlost vůči vzduchu. To je situace z otázky 26.'][i]+' Schematické polohy pro výuku, průlet je nebezpečný.');
    });return;
  }
  if(kind==='wake'){
    options(['Bez bočního větru','Vítr zleva','Vítr zprava'],i=>{
      reset();const dir=[0,1,-1][i];
      if(dir)arrow(300-dir*120,32,300+dir*120,32,gold,4);
      else center('Bez bočního větru',300,38,light);
      line(22,260,578,260,'#527561',4);rect(163,249,274,24,'#526579');
      line(164,243,164,277,white,3);line(436,243,436,277,white,3);
      center('Dráha',300,301,white,21);
      line(200,88,300,100,light,6);line(300,100,400,88,light,6);
      line(300,90,300,57,light,7);line(267,71,333,71,light,4);dot(300,100,white,15);
      for(const s of [-1,1]){
        const x=300+s*185+dir*67,y=198,col=s===-dir?gold:blue;
        line(300+s*90,97,x,155,gray,1.5,[4,6]);
        for(const r of [20,39]){
          const a0=s<0?-.75:Math.PI+.75;
          const ang=a0-s*5.5;
          g.beginPath();g.arc(x,y,r,a0,ang,s>0);g.strokeStyle=col;g.lineWidth=2.5;g.stroke();
          arrow(x+r*Math.cos(ang+s*.13),y+r*Math.sin(ang+s*.13),x+r*Math.cos(ang),y+r*Math.sin(ang),col,2.4);
        }
      }
      arrow(300,141,300,214,light,3);
      report(dir?'Slabý vítr '+(dir===1?'zleva':'zprava')+' může udržet návětrný vír (žlutě) u '+(dir===1?'levého':'pravého')+' okraje dráhy. Druhý se posouvá dál po větru.':'Pohled zezadu. Mezi protiběžnými víry míří vzduch dolů. U země se víry rozestupují do stran. Přepni směr větru.');out.textContent+=' Poloha je ilustrační a neurčuje bezpečný rozstup.';
    });return;
  }
  if(kind==='fields'){
    options(['Co vidíš?', 'A · Vedení','B · Porost','C · Přílet'],i=>{
      reset();
      rect(0,0,600,254,'#1b4138');rect(0,186,600,18,'#8a8064');
      line(4,195,596,195,white,1.3,[8,8]);
      for(const [j,color] of ['#ad8350','#59804c','#c89e59'].entries()){
        const x=12+j*198;rect(x,11,179,164,color);
        for(let z=9;z<175;z+=13)line(x+z,12,x+z,174,'#ffffff25',4);
        rect(x,213,179,38,color);dot(x+89,40,i===j+1?gold:dark,20);
        center(['A','B','C'][j],x+89,47,i===j+1?dark:white,20);
      }
      for(const x of [25,171,204]){
        line(x,122,x+10,146,dark,3);rect(x-5,118,10,9,light);
      }
      line(25,122,204,122,i===1?red:dark,i===1?5:1);
      for(let j=0;j<28;j++){
        const x=220+(j%7)*25,y=78+Math.floor(j/7)*27;
        line(x,y,x+8,y-7,'#93b467',3);line(x,y,x-5,y-9,'#acc687',3);
      }
      if(i===2){line(211,148,384,100,gold,5,[9,6]);center('?',297,111,white,32)}
      for(let j=0;j<6;j++)dot(412+30*j,12,'#31583a',13);
      if(i===3){arrow(500,233,500,83,dark,9);arrow(500,233,500,83,mint,4)}
      center(['Co může být skryté?','Sloupy prozradí dráty','Co zakrývá porost?','Prověř i konec plochy'][i],300,296,i?gold:light,22);
      report(['Pohled shora od spodního okraje. Zvaž přístup přes silnici, povrch a překážky. Vyber A, B nebo C a zkontroluj svůj odhad.','Před polem A stojí sloupy. Vodiče mohou být i v ose přístupu. Z letadla je snadno přehlédneš.','Vyšší plodina může zakrývat i hlubokou strouhu. Přerušovaná čára ukazuje možné riziko, které jsi při prvním pohledu nemohl vyloučit.','Nízký porost pole C je dobře čitelný. Před cestou k němu prověř dopravu a vedení podél silnice, vítr, povrch, délku i stromy na konci. Z obrázku nelze zaručit vhodnost žádné plochy.'][i]);
    });return;
  }
  if(kind==='thirds'){
    const cover=control(controls,'Pokrytí prostřední třetiny',0,100,5,45,' %',paint);
    const depth=control(controls,'Hloubka vody',1,8,1,5,' mm',paint);
    function paint(){
      reset();const p=cover.value,h=depth.value,wet=h<=3;
      center('A',108,40);center('B',300,40,gold);center('C',492,40);
      rect(12,65,576,129,'#30445b');
      const w=192*p/100;
      rect(300-w/2,65,w,129,wet?'#477fa1':'#2586a8');
      if(!wet)for(let y=70;y<190;y+=13)line(300-w/2,y,300+w/2,y,'#b2edff68',3);
      for(const y of [65,194])line(12,y,588,y,light,2);
      for(const x of [204,396])line(x,52,x,206,gold,2,[7,6]);
      for(let j=0;j<6;j++)for(const x of [23,556])rect(x,78+18*j,21,8,white);
      line(62,129,538,129,white,3,[22,18]);
      center('0 %',108,235,light);center(p+' %',300,235,gold,24);center('0 %',492,235,light);
      center(!p?'Bez vody':(wet?'Mokrý povrch':'Stojatá voda')+' · '+h+' mm',300,293,blue,23);
      const note=!p?'V modelu je dráha suchá.':(p<=25?'Pokrytí v B nepřesáhlo čtvrtinu. I malá plocha vody může ležet ve stopě kol.':wet?'Pokrytí přesáhlo čtvrtinu, ale hloubka vody nepřesáhla 3 mm. Jde o mokrý povrch.':'V B je stojatá voda na více než čtvrtině její plochy. Tato třetina je kontaminovaná.');
      report(note+' Na celé dráze zabírá voda '+fmt(p/3)+' %. Hodnocení se provádí po třetinách. Ukázka platí pro vodu na zpevněné dráze a neurčuje RWYCC.');
    }
    paint();
  }
}

// Training models. The scenarios and source chart coordinates come from the private book.
const pfpNames={
  pfpBalance:'Proč se příď zvedá jinak?',
  pfpFuelCG:'Kam se posune těžiště při odběru paliva?',
  pfpClimb:'Co rozhodne u překážky a co na stopkách?',
  pfpWind:'Odkud fouká při pohledu ve směru dráhy?',
  pfpPower:'Zkus najít hodnotu mezi dvěma řádky',
  pfpReserve:'Jakou zásobu předpovídáš při přistání?',
  pfpTrack:'Změní deklinace i řadu hladin?',
  pfpRunway:'Od kterého místa smíš počítat délku přistání?'
};
function performanceDemo(el,kind,data){
  const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,pfpNames[kind]);
  const deg=Math.PI/180;
  const signed=x=>(x>0?'+':'')+fmt(x);
  const mark=(x,y,color)=>{dot(x,y,dark,9);dot(x,y,color,6)};
  if(kind==='pfpBalance'){
    const cg=control(controls,'Poloha těžiště od přední k zadní mezi',0,100,1,25,' %',paint);
    function paint(){
      reset();
      const f=cg.value/100,x=388-86*f,arm=421-x;
      label('Příď',18,32,light);
      line(22,232,580,232,gray,3);
      g.save();g.translate(300,150);g.scale(-1,1);plane(0,0,5.25);g.restore();
      for(const wx of [135,421]){line(wx,171,wx,217,gray,5);dot(wx,217,light,15);dot(wx,217,dark,9)}
      line(x,87,x,199,dark,2,[4,5]);arrow(x,149,x,199,dark,8);arrow(x,149,x,199,gold,4);
      dot(x,149,dark,12);dot(x,149,gold,8);
      center('Tíha',x,74,gold);
      arrow(546,55,546,82+arm*.81,mint,5);
      center('Síla ocasu',515,33,mint,19);
      line(x,250,421,250,gold,2);for(const n of [x,421])line(n,241,n,259,gold,3);
      label('Rameno tíhy',x-11,257,gold,'right',18);center('Hlavní kola',420,286,light,18);
      report('Při stejné hmotnosti je pro rotaci potřeba přibližně '+fmt(100*arm/119,0)+' % vyrovnávacího momentu oproti přední poloze v modelu. Posuň těžiště dozadu a sleduj rameno k hlavním kolům. Ukázka izoluje pouze vliv tíhy.');
    }
    paint();return;
  }
  if(kind==='pfpFuelCG'){
    const {mass,cg,rho,litres,arm}=data;
    const burn=control(controls,'Spotřebované palivo',0,60,.5,litres,' l',paint);
    const tank=control(controls,'Rameno nádrže',25,50,.1,arm,' cm',paint);
    function paint(){
      reset();const m=burn.value*rho,after=mass-m,x=(mass*cg-m*tank.value)/after;
      const pos=v=>300+(v-cg)*185;
      label('Detail polohy CG',22,36,light);label(fmt(after,2)+' kg',577,36,white,'right');
      line(28,162,572,162,gray,2);
      for(let j=-5;j<=5;j++){const a=300+j*46.25;line(a,148,a,176,slate,2);if(!(j%2))center(fmt(cg+j*.25,2),a,205,light,17)}
      line(300,90,300,163,gold,2,[6,4]);center('Vzlet  '+fmt(cg)+' cm',300,77,gold);
      line(pos(x),165,pos(x),232,mint,2);mark(300,162,gold);mark(pos(x),162,mint);
      center('Nyní  '+fmt(x,2)+' cm',Math.max(108,Math.min(492,pos(x))),257,mint);
      label('← k přídi',21,301,light);label('k ocasu →',578,301,light,'right');
      report('Ubylo '+fmt(m,2)+' kg. '+(Math.abs(cg-x)<.00001?'Poloha CG se nezměnila.':'CG se posunulo o '+fmt(Math.abs(cg-x)*10,2)+' mm '+(x>cg?'dozadu.':'dopředu.'))+' Zkus nastavit nádrž přesně na počáteční CG. Potom změň spotřebu.');
    }
    paint();return;
  }
  if(kind==='pfpClimb'){
    options(['Stejná vzdálenost','Stejný čas'],mode=>{
      reset();
      const ends=[[60,600],[84,700]].map(([gs,roc])=>[45+(mode?gs/60:1)*356,245-(mode?roc:roc*60/gs)*.245]);
      line(28,245,575,245,gray);line(45,245,45,38,gray);
      label(mode?'Po jedné minutě':'Po jedné námořní míli',25,28,white);
      const base=mode?[600,700]:[600,500];
      for(const [j,[x,y]] of ends.entries()){
        const col=j?blue:mint;
        line(45,245,x,y,col,4);line(x,y,x,245,col,1,[5,6]);
        if(mode||j===0)plane(x,y,.5,-Math.atan2(245-y,x-45));else mark(x,y,col);
        label((j?'Vy':'Vx')+' · '+base[j]+' ft',mode?x:x+23,mode?y-24:y+(j?20:-14),col,mode?'center':'left',19);
      }
      center('Vx   60 kt • 600 ft/min',146,290,mint,18);center('Vy   84 kt • 700 ft/min',447,290,blue,18);
      report(mode?'Za minutu je při Vy letoun o 100 ft výš, ale také o 0,4 NM dál. Čas a vzdálenost odpovídají modelu bez větru.':'Po jedné míli je v modelu při Vx letoun o 100 ft výš. Zobrazené rychlosti jsou pouze příklad, výška je pro názornost zvětšená.');
    });return;
  }
  if(kind==='pfpWind'){
    const axis=control(controls,'Směr dráhy',10,360,10,220,'°',paint);
    const dir=control(controls,'Vítr od',0,360,5,250,'°',paint);
    const speed=control(controls,'Rychlost větru',0,30,1,10,' kt',paint);
    function paint(){
      reset();const d=(dir.value-axis.value)*deg,v=speed.value;
      const head=v*Math.cos(d),cross=v*Math.sin(d),a=Math.abs(head)<.05?'Podélná':head>0?'Čelní':'Zadní',b=Math.abs(cross)<.05?'Boční':cross>0?'Zprava':'Zleva';
      const x=162,y=165,r=65+v*2.35,dx=r*Math.sin(d),dy=-r*Math.cos(d);
      g.beginPath();g.arc(x,y,134,0,Math.PI*2);g.strokeStyle=slate;g.lineWidth=2;g.stroke();
      rect(x-32,49,64,231,'#324863');line(x,86,x,267,gray,2,[9,8]);
      label('RWY '+String(axis.value/10).padStart(2,'0'),20,27,white,'left',18);
      line(x-140,y,x+140,y,gray,1,[4,4]);
      if(v){
        line(x,y,x,y+dy,head>=0?mint:red,4);line(x,y+dy,x+dx,y+dy,blue,4);
        arrow(x+dx,y+dy,x,y,gold,4);dot(x+dx,y+dy,gold,6);
      }
      label('Vítr od '+dir.value+'°',335,51,gold);
      label(a,335,106,light);label(fmt(Math.abs(head))+' kt',335,149,head>=-.05?mint:red,'left',33);
      label(b,335,216,light);label(fmt(Math.abs(cross))+' kt',335,259,blue,'left',33);
      report((v?'Žlutá šipka míří po větru. Úhel vůči dráze je '+fmt(Math.abs(((dir.value-axis.value+540)%360)-180))+'°. '+a+' '+fmt(Math.abs(head))+' kt, '+b.toLowerCase()+' '+fmt(Math.abs(cross))+' kt.':'Bezvětří. Obě složky jsou nulové.')+' Vyzkoušej opačný směr dráhy se stejným větrem.');
    }
    const row=add(controls,'div','tb-presets');
    for(const [r,w,s] of data)button(row,'RWY '+String(r/10).padStart(2,'0')+' · '+w+'°/'+s,()=>{axis.value=r;dir.value=w;speed.value=s;paint()});
    paint();return;
  }
  if(kind==='pfpPower'){
    const power=control(controls,'Nastavený výkon',data[0][0],data[2][0],1,60,' %',paint);
    function paint(){
      reset();const p=power.value,j=p>data[1][0]?1:0;
      const [a,t,f]=data[j],[b,u,h]=data[j+1],k=(p-a)/(b-a);
      const tas=t+k*(u-t),flow=f+k*(h-f);
      const x=n=>62+476*(n-data[0][0])/(data[2][0]-data[0][0]),y=n=>213-6*(n-data[0][1]);
      label('TAS',26,28,blue);center(fmt(tas,2)+' kt',300,34,white,27);label(fmt(flow,2)+' l/h',570,34,gold,'right',24);
      for(const [i,[s,r]] of data.entries()){
        if(i)line(x(data[i-1][0]),y(data[i-1][1]),x(s),y(r),blue,4);
        line(x(s),y(r),x(s),256,slate,2,[4,5]);mark(x(s),y(r),blue);
        center(r+' kt',x(s),y(r)-19,blue,18);center(s+' %',x(s),286,light,19);
      }
      line(51,255,549,255,gray);
      line(x(p),y(tas),x(p),255,mint,3);mark(x(p),y(tas),mint);
      report('Mezi '+a+' a '+b+' % urazíš '+fmt(k*100)+' % intervalu. Přenes stejný podíl na oba sloupce. Vyjde '+fmt(tas,2)+' kt a '+fmt(flow,2)+' l/h. Model platí pro zvolené tři řádky tabulky.');
    }
    paint();return;
  }
  if(kind==='pfpReserve'){
    const [start,use,keep]=data;
    const init=control(controls,'Při vzletu',90,110,1,start,' USG',paint);
    const spent=control(controls,'Úbytek za polovinu trati',25,45,1,use,' USG',paint);
    function paint(){
      reset();const a=init.value,b=spent.value,c=a-b*2,d=c-keep,x=v=>36+4.8*v;
      label('Dvě stejně náročné poloviny trati',28,34,white);
      const col=d<0?red:mint;
      rect(36,74,a*4.8,58,slate);rect(36,74,b*4.8,58,'#3274a7');rect(x(b),74,b*4.8,58,'#295781');rect(x(2*b),74,c*4.8,58,col);
      center('1. úsek',x(b/2),110);center('2. úsek',x(1.5*b),110);
      if(c>=12)center(String(c),x(2*b+c/2),110,dark,19);
      line(x(a-keep),60,x(a-keep),155,gold,3,[4,4]);
      label('Chráněno '+keep+' USG',x(a-keep),182,gold,'center',18);
      center('Po přistání',151,235,light);center('Rozdíl proti plánu',443,235,light);
      center(c+' USG',151,284,white,32);center(signed(d)+' USG',443,284,col,32);
      report('Teď zbývá '+(a-b)+' USG. Při stejné spotřebě v druhé půli '+(d<0?'bude chybět '+(-d)+' USG do požadované zásoby. Vyhodnoť včas odklon.':d===0?'vyjde přesně požadovaná zásoba. Další zdržení ji ohrozí.':'zbude '+d+' USG navíc nad požadovanou zásobu.')+' Předletový plán posuzuj zvlášť.');
    }
    const row=add(controls,'div','tb-presets');
    for(const [a,b] of [[start,use],data.slice(3)])button(row,a+' USG · úbytek '+b,()=>{init.value=a;spent.value=b;paint()});
    paint();return;
  }
  if(kind==='pfpTrack'){
    const track=control(controls,'Zeměpisná trať',0,359,1,181,'°',paint);
    const variation=control(controls,'Deklinace (− západ, + východ)',-15,15,1,3,'°',paint);
    function paint(){
      reset();const mt=(track.value-variation.value+360)%360,east=mt<180,col=east?mint:blue;
      const x=157,y=159;
      for(const [angle,color] of [[0,'#1b4a4b'],[Math.PI,'#1a3859']]){
        g.beginPath();g.moveTo(x,y);g.arc(x,y,112,angle-Math.PI/2,angle+Math.PI/2);g.closePath();g.fillStyle=color;g.fill();
      }
      line(x,46,x,272,gray,1,[7,6]);
      center('000°',x,32,white);center('180°',x,303,white);
      center('W',72,166,blue);center('E',242,166,mint);
      arrow(x,y,x+103*Math.sin(mt*deg),y-103*Math.cos(mt*deg),gold,5);dot(x,y,gold);
      label('Magnetická trať',307,65,light);label(String(mt).padStart(3,'0')+'°',307,120,gold,'left',44);
      label(east?'Liché tisíce + 500':'Sudé tisíce + 500',307,182,col);
      label(east?'055   075   095':'045   065   085',307,228,col,'left',26);
      label('Příklady řady VFR',307,265,light,'left',17);
      report('Trať po opravě je '+mt+'°. '+(east?'Patří do rozsahu 000° až 179°.':'Patří do rozsahu 180° až 359°.')+' Jde pouze o výběr řady. Použitelnost konkrétní hladiny ověř samostatně.');
    }
    paint();return;
  }
  if(kind==='pfpRunway'){
    const [length,needed,displaced]=data;
    const shift=control(controls,'Posunutí prahu',0,300,1,displaced,' m',paint);
    function paint(){
      reset();const avail=length-shift.value,d=avail-needed,col=d<0?red:mint;
      const s=490/length,x=24+shift.value*s,endpoint=x+needed*s;
      label('Délka dráhy '+length+' m',22,34,light);label('LDA '+avail+' m',575,34,col,'right');
      rect(24,118,490,72,'#3b5068');rect(24,118,x-24,72,'#695446');
      line(x,107,x,203,white,4);line(x+58,154,503,154,white,2,[8,9]);
      center('17',x+31,163,white,23);
      if(shift.value>95)center(shift.value+' m',(x+24)/2,162,gold,17);
      line(514,94,514,267,gray,2,[6,5]);
      arrow(x,83,514,83,col,3);line(x,77,x,106,col,2);
      arrow(x,223,endpoint,223,gold,3);line(x,204,x,228,gold,2);
      center('Potřeba '+needed+' m',(x+endpoint)/2,254,gold,19);
      center((d<0?'Chybí ':'Zbývá ')+Math.abs(d)+' m',300,300,col,25);
      report('Od '+length+' m odečti posunutí '+shift.value+' m. '+(d<0?'Požadovaná délka přesahuje LDA.':'Samotné porovnání délek vychází. Zohledni i další omezení a bezpečnostní rezervu.')+' Změna posuvníku je jen cvičná.');
    }
    const row=add(controls,'div','tb-presets');
    for(const [n,t] of [[0,'Původní práh'],[displaced,'Podle NOTAM'],[length-needed,'Přesně na hranici']])button(row,t,()=>{shift.value=n;paint()});
    paint();
  }
}
// The chart and its optional solution share an aspect ratio at both zoom levels.
function guidedChart(parent,src,caption,guide,large=false){
  const frame=add(parent,'span','tb-chart');
  frame.style.setProperty('--chart-width',large?'min(95vw, 1280px, '+(77*guide.w/guide.h)+'dvh)':'min(100%, '+(500*guide.w/guide.h)+'px)');
  const img=add(frame,'img');img.src=src;img.alt=caption;
  img.style.aspectRatio=guide.w+' / '+guide.h;
  const layer=add(frame,'canvas');layer.width=guide.w*2;layer.height=guide.h*2;layer.setAttribute('aria-hidden','true');
  const g=layer.getContext('2d');g.scale(2,2);
  return path=>{
    g.clearRect(0,0,guide.w,guide.h);
    if(!path)return;
    const p=path.points;
    g.beginPath();g.moveTo(p[0],p[1]);g.lineJoin='round';
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.strokeStyle='#ffffffce';g.lineWidth=5;g.stroke();
    g.strokeStyle='#c00044';g.lineWidth=2.7;g.stroke();
    for(let i=2;i<p.length-2;i+=2){
      g.beginPath();g.arc(p[i],p[i+1],6.5,0,2*Math.PI);
      g.strokeStyle='white';g.lineWidth=4;g.stroke();g.strokeStyle='#c00044';g.lineWidth=2.8;g.stroke();
    }
  };
}
function chartSwitches(fig,guide,paint){
  const group=add(fig,'div','tb-presets tb-traces'),message=add(fig,'div','tb-trace-note');
  message.setAttribute('role','status');
  const paths=[null,...guide.paths];
  const choose=index=>{
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)));
    const path=paths[index];paint(path);message.textContent=path?.desc||'Nejdřív zkus odečet sám. Číslem otázky zapneš pomocné čáry.';
  };
  const buttons=paths.map((path,i)=>button(group,path?'Č. '+path.n:'Originál',()=>choose(i)));
  choose(0);
}
function demo(el,kind,data){
  if(Object.prototype.hasOwnProperty.call(pfpNames,kind))return performanceDemo(el,kind,data);

  if(Object.prototype.hasOwnProperty.call(opNames,kind))return operations(el,kind);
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
      else if(it.kind==='demo')demo(topic,it.key,it.data);
      else if(it.kind==='image'){
        const src=book.figures?.[it.key];if(!/^data:image\/(jpeg|png|webp);base64,/.test(src||''))continue;
        const fig=add(topic,'figure','tb-original');pictures.set(it.key,fig);
        let selectedPath=null;
        const guide=it.guide?.paths?.length?it.guide:null;
        const zoom=button(fig,'',()=>{const dialog=add(root,'dialog','tb-zoom');
          const close=button(dialog,'Zavřít',()=>dialog.close());if(guide)guidedChart(dialog,src,it.s,guide,true)(selectedPath);
          else{const big=add(dialog,'img');big.src=src;big.alt=it.s}
          dialog.onclick=e=>{if(e.target===dialog)dialog.close()};dialog.onclose=()=>dialog.remove();dialog.showModal();close.focus();
        });zoom.setAttribute('aria-label','Zvětšit obrázek. '+it.s);
        if(guide){
          const draw=guidedChart(zoom,src,it.s,guide);
          chartSwitches(fig,guide,path=>{selectedPath=path;draw(path);zoom.setAttribute('aria-label','Zvětšit obrázek. '+it.s+' '+(path?.desc||''))});
        }else{const img=add(zoom,'img');img.src=src;img.alt=it.s}
        add(fig,'figcaption','',it.s);
      }else if(['note','formula','example'].includes(it.kind)){
        const box=add(topic,'div','tb-callout tb-'+it.kind);prose(add(box,'b'),it.label);prose(add(box,'p'),it.s);
      }else if(it.kind==='p')prose(add(topic,'p'),it.s);
    }
    if(Array.isArray(s.reading)&&Array.isArray(book.references)){
      const links=add(topic,'details','tb-reading');
      add(links,'summary','','Zdroje k tématu');
      for(const index of s.reading){
        const ref=book.references[index];
        if(!Array.isArray(ref)||!/^https:\/\//.test(ref[1]))continue;
        const a=add(links,'a','',ref[0]);a.href=ref[1];a.target='_blank';a.rel='noopener noreferrer';
      }
    }
    if(!s.questions?.length)continue;
    const details=add(topic,'details','tb-questions');
    add(details,'summary','','Otázky z podkladu ('+s.questions.length+')');
    for(const q of s.questions){
      const row=add(details,'div','tb-question');content.set(q.n,[details,row,title,index]);
      add(row,'b','',q.n+'. '+q.q);add(row,'p','',q.a);
      if(q.note)add(row,'div','tb-practice',q.note);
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
