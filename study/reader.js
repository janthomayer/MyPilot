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
    if(guide.focus){
      frame.style.overflow='hidden';
      const [x,y,z]=path?.view||[guide.w/2,guide.h/2,1];
      const shift=(v,size)=>Math.max(1-z,Math.min(0,.5-z*v/size))*100;
      for(const node of [img,layer]){
        node.style.transformOrigin='0 0';
        node.style.transform='translate('+shift(x,guide.w)+'%, '+shift(y,guide.h)+'%) scale('+z+')';
      }
    }
    if(!path)return;
    if(path.spot){
      const [x,y,rx,ry,angle]=path.spot;
      g.beginPath();g.ellipse(x,y,rx,ry,angle*Math.PI/180,0,Math.PI*2);
      const width=guide.focus?1.5:Math.max(1.5,guide.w/210);
      g.strokeStyle='white';g.lineWidth=width*2;g.stroke();
      g.strokeStyle='#c00044';g.lineWidth=width;g.stroke();
      return;
    }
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
    const path=paths[index];paint(path);message.textContent=path?.desc||(guide.focus?'Číslem úlohy přiblížíš část mapy. Tlačítkem Originál se vrátíš k celku.':guide.spots?'Číslem otázky zvýrazníš detail na obrázku.':'Nejdřív zkus odečet sám. Číslem otázky zapneš pomocné čáry.');
  };
  const buttons=paths.map((path,i)=>button(group,path?'Č. '+path.n:'Originál',()=>choose(i)));
  choose(0);
  return n=>{
    const i=paths.findIndex(path=>path?.n===n);
    if(i>0)choose(i);
  };
}
// Aircraft general knowledge. Schematic models for study only.
const agkNames={
  agProfile:'Kde je profil nejtlustší?',
  agTrim:'Co udělá malá ploška s celou výškovkou?',
  agBus:'Kudy teče proud do palubní sítě?',
  agStroke:'Podle ventilů rozpoznej pracovní dobu',
  agIce:'Co udělá ohřev s otáčkami pevné vrtule?',
  agProp:'Stejné nastavení listu, jiný úhel náběhu',
  agPitot:'Co ukážou tři přístroje při jedné závadě?',
  agQnh:'Změníš tlak v okénku. Změní se výška?',
  agWind:'Co ukazuje rychloměr a co GPS?',
  agArcs:'Patří 95 kt do rozsahu pro plné klapky?',
  agCompass:'Při jakém údaji dokončíš zatáčku?',
  agTurn:'Jaký náklon odpovídá 3° za sekundu?',
  agHsi:'Podívej se na trať shora'
};
function aircraftDemo(el,kind,data){
  const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,agkNames[kind]);
  const rad=Math.PI/180;
  const arc=(x,y,r,a,b,c,w=3)=>{
    g.beginPath();g.arc(x,y,r,a*rad,b*rad);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  function stat(x,y,t,v,c=mint){
    center(t,x,y,light,20);center(v,x,y+38,c,29);
  }
  function rose(x,y,hdg){
    dot(x,y,'#122c44',109);arc(x,y,109,0,360,slate,3);
    for(let i=0;i<360;i+=10){
      const a=(i-hdg-90)*rad,c=Math.cos(a),s=Math.sin(a),l=i%30?101:95;
      line(x+c*l,y+s*l,x+c*108,y+s*108,light,2);
      if(!(i%30))center(({0:'N',90:'E',180:'S',270:'W'})[i]||i/10,x+c*82,y+6+s*82,white,17);
    }
  }
  if(kind==='agProfile'){
    const chord=control(controls,'Délka tětivy',100,200,5,150,' cm',paint);
    const thick=control(controls,'Relativní tloušťka',8,20,1,12,' %',paint);
    function paint(){
      reset();
      const c=chord.value*2.6,t=thick.value/100,x0=300-c/2,x=x0+.3*c;
      // Normalized, symmetric 4-digit profile with a closed trailing edge.
      const half=u=>.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4;
      const pts=[];
      for(let j=0;j<=240;j++){
        const a=j*rad*1.5,u=(1-Math.cos(a))/2;
        pts.push([x0+c*u,150+(j<120?-1:1)*c*t*.5*half(u)/half(.3)]);
      }
      poly(pts,slate);
      for(let j=1;j<pts.length;j++)line(...pts[j-1],...pts[j],blue,2.4);
      line(x0,150,x0+c,150,white,1.8,[6,6]);
      const h=c*t/2;
      arrow(x,50,x,150-h,mint);arrow(x,245,x,150+h,mint);line(x,150-h,x,150+h,mint,3);
      center('Maximum  '+fmt(chord.value*t)+' cm',x,32,mint,23);
      line(x0,164,x0,278,gray,1.5,[4,6]);line(x0+c,164,x0+c,278,gray,1.5,[4,6]);
      arrow(300,269,x0,269,gold);arrow(300,269,x0+c,269,gold);center('Tětiva  '+chord.value+' cm',300,303,gold,23);
      report('Na tomto souměrném profilu je maximum asi ve 30 % tětivy. '+chord.value+' cm × '+thick.value+' % = '+fmt(chord.value*t)+' cm. Zkus změnit délku a ponechat procenta.');
    }
    paint();
  }else if(kind==='agTrim'){
    options(['Příď nahoru','Neutrál','Příď dolů'],i=>{
      reset();
      const s=1-i,y=154-s*55,end=y+s*40;
      label('Proudění',25,48,light);arrow(30,68,162,68,blue);
      line(27,154,574,154,gray,1.5,[5,6]);
      poly([[28,154],[65,135],[206,139],[206,169],[65,173]],slate);
      poly([[210,139],[423,y-7],[423,y+7],[210,169]],blue);
      line(425,y,537,end,gold,10);dot(208,154,white,7);dot(425,y,white,6);
      if(s){
        arrow(316,154,316,154-29*s,white,3);
        arrow(506,end+54*s,506,end-59*s,mint,4);
        line(425,y,548,y-32*s,light,1.5,[6,5]);
      }
      center('Stabilizátor',113,217,light,19);center('Výškovka',314,70,blue);
      center('Ploška',506,260,gold);center(s?'Síla vzduchu na plošku '+(s>0?'↑':'↓'):'Ploška v ose výškovky',300,297,mint,22);
      report(s?'Zlatá ploška se vůči výškovce vychýlí '+(s>0?'dolů. Síla na plošku zvedá výškovku a přispívá ke zvednutí přídě.':'nahoru. Síla na plošku sklápí výškovku dolů a pomáhá sklopit příď.'):'Boční pohled na běžnou vyvažovací plošku. Přepni požadovaný směr a sleduj plošku vůči prodloužené ose výškovky.');
    });
  }else if(kind==='agBus'){
    let off=false;
    const watts=control(controls,'Celkový příkon spotřebičů',24,240,12,84,' W',paint);
    options(['Alternátor pracuje','Bez dobíjení'],i=>{off=!!i;paint()});
    function paint(){
      reset();
      const v=off?12:14,a=watts.value/v;
      stat(144,44,'Alternátor',off?'Výpadek':'14 V',off?red:mint);
      stat(456,44,'Baterie',off?'Napájí síť':'Dobíjení',off?gold:light);
      arrow(144,98,144,157,off?gray:mint,4);
      if(off){line(126,110,162,144,red,5);line(126,144,162,110,red,5);arrow(456,98,456,157,gold,4)}
      else arrow(456,157,456,98,blue,3);
      line(44,160,556,160,off?gold:mint,6);
      center('Sběrnice',300,143,white,19);arrow(300,161,300,211,white,3);
      stat(109,251,'Napětí',v+' V',blue);stat(300,251,'Příkon',watts.value+' W',white);stat(494,251,'Odběr',fmt(a,2)+' A',gold);
      report('Zjednodušená síť se stálým příkonem. Spotřebiče odebírají '+watts.value+' W ÷ '+v+' V = '+fmt(a,2)+' A. '+(off?'Proud dodává baterie. Čas do vybití tímto výpočtem nezjistíš.':'Případný dobíjecí proud baterie se k odběru spotřebičů přičítá.'));
    }
  }else if(kind==='agStroke'){
    const stages=['Sání','Komprese','Expanze','Výfuk'];
    options(stages,i=>{
      reset();
      const down=i%2===0,ink=[blue,gold,red,gray][i],cx=171,cy=242;
      const pin=cx+(down?37:-37),py=cy-Math.sqrt(111**2-37**2);
      rect(94,57,154,py-74,ink+'55');
      rect(82,41,178,16,slate);
      for(const x of [88,254])line(x,49,x,200,slate,12);
      for(const [x,open] of [[121,i===0],[221,i===3]]){
        const y=open?75:55;
        rect(x-15,39,30,20,dark);line(x,15,x,y,white,5);line(x-18,y,x+18,y,white,6);
        if(open)arrow(x-11,i===0?21:103,x-11,i===0?103:21,ink,3);
      }
      arc(cx,cy,37,0,360,slate,4);line(cx,cy,pin,cy,gray,14);line(pin,cy,cx,py,white,11);
      dot(pin,cy,blue,6);dot(cx,cy,gold,8);
      rect(96,py-17,150,34,light);line(96,py-11,246,py-11,dark);dot(cx,py,slate,7);
      arrow(48,down?82:179,48,down?179:82,ink,4);
      arc(cx,cy,55,207,333,gold,2);arrow(209,202,220,217,gold,2);
      center('Píst '+(down?'dolů':'nahoru'),171,305,ink);
      center((i+1)+' · '+stages[i],429,52,ink,29);
      center((i*180)+'° až '+((i+1)*180)+'°',429,89,light);
      stat(429,152,'Sací ventil',i===0?'otevřený':'zavřený',i===0?blue:white);
      stat(429,241,'Výfukový ventil',i===3?'otevřený':'zavřený',i===3?blue:white);
      report(['Přes otevřený sací ventil proudí náplň do zvětšujícího se prostoru nad pístem.','Oba ventily těsní. Píst stoupá a objem náplně se zmenšuje.','Tlak spalin koná práci. Píst klesá stejně jako při sání, ale oba ventily jsou uzavřené.','Píst stoupá a přes otevřený výfukový ventil vytlačuje spaliny. Dvě otáčky jsou u konce.'][i]+' Schéma ukazuje střed každé doby.');
    });
  }else if(kind==='agIce'){
    options(['Čisté sání','Led v karburátoru'],i=>{
      reset();
      const pts=i?[[49,75],[179,138],[258,196],[301,164],[336,182],[427,119],[485,109],[502,75],[564,75]]:[[49,75],[179,75],[258,75],[274,111],[485,111],[502,75],[564,75]];
      rect(268,50,225,182,'#443933');center('Ohřev zapnutý',380,34,gold);
      center('Bez ohřevu',146,34,light);line(49,75,562,75,gray,1,[3,6]);
      arrow(41,231,41,46,gray);arrow(41,231,578,231,gray);
      for(let j=1;j<pts.length;j++)line(...pts[j-1],...pts[j],i?gold:mint,4);
      dot(260,pts[2][1],white,5);dot(502,75,white,5);
      center('Zapnout',268,263,gold);center('Vypnout',493,263,gold);label('Otáčky ↑',45,298,blue);label('Čas →',566,298,light,'right');
      report(i?'Před ohřevem otáčky postupně klesají. Během tání mohou kolísat, potom opět rostou. Křivka je názorná, neurčuje dobu ohřevu.':'Při stejné poloze plynu je pokles vázaný na teplý, méně hustý vzduch. Po návratu na studený vzduch se otáčky obnoví. Průběh je schematický.');
    });
  }else if(kind==='agProp'){
    const speed=control(controls,'Dopředná rychlost',35,110,5,75,' kt',paint);
    function paint(){
      reset();
      const f=Math.atan(speed.value/220)/rad,b=30,x=46,y=235;
      const ray=(a,c,r)=>line(x,y,x+r*Math.cos(a*rad),y-r*Math.sin(a*rad),c,3);
      ray(0,white,350);ray(f,blue,342);ray(b,mint,347);
      arc(x,y,88,-b,0,mint);arc(x,y,200,-b,-f,gold,5);
      dot(x,y,white);label('C · tětiva',216,46,mint);label('R · rovina otáčení',103,266,white, 'left',19);
      stat(490,76,'Nastavení β','30°',mint);stat(490,170,'Náběh α',fmt(b-f)+'°',gold);
      center('D · směr relativního proudění',300,303,blue);
      report('Při obvodové rychlosti 220 kt má v tomto řezu směr proudu sklon '+fmt(f)+'°. Náběh je 30° − '+fmt(f)+'° = '+fmt(b-f)+'°. Zvýšení dopředné rychlosti úhel náběhu zmenší. Model zanedbává indukované proudění.');
    }
    paint();
  }else if(kind==='agPitot'){
    let climb=true,fault=0;
    options(['Stoupám','Klesám'],i=>{climb=!i;paint()});
    options(['V pořádku','Vstup ucpaný','Vstup i odtok','Statika ucpaná'],i=>{fault=i;paint()},3);
    function paint(){
      reset();
      const trapped=fault===2,blocked=fault===3,up=climb?'roste':'klesá';
      const readings=[['stálá','k nule',climb?'roste':'klesá',climb?'klesá':'roste'][fault],blocked?'stojí':up,blocked?'nula':climb?'nahoru':'dolů'];
      const feed=(x,y,bad)=>{if(bad){line(x-9,y-9,x+9,y+9,red,4);line(x-9,y+9,x+9,y-9,red,4)}};
      label('Celkový tlak',30,40,gold);line(30,60,78,60,gold,4);line(78,60,78,156,gold,4);
      line(78,101,32,101,gold,3);label('Odtok',17,134,light,'left',17);feed(30,60,fault===1||trapped);feed(32,101,trapped);
      label('Statický tlak',566,40,blue,'right');line(567,60,320,60,blue,4);feed(567,60,blocked);
      line(320,60,320,102,blue,4);line(126,102,500,102,blue,4);
      for(const [j,x] of [100,300,500].entries()){
        const xx=j?x:x+26;line(xx,102,xx,156,blue,4);dot(xx,102,blue,5);
        rect(x-87,156,174,99,slate);stat(x,190,['Rychloměr','Výškoměr','Variometr'][j],readings[j],blocked||(!j&&fault)?gold:mint);
      }
      center((climb?'Stoupání':'Klesání')+' při stálé CAS',300,301,white);
      report(['Při stálé kalibrované rychlosti se IAS v modelu nemění. Výškoměr i variometr správně reagují na změnu výšky.','Odtok zůstává otevřený. Tlak v Pitotově vedení se blíží okolnímu tlaku, rozdíl téměř zmizí.','Celkový tlak je uvězněný. Rychloměr reaguje na změnu výšky, protože se mění jen statický tlak.','Statický tlak se v přístrojích nemění. Výškoměr zůstává na původním údaji a variometr se po chvíli ustálí na nule.'][fault]);
    }
  }else if(kind==='agQnh'){
    const set=control(controls,'Nastavení na výškoměru',980,1020,1,1010,' hPa',paint);
    function paint(){
      reset();
      const err=8*(set.value-1000),y=158-err*.56;
      stat(146,46,'Místní QNH','1 000 hPa',blue);
      stat(146,143,'Indikovaná výška',fmt(400+err)+' m',gold);
      stat(146,238,'Chyba údaje',(err>0?'+':'')+err+' m',err===0?mint:gold);
      line(292,158,575,158,mint,2,[5,6]);plane(393,158,.85);line(302,y,566,y,gold,3);
      if(Math.abs(err)>32)arrow(545,158,545,y,gold);
      center('Skutečná výška 400 m',432,303,mint);
      report('Při stejném okolním tlaku a standardní teplotě ukazuje výškoměr '+(err===0?'správnou výšku.':('o '+Math.abs(err)+' m '+(err>0?'víc. Pozor na menší odstup od země.':'méně.')))+' Model používá zaokrouhlení 8 m na 1 hPa z testu.');
    }
    paint();
  }else if(kind==='agWind'){
    const h=control(controls,'Tlaková výška',0,8000,500,0,' ft',paint);
    const w=control(controls,'Vítr (+ do zad, − proti)',-40,40,5,-30,' kt',paint);
    function paint(){
      reset();
      const tas=100+h.value/500,gs=tas+w.value,x=58+tas*3.1,end=58+gs*3.1;
      stat(98,36,'IAS ≈ CAS','100 kt',white);stat(300,36,'Odhad TAS',tas+' kt',blue);stat(500,36,'GS',gs+' kt',mint);
      arrow(58,125,x,125,blue,5);plane(60,125,.63);
      line(x,125,x,190,gray,1.5,[4,6]);line(end,190,end,253,gray,1.5,[4,6]);
      if(w.value)arrow(x,190,end,190,gold,4);else dot(x,190,gold);
      label(w.value===0?'Bezvětří':(w.value<0?'Protivítr ':'Do zad ')+Math.abs(w.value)+' kt',42,196,gold);
      arrow(58,253,end,253,mint,5);center('35 NM za '+fmt(35/gs*60)+' min',300,301,mint,24);
      report('Bez přístrojových a polohových chyb. Při stálé IAS vychází odhad TAS '+tas+' kt. '+(w.value<0?'Protivítr ubírá ':w.value>0?'Zadní vítr přidá ':'Při bezvětří je rozdíl ')+Math.abs(w.value)+' kt vůči zemi. Model počítá pouze vítr ve směru tratě.');
    }
    paint();
  }else if(kind==='agArcs'){
    const [v0,v1,fe,no,ne,start]=data;
    const speed=control(controls,'Indikovaná rychlost',30,ne,5,start,' kt',paint);
    function paint(){
      reset();
      const a=v=>135+v*270/(ne+10),x=164,y=158,v=speed.value;
      arc(x,y,131,0,360,slate,5);arc(x,y,119,a(v0),a(fe),white,10);
      arc(x,y,106,a(v1),a(no),mint,9);arc(x,y,106,a(no),a(ne),gold,9);
      const tick=(k,r,l,c,w)=>{const cs=Math.cos(a(k)*rad),sn=Math.sin(a(k)*rad);line(x+cs*r,y+sn*r,x+cs*l,y+sn*l,c,w)};
      for(let j=0;j<=ne+10;j+=10){
        tick(j,98,j%20?93:90,light,2);
        if(!(j%20))center(j,x+Math.cos(a(j)*rad)*73,y+Math.sin(a(j)*rad)*73+6,white,16);
      }
      tick(ne,91,125,red,6);tick(v,0,99,white,4);dot(x,y,blue,9);
      center(v+' kt',x,235,white,22);
      const rows=[[white,'Klapky',v0+'–'+fe],[mint,'Normální rozsah',v1+'–'+no],[gold,'Opatrně',no+'–'+ne],[red,'Mez VNE',ne]];
      rows.forEach(([c,t,s],i)=>{const top=44+67*i;line(330,top-5,351,top-5,c,7);label(t,366,top,c,'left',19);label(s+' kt',366,top+27,white,'left',22)});
      report('Modelová stupnice. '+(v>=ne?'Na červené čáře jsi na nepřekročitelné mezi.':v>no?'Žlutý oblouk vyžaduje zvýšenou pozornost a klidné ovzduší.':v>fe?'V zeleném rozsahu, ale nad limitem pro plné vysunutí klapek.':v>=v1?'Oblouky se překrývají. Samotná rychlost v bílém oblouku neurčuje správnou polohu klapek.':v>=v0?'V bílém oblouku, ale pod začátkem zeleného. Záleží na konfiguraci a zatížení.':'Pod začátkem obou oblouků. Zkontroluj, kde leží dolní mez bílého oblouku.')+' Čísla nepatří žádnému konkrétnímu typu.');
    }
    paint();
  }else if(kind==='agCompass'){
    const hdg=v=>String(v).padStart(3,'0')+'°';
    options(data.map(([a,b])=>hdg(a)+' → '+hdg(b)),i=>{
      reset();
      const [from,to,shown,dir]=data[i];
      rose(158,157,0);
      function pointer(a,r,c){arrow(158,157,158+r*Math.sin(a*rad),157-r*Math.cos(a*rad),c,4)}
      pointer(to,68,mint);pointer(shown,to===shown?47:67,gold);dot(158,157,white);
      const end=to-90;
      arc(158,157,126,Math.min(from-90,end),Math.max(from-90,end),blue,2.5);
      const px=158+126*Math.cos(end*rad),py=157+126*Math.sin(end*rad);
      arrow(px+dir*12*Math.sin(end*rad),py-dir*12*Math.cos(end*rad),px,py,blue);
      stat(432,42,'Zatáčka '+(dir===1?'vpravo':'vlevo'),hdg(from),blue);
      stat(432,140,'Údaj při vyrovnání',shown+'°',gold);stat(432,239,'Po ustálení',to+'°',mint);
      report(['Na severu kompas zaostává. Vyrovnej před tím, než se na kompasu objeví sever.','Při dotáčení na západ test zanedbává chybu. Obě šipky leží na stejném směru.','Na jihu údaj předbíhá. Při této pravé zatáčce už kompas ukazuje za jih.'][i]+' Jde o výukové porovnání kurzů na severní polokouli.');
    });
  }else if(kind==='agTurn'){
    const speed=control(controls,'Pravá rychlost TAS',60,180,5,100,' kt',paint);
    const bank=control(controls,'Pravý náklon',0,40,1,25,'°',paint);
    button(controls,'Nastavit nejbližší celý stupeň',()=>{bank.value=Math.round(ideal());paint()});
    function ideal(){return Math.atan(3*rad*speed.value*1852/3600/9.81)/rad}
    function paint(){
      reset();
      const b=ideal(),d=bank.value-b,matched=Math.abs(d)<=.5;
      const wing=(a,col,w)=>{
        const x=119*Math.cos(a*rad),y=119*Math.sin(a*rad);
        line(165-x,112-y,165+x,112+y,col,w);
      };
      line(28,112,304,112,slate,2,[5,6]);wing(b,mint,5);wing(bank.value,white,9);dot(165,112,white,14);dot(165,112,dark,7);
      stat(461,53,'Pro 3°/s',fmt(b)+'°',mint);stat(461,151,'Zvolený náklon',bank.value+'°',white);
      line(55,251,279,251,slate,42);line(147,229,147,273,gray,2);line(185,229,185,273,gray,2);
      dot(166+(matched?0:Math.sign(d)*Math.min(96,26+Math.abs(d)*4)),251,matched?mint:gold,15);
      center(matched?'Střed':d>0?'Skluz':'Výkluz',462,261,matched?mint:gold,27);
      report('Při '+speed.value+' kt a 3°/s potřebuješ náklon asi '+fmt(b)+'°. '+(matched?'Kulička je přibližně uprostřed.':d>0?'Vpravo je uvnitř zatáčky. Zkus zmenšit náklon.':'Vlevo je vně zatáčky. Zkus při stejném tempu náklon zvětšit.')+' Poloha kuličky je schematická.');
    }
    paint();
  }else if(kind==='agHsi'){
    const heading=control(controls,'Kurz přídě',70,110,5,90,'°',paint);
    const cdi=control(controls,'Odchylka CDI (+ trať vpravo)',-2,2,1,1,'',paint);
    function paint(){
      reset();rose(156,159,heading.value);
      g.save();g.translate(156,159);g.rotate((90-heading.value)*rad);
      for(const x of [-42,-21,21,42])dot(x,0,gray,3);
      arrow(0,-39,0,-68,mint,4);line(0,39,0,68,mint,4);line(21*cdi.value,-37,21*cdi.value,37,mint,4);g.restore();
      line(139,159,173,159,gold,3);line(156,135,156,182,gold,3);line(148,179,164,179,gold);
      poly([[146,35],[166,35],[156,48]],gold);
      stat(434,49,'Kurz přídě',String(heading.value).padStart(3,'0')+'°',gold);
      stat(434,148,'Zvolená trať','090°  TO',mint);
      center(!cdi.value?'Na trati':cdi.value>0?'Trať vpravo':'Trať vlevo',434,265,white,25);
      report('Změň jen kurz přídě. Růžice se pootočí, ale poloha vůči zvolené trati zůstane stejná. Posun střední části mění až druhý ovladač. Jde o statický příklad příletu k VOR.');
    }
    paint();
  }
}

// Air law exercises use the same accessible canvas controls as the other readers.
const lawNames={
  alHours:'Jak se počítá sólo a samostatná navigace?',
  alNotam:'Rozděl časovou skupinu z NOTAMu',
  alClass:'Co se změní při přeletu nad údolím?',
  alShelves:'Můžeš pod oběma částmi TMA pokračovat stejně vysoko?',
  alTsa:'Kde leží letoun vůči vyhrazenému prostoru?',
  alHeight:'Jak vysoko musíš nad překážku?',
  alTransition:'Jak místní tlak souvisí s převodní hladinou?',
  alLevels:'Která řada hladin odpovídá magnetické trati?',
  alVmc:'Co se změní přesně ve FL 100?',
  alSvfr:'Splňuje počasí na letišti číselné podmínky?',
  alCode:'Jaký kód odpovídá situaci v ČR?',
  alPriority:'Ze které strany přilétá druhý letoun?',
  alRunways:'Která dráha je při pohledu z druhé strany levá?',
  alPapi:'Jak se mění obraz PAPI?',
  alHold:'Kdy je celá dráha uvolněná?',
  alLight:'Jak čte stejnou barvu pilot ve vzduchu a na zemi?',
  alSar:'Jaký druh pomoci žádají lidé na zemi?'
};
function lawDemo(el,kind,data){
  const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,lawNames[kind]);
  const ft=v=>fmt(v,0)+' ft',fl=v=>'FL '+String(v).padStart(3,'0');
  const stat=(x,y,t,v,c=mint)=>{center(t,x,y,light,19);center(v,x,y+34,c,26)};
  const rad=Math.PI/180;
  const ring=(x,y,r,a,b,c)=>{g.beginPath();g.arc(x,y,r,a*rad,b*rad);g.strokeStyle=c;g.lineWidth=2;g.stroke()};
  function above(x,y,degrees,c=white,k=1){
    g.save();g.translate(x,y);g.rotate(degrees*rad);g.scale(k,k);
    poly([[0,-37],[5,-29],[6,-8],[40,-1],[40,6],[5,4],[3,25],[14,29],[14,34],[0,32],[-14,34],[-14,29],[-3,25],[-5,4],[-40,6],[-40,-1],[-6,-8],[-5,-29]],c);
    g.restore();
  }
  if(kind==='alHours'){
    const dual=control(controls,'S instruktorem',20,40,1,35,' h',paint);
    const local=control(controls,'Ostatní sólo',0,12,1,6,' h',paint);
    const nav=control(controls,'Sólo navigace',0,12,1,4,' h',paint);
    function paint(){
      reset();const solo=local.value+nav.value,total=dual.value+solo;
      stat(145,39,'Výcvik celkem',total+' / 45 h',total>=45?mint:gold);
      stat(452,39,'Ve dvojím řízení',dual.value+' / 25 h',dual.value>=25?mint:gold);
      const x=38+dual.value*8;rect(38,113,512,44,slate);
      rect(38,113,dual.value*8,44,blue);rect(x,113,local.value*8,44,gold);rect(x+local.value*8,113,nav.value*8,44,mint);
      line(398,104,398,168,white,2);center('45 h',398,191,white,17);
      stat(145,234,'Sólo celkem',solo+' / 10 h',solo>=10?mint:gold);
      stat(452,234,'Z toho navigace',nav.value+' / 5 h',nav.value>=5?mint:gold);
      const missing=['celkový čas','dvojí řízení','sólo','sólo navigace'].filter((_,j)=>[total<45,dual.value<25,solo<10,nav.value<5][j]);
      report('Modrá představuje dvojí řízení, žlutá ostatní sólo a zelená sólo navigaci. '+(missing.length?'Zkontroluj ještě '+missing.join(', ')+'.':'Časová minima v tomto příkladu vycházejí. Ověř i předepsaný samostatný navigační let.')+' Model bez zápočtů a simulátoru.');
    }
    paint();
  }else if(kind==='alNotam'){
    options(data.flatMap(([id])=>[id+' · B',id+' · C']),i=>{
      reset();
      const entry=data[Math.floor(i/2)],raw=entry[1+i%2],pairs=raw.match(/../g);
      const meaning=i%2?'Konec platnosti':'Začátek platnosti';
      center(entry[0]+'   ·   '+(i%2?'C':'B')+') '+raw,300,46,white,28);
      pairs.forEach((v,j)=>{const x=27+j*111;rect(x,85,101,103,slate);
        center(['rok','měsíc','den','hodina','minuta'][j],x+50,117,light,18);center(v,x+50,163,j<3?mint:gold,31)});
      const value=+pairs[2]+'. '+(+pairs[1])+'. 20'+pairs[0]+'   '+pairs[3]+':'+pairs[4]+' UTC';
      stat(300,245,meaning,value,white);report(meaning+' pro '+entry[0]+' připadá na '+value+'. První tři dvojice jsou datum, poslední dvě udávají čas v UTC.');
    });
  }else if(kind==='alClass'){
    const terrain=control(controls,'Výška terénu AMSL',500,1700,50,1500,' ft',paint);
    function paint(){
      reset();const agl=2300-terrain.value,ground=298-terrain.value*.09,limit=ground-90;
      rect(17,12,565,limit-12,'#173b57');rect(17,limit,565,90,'#1c504b');rect(17,ground,565,309-ground,'#524537');
      line(17,limit,582,limit,white,2,[7,7]);center('E',55,44,blue,25);center('G',55,limit+54,mint,25);
      center('1 000 ft AGL',473,limit+23,white,18);plane(178,91,.93);
      line(178,107,178,ground,white,2,[4,4]);
      center(ft(agl)+' AGL',292,(109+ground)/2,gold,22);
      center('2 300 ft AMSL',178,36,white,19);center('Třída '+(agl<=1000?'G':'E'),470,39,agl<=1000?mint:blue,24);
      center('Terén '+ft(terrain.value)+' AMSL',300,292,white,20);
      report('Model mimo místní prostory. 2 300 − '+fmt(terrain.value)+' = '+ft(agl)+' AGL. '+(agl<=1000?'Do 1 000 ft AGL včetně jsi zde v G.':'Nad 1 000 ft AGL jsi zde v E. Zkontroluj i odstup od oblaků.'));
    }
    paint();
  }else if(kind==='alShelves'){
    const level=control(controls,'Hladina v řezu mapou',55,90,5,70,'',paint);
    function paint(){
      reset();const y=v=>61+(95-v)*4.5;
      for(const [j,[town,name,base]] of data.entries()){
        const x=18+282*j,ok=level.value<base;
        rect(x,32,280,y(base)-32,'#234765');center(name+'  ·  '+fl(base),x+140,58,blue,21);
        line(x,y(base),x+280,y(base),gold,3);
        center(town,x+140,275,light,20);center(ok?'Pod TMA':'Mez nebo TMA',x+140,303,ok?mint:red,20);
      }
      line(22,y(level.value),576,y(level.value),white,2,[8,6]);
      plane(119,y(level.value),.72);center(fl(level.value),300,21,white,20);
      report('Historická příloha AL-001. '+(level.value<data[1][2]?'Jsi níže než oba spodky.':level.value<data[0][2]?'Vlevo zbývá místo, vpravo již zasahuješ k hranici nebo do TMA.':'Jsi na hranici nebo výše u obou částí.')+' Model ukazuje jen svislé hranice, neurčuje cestovní hladinu.');
    }
    paint();
  }else if(kind==='alTsa'){
    let active=true;const alt=control(controls,'Výška nad terénem',200,1600,100,800,' ft',paint);
    options(['TSA aktivní','TSA neaktivní'],i=>{active=!i;paint()});
    function paint(){
      reset();const y=h=>281-h*.149,v=alt.value;
      rect(17,y(1000),566,700*.149,active?'#632f3a':'#233c4e');
      line(17,y(1000),583,y(1000),active?red:gray,2);line(17,y(300),583,y(300),active?red:gray,2);
      label('1 000 ft AGL',26,121,light, 'left',18);label('300 ft AGL',26,261,light,'left',18);
      center(active?'TSA aktivní':'TSA neaktivní',445,169,active?red:light);
      line(18,y(500),582,y(500),gold,2,[5,6]);label('500 ft',25,y(500)-10,gold);
      rect(17,281,566,24,'#534331');plane(259,y(v),.8);center(ft(v)+' AGL',420,29,white,22);
      report((v<500?'Pod modelovým denním minimem pro volnou krajinu. ':active&&v<=1000?'Zasahuješ do aktivní vrstvy nebo jsi na hranici. ':active?'Jsi nad horní mezí TSA. ':'Zadaná TSA se nyní neuplatní. ')+'Samostatně ověř odstup od překážek a všechna další minima. Hraniční hodnota nedává rezervu.');
    }
  }else if(kind==='alHeight'){
    let town=true;const obstacle=control(controls,'Výška překážky nad terénem',100,700,50,450,' ft',paint);
    options(['Zástavba','Volná krajina'],i=>{town=!i;paint()});
    function paint(){
      reset();const top=1200+obstacle.value,gap=town?1000:500,h=top+gap,y=261-obstacle.value*.12;
      rect(17,261,566,48,'#36443d');center('Terén 1 200 ft AMSL',300,292,white);
      poly([[70,261],[97,y],[124,261]],slate);line(97,y,97,261,light);dot(97,y,red);
      label(ft(top),32,y-14,red);line(107,y,291,y,gray,2,[4,5]);
      const high=y-gap*.12;plane(174,high,.74);line(220,high,297,high,mint,2);
      arrow(278,y,278,high,mint,3);center('+'+ft(gap),226,y-gap*.06+6,mint,18);
      stat(449,69,'Okruh',town?'600 m':'150 m',blue);stat(449,165,'Vypočtená mez',ft(h),mint);center('AMSL',449,228,light,18);
      report('Nejvyšší překážka je uvnitř posuzovaného okruhu. '+ft(top)+' + '+ft(gap)+' = '+ft(h)+' AMSL. Model nepočítá s dalšími omezeními ani s rezervou pro bezpečné nouzové přistání.');
    }
  }else if(kind==='alTransition'){
    const q=control(controls,'QNH pro tabulku ENR 3',970,1055,1,1013,' hPa',paint);
    function paint(){
      reset();const tl=data.find(([max])=>q.value<=max)[1];
      const selected=data.findIndex(([,v])=>v===tl);
      center('QNH v hPa',129,39,light);center('TL',307,39,light);
      data.forEach((row,j)=>{
        const y=58+j*61;rect(19,y,360,51,j===selected?'#22574e':slate);
        const t=j===0?'≤ '+row[0]:j===3?'≥ '+(data[j-1][0]+1):(data[j-1][0]+1)+' až '+row[0];
        center(t,129,y+33,white,21);center(fl(row[1]),307,y+33,j===selected?mint:light,21);
      });
      stat(489,111,'Převodní hladina',fl(tl));stat(489,206,'FL 065',tl<=65?'nad TL':'pod TL',tl<=65?mint:gold);
      report('Podle české tabulky vychází při QNH '+fmt(q.value)+' hPa převodní hladina '+fl(tl)+'. Zkus posun z 1 013 na 1 014 hPa. Pro skutečný let ověř hlášenou TL.');
    }
    paint();
  }else if(kind==='alLevels'){
    const track=control(controls,'Magnetická trať',0,359,1,90,'°',paint);
    const tl=control(controls,'Číslo převodní hladiny',60,80,10,70,'',paint);
    function paint(){
      reset();const east=track.value<180,a=(track.value-90)*rad;
      ring(147,154,103,0,360,slate);line(147,50,147,259,gray,1,[4,5]);
      for(const [s,x,y] of [['N',147,34],['E',271,161],['S',147,293],['W',23,161]])center(s,x,y,white);
      arrow(147,154,147+94*Math.cos(a),154+94*Math.sin(a),gold,4);above(147,154,track.value,white,.66);
      center(east?'000° až 179°':'180° až 359°',441,42,blue,22);
      const levels=east?[55,75,95]:[65,85,105];
      levels.forEach((v,j)=>{const y=65+j*70;rect(323,y,236,57,slate);
        label(fl(v),341,y+36,white);label(v<tl.value?'pod TL':'nad TL',541,y+36,v<tl.value?gold:mint,'right',18)});
      report('Pro trať '+String(track.value).padStart(3,'0')+'° vybírej '+(east?'liché':'sudé')+' tisíce plus 500 ft. Vyřaď řádky pod '+fl(tl.value)+'. Tabulka neřeší povolení, terén ani počasí.');
    }
    paint();
  }else if(kind==='alVmc'){
    const level=control(controls,'Číslo letové hladiny',70,125,5,100,'',paint);
    const vis=control(controls,'Letová dohlednost',3,10,.5,6,' km',paint);
    function paint(){
      reset();const v=level.value<100?5:8;
      stat(110,46,'Třída C',fl(level.value),blue);stat(301,46,'Minimum',v+' km',white);stat(489,46,'Skutečná',fmt(vis.value)+' km',vis.value>=v?mint:red);
      rect(45,133,510,37,slate);rect(45,133,51*vis.value,37,vis.value>=v?mint:red);
      line(45+51*v,113,45+51*v,188,gold,4);
      for(const x of [0,5,8,10])center(x+' km',45+x*51,215,light,18);
      center(vis.value>=v?'Dohlednost vyhovuje':'Dohlednost nestačí',300,278,vis.value>=v?mint:red,24);
      report('Pro běžný denní VFR ve třídě C je '+(v===5?'pod FL 100 nutných 5 km.':'od FL 100 včetně nutných 8 km.')+' Zvlášť zkontroluj odstup 1 500 m vodorovně a 1 000 ft svisle od oblaků a povolení.');
    }
    paint();
  }else if(kind==='alSvfr'){
    const vis=control(controls,'Přízemní dohlednost',500,7000,500,3000,' m',paint);
    const base=control(controls,'Výška základny',300,2200,100,900,' ft',paint);
    function paint(){
      reset();stat(152,41,'Dohlednost',fmt(vis.value)+' m',blue);stat(443,41,'Základna',ft(base.value),blue);
      for(const [j,v,h] of [[0,5000,1500],[1,1500,600]]){
        const y=118+76*j;rect(17,y,566,66,slate);
        label(j?'Zvláštní VFR':'Běžný VFR',34,y+40,white);
        center(fmt(v)+' m',314,y+40,vis.value>=v?mint:red);center(ft(h),488,y+40,base.value>=h?mint:red);
      }
      const result=vis.value>=5000&&base.value>=1500?'Obě běžné meze splněny':vis.value>=1500&&base.value>=600?'Lze zvážit žádost o zvláštní VFR':'Nesplněna ani mez zvláštního VFR';
      center(result,300,302,white,21);
      report(result+'. Model posuzuje jen hlášení letiště v CTR pro denní vzlet nebo přistání letounu. Sám musíš splnit další podmínky a obdržet příslušné povolení ATC.');
    }
    paint();
  }else if(kind==='alCode'){
    const cases=[
      ['Bez ATS','7000','VFR bez požadavku na ATS','Letíš ve dne v G nebo E mimo povolení, bez přiděleného či zvláštního kódu. Nežádáš průběžnou službu ATS.'],
      ['Služba FIC','2000','Využití služby ATS','Chceš za letu využívat službu ATS. V ČR nastavíš 2000, pokud jsi nedostal jiný kód a není důvod pro zvláštní kód.'],
      ['Přidělený kód','3421','Příklad pokynu od ATS','Pokud dostaneš konkrétní kód, nastav právě ten. Číslo 3421 je pouze příklad. Pro zvláštní situace platí samostatné postupy.']
    ];
    options(cases.map(row=>row[0]),i=>{
      reset();const [,code,title,desc]=cases[i];center(title,300,52);
      rect(65,91,470,132,slate);rect(79,106,442,102,dark);
      [...code].forEach((n,j)=>center(n,156+j*96,183,mint,74));
      center('ČR   ·   denní VFR   ·   běžný provoz',300,278,light);
      report(code+'. '+desc);
    });
  }else if(kind==='alPriority'){
    options(['Čelně','Zprava','Zezadu'],i=>{
      reset();center('Tvůj letoun',101,38,mint);center('Druhý letoun',495,38,gold);
      if(i===0){
        line(300,48,300,273,gray,2,[7,9]);above(300,75,180,gold,.82);above(300,247,0,mint,.82);
        arrow(293,115,192,185,gold,5);arrow(307,204,408,134,mint,5);
        center('Oba měníte kurz doprava',300,308);
        report('Druhý letoun se blíží přímo proti tobě. Každý z vás uhýbá na vlastní pravou stranu, takže se minete levými boky.');
      }else if(i===1){
        line(235,258,235,40,gray,2,[7,9]);dot(235,106,red,8);
        above(235,245,0,mint,.84);above(433,106,270,gold,.84);
        arrow(389,106,118,106,gold);arrow(239,204,359,164,mint,4);
        center('Druhý letoun má přednost',300,307);
        report('Dva motorové letouny ve zhruba stejné výšce. Druhý přilétá zprava. Včas se vyhni a nekřižuj jeho trať před ním, pokud nemáš dostatečný odstup.');
      }else{
        const x=268,y=75;
        poly([[x,y],[519,166],[519,268],[17,268],[17,166]],'#17354a');
        for(const s of [-1,1])line(x,y,x+s*251,166,gray,2,[6,6]);
        line(x,y,x,272,gray,2,[6,6]);ring(x,y,82,20,90,gold);
        center('70°',365,145,gold);above(x,y,0,gold,.8);above(x,232,0,mint,.81);
        arrow(278,198,416,147,mint,4);arrow(416,147,416,63,mint,4);
        center('Předlétáváš zprava',300,305);
        report('Přibližuješ se zezadu uvnitř vyznačeného sektoru, méně než 70° od zadní osy. Předlétávaný má přednost. Vyhni se doprava a zůstaň stranou až do bezpečného dokončení manévru.');
      }
    });
  }else if(kind==='alRunways'){
    options(['Přiblížení 06','Přiblížení 24'],i=>{
      reset();
      for(const j of [0,1]){
        const x=156+j*288,c=i===j?blue:gold;
        rect(x-52,16,104,219,slate);
        line(x-51,16,x-51,235,c,4);line(x+51,16,x+51,235,c,4);
        for(let a=-4;a<=4;a++)if(a)rect(x+10*a-3,193,6,31,white);
        line(x,30,x,142,white,3,[19,17]);
        center((i?'24':'06')+(j?'R':'L'),x,181,white,28);
        center((i?'06':'24')+(j?'L':'R'),x,278,c,25);
      }
      above(300,239,0,white,.84);arrow(300,199,300,64,mint,4);
      center('Opačný směr',300,301,light,17);
      report('Letíš na '+(i?'24. Modrá dráha 06L je teď vpravo a čteš ji jako 24R. Žlutá 06R je vlevo jako 24L.':'06. Vlevo vidíš modrou 06L, vpravo žlutou 06R. Přepni přiblížení a sleduj stejnou barvu z druhé strany.'));
    });
  }else if(kind==='alPapi'){
    options(['4 bílá','1 červené','2 červená','3 červená','4 červená'],i=>{
      reset();const state=['Výrazně vysoko','Mírně vysoko','Na sestupové rovině','Mírně nízko','Výrazně nízko'][i];
      center(state,300,42,i===2?mint:gold,26);
      rect(0,91,600,229,'#163737');poly([[369,91],[393,91],[556,320],[206,320]],slate);
      for(const s of [-1,1])line(381+12*s,91,381+175*s,320,white);
      line(381,108,381,225,white,3,[16,12]);
      for(let j=-5;j<=5;j++)if(j)poly([[381+18*j-5,245],[381+18*j+5,245],[381+24*j+6,296],[381+24*j-6,296]],white);
      for(let j=0;j<4;j++){
        const c=j<4-i?'#fff':'#ff4141',x=47+68*j;
        dot(x,174,dark,23);g.save();g.shadowBlur=21;g.shadowColor=c;dot(x,174,c,15);g.restore();
      }
      report(state+'. '+['Všechna světla jsou bílá.','Nejblíže k dráze vidíš jedno červené světlo.','Dvě bílá a dvě červená dávají správný obraz.','Zůstalo jen jedno bílé světlo.','Všechna světla jsou červená.'][i]+' PAPI ukazuje svislou polohu vůči sestupové rovině.');
    },2);
  }else if(kind==='alHold'){
    options(['K dráze','Příď za čarou','Celý letoun venku'],i=>{
      reset();rect(215,75,170,245,slate);line(300,85,300,320,gold,3);
      rect(0,0,600,93,slate);line(0,42,600,42,white,3,[40,34]);line(0,91,600,91,white);
      for(const y of [139,150,161,172])line(217,y,383,y,gold,5,y<160?[18,16]:[]);
      label('RWY',22,78,white);label('TWY',22,293,light);
      label('Přerušované',409,150,gold,'left',19);label('Plné',409,180,gold,'left',19);
      above(300,[235,178,252][i],i?180:0,i===1?red:mint,1.05);
      center(['Čekej','Ocas uvnitř','Uvolněno'][i],106,204,i===1?red:mint,23);
      report(['Přijíždíš k dráze zespodu. Bez povolení ke vstupu na řízeném letišti musí celý letoun zůstat před plnými čarami.','Po přistání opouštíš dráhu. Příď už přejela značení, ale ocas je stále uvnitř. Ještě nehlas uvolnění dráhy.','Celý letoun včetně ocasu už přejel vyčkávací místo. Teprve teď je dráha uvolněná.'][i]);
    });
  }else if(kind==='alLight'){
    const codes=[
      ['Stálá zelená','Přistání povoleno','Vzlet povolen','Povolení se vztahuje k příslušné fázi letu.'],
      ['Zelené záblesky','Vrať se na přistání','Pojíždění povoleno','Ve vzduchu čekej na následné povolení přistát.'],
      ['Stálá červená','Dej přednost','Stůj','Ve vzduchu dej přednost jiným letadlům a pokračuj po okruhu.'],
      ['Červené záblesky','Nepřistávej','Uvolni přistávací plochu','Letiště je pro přistání nebezpečné.'],
      ['Bílé záblesky','Přistaň zde','Vrať se do výchozí polohy','Po přistání pokračuj na odbavovací plochu. Vyčkej samostatného povolení k přistání a pojíždění. Na zemi se vrať do výchozí polohy na letišti.']
    ];
    options(codes.map(row=>row[0]),i=>{
      reset();const [t,air,ground,desc]=codes[i],c=i<2?'#59f7a7':i===4?white:'#ff625a';
      center(t,300,42,c,25);
      line(130,88,470,88,c,10,[1,3,4].includes(i)?[25,22]:[]);
      line(300,131,300,298,slate);plane(149,179,1.12,-.2);plane(451,193,1.12);line(348,212,554,212,gray,3);
      center('Ve vzduchu',149,250,light,19);center('Na zemi',451,250,light,19);
      center(air,149,287,white,air.length>21?17:20);center(ground,451,287,white,ground.length>21?17:20);
      report(t+'. Ve vzduchu platí „'+air+'“. Na zemi platí „'+ground+'“. '+desc);
    },1);
  }else if(kind==='alSar'){
    options(['Znak V','Znak X'],i=>{
      reset();rect(15,14,570,223,'#234941');
      poly([[15,14],[218,14],[57,237],[15,237]],'#1b3d3d');
      poly([[453,237],[585,42],[585,237]],'#31584a');
      for(const s of [-1,1])line(300+70*s,50,300-(i?70:0)*s,202,white,19);
      center(i?'Žádáme lékařskou pomoc':'Žádáme pomoc',300,289,gold,26);
      report('Signál přeživších v terénu. '+(i?'X výslovně žádá lékařskou pomoc.':'V znamená obecnou žádost o pomoc.')+' Zapamatuj si polohu a popis, předej je ATS.');
    },1);
  }
}
// Human performance: qualitative models and examples for ground study.
const humanNames={
 hpDefences:'Kde můžeš zachytit chybný údaj o palivu?',
 hpPressure:'Co se při stoupání mění a co zůstává stejné?',
 hpChain:'Který krok dodávky kyslíku selhává?',
 hpOxygen:'Kdy se uplatní pravidlo 30 minut?',
 hpHeater:'Jak mohou spaliny proniknout do topení?',
 hpBreathing:'Které vodítko je v této situaci důležité?',
 hpDive:'Proč je další pokles tlaku po ponoru důležitý?',
 hpParallax:'Proti které rysce se promítne stejná ručička?',
 hpLens:'Co udělá natočení polarizačního filtru?',
 hpEar:'Kterým směrem se vychýlí bubínek?',
 hpTurn:'Pravá zatáčka očima pilota a podle přístroje',
 hpAccel:'Kde cítíš směr dolů, když změníš rychlost?',
 hpSlope:'Jak se změní obraz dráhy při stejném přiblížení?',
 hpLoad:'Kolik vztlaku potřebuje vodorovná zatáčka?',
 hpRecall:'Zapamatuješ si údaje z jedné zprávy?',
 hpBoundary:'Kolik času uběhne, než doletíš k hranici?',
 hpMode:'Udrží stejný kurz letoun na plánované trati?',
 hpMindset:'Co by sis mohl říct před rozhodnutím?',
 hpWork:'Kdy už další požadavek snižuje výkon?'
};
function humanDemo(el,kind){
 const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,humanNames[kind]);
 const rad=Math.PI/180;
 const dial=(x,y,r,a,b,c,w=3)=>{g.beginPath();g.arc(x,y,r,a*rad,b*rad);g.lineWidth=w;g.strokeStyle=c;g.stroke()};
 const stat=(x,y,t,v,c=mint)=>{center(t,x,y,light,19);center(v,x,y+34,c,24)};
 const ft=h=>fmt(h,0)+' ft';
 const pressure=h=>1013.25*Math.pow(1-2.25577e-5*h*.3048,5.25588);
 const switcher=(names,paint,i=0)=>options(names,j=>{reset();paint(j)},i);
 if(kind==='hpDefences'){
  switcher(['Bez kontroly','Před letem','Na trati'],i=>{
   const stop=i;
   for(let j=0;j<3;j++){
    const x=89+j*185,hole=stop&&stop===j?94:161;
    center(['Plán','Stav nádrží','Spotřeba'][j],x+22,43);
    rect(x,69,44,174,j===stop&&stop?mint:'#96743b');
    for(const y of [hole,206+12*j])dot(x+22,y,dark,16);
   }
   arrow(19,161,stop?83+185*stop:572,161,stop?mint:red,4);
   if(stop)dot(111+185*stop,161,dark,5);
   center(['Chyba zůstala skrytá','Rozdíl odhalen před odletem','Rozdíl odhalen za letu'][i],300,291,stop?mint:red,23);
   report(['Do plánu se dostalo více paliva, než máš. Když všechny další kontroly vynecháš, chybná představa projde až do letu.','Skutečné množství v nádržích neodpovídá plánu. Před startem zjisti příčinu, doplň palivo nebo změň plán.','Při kontrole na trati zjistíš nesoulad. Vyhodnoť skutečnou výdrž a rozhodni včas o bezpečném přistání.'][i]);
  });
 }else if(kind==='hpPressure'){
  const alt=control(controls,'Tlaková výška',0,18000,500,6000,' ft',paint);
  function paint(){
   reset();const h=alt.value,p=pressure(h),o=p*.2095;
   stat(138,37,'Výška',ft(h),white);stat(436,37,'Podíl kyslíku', '20,95 %',mint);
   for(const j of [0,1]){
    const y=114+j*93,v=j?o:p;
    label(j?'Tlak kyslíku':'Tlak vzduchu',35,y,light);
    label(fmt(v,0)+' hPa',562,y,white,'right',23);
    rect(35,y+18,528,32,slate);rect(35,y+18,528*v/1013.25,32,j?mint:blue);
   }
   center('Oba tlaky jsou na '+fmt(100*p/1013.25,0)+' % hodnoty u moře',300,299,gold,20);
   report('Při '+ft(h)+' ('+fmt(h*.3048,0)+' m) v suché standardní atmosféře je celkový tlak '+fmt(p,0)+' hPa a tlak kyslíku '+fmt(o,0)+' hPa. Oba pruhy mají společné měřítko. Nejde o saturaci krve.');
  }
  paint();
 }else if(kind==='hpChain'){
  switcher(['Výška','CO v krvi','Velké +Gz','Využití v buňce'],i=>{
   center(['Hypoxická','Transportní','Stagnační','Histotoxická'][i]+' hypoxie',300,44,gold,26);
   for(let j=0;j<4;j++){
    const x=83+144*j,c=i===j?red:i>j?mint:light;
    dot(x,143,slate,49);dial(x,143,49,0,360,c,3);
    if(j===0){
     line(x,110,x,136,c,6);
     for(const a of [-1,1]){line(x,128,x+19*a,142,c,5);for(let n=0;n<3;n++)dot(x+(16+4*n)*a,141+n*9,c,9)}
    }else if(j===1){
     for(const a of [-1,1]){dot(x+a*12,143+a*12,c,16);dot(x+a*12,143+a*12,slate,7)}
    }else if(j===2){
     for(const a of [-1,1])line(x-30,143+a*18,x+30,143+a*18,c);
     arrow(x-25,143,x+25,143,c,4);
    }else{dot(x,143,c,30);dot(x+6,137,slate,12)}
    center(['Plíce','Hemoglobin','Průtok','Buňka'][j],x,229,c,19);
    if(j<3)arrow(x+55,143,x+87,143,i>j?mint:gray);
   }
   const t=['Nízký parciální tlak kyslíku','Méně dostupného hemoglobinu','Málo krve proudí k orgánu','Selhává využití kyslíku'][i];
   center(t,300,289,white,23);
   report(t+'. '+['Ve výšce je nižší parciální tlak kyslíku ve vdechovaném vzduchu.','CO obsazuje hemoglobin. Obrázek ukazuje hlavní poruchu přenosu, další účinky CO se mohou přidat.','Při velkém kladném přetížení může být omezeno prokrvení očí a mozku.','Okysličená krev dorazí, ale buňka dodaný kyslík neumí normálně využít.'][i]);
  },1);
 }else if(kind==='hpOxygen'){
  const alt=control(controls,'Tlaková výška v kabině',8000,14500,500,11000,' ft',paint);
  const dur=control(controls,'Souvislá doba v této výšce',5,90,5,45,' min',paint);
  function paint(){
   reset();const h=alt.value,t=dur.value,all=h>13000,crew=h>=10000,n=all?t:crew?Math.max(0,t-30):0;
   center('NCO.OP.190(b)   ·   model jedné výšky',300,38,light,21);
   stat(150,90,'Výška kabiny',ft(h),blue);stat(452,90,'Doba použití kyslíku',n+' min',gold);
   rect(30,169,540,36,slate);rect(30,169,t*6,36,blue);rect(30+(t-n)*6,169,n*6,36,gold);
   for(let a=0;a<=90;a+=30){line(30+6*a,158,30+6*a,211,white,1.5);center(String(a),30+6*a,235,light,18)}
   center(all?'Všichni na palubě':n?'Posádka zajišťující bezpečný let':'Zde nevzniká časový požadavek',300,287,white,21);
   report('Doba použití kyslíku v modelu je '+n+' min. '+(all?'Nad 13 000 ft používají kyslík všichni po celou dobu.':crew?'Žlutě je vyznačen případný čas nad 30 minut pro posádku plnící nezbytné úkoly.':'Pod 10 000 ft se zde časový požadavek neuplatní.')+' Příklad pro případ, kdy nelze posoudit vliv na všechny osoby. Podle písmene (a) může být kyslík potřebný dříve.');
  }
  paint();
 }else if(kind==='hpHeater'){
  switcher(['Těsný výměník','Trhlina'],i=>{
   center('Vzduch pro topení',152,45,blue);center('Kabina',505,45,white);
   rect(34,75,378,164,slate);rect(439,66,136,182,i?'#58303a':'#164b49');
   for(const y of [107,207])arrow(14,y,462,y,i?gold:blue,4);
   rect(14,134,407,46,'#6c4131');arrow(41,157,389,157,gold,4);
   for(const y of [134,180])line(14,y,421,y,light,4);
   if(i){
    poly([[217,125],[235,125],[230,144],[219,144]],slate);
    arrow(223,154,253,108,red,4);
    for(let j=0;j<7;j++)dot(256+j*31,96+(j%2)*18,red,5);
   }
   center(i?'CO':'Vzduch',507,165,i?red:mint,26);
   center('Spaliny ve výfukovém potrubí',300,283,gold);
   report(i?'Trhlinou mohou do kabinového vzduchu proniknout spaliny včetně neviditelného CO. Červené tečky znázorňují cestu plynu.':'Stěna potrubí vede teplo. Proud spalin a vzduch pro kabinu zůstávají v tomto schématu oddělené.');
  },1);
 }else if(kind==='hpBreathing'){
  switcher(['Po stresu','Ve výšce','Po zapnutí topení'],i=>{
   const rows=[
    ['Brní prsty','Rychlé dýchání','Pokles oxidu uhličitého v krvi','Zklidnit dech, ověřit jiné příčiny'],
    ['Přehlížíš údaje','Nezvyklá veselost','Možná hypoxie','Kyslík a bezpečný sestup'],
    ['Bolest hlavy','U více osob','Podezření na CO','Vypnout topení a větrat']
   ][i];
   for(const j of [0,1]){rect(18+291*j,32,271,69,slate);center(rows[j],153+291*j,74,white,21);arrow(153+j*291,112,261+j*78,157,light)}
   center(rows[2],300,201,gold,24);center(rows[3],300,273,mint,24);
   report(['Hyperventilace je jedna z možností. Hypoxie ji může doprovázet. Při pochybnosti ve výšce přednostně řeš možný nedostatek kyslíku.','Nečekej na cyanózu. Udrž řízení, použij dostupný kyslík, ověř jeho dodávku, bezpečně sestup a informuj ATS.','Postupuj podle příručky, vypni topení, zajisti čerstvý vzduch a dostupný kyslík, informuj ATS a bezpečně přistaň co nejdříve. Zajisti lékařskou pomoc.'][i]+' Jde o výukové vodítko, příznaky samy neurčují diagnózu.');
  });
 }else if(kind==='hpDive'){
  switcher(['Ponor','Na hladině','Výstup letadlem'],i=>{
   rect(0,127,600,193,'#123b55');line(0,127,600,127,blue);
   const coords=[[110,245],[298,127],[476,60]];
   line(110,245,298,127,light,2,[6,6]);line(298,127,476,60,light,2,[6,6]);plane(476,54,.85,-.16);
   coords.forEach(([x,y],j)=>{
    dial(x,y,j===2?44:19,0,360,j===i?gold:gray,j===i?4:1);
    if(j<2)dot(x,y,j===i?gold:light,6);
   });
   center('30 m pod vodou',114,293,light,19);center('Hladina moře',300,177,blue,19);center('8 000 ft',467,122,white,19);
   stat(133,45,'Okolní tlak',['asi 4 bar','asi 1 bar','asi 0,75 bar'][i],gold);
   center(['Dusík se rozpouští','Dusík se uvolňuje','Tlak znovu klesá'][i],414,254,white,21);
   report(['Ve 30 m je okolní tlak asi čtyřikrát vyšší než u mořské hladiny. Dýchání stlačeného vzduchu zvyšuje množství rozpuštěného dusíku.','Po vynoření může v tkáních stále zůstávat přebytek dusíku. Tlak okolí se změní rychleji než množství plynu v tkáních.','Další pokles tlaku při letu může přispět ke vzniku bublin. Obrázek srovnává tlaky, neudává časový průběh ani bezpečný interval.'][i]);
  },2);
 }else if(kind==='hpParallax'){
  const pos=control(controls,'Poloha oka vůči středu',-3,3,1,-2,'',paint);
  function paint(){
   reset();const x=300+pos.value*68,at=300-pos.value*34;
   center('Pohled shora',300,24,light,17);
   line(60,234,540,234,light);
   for(let j=-6;j<=6;j++){
    const u=300+j*34;
    line(u,234,u,250,white);
    center(String(50+j),u,277,u===at?gold:light,17);
   }
   line(300,45,300,234,gray,2,[7,7]);line(x,42,at,234,gold,3);
   dot(x,42,white,16);dot(x,42,dark,8);
   rect(292,163,16,14,blue);line(219,170,284,170,blue,1.5,[4,6]);dot(300,170,blue,8);
   dot(at,234,gold,7);center('Ručička',134,176,blue,20);
   center('Skutečná poloha 50   ·   odečet '+(50-pos.value),300,311,white,20);
   report('Odečet '+(50-pos.value)+'. '+(pos.value?'Zlatá přímka od oka prochází přes ručičku až k jiné rysce. Vrať posuvník na nulu.':'Kolmý pohled ukazuje správnou hodnotu 50.')+' Vzdálenost ručičky od stupnice je pro názornost zvětšená.');
  }
  paint();
 }else if(kind==='hpLens'){
  const angle=control(controls,'Vzájemné natočení os',0,90,5,60,'°',paint);
  function paint(){
   reset();const a=angle.value*rad,k=Math.cos(a)**2;
   for(const j of [0,1]){
    const x=22+290*j;
    center(j?'Přes filtr':'Původní LCD',x+131,43,white);
    rect(x,69,261,155,slate);rect(x+9,78,243,137,'#04080b');
    g.save();g.globalAlpha=j?k:1;
    rect(x+17,86,227,61,'#347bb1');rect(x+17,147,227,60,'#815637');
    line(x+17,147,x+244,147,white);
    center('2 500 ft',x+131,131,white,23);center('HDG  230°',x+131,182,white,21);g.restore();
   }
   dial(123,270,30,0,360,blue);line(123,245,123,295,blue,3);
   line(123-25*Math.sin(a),270+25*Math.cos(a),123+25*Math.sin(a),270-25*Math.cos(a),gold,4);
   center('Prochází asi '+fmt(100*k,0)+' % světla',366,280,gold);
   report('Při úhlu '+angle.value+'° propustí ideální filtr asi '+fmt(100*k,0)+' % původně lineárně polarizovaného světla. Skutečné displeje se liší. Zkus polohu 90°.');
  }
  paint();
 }else if(kind==='hpEar'){
  switcher(['Stoupání','Klesání','Po vyrovnání'],i=>{
   const dx=[-38,38,0][i];
   center('Zvukovod',136,42,blue);center('Střední ucho',429,42,white);
   rect(22,76,478,127,slate);g.beginPath();g.moveTo(22,76);g.lineTo(276,76);g.quadraticCurveTo(276+2*dx,140,276,203);g.lineTo(22,203);g.fillStyle='#153e56';g.fill();
   line(403,185,481,266,slate,36);
   line(387,196,465,277,light);line(419,174,497,255,light);
   g.beginPath();g.moveTo(276,76);g.quadraticCurveTo(276+2*dx,140,276,203);g.lineWidth=7;g.strokeStyle=gold;g.stroke();
   if(i===2){arrow(462,245,418,199,mint);arrow(432,187,479,235,mint)}
   else{
    if(i===0)arrow(387,139,260,139,red,4);else arrow(139,139,292,139,red,4);
    line(420,232,452,200,red,8);
   }
   center(['Přetlak uvnitř','Podtlak uvnitř','Stejný tlak'][i],163,257,white);
   center('Bubínek',159,295,gold,18);
   center('Eustachova trubice',461,308,light,18);
   report(['Okolní tlak klesá. Pokud se trubice dosud neotevřela, vzduch ve středním uchu tlačí bubínek ven ke zvukovodu.','Tlak v kabině roste. Při neprůchodné trubici zůstává za bubínkem nižší tlak a bubínek je tlačen dovnitř.','Po otevření spojení s nosohltanem se tlaky mohou vyrovnat. Bubínek je v modelu opět bez vychýlení.'][i]+' Žlutě je bubínek, šikmo dolů vede spojení s nosohltanem.');
  },1);
 }else if(kind==='hpTurn'){
  switcher(['Náklon vpravo','Ustálená zatáčka','Srovnání křídel'],i=>{
   for(const j of [0,1]){
    const x=151+j*298,y=153,a=(j?[24,0,-24]:[24,24,0])[i]*rad;
    center(j?'Možný pocit':'Poloha letounu',x,37,j?gold:blue);
    g.save();g.beginPath();g.arc(x,y,91,0,2*Math.PI);g.clip();
    rect(x-92,y-92,184,92,'#265b87');rect(x-92,y,184,92,'#68523e');line(x-95,y,x+95,y,white);
    g.translate(x,y);g.rotate(a);line(-71,0,71,0,dark,11);line(-71,0,71,0,j?gold:mint,6);
    line(0,0,0,-22,j?gold:mint,6);dot(0,0,white,9);g.restore();dial(x,y,93,0,360,gray,3);
    center((j?['Doprava','Jako rovně','Doleva']:['Pravý náklon','Pravý náklon','Křídla rovně'])[i],x,288,j?gold:mint,21);
   }
   report(['Pohled zezadu. Při vstupu do pravé zatáčky vnímáš změnu pohybu správně.','Při delším ustáleném otáčení vjem slábne. Letadlo ale stále mění kurz doprava.','Křídla jsou vodorovně, ale po ukončení pravé zatáčky můžeš krátce cítit levou. Nevracej se do náklonu jen podle pocitu.'][i]+' Jde o schéma, nikoli odečet úhlu z přístroje.');
  },2);
 }else if(kind==='hpAccel'){
  switcher(['Zpomalení','Stálá rychlost','Zrychlení'],i=>{
   const d=i-1,tip=295-96*d;
   line(35,104,565,104,light,2,[7,8]);plane(295,94,1.3);
   center('Skutečná dráha letu je vodorovná',300,33,white);
   if(d)arrow(295+70*d,74,295+181*d,74,blue,5);
   arrow(295,120,295,251,gray,3);arrow(295,120,tip,251,gold,5);
   if(d){line(tip,251,295,251,light,1,[3,6]);label('Tíže',d>0?307:278,224,light,d>0?'left':'right',17)}
   center(['Pocit sklopení přídě','Bez podélného zrychlení','Pocit zvednutí přídě'][i],300,296,gold,23);
   report('Letoun míří doprava. Modrá znázorňuje případné zrychlení, šedá svislici a žlutá zdánlivý směr dolů. '+['Při zpomalení míří žlutá šipka dopředu. Můžeš mít dojem klesání.','Při stálé rychlosti oba směry splývají.','Při zrychlení míří žlutá šipka dozadu. Můžeš mít dojem stoupání.'][i]+' Změna je pro názornost zvětšena.');
  },2);
 }else if(kind==='hpSlope'){
  const slope=control(controls,'Podélný sklon dráhy',-2,2,.25,2,' %',paint);
  function paint(){
   reset();const pct=slope.value;
   for(const j of [0,1]){
    const x=151+298*j,k=j?pct:0;
    center(j?'Sklon '+fmt(k,2)+' %':'Vodorovná dráha',x,33,white,20);
    rect(x-140,53,280,193,'#264e63');rect(x-140,96,280,150,'#245046');
    line(x-140,96,x+140,96,blue,2);
    // Pinhole projection of the same threshold, changing only the far end elevation.
    const project=(z,side)=>[x+side*110*400/(400+z),96+5.25*(21-z*k/100)*400/(400+z)];
    poly([project(0,-1),project(1000,-1),project(1000,1),project(0,1)],'#172537');
    for(const s of [-1,1])line(...project(0,s),...project(1000,s),white,2);
    for(let z=50;z<940;z+=120)line(...project(z,0),...project(z+64,0),white,2);
    line(...project(0,-1),...project(0,1),mint,5);
    line(...project(1000,-1),...project(1000,1),gold,4);
    center(j?'Rozdíl konců '+fmt(k*10)+' m':'Stejný práh',x,237,mint,17);
   }
   center(pct>0?'Pocit velké výšky → riziko podklesání':pct<0?'Pocit malé výšky → riziko vysokého přiblížení':'Stejný sklon, stejný obraz',300,293,gold,20);
   report('Pohled ze stejného místa 21 m nad úrovní prahu ve vzdálenosti 400 m. Zelený práh stojí, žlutý konec se '+(pct>0?'zvedl. Dráha vypadá delší v obraze a pilot si může připadat vysoko.':pct<0?'snížil. Pilot může mít dojem malé výšky.':'shoduje s referencí.')+' Šířka je pro názornost zvětšená.');
  }
  paint();
 }else if(kind==='hpLoad'){
  const bank=control(controls,'Náklon v ustálené zatáčce',0,60,5,45,'°',paint);
  function paint(){
   reset();const a=bank.value*rad,n=1/Math.cos(a),x=127,y=191,dx=108*Math.tan(a);
   line(20,y,335,y,gray,1,[5,6]);
   line(x-92*Math.cos(a),y-92*Math.sin(a),x+92*Math.cos(a),y+92*Math.sin(a),white,6);dot(x,y,white,11);
   line(x,83,x+dx,83,light,2,[5,5]);arrow(x,y,x,83,blue,3);arrow(x,y,x+dx,83,mint,4);arrow(x,y,x,299,gold,4);
   center('Vztlak',x+dx,59,mint,20);label('Tíha',80,278,gold,'right',19);
   stat(468,71,'Násobek n',fmt(n,2));stat(468,166,'Pádová rychlost','+ '+fmt((Math.sqrt(n)-1)*100,0)+' %',gold);
   center('Stálá výška a rychlost',464,274,light,18);
   report('Při náklonu '+bank.value+'° je ve vodorovné koordinované zatáčce násobek '+fmt(n,2)+'. Svislá složka zeleného vztlaku vyrovnává žlutou tíhu. Změna pádové rychlosti platí při stejné hmotnosti a konfiguraci.');
  }
  paint();
 }else if(kind==='hpRecall'){
  switcher(['Přečíst','Zakryj údaje','Ověř zápis'],i=>{
   center(['Modelová zpráva','Co si pamatuješ?','Porovnej tři skupiny'][i],300,48,light,23);
   if(i===0){
    rect(24,93,552,94,slate);
    center('2   3   2   5   0   0   1   0   1   6',300,152,white,30);
   }else{
    ['Dráha','Výška','QNH'].forEach((t,j)=>{
     const x=21+189*j;rect(x,87,179,111,slate);
     stat(x+90,125,t,i===1?'?':['23','2 500 ft','1016'][j],i===1?gold:mint);
    });
   }
   center(['Přečti jednou a zakryj.','Zapiš údaje na nákoleník.','Sedí také pořadí číslic?'][i],300,260,white,22);
   report(['Zkus si zapamatovat deset číslic v pořadí dráha, výška a QNH. Potom je zakryj.','Bez pohledu na čísla si zapiš tři údaje. Co uděláš, jestli si nejsi jistý poslední číslicí?','Dráha 23, výška 2 500 ft a QNH 1016. Při nejistotě si údaj nech zopakovat. Zkontroluj také skutečné nastavení.'][i]);
  });
 }else if(kind==='hpBoundary'){
  const gs=control(controls,'Rychlost vůči zemi',60,150,5,90,' kt',paint);
  const elapsed=control(controls,'Čas od bodu 6 NM',0,180,10,120,' s',paint);
  function paint(){
   reset();const d=6-gs.value*elapsed.value/3600,t=3600*d/gs.value,b=407,x=b-d*61;
   stat(138,40,'Vzdálenost',fmt(Math.abs(d),2)+' NM',d<=0?red:mint);
   stat(443,40,t<0?'Čas za hranicí':'Čas do hranice',fmt(Math.abs(t),0)+' s',t<=0?red:gold);
   rect(b,94,174,156,'#553443');line(b,94,b,252,red,4);
   center('Prostor',491,127,red);center('s povolením',491,153,red,18);
   line(39,180,564,180,gray,2,[7,6]);
   for(let j=0;j<=6;j++){line(b-61*j,199,b-61*j,210,light);center(String(j),b-61*j,234,light,16)}
   plane(x,180,.72);
   center(d>0?'Let přímo k hranici':d===0?'Právě na hranici':'Hranice už je za tebou',300,292,d>0?white:red,23);
   report('Zbývající vzdálenost je 6 NM minus dráha uletěná za nastavený čas. '+(d>0?'Do hranice je asi '+fmt(t,0)+' sekund.':'Model už dosáhl hranice nebo ji překročil.')+' Předem započítej čas a prostor na obrat. Bez potřebného povolení zůstaň venku.');
  }
  paint();
 }else if(kind==='hpMode'){
  switcher(['HDG · kurz','NAV · trať'],i=>{
   center(i?'Zachycená trať na sever':'Kurz přídě na sever',300,36,white,22);
   line(283,65,283,283,light,2,[8,6]);
   for(const y of [114,157,200])arrow(39,y,158,y,blue,3);
   center('Vítr od západu',103,244,blue,18);
   const x=i?283:378;
   line(283,278,x,114,mint,4);
   g.save();g.translate(x,105);g.rotate(i?-22*rad:0);g.scale(.78,.78);
   poly([[0,-46],[6,-34],[6,-6],[43,8],[43,16],[5,11],[4,32],[17,39],[17,44],[0,41],[-17,44],[-17,39],[-4,32],[-5,11],[-43,16],[-43,8],[-6,-6],[-6,-34]],white);g.restore();
   if(!i){arrow(287,118,346,118,gold);center('Snos',480,125,gold)}
   else{arrow(421,100,329,100,gold);center('Korekce',483,106,gold)}
   center('Plánovaná trať',281,308,light,18);
   report(i?'Při správně zvoleném zdroji, zachycené trati a dostupné korekci větru udržuje systém trať. Příď míří proti větru doleva.':'Udržuješ kurz přídě k severu. Západní vítr tě unáší vpravo od plánované čáry, přestože vybraný kurz sedí.');
  });
 }else if(kind==='hpMindset'){
  const cases=[
   ['Předvádění','„Všichni se dívají.“','Komu ten manévr prospěje?','Diváci tě pobízejí k nízkému průletu. Dodrž původní bezpečný plán.'],
   ['Nezranitelnost','„Mně se nic nestane.“','Co když to potká právě mě?','Včerejší úspěch nesnižuje dnešní nárazy větru ani nezkrátí brzdnou dráhu.'],
   ['Impulzivita','„Musím hned něco udělat.“','Co má přednost?','Udrž řízení a proveď neodkladné nacvičené úkony. Vyhni se pokusným zásahům naslepo.'],
   ['Odpor k autoritě','„Pravidla mě jen zdržují.“','Před čím mě postup chrání?','Soustřeď se na důvod pravidla. Pokud je pokyn nejasný nebo nebezpečný, vyžádej si vyjasnění nebo změnu.'],
   ['Rezignace','„Už nic nezmůžu.“','Co ještě mohu ovlivnit?','Stále můžeš řídit, zvolit bezpečnější variantu a včas požádat o pomoc.']
  ];
  switcher(cases.map(row=>row[0]),i=>{
   const [name,thought,question,desc]=cases[i];
   center(name,300,46,light,21);rect(29,75,542,73,'#523443');center(thought,300,120,white,24);
   arrow(300,157,300,196,light,3);rect(29,207,542,77,'#164b49');center(question,300,254,mint,23);
   report(thought+' '+question+' '+desc);
  });
 }else if(kind==='hpWork'){
  const points=[[122,213],[211,135],[308,72],[437,214]];
  const cases=[
   ['A · Klid','Pozornost slábne','Dlouhý klidný úsek. Pravidelně obnovuj kontrolu času, paliva, polohy a provozu.'],
   ['B · Rezerva','Prostor pro další úkol','Zvládáš běžný provoz a dokážeš přijmout nový požadavek. Tuto pracovní úroveň hledá otázka 55.'],
   ['C · Vrchol','Maximum křivky','Nejvyšší hodnota výkonu na obrázku. Další zátěž tě může posunout na sestupnou část.'],
   ['D · Přetížení','Zúžená pozornost','Zabýváš se jen rádiem a uniká ti trend rychlosti. Řiď letadlo, zjednoduš situaci a odlož méně důležité úkoly.']
  ];
  switcher(cases.map(c=>c[0]),i=>{
   arrow(60,269,60,37,light);arrow(60,269,550,269,light);
   label('Výkon',79,38,light,'left',18);label('Aktivace',554,301,light,'right',18);
   g.beginPath();g.moveTo(60,269);g.lineTo(122,213);g.lineTo(211,135);
   g.bezierCurveTo(246,102,283,72,308,72);
   g.bezierCurveTo(350,72,396,136,437,214);g.lineTo(467,269);g.strokeStyle=blue;g.lineWidth=4;g.stroke();
   const [u,v]=points[i],c=i===3?red:mint;
   line(60,v,u,v,c,1.7,[5,6]);line(u,v,u,269,c,2,[5,6]);
   points.forEach(([x,y],j)=>{dot(x,y,j===i?c:gray,j===i?9:5);center('ABCD'[j],x+(j===3?17:-14),y-14,j===i?c:white,22)});
   center(cases[i][1],250,306,c,20);report(cases[i][0]+'. '+cases[i][2]);
  },1);
 }
}
// Radio exchanges stay with the signed-in reader's book, including both translations.
function radioPair(el,data){
  if(!Array.isArray(data)||data.length!==7)return;
  const [title,intro,cz,en,replyCZ,replyEN,note]=data;
  const box=add(el,'div','tb-callout tb-example tb-radio');
  add(box,'b','',title);
  add(box,'p','',intro);
  const controls=add(box,'div','tb-presets');
  controls.style.margin='12px 0';
  const ask=add(box,'p','tb-transmission');
  ask.setAttribute('aria-live','polite');
  const answer=add(box,'div','tb-reply');
  const response=add(answer,'p'),reason=add(answer,'p');
  response.style.color='#80efd2';
  response.style.padding='8px 0';
  let second=false,expanded=false;
  const chooseCZ=button(controls,'Česky',()=>{second=false;paint()});
  const chooseEN=button(controls,'English',()=>{second=true;paint()});
  const toggle=button(controls,'Ukázat odpověď',()=>{expanded=!expanded;paint()});
  function paint(){
    chooseCZ.setAttribute('aria-pressed',String(!second));
    chooseEN.setAttribute('aria-pressed',String(second));
    ask.lang=response.lang=second?'en':'cs';
    ask.textContent=second?en:cz;
    toggle.textContent=expanded?'Skrýt odpověď':'Ukázat odpověď';
    toggle.setAttribute('aria-expanded',String(expanded));
    answer.hidden=!expanded;
    response.textContent=expanded?(second?replyEN:replyCZ):'';
    reason.textContent=expanded?note:'';
  }
  paint();
}
const radioNames={
 rtAbeam:'Kdy jsi na úrovni letiště?',
 rtService:'Na jaké stanoviště se obracíš?',
 rtTerrain:'Uvidí na sebe obě antény?',
 rtNumbers:'Jak vyslovit číslici v obou jazycích',
 rtChannel:'Které nuly musí zaznít?',
 rtSpell:'Hláskovací abeceda ICAO',
 rtShort:'Kdy můžeš zkrátit registraci?',
 rtRead:'Srozumitelnost od jedné do pěti',
 rtClock:'Kam se podívat z kabiny?',
 rtAlt:'Stejná poloha, jiná nula výškoměru',
 rtBearing:'Dva severní směry a čtyři Q-kódy',
 rtPriority:'Pořadí zpráv na společném kanálu',
 rtBack:'Co musí obsahovat tvoje odpověď?',
 rtCloud:'Kdy už vrstva tvoří strop?',
 rtVis:'Převeď dohlednost na skupinu METAR',
 rtAtis:'Kterou informaci máš na palubě?',
 rtFailure:'Selhání spojení při letu VFR'
};
function radioDemo(el,kind){
  const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,radioNames[kind]);
  const choose=(names,fn,index=0)=>options(names,j=>{reset();fn(j)},index);
  const slider=(title,lo,hi,step,start,unit,draw)=>{
    const update=()=>{reset();draw(value.value)};
    const value=control(controls,title,lo,hi,step,start,unit,update);
    update();
  };
  const top=(x,y,k=1,a=0)=>{
    g.save();g.translate(x,y);g.scale(k,k);g.rotate(a);
    poly([[0,-42],[5,-32],[6,-10],[40,4],[40,11],[5,6],[3,29],[15,34],[15,39],[0,36],[-15,39],[-15,34],[-3,29],[-5,6],[-40,11],[-40,4],[-6,-10],[-5,-32]],white);
    poly([[-4,-15],[0,-19],[4,-15],[3,-7],[-3,-7]],blue);
    line(-37,5,-37,9,red,4);line(37,5,37,9,mint,4);
    g.restore();
  };
  const pad=n=>String(n).padStart(3,'0')+'°';
  const degree=Math.PI/180;
  const card=(title,main,small,foot,color=mint)=>{
    center(title,300,48,light,21);
    rect(28,78,544,154,'#132e45');rect(28,78,5,154,color);
    center(main,300,151,color,Math.min(42,Math.floor(840/main.length)));
    center(small,300,201,white,small.length>35?18:22);
    center(foot,300,281,gold,20);
  };
  if(kind==='rtAbeam'){
    choose(['Před bodem','Na úrovni','Za bodem'],i=>{
      const x=[106,300,494][i],c=i===1?mint:gold;
      arrow(27,95,575,95,slate,3);
      line(300,54,300,249,gray,2,[7,6]);line(x,95,300,237,c,3);
      if(i===1){line(324,95,324,119,c);line(300,119,324,119,c)}
      top(x,95,.9,Math.PI/2);
      line(245,254,355,218,light,15);line(246,254,354,218,dark,2,[7,8]);
      center('Trať letu',300,34,white);
      center(['Vpravo vpředu','ABM vpravo  ·  90°','Vpravo vzadu'][i],300,302,c,22);
      report(['Letiště je ještě před pravým křídlem. Kolmice z letiště zatím protíná trať před letadlem.','Spojnice s letištěm je kolmá na trať. Teď můžeš ohlásit polohu na úrovni letiště.','Letiště zůstalo vzadu po pravé straně. Na úrovni jsi byl před několika okamžiky.'][i]);
    },1);
  }else if(kind==='rtService'){
    const rows=[
      ['GROUND','Pohyb na zemi','Pojíždění podle pokynů','Při pojíždění sleduj hranice povolení. Přechod na věž sám neopravňuje ke vstupu na dráhu.'],
      ['TOWER','Letištní řízení','Vstup na dráhu, vzlet a přistání','Na řízeném letišti musíš obdržet příslušné povolení. Zopakuj dráhu a instrukci.'],
      ['INFORMATION','FIC nebo AFIS','Poznej stanoviště podle názvu','Letové informační středisko a stanoviště AFIS mají různé úkoly. Ověř celý volací znak.'],
      ['RADIO','Informace známému provozu','Neřízené letiště v ČR','Vyslechni informace, sleduj ostatní provoz a přizpůsob let. O bezpečném manévru rozhoduje pilot.']
    ];
    choose(rows.map(r=>r[0]),i=>{
      const [a,b,c,d]=rows[i];card('Volací znak pozemní stanice',a,b,c,i<2?blue:mint);report(d)
    },1);
  }else if(kind==='rtTerrain'){
    slider('Výška letadla v modelu',1000,5000,100,2000,' ft',h=>{
      const y=275-h*.043,ty=247+(y-247)*.5,ok=ty<176,c=ok?mint:red;
      poly([[0,280],[80,270],[165,247],[234,213],[300,176],[385,252],[470,271],[600,258],[600,320],[0,320]],slate);
      line(70,273,70,247,white,5);dot(70,247,gold);
      line(70,247,530,y,c,3,[8,5]);plane(530,y,.92);
      center(ok?'Přímá cesta je volná':'V cestě je hřeben',300,35,c,24);
      center('Anténa',70,302,white,18);center('Hřeben',300,282,white,19);
      center(fmt(h)+' ft',510,301,blue,19);
      report('Při '+fmt(h)+' ft '+(ok?'spojnice v modelu prochází nad vrcholem. Ani to samo nezaručí kvalitní příjem.':'hřeben zasahuje do přímé spojnice. Zkus posunout letadlo výše.')+' Schéma nemá navigační měřítko.');
    });
  }else if(kind==='rtNumbers'){
    const cz='NULA JEDNA DVA TŘI ČTYRY PĚT ŠEST SEDUM OSUM DEVĚT'.split(' ');
    const en='ZERO ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT NINER'.split(' ');
    const say='ZE-RO WUN TOO TREE FOW-er FIFE SIX SEV-en AIT NIN-er'.split(' ');
    slider('Číslice',0,9,1,9,'',i=>{
      center(String(i),300,96,gold,78);
      line(300,129,300,285,slate);
      center('ČESKY',150,161,light,17);center('ENGLISH',450,161,light,17);
      center(cz[i],150,223,mint,35);center(en[i],450,223,blue,35);
      center('Anglická výslovnost',150,272,light,18);center(say[i],450,272,white,25);
      report('Číslice '+i+' zní česky '+cz[i]+', anglicky '+en[i]+' ('+say[i]+'). Zkus ji vyslovit samostatně a potom v trojmístném kurzu.');
    });
  }else if(kind==='rtChannel'){
    const ids=['119,500','119,505','118,050','129,005'];
    const cz='NULA JEDNA DVA TŘI ČTYRY PĚT ŠEST SEDUM OSUM DEVĚT'.split(' ');
    const en='ZERO ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT NINER'.split(' ');
    choose(ids,i=>{
      const s=ids[i],n=s.endsWith('00')?5:7;
      const voice=words=>[...s.slice(0,n)].map(c=>c===','?words===cz?'ČÁRKA':'DECIMAL':words[c]).join(' ');
      center(n===5?'Vyslov čtyři číslice':'Vyslov všech šest číslic',300,43,white);
      [...s].forEach((v,j)=>{const x=66+68*j;rect(x,72,61,83,'#16364c');center(v,x+30,132,j>=n?gray:v===','?gold:mint,44);if(j>=n)line(x+8,140,x+52,89,gray,3)});
      center(voice(cz),300,214,white,19);center(voice(en),300,267,blue,19);
      report(s+' vyslovíš „'+voice(cz)+'“. '+(n===5?'Obě poslední číslice jsou nuly.':'Koncovku přečti celou včetně všech nul.')+' Na displeji nastav celý kanál.');
    });
  }else if(kind==='rtSpell'){
    const alphabet='Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ');
    const names=alphabet.map(x=>x[0]);
    choose(names,i=>{
      center('ICAO  ·  '+(i+1)+' / 26',300,42,light,19);
      center(names[i],300,164,white,116);
      center(alphabet[i],300,237,mint,45);
      center([i-1,i,i+1].map(n=>alphabet[(n+26)%26]).join('    ·    '),300,294,light,18);
      report(names[i]+' se hláskuje '+alphabet[i]+'. Zvol další písmeno registrace a zkus ho nejdřív vyslovit zpaměti. Pomlčka se nečte.');
    },7);
  }else if(kind==='rtShort'){
    choose(['První kontakt','Stanice zkrátila','Hrozí záměna'],i=>{
      const ok=i===1;center('Registrace letadla',300,42,light);
      [...'D-EAZF'].forEach((v,j)=>{const x=102+68*j,c=j===1||(ok&&(j===2||j===3))?gray:mint;rect(x,69,57,76,slate);center(v,x+28,121,c,39)});
      arrow(300,155,300,185,light);center(ok?'DZF':'D-EAZF',300,236,ok?mint:gold,40);
      center(ok?'Delta Zulu Foxtrot':'Delta Echo Alfa Zulu Foxtrot',300,287,white,22);
      report(['Na novém kanálu se představ celým znakem. Stanice potřebuje vědět, kdo přesně ji volá.','Po oslovení zkrácenou značkou a bez rizika záměny můžeš použít první znak a poslední dva.','Pokud se můžeš splést s jiným letadlem, vrať se k plné registraci a ověř, komu pokyn patří.'][i]);
    },1);
  }else if(kind==='rtRead'){
    const grades=['Nesrozumitelné','Chvílemi srozumitelné','Srozumitelné s obtížemi','Srozumitelné','Dokonale srozumitelné'];
    const en=['UNREADABLE','READABLE NOW AND THEN','READABLE BUT WITH DIFFICULTY','READABLE','PERFECTLY READABLE'];
    slider('Stupeň čitelnosti',1,5,1,3,'',i=>{
      for(let j=1;j<=5;j++){rect(58+j*76,172-24*j,50,24*j,j<=i?(i<=2?red:i===3?gold:mint):slate);center(j,83+j*76,199,light,18)}
      center(grades[i-1],300,249,white,25);center(en[i-1],300,290,blue,19);
      report('Stupeň '+i+' znamená „'+grades[i-1].toLowerCase()+'“. Hodnotíš, jak dobře rozumíš slovům. Ukazatel síly signálu sám o čitelnosti nerozhoduje.');
    });
  }else if(kind==='rtClock'){
    slider('Poloha na ciferníku',1,12,1,2,' h',i=>{
      const a=i*30*degree;
      for(let j=1;j<=12;j++){
        const x=Math.sin(j*30*degree),y=-Math.cos(j*30*degree);
        line(163+103*x,159+103*y,163+112*x,159+112*y,slate,3);
        center(j,163+135*x,166+135*y,j===i?gold:light,21);
      }
      arrow(163,159,163+99*Math.sin(a),159-99*Math.cos(a),gold,4);
      top(163,159,.83);
      center('PROVOZ',449,92,light,17);
      center(i+' h',449,157,gold,48);
      const dir=['přímo vpředu','vpravo vpředu','vpravo vpředu','vpravo','vpravo vzadu','vpravo vzadu','za ocasem','vlevo vzadu','vlevo vzadu','vlevo','vlevo vpředu','vlevo vpředu'][i%12];
      center(dir,449,209,white,23);center(pad((i*30)%360)+' od přídě',449,255,blue,18);
      report('Na ciferníku '+i+' h znamená '+dir+'. Zde má letadlo nulový snos. Při hlášení od řídícího počítej i s rozdílem mezi tratí a kurzem.');
    });
  }else if(kind==='rtAlt'){
    choose(['QNH','QFE'],i=>{
      const y=i?187:291,c=i?mint:blue;
      rect(0,291,600,29,'#11436a');
      poly([[0,187],[155,187],[250,207],[350,155],[455,219],[600,210],[600,291],[0,291]],slate);
      line(15,187,571,187,light,2,[7,7]);
      line(12,291,590,291,blue,2);line(30,187,141,187,white,6);
      label('Letiště',37,222,white,'left',19);label('1 188 ft AMSL',37,249,light,'left',18);
      label('Střední hladina moře',25,312,white,'left',16);
      plane(101,63,.93);
      line(157,63,562,63,gray,2,[7,6]);
      arrow(526,y,526,63,c,4);
      center(i?'QFE   ·   ≈ 1 012 ft':'QNH   ·   2 200 ft',331,42,c,27);
      label(i?'Nula na letišti':'Nula u moře',502,y-11,c,'right',20);
      report(i?'QFE vztažené k letišti ukáže přibližně 1 012 ft nad jeho úrovní. Nad kopcem bys měl menší rezervu.':'QNH ukazuje 2 200 ft nad střední hladinou moře. Přepni na QFE a sleduj stejnou polohu letadla.');
    });
  }else if(kind==='rtBearing'){
    const paint=()=>{
      reset();
      const t=bearing.value,m=(t-varE.value+360)%360,rev=a=>(a+180)%360;
      const x=157,y=162,p=(a,r)=>[x+r*Math.sin(a*degree),y-r*Math.cos(a*degree)];
      for(let i=0;i<36;i++)line(...p(10*i,112),...p(10*i,i%9===0?126:119),slate,i%9===0?4:2);
      center('N',x,25,white,17);center('S',x,310,light,17);center('W',18,169,light,17);center('E',298,169,light,17);
      line(x,y,...p(0,124),white,2,[4,5]);line(x,y,...p(varE.value,119),gold,2);
      const [ex,ey]=p(t,99),[mx,my]=p(t,76),[sx,sy]=p(t,17),dx=6*Math.cos(t*degree),dy=6*Math.sin(t*degree);
      arrow(sx+dx,sy+dy,mx+dx,my+dy,blue);arrow(mx-dx,my-dy,sx-dx,sy-dy,mint);
      dot(x,y,white,9);dot(x,y,dark,5);top(ex,ey,.39,rev(t)*degree);
      label('Zeměpisný sever',329,45,white,'left',19);
      label('QTE   '+pad(t),329,84,blue,'left',22);label('QUJ   '+pad(rev(t)),329,117,mint,'left',22);
      label('Magnetický sever',329,171,gold,'left',19);
      label('QDR   '+pad(m),329,210,blue,'left',22);label('QDM   '+pad(rev(m)),329,243,mint,'left',22);
      label('OD STANICE',320,295,blue,'left',18);label('KE STANICI',467,295,mint,'left',18);
      report('Od stanice je QTE '+pad(t)+' a QDR '+pad(m)+'. Zpět ke stanici je QUJ '+pad(rev(t))+' a za bezvětří QDM '+pad(rev(m))+'. Změň deklinaci a sleduj, které dva údaje zůstanou stejné.');
    };
    const bearing=control(controls,'Zeměpisný směr od stanice',0,355,5,90,'°',paint);
    const varE=control(controls,'Východní deklinace',0,20,1,5,'° E',paint);paint();
  }else if(kind==='rtPriority'){
    const titles=['Tíseň','Pilnost','Rádiové zaměřování','Bezpečnost letu','Meteorologie','Pravidelnost letů'];
    const examples=['Nucené přistání','Pilnostní hlášení','Žádost o QDM','Pokyn ATC','Běžná zpráva o počasí','Zajištění obsluhy'];
    choose(['MAYDAY','PAN PAN','QDM','Pokyn ATC','Počasí','Obsluha'],i=>{
      titles.forEach((s,j)=>{
        const y=15+49*j,c=j===i?mint:light;
        if(i===j)rect(17,y,566,43,'#143c4b');
        center(j+1,47,y+29,c,21);label(s,80,y+29,c,'left',20);label(examples[j],562,y+28,j===i?gold:light,'right',17);
      });
      report(examples[i]+' patří do kategorie „'+titles[i]+'“. '+(i===0?'Má přednost před ostatním provozem.':'Přednost mají zprávy uvedené nad vybraným řádkem.')+' Rozhoduje skutečný účel zprávy.');
    },2);
  }else if(kind==='rtBack'){
    const rows=[
      ['Vítr','270° / 6 kt','Informace','Vítr posuď a zohledni při letu. Běžnou informaci o větru není nutné opakovat doslova.'],
      ['QNH','1016 hPa','QNH 1016','Nastavení výškoměru přečti zpět a ověř na přístroji. Při záměně vznikne chyba ve výšce.'],
      ['Kurz','Vpravo 080°','Doprava kurz 080','Zopakuj i směr zatáčky a úvodní nulu kurzu. Nezapomeň připojit svou značku.'],
      ['Dráha','Vyčkávejte před dráhou 12','Vyčkávat před dráhou 12','Vyčkávání před dráhou podléhá povinnému potvrzení. Zůstaň před ní, dokud nedostaneš další povolení.'],
      ['Provoz','Provoz na 2 h','Informace','Na hlášení o provozu reaguj podle skutečnosti. Potvrď vizuální kontakt jen tehdy, když letadlo opravdu vidíš.']
    ];
    choose(rows.map(r=>r[0]),i=>{
      const [,item,reply,help]=rows[i],optional=i===0||i===4;
      card('Z vysílání řídícího',item,reply,optional?'Vyhodnoť informaci':'Zopakuj údaj a přidej svůj znak',optional?gold:mint);report(help)
    },3);
  }else if(kind==='rtCloud'){
    slider('Pokrytí oblohy',1,8,1,5,' / 8',i=>{
      const code=i<=2?'FEW':i<=4?'SCT':i<=7?'BKN':'OVC';
      dot(157,161,'#194f76',120);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4-Math.PI/2;
        if(j<i){g.beginPath();g.moveTo(157,161);g.arc(157,161,120,a,a+Math.PI/4);g.closePath();g.fillStyle=white;g.fill()}
      }
      for(let j=0;j<8;j++)line(157,161,157+121*Math.cos(j*Math.PI/4),161+121*Math.sin(j*Math.PI/4),dark,3);
      center(i+' / 8 oblohy',438,82,light);
      center(code+'025',438,155,i>4?gold:mint,44);
      center('Základna 2 500 ft',438,205,white,21);
      center(i>4?'Strop v 2 500 ft':'Bez stropu z této vrstvy',438,253,i>4?gold:mint,19);
      report('Vrstva '+code+'025 zakrývá '+i+'/8 oblohy. '+(i>4?'Při této jediné vrstvě se její základna počítá jako strop.':'Ani bez stropu se VFR pilot nemůže spoléhat na volnou cestu podél celé trati.')+' Výseče ukazují množství, ne skutečnou polohu oblaků.');
    });
  }else if(kind==='rtVis'){
    slider('Dohlednost před zaokrouhlením',0,12000,10,5800,' m',v=>{
      const step=v<800?50:v<5000?100:1000;
      const code=v>=10000?'9999':String(Math.floor(v/step)*step).padStart(4,'0');
      card('METAR   ·   bez použití CAVOK',code,v>=10000?'10 km nebo více':v<50?'Méně než 50 m':'Krok '+fmt(step)+' m',fmt(v)+' m před zakódováním');
      report('Při dohlednosti '+fmt(v)+' m vychází '+code+'. '+(v>=10000?'Od deseti kilometrů už přesnou vzdálenost ze čtyř číslic nezískáš.':'Mezilehlé hodnoty zaokrouhli dolů. Vyzkoušej rozhraní 800, 5 000 a 10 000 metrů.'));
    });
  }else if(kind==='rtAtis'){
    choose(['12.00 UTC','12.02 UTC','12.03 UTC'],i=>{
      center('Výcvikový ATIS   ·   změna dráhy',300,44,light);
      const old=i<2;
      for(const j of [0,1]){
        const x=25+282*j,bravo=j===1?i>0:!old;
        rect(x,77,265,154,'#13324c');
        center(j?'Na letišti':'Máš zapsáno',x+132,112,light,18);
        center(bravo?'BRAVO':'ALFA',x+132,164,(!j&&i===1)?red:mint,32);
        center(bravo?'RWY 27':'RWY 09',x+132,204,white);
      }
      center(['Máš aktuální informaci','Ověř změnu před pokračováním','Po poslechu potvrď BRAVO'][i],300,284,i===1?gold:mint,22);
      report(['Ve 12.00 UTC máš informaci ALFA a dráhu 09. Posuň čas o pouhé dvě minuty.','Po změně na dráhu 27 je vydána informace BRAVO. Předchozí zápis už nesouhlasí, i když ještě neuplynulo 30 minut.','Ověř celé nové vydání a aktualizuj si poznámky. Při spojení sděl aktuální písmeno ATIS.'][i]);
    },1);
  }else if(kind==='rtFailure'){
    const list=[
      ['Ještě před hranicí','Bez povolení','Mimo třídu D','Plánuj bezpečnou alternativu','Jestliže před ztrátou spojení nebyl vstup povolen, do prostoru třídy D nevstupuj. Samotné volání nebo kód SSR nestačí.'],
      ['Ztráta spojení VFR','7600','Pokračuj ve VMC','Nejbližší vhodné letiště','Indikuj ztrátu spojení a podle možností vysílej úmysly. Přistaň na nejbližším vhodném letišti a přílet neprodleně oznam ATS.'],
      ['Řízené letiště','Vizuální signály','Sleduj pokyny z věže','Ověř místní postup','Jako součást letištního provozu na řízeném letišti sleduj případné vizuální signály. Předem si připrav místní postup.'],
      ['Po přistání','Oznam přílet','Kontaktuj příslušné ATS','Co nejrychlejším způsobem','Zajisti předání zprávy o přistání co nejrychleji, například telefonicky. Připrav si identifikaci, místo a čas přistání.']
    ];
    choose(['Před CTR','VFR','U věže','Po přistání'],i=>{const [a,b,c,d,e]=list[i];card(a,b,c,d,blue);report(e)},1);
  }
}

// Interactive meteorology illustrations. All numbers are classroom examples.
const wxNames={
  wxIsa:'Jak se mění vzduch při stoupání?',
  wxLayer:'Co říká směr teplotní křivky?',
  wxColumn:'Tloušťka vrstvy mezi dvěma tlakovými plochami',
  wxDensity:'Kolik vzduchu je v jednom krychlovém metru?',
  wxTrue:'Z letové hladiny ke skutečné výšce',
  wxWind:'Vítr vůči dráze a jeho složky',
  wxBars:'Co znamená menší rozestup izobar?',
  wxPressure:'Přízemní proudění na severní polokouli',
  wxSlope:'Kterým směrem proudí vzduch na svahu?',
  wxFoehn:'Jak se vzduch ohřeje za hřebenem?',
  wxShear:'Náhlá změna větru při vzletu',
  wxDew:'Co se stane, když se louka ochladí?',
  wxStability:'Zůstane bublina teplejší než okolí?',
  wxCloud:'Od osmin kódu METAR ke stropu oblačnosti',
  wxFog:'Tři cesty k nasycení u země',
  wxRain:'Udrží výstup kapku ve vzduchu?',
  wxFront:'Jak poznáš typ fronty na mapě?',
  wxLow:'Časový průběh při přechodu níže',
  wxIce:'Jak velikost kapek mění tvar námrazy?',
  wxStorm:'Život jedné bouřkové buňky',
  wxSources:'Kde hledat odpověď při přípravě?',
  wxMetar:'Přečti meteorologickou zprávu po skupinách',
  wxTaf:'Které skupiny předpovědi právě platí?',
  wxTerrain:'Co zbývá mezi terénem a základnou?'
};
function weatherDemo(el,kind){
  const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,wxNames[kind]);
  const rad=Math.PI/180,ice='#d6edff',ground='#395754',sea='#23537c',panel='#132e45';
  const pad=x=>String(x).padStart(3,'0')+'°';
  const choose=(names,draw,start=0)=>options(names,j=>{reset();draw(j)},start);
  function range(args,draw){
    const show=()=>{reset();draw(...inputs.map(k=>k.value))};
    const inputs=args.map(row=>control(controls,...row,show));show();
  }
  const ell=(x,y,a,b,c)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,2*Math.PI);g.fillStyle=c;g.fill()};
  function cloud(x,y,k=1,c=ice){
    ell(x,y,55*k,11*k,c);dot(x-27*k,y-9*k,c,15*k);dot(x-4*k,y-15*k,c,24*k);dot(x+23*k,y-10*k,c,18*k);
  }
  function rain(x,y,n=6,h=42){
    for(let i=0;i<n;i++)line(x+i*14,y+(i%3)*5,x+i*14-9,y+h,blue,2.4);
  }
  function item(x,y,k,v,c=mint){
    label(k,x,y,light,'left',18);label(v,x,y+34,c,'left',26);
  }
  const path=(p,c,w=3)=>p.slice(1).forEach((a,i)=>line(...p[i],...a,c,w));
  const measure=(x,y1,y2,c)=>{line(x,y1,x,y2,c);for(const y of [y1,y2])line(x-8,y,x+8,y,c,3)};
  function readCard(k,v,s,h,c=mint){
    center(k,300,48,light,22);rect(21,77,558,147,panel);rect(21,77,5,147,c);
    center(v,300,148,c,Math.min(42,Math.floor(845/v.length)));
    center(s,300,195,white,s.length>38?18:22);center(h,300,277,gold,h.length>40?18:21);
  }
  if(kind==='wxIsa'){
    range([['Výška v ISA',0,11000,100,5500,' m']],m=>{
      const t=15-.0065*m,p=1013.25*((t+273.15)/288.15)**5.25588,rho=100*p/(287.05*(t+273.15)),y=270-m/50;
      rect(82,50,245,220,panel);
      for(const h of [0,2500,5000,7500,11000]){
        const py=270-h/50;
        label(fmt(h),72,py+5,light,'right',16);line(82,py,327,py,slate);
      }
      center('Výška v metrech',181,28,white,18);
      line(109,50,300,270,red,4);line(82,y,330,y,blue,2,[5,6]);dot(300-191*m/11000,y,gold,7);
      center('−56,5 °C',112,304,light,17);center('+15 °C',298,304,light,17);
      item(373,52,'Teplota',fmt(t,2)+' °C',red);item(373,136,'Tlak',fmt(p,1)+' hPa',blue);item(373,220,'Hustota',fmt(rho,3)+' kg/m³');
      report(fmt(m)+' m odpovídá asi '+fmt(m/.3048,0)+' ft. V ISA je tu '+fmt(t,2)+' °C a '+fmt(p,1)+' hPa. Čára ukazuje teplotu. Tlak ani hustota se nemění lineárně.');
    });
  }else if(kind==='wxLayer'){
    const titles=['Pokles','Izotermie','U země','Ve výšce'];
    choose(titles,i=>{
      const profiles=[[[10,0],[0,1500]],[[6,0],[6,1500]],[[2,0],[9,400],[2,1500]],[[13,0],[6,850],[10,1150],[8,1500]]];
      const p=profiles[i].map(([t,h])=>[68+t*18,269-h*.15]);
      for(let j=0;j<=3;j++){line(68,269-j*75,330,269-j*75,slate);label(j*500,57,275-j*75,light,'right',16)}
      for(let j=0;j<4;j++)center(j*5+'°',68+j*90,298,light,16);
      center('m',45,27,light,18);center('Výška a teplota',205,28,white,18);
      for(let j=1;j<p.length;j++){
        const c=p[j][0]>p[j-1][0]?gold:blue;
        line(...p[j-1],...p[j],c,5);dot(...p[j-1],white);dot(...p[j],white)
      }
      center(['Běžný pokles','Izotermie','Noční inverze','Výšková inverze'][i],463,92,i>1?gold:blue,22);
      center(['S výškou chladněji','Teplota beze změny','Chladná zem','Teplá vrstva výše'][i],464,146,white,19);
      center(['10 → 0 °C','6 → 6 °C','2 → 9 °C','6 → 10 °C'][i],464,213,mint,26);
      report(['Přes 1 500 m teplota klesne o 10 °C. Samotný pokles ještě nestačí k určení instability.','V celém zobrazeném úseku je 6 °C. Bublina se při výstupu ochlazuje, okolí nikoliv.','Za jasné noci vychladla přízemní vrstva. V prvních 400 metrech roste teplota o 7 °C.','Od 850 do 1 150 m teplota roste. Taková vrstva může omezit další vývoj kupovité oblačnosti.'][i]);
    },2);
  }else if(kind==='wxColumn'){
    range([['Průměrná virtuální teplota vrstvy',-35,15,1,-20,' °C']],t=>{
      const thick=temp=>287.05*(temp+273.15)/9.80665*Math.log(2);
      [0,t].forEach((temp,i)=>{
        const x=44+276*i,h=thick(temp),y=264-h*.032,c=i?blue:gold;
        rect(x,y,226,264-y,i?'#153b59':'#473a2d');line(x,y,x+226,y,c,4);line(x,264,x+226,264,mint,4);
        center('500 hPa',x+113,y-13,c,18);center(fmt(h,0)+' m',x+113,161,white,28);
        center(temp+' °C',x+113,204,c,22);center('1 000 hPa',x+113,292,mint,18);
      });
      const d=thick(t)-thick(0);
      report('Oproti vrstvě s průměrnou virtuální teplotou 0 °C je plocha 500 hPa '+(t===0?'ve stejné výšce.':'asi o '+fmt(Math.abs(d),0)+' m '+(d<0?'níže.':'výše.'))+' Obě spodní plochy jsou v modelu ve stejné výšce.');
    });
  }else if(kind==='wxDensity'){
    range([['Tlak v místě',700,1050,1,979,' hPa'],['Teplota vzduchu',-20,40,1,12,' °C']],(p,t)=>{
      const rho=p*100/(287.05*(273.15+t)),f=rho/1.225;
      rect(35,51,221,222,panel);center('Objem 1 m³',145,33,white,20);
      for(let j=0;j<Math.round(100*f);j++)dot(48+((j*79)%197),65+((j*43)%191),blue,4);
      item(298,48,'Hustota suchého vzduchu',fmt(rho,3)+' kg/m³');item(298,139,'Vůči ISA u moře',fmt(f*100,1)+' %',gold);
      rect(298,212,260,20,slate);rect(298,212,205*f,20,mint);line(503,201,503,243,white);
      center('100 %',502,267,white,17);
      report('Výpočet pro suchý vzduch dává '+fmt(rho,3)+' kg/m³. Každý bod představuje část hmotnosti v pevném objemu. Bílá ryska je 1,225 kg/m³. Tlak zadávej pro dané místo.');
    });
  }else if(kind==='wxTrue'){
    range([['QNH',970,1040,1,983,' hPa'],['Odchylka teploty od ISA',-20,20,1,-10,' °C']],(p,t)=>{
      const dp=(p-1013)*30,alt=8500+dp,dt=alt*t*.004,truth=alt+dt,round=Math.round(truth/50)*50;
      const sign=v=>(v>0?'+':'')+fmt(v,0)+' ft';
      [8500,alt,truth].forEach((a,j)=>{
        const x=38+j*188,y=260-a*.02;
        rect(x,y,145,260-y,[slate,sea,'#196457'][j]);
        center(fmt(a,0)+' ft',x+72,y-12,white,22);center(['FL 85','Po tlaku','Po teplotě'][j],x+72,242,white,18);
      });
      center('Tlak  '+sign(dp),199,294,blue,19);center('Teplota  '+sign(dt),420,294,gold,19);
      report('Při FL 85 je tlaková oprava '+sign(dp)+' a teplotní '+sign(dt)+'. Po zaokrouhlení na 50 ft vychází '+fmt(round,0)+' ft. Výukový model s referencí u moře, 30 ft/hPa a 4 % na 10 °C.');
    });
  }else if(kind==='wxWind'){
    range([['Směr větru',0,355,5,260,'°'],['Rychlost větru',0,30,1,16,' kt']],(d,v)=>{
      const a=(d-230)*rad,h=Math.cos(a)*v,b=Math.sin(a)*v,base=155,off=161;
      rect(130,20,50,280,slate);line(base,33,base,288,white,2,[13,12]);center('23',base,282,white,19);
      topView();
      function topView(){poly([[155,122],[160,152],[190,165],[190,170],[160,164],[157,185],[168,192],[142,192],[153,185],[150,164],[120,170],[120,165],[150,152]],ice)}
      if(v){
        const x=base+b*4.4,y=off-h*4.4;
        if(Math.abs(h)>.5)line(base,y,base,off,blue,5);
        if(Math.abs(b)>.5)line(x,y,base,y,gold,5);
        arrow(x,y,base,off,mint,3);dot(x,y,mint);
      }
      item(325,45,'Osa dráhy 230°',pad(d)+' / '+v+' kt');
      item(325,134,Math.abs(h)<.01?'Podélná složka':h<-.01?'Zadní vítr':'Protivítr',fmt(Math.abs(h),1)+' kt',blue);
      item(325,223,Math.abs(b)<.01?'Bez boční složky':b>0?'Zprava':'Zleva',fmt(Math.abs(b),1)+' kt',gold);
      if(!v)return report('Je bezvětří. Obě složky mají hodnotu 0 kt a poloha ovladače směru nemá vliv.');
      report('Dráha míří vzhůru na obrázku, tedy do 230°. Vítr '+pad(d)+' / '+v+' kt dává podélně '+fmt(Math.abs(h),1)+' kt '+(Math.abs(h)<.01?'':h<-.01?'zezadu':'proti')+' a bočně '+fmt(Math.abs(b),1)+' kt. Oba směry mají stejnou severní referenci.');
    });
  }else if(kind==='wxBars'){
    range([['Rozteč sousedních izobar',50,200,10,120,' km']],km=>{
      const gap=.52*km;
      for(let j=-2;j<=2;j++){
        const y=162-j*gap;
        if(y<52||y>269)continue;
        line(47,y,411,y,slate,2);label((1012-j*4)+' hPa',439,y+6,light,'left',18);
      }
      arrow(90,162,90,162-Math.min(111,6000/km),gold,4);
      arrow(170,162,170+11000/km,162,mint,5);
      center('Tlakový gradient',131,29,gold,18);center('Vítr nad třením',446,29,mint,18);
      center(fmt(400/km,1)+' hPa na 100 km',300,307,white,22);
      report('Rozdíl 4 hPa na '+km+' km odpovídá '+fmt(400/km,1)+' hPa na 100 km. V idealizovaném proudění severní polokoule zůstává nižší tlak nalevo od směru pohybu. Šipky nemají měřítko rychlosti.');
    });
  }else if(kind==='wxPressure'){
    choose(['Níže','Výše'],i=>{
      const c=i?gold:blue;
      for(let j=1;j<=3;j++){g.strokeStyle=slate;g.lineWidth=2;g.beginPath();g.arc(157,157,42*j,0,Math.PI*2);g.stroke()}
      const s=i?1:-1;
      for(let j=0;j<4;j++){
        const pts=Array.from({length:34},(_,n)=>{
          const a=j*Math.PI/2+s*n*.041,r=90+s*(n-16)*2.1;
          return [157+r*Math.cos(a),157+r*Math.sin(a)];
        });
        path(pts,c);arrow(...pts[29],...pts[33],c);
      }
      center(i?'V':'N',157,171,white,40);center(i?'Divergence':'Konvergence',453,56,c,23);
      line(332,258,574,258,slate,6);if(!i)cloud(452,126,.86);
      const flow=(x,y,u,v)=>i?arrow(u,v,x,y,c):arrow(x,y,u,v,c);
      flow(339,236,423,236);flow(565,236,481,236);flow(452,218,452,144);
      center(i?'Sestup':'Výstup',453,294,white,20);
      report(i?'V tlakové výši se přízemní vítr stáčí po hodinových ručičkách a rozbíhá se. Sestup podporuje vznik výškové inverze.':'V níži se přízemní vzduch stáčí proti směru hodinových ručiček a sbíhá se. Dostatečně vlhký vzduch může při výstupu vytvořit oblak.');
    });
  }else if(kind==='wxSlope'){
    choose(['Osluněný svah','Za jasné noci'],i=>{
      const c=i?blue:gold;
      dot(85,72,c,30);if(i)dot(98,60,dark,26);
      poly([[0,132],[216,268],[272,268],[519,64],[600,103],[600,320],[0,320]],ground);
      if(i){ell(236,245,46,9,light);ell(238,231,61,7,ice)}
      for(let j=0;j<3;j++){
        const x=212+81*j,y=235-j*67;
        if(i)arrow(x+70,y-59,x,y,c,4);else arrow(x,y,x+70,y-59,c,4);
      }
      center(i?'Katabatický vítr':'Anabatický vítr',338,41,c,24);
      center(i?'Studený vzduch stéká do údolí':'Teplý vzduch stoupá po svahu',300,302,white,21);
      report(i?'Po západu slunce se ochladí svah a od něj vzduch. Stéká dolů a může přispět ke vzniku údolní mlhy.':'Slunce ohřívá povrch. Teplejší vzduch stoupá po svahu. Na návětří se tak může spojit svahový výstup s termikou.');
    });
  }else if(kind==='wxFoehn'){
    range([['Nasycení nad údolím',0,2000,100,1000,' m']],h=>{
      const t=18-h*.01-(2000-h)*.006,final=t+20;
      poly([[0,256],[70,248],[293,84],[310,84],[530,248],[600,256],[600,320],[0,320]],ground);
      const x=71+h*.106,y=228-h*.082;
      if(h>0)line(71,228,x,y,gold,4);
      if(h<2000){line(x,y,283,64,blue,5);const cx=Math.min(226,(x+283)/2-18),cy=Math.max(68,(y+64)/2-12);cloud(cx,cy,.68);rain(cx-21,cy+8,4,22)}
      arrow(317,64,536,228,red,4);center(fmt(t)+' °C',300,36,white,24);
      center('18 °C',78,285,white,24);center(fmt(final)+' °C',517,285,gold,24);
      center('2 000 m',301,195,white,20);center('Návětří',98,36,blue,19);center('Závětří',507,36,red,19);
      report('Vrcholek má v modelu '+fmt(t)+' °C a údolí v závětří '+fmt(final)+' °C. První část výstupu ubírá 1 °C na 100 m, nasycená 0,6 °C. Při celém suchém sestupu se přičte 20 °C.');
    });
  }else if(kind==='wxShear'){
    range([['Nová podélná složka (+ protivítr)',-20,25,1,-5,' kt']],v=>{
      line(29,162,571,162,slate,2,[7,6]);
      for(const [w,y,k] of [[15,81,'Před změnou'],[v,232,'Po změně']]){
        plane(88,y,.85);center(k,112,y-40,white,18);
        if(w)arrow(272+w*3,y,272-w*3,y,w>0?blue:red,4);
        center(!w?'Bezvětří':(w>0?'Proti ':'Zezadu ')+Math.abs(w)+' kt',274,y+43,w>=0?blue:red,18);
        center(60+w+' kt',476,y+7,white,31);center('vůči vzduchu',476,y+42,light,17);
      }
      report('Při okamžitě zachované rychlosti vůči zemi 60 kt vychází před změnou 75 kt a po změně '+(60+v)+' kt vůči vzduchu. Jde o zjednodušený okamžik bez reakce letadla, bez svislé složky a bez vlivu hustoty na IAS.');
    });
  }else if(kind==='wxDew'){
    range([['Teplota vzduchu při Td 7 °C',7,25,1,9,' °C']],t=>{
      const sat=x=>6.112*Math.exp(17.62*x/(243.12+x));
      const rh=100*sat(7)/sat(t),spread=t-7;
      center('T − Td = '+spread+' °C',300,50,white,30);
      rect(53,92,494,51,slate);rect(53,92,494*rh/100,51,'#236787');
      center('Relativní vlhkost '+fmt(rh,0)+' %',300,126,white,22);
      item(48,204,'Rosný bod','7 °C',blue);
      item(248,204,'Odhad základny Cu',spread?fmt(spread*125)+' m AGL':'Nasycení u země',gold);
      report('Při nezměněném rosném bodu 7 °C vychází relativní vlhkost asi '+fmt(rh,0)+' %. '+(spread?'Odhad základny platí jen při promíchané vrstvě a konvekci.':'Vzduch dosáhl nasycení. Mlha závisí i na účincích větru, povrchu a množství vzniklých kapek.'));
    });
  }else if(kind==='wxStability'){
    range([['Pokles teploty okolí na 100 m',.2,1.3,.1,.8,' °C']],lapse=>{
      const outside=20-5*lapse;
      const x=t=>60+(t-13)*62;
      center('Výstup o 500 m z 20 °C',300,32,white,20);
      for(const [i,t] of [15,outside,17].entries()){
        const c=[gold,white,blue][i],y=83+i*65;
        rect(60,y-8,434,16,slate);line(x(t),y,x(20),y,c,5);dot(x(t),y,c,8);
        label(['Suchá','Okolí','Nasycená'][i],60,y-15,c,'left',17);
        label(fmt(t,1)+'°',571,y+6,c,'right',21);
      }
      const state=lapse<.6?'Stabilní pro obě částice':lapse===.6?'Nasycená v rovnováze':lapse<1?'Podmíněná instabilita':lapse===1?'Suchá v rovnováze':'Instabilní pro obě částice';
      center(state,300,285,mint,24);
      report(state+'. Po zdvihu má okolí '+fmt(outside)+' °C, nenasycená částice 15 °C a stále nasycená 17 °C. Bod víc vpravo znamená vyšší teplotu. Zjednodušený model se stálými gradienty.');
    });
  }else if(kind==='wxCloud'){
    range([['Pokrytí oblohy',1,8,1,5,' / 8']],i=>{
      const code=i<=2?'FEW':i<=4?'SCT':i<=7?'BKN':'OVC';
      center(code+'020',300,50,i<=4?mint:gold,34);
      for(let j=0;j<8;j++){
        const x=23+j*70;
        rect(x,83,64,100,j<i?sea:panel);if(j<i)cloud(x+32,143,.51);center(j+1,x+32,209,light,18);
      }
      center(i>4?'Strop ve 2 000 ft':'Vrstva sama netvoří strop',300,263,white,23);
      center('Nad úrovní letiště',300,298,light,17);
      report(code+'020 pokrývá '+i+' z osmi dílů oblohy. '+(i>4?'Je-li tato vrstva jediná, její základna tvoří strop.':'Ani bez stropu není zaručena volná cesta podél trati.')+' Dílky vyjadřují množství, ne rozmístění oblaků.');
    });
  }else if(kind==='wxFog'){
    choose(['Radiační','Advekční','Orografická'],i=>{
      const y=i===2?244:240;
      if(!i){dot(485,72,ice,28);dot(498,60,dark,23)}
      poly([[0,y],[180,y],[600,i===2?82:y],[600,320],[0,320]],i===1?sea:ground);
      center(['Noční ochlazování','Vlhký vzduch v pohybu','Vynucený výstup'][i],244,42,white,22);
      if(i===2){
        arrow(61,205,344,106,blue,4);cloud(450,118,1.3);cloud(519,105,.9);
        line(180,244,599,82,light);
      }else{
        for(let j=0;j<5;j++)ell(109+j*94,223-(j%2)*12,88,16,j%2?light:ice);
        if(!i)for(let j=0;j<4;j++)arrow(107+j*114,192,107+j*114,114,gold);
        else{arrow(48,116,540,116,gold,4);for(let j=0;j<3;j++)arrow(157+j*136,138,157+j*136,193,blue)}
      }
      center(['Vychladlá zem','Chladný povrch','Svah v oblaku'][i],300,289,white,23);
      report(['Při jasné noci půda vyzařuje teplo a ochlazuje vzduch zdola. Vlhký vzduch se při malé teplotní rezervě může nasytit.','Teplý vlhký vzduch se přesouvá nad chladnou plochu a od ní se ochlazuje až k rosnému bodu. Mlha může vydržet i za dne.','Vzduch při výstupu po svahu expanduje a chladne. Od místa nasycení je kopec v oblaku, i když je v údolí dobře vidět.'][i]);
    });
  }else if(kind==='wxRain'){
    range([['Rychlost výstupu',0,10,1,3,' m/s']],v=>{
      const net=5-v;
      cloud(296,98,1.96,light);dot(296,168,blue,10);
      arrow(134,248,134,148,gold,4);
      if(v)arrow(458,247,458,247-20*v,mint,4);
      if(net){if(net<0)arrow(296,168,296,168+net*18,dark,8);arrow(296,168,296,168+net*18,white,4)}
      center('Pád 5 m/s',134,281,gold,18);center('Výstup '+v+' m/s',456,281,mint,18);
      center(net===0?'Rovnováha':(net>0?'Klesá ':'Stoupá ')+Math.abs(net)+' m/s',300,303,white,18);
      report('Cvičná kapka padá vůči vzduchu rychlostí 5 m/s. '+(net===0?'Vůči zemi zůstává na místě.':net>0?'Vůči zemi klesá o '+net+' m za sekundu.':'S proudem stoupá o '+(-net)+' m za sekundu.')+' Skutečná pádová rychlost závisí na velikosti a tvaru částice.');
    });
  }else if(kind==='wxFront'){
    const names=['Studená','Teplá','Okluze','Stacionární'],violet='#dc91ff';
    choose(names,i=>{
      const c=[blue,red,violet,white][i];
      center(i===2?'Okluzní fronta':names[i]+' fronta',300,46,c,28);
      for(let n=0;n<6;n++){
        const tri=i===0||(i>=2&&n%2===0),a=i===2?violet:tri?blue:red,x=80+n*88;
        line(x-44,164,x+44,164,a,5);
        if(tri)poly([[x-25,164],[x+25,164],[x,126]],a);
        else{g.fillStyle=a;g.beginPath();g.arc(x,164,26,i===3?0:Math.PI,i===3?Math.PI:Math.PI*2);g.fill()}
      }
      if(i!==3)arrow(300,120,300,77,c,3);
      center(['Trojúhelníky','Půlkruhy','Stejná strana','Opačné strany'][i],300,247,white,24);
      center(i===3?'Malý posun rozhraní':'Směr postupu ukazují značky',300,287,light,18);
      report(['Studená fronta postupuje do teplého vzduchu. Hroty trojúhelníků ukazují směr jejího pohybu.','Teplá fronta postupuje do chladnějšího vzduchu. Půlkruhy označují směr postupu.','U okluze leží oba druhy značek na téže straně. Původní teplý vzduch se zvedá od země.','Stacionární fronta má značky po opačných stranách. Přenášení vzduchu podél ní může trvat dál.'][i]);
    });
  }else if(kind==='wxLow'){
    const names=['Před frontou','Teplý sektor','Studená fronta','Za ní'];
    choose(names,i=>{
      const p=[[60,86],[213,166],[380,190],[534,77]];
      center('Tlak v čase  ·  modelový průchod',300,36,light,21);
      rect(146,51,234,155,'#49302e');line(146,51,146,206,red,3);line(380,51,380,206,blue,3);
      path([[28,68],p[0],[146,161],p[1],[316,164],p[2],p[3],[565,73]],ice);
      dot(...p[i],gold,9);arrow(28,212,568,212,slate);
      center(['Tlak klesá','Malá změna tlaku','Pokles a obrat','Tlak stoupá'][i],300,255,gold,24);
      center(['Vítr z jihovýchodu','Vítr z jihozápadu','Nárazy, stočení větru','Vítr ze severozápadu'][i],300,292,white,19);
      report(names[i]+'. '+['Teplá fronta se teprve blíží, tlak už klesá. Červená čára vyznačuje její přechod.','Mezi teplou a studenou frontou bývá změna tlaku menší, postup níže nelze určit z jediného měření.','U studené fronty, vyznačené modře, se tlaková tendence může rychle obrátit.','Za studenou frontou tlak obvykle roste. I při lepší dohlednosti mezi přeháňkami počítej s nárazy.'][i]);
    },1);
  }else if(kind==='wxIce'){
    choose(['Malé kapky','Velké kapky','Smíšená'],i=>{
      for(let j=0;j<4;j++)for(let n=0;n<4;n++)dot(48+j*44,95+n*37+7*Math.sin(j+2*n),blue,i===0?3:i===1?8:3+5*(n%2));
      arrow(42,53,203,53,light,3);
      if(i>0){
        g.beginPath();g.moveTo(500,145);g.bezierCurveTo(365,57,218,58,224,158);
        g.bezierCurveTo(228,225,314,220,440,193);g.lineTo(327,150);g.fillStyle=blue;g.fill();
      }
      if(i!==1){
        for(let k=0;k<11;k++){const a=(k-5)*.24;dot(313-75*Math.cos(a),154+64*Math.sin(a),ice,11+6*Math.cos(4*a))}
      }
      g.beginPath();g.moveTo(575,168);g.bezierCurveTo(383,32,243,79,243,158);g.bezierCurveTo(243,235,365,208,575,168);g.fillStyle=slate;g.fill();g.strokeStyle=white;g.lineWidth=2;g.stroke();
      center(['Zrnitá námraza','Průsvitná námraza','Smíšená námraza'][i],302,275,i===1?blue:white,25);
      center('Schematický řez náběžnou hranou',300,305,light,16);
      report(['Menší kapky rychle mrznou a vzniká drsný bělavý nános. Změna profilu může výrazně snížit maximální vztlak.','Velké kapky se mohou před zmrznutím rozlít i dál za náběžnou hranu. Průsvitný led snadno přehlédneš.','Při proměnlivých podmínkách se oba mechanismy kombinují. Tvar kresby je názorný, nezobrazuje konkrétní profil ani rychlost růstu.'][i]);
    });
  }else if(kind==='wxStorm'){
    choose(['Kumulus','Zralá buňka','Rozpad'],i=>{
      if(i>0)ell(343,63,183,17,i===2?light:ice);
      for(let j=0;j<(i?4:2);j++)cloud(277+j*4,193-36*j,2.4-j*.29,i===2?gray:ice);
      line(30,269,570,269,ground,9);
      if(i<2)arrow(213,247,239,i?58:112,'#c84d31',7);
      if(i>0){
        rain(286,216,9,38);arrow(353,93,353,247,'#2471ae',7);arrow(353,247,534,247,blue,4);arrow(353,247,101,247,blue,4);
        if(i===1)poly([[309,117],[273,166],[297,166],[278,222],[331,150],[302,150]],'#d87d15');
      }
      center(['Výstup','Výstup i sestup','Převaha sestupu'][i],300,306,white,22);
      report(['Teplý vzduch stoupá a kupa roste. První odraz na srážkovém radaru se může objevit až později.','Ve zralé buňce sousedí výstup se silným sestupem a srážkami. Modré šipky dole znázorňují nebezpečný výtok studeného vzduchu.','Sestup převládá a buňka slábne. Na hranici rozbíhajícího se vzduchu může vznikat nový vývoj a nebezpečí přetrvává.'][i]);
    },1);
  }else if(kind==='wxSources'){
    const rows=[
      ['Fronty','Synoptická mapa','Izobary a středy útvarů','Analýza, nebo předpověď?','Pro polohu tlakových útvarů a front u země vyber přízemní synoptickou mapu. Ověř její čas a porovnej předchozí stav.'],
      ['Oblačnost','Družice','Rozložení oblačnosti','Co ukazuje vybraný kanál?','Na družici sleduj pohyb oblačnosti. Viditelný kanál ukazuje odražené světlo, infračervený umožní odhad teploty vršků.'],
      ['Srážky','Radar','Srážkové odrazy','Porovnej více časů','Sleduj pohyb i změnu intenzity odrazů. Absence odrazu nevylučuje nízkou oblačnost, mlhu ani turbulenci.'],
      ['Rizika na trati','SWL','Předpověď pro nízké hladiny','Najdi čas, vrstvu a legendu','Na mapě SWL hledej oblasti významných jevů. Radarová měření hledej v radarovém produktu, nikoliv v předpovědní mapě.']
    ];
    choose(rows.map(r=>r[0]),i=>{const [a,b,c,d,e]=rows[i];readCard(a,b,c,d);report(e)});
  }else if(kind==='wxMetar'){
    const data=[
      ['+RA','Silný déšť','+ intenzita','RA = déšť','Plus označuje silnou intenzitu deště. Bez SH kód sám neříká, že se jedná o přeháňku.'],
      ['SHRA','Mírná přeháňka','SH + RA','Chybí znaménko intenzity','SH označuje přeháňkový charakter. RA znamená déšť a absence znaménka před skupinou označuje mírnou intenzitu.'],
      ['-SHRA','Slabá přeháňka','− intenzita','SH = přeháňka','Záporné znaménko je údaj o slabé intenzitě srážek. Samotné SH není údaj o jejich síle.'],
      ['TSRA','Bouřka s deštěm','TS + RA','Počítej s rizikem Cb','TS je bouřka. I při dobré dohlednosti mimo srážky může být nebezpečné se k této oblasti přibližovat.'],
      ['FZRA','Mrznoucí déšť','FZ + RA','Riziko rychlé tvorby ledu','FZRA označuje mrznoucí déšť. Přechlazená kapalná voda může rychle namrzat i pod základnou oblačnosti.']
    ];
    choose(data.map(r=>r[0]),i=>{const [a,b,c,d,e]=data[i];readCard(a,b,c,d,i>2?red:mint);report(e)},1);
  }else if(kind==='wxTaf'){
    const times=['29. · 16 UTC','29. · 20 UTC','30. · 05 UTC','30. · 13 UTC'];
    choose(times,i=>{
      const slots=[[0,7,'Přeháňky'],[0,6,'Bouřky 30 %'],[15,18,'Mělká mlha'],[16,18,'Mlha 30 %'],[20,24,'Změna větru'],[22,30,'Přeháňky']];
      const t=[4,8,17,25][i],x=h=>177+h*13;
      center(times[i],300,31,white,21);
      for(const [j,[a,b,s]] of slots.entries()){
        const y=68+34*j,c=t>=a&&t<b?gold:gray;
        label(s,15,y+6,c,'left',17);rect(x(0),y-6,390,12,panel);rect(x(a),y-7,x(b)-x(a),14,c);
      }
      line(x(t),49,x(t),264,mint,3);
      for(let j=0;j<=30;j+=6)center(['12','18','00','06','12','18'][j/6],x(j),288,white,16);
      center('29. den',240,311,light,15);center('30. den',440,311,light,15);
      report(['Překrývá se TEMPO s přeháňkami a PROB30 TEMPO pro bouřku. Zvaž také možnost BKN014CB a dohlednosti 4 km.','Obě odpolední skupiny skončily. V tomto příkladu se uplatní výchozí podmínky, pokud mezitím nepřišla aktualizace.','Běží TEMPO s mělkou mlhou a současně PROB30 TEMPO s 800 m v mlze. To jsou alternativní situace, nikoli součet.','Změna větru na 340° a 8 kt už má být dokončená. Stále platí možnost dočasných přeháněk se 7 km a SCT025TCU.'][i]);
    });
  }else if(kind==='wxTerrain'){
    range([['Základna oblačnosti AMSL',2000,5000,100,3000,' ft'],['Výška hřebene AMSL',1200,3500,100,1800,' ft']],(ceiling,hill)=>{
      const y=h=>281-.040*h,c=y(ceiling),r=y(hill),d=ceiling-hill;
      rect(0,0,600,c,'#577188');
      for(let x=10;x<630;x+=76)cloud(x,c-7,.74,light);
      poly([[0,264],[97,236],[194,r+40],[284,r],[326,r+8],[456,226],[600,251],[600,316],[0,316]],ground);
      measure(283,c,r,d>0?gold:red);line(292,c,558,c,ice,2,[7,5]);line(292,r,558,r,light,2,[7,5]);
      center('Základna '+fmt(ceiling)+' ft AMSL',300,34,white,20);
      center('Hřeben '+fmt(hill)+' ft AMSL',294,266,white,18);
      center(d>0?'Rozdíl '+fmt(d)+' ft':'Hřeben v oblačnosti',300,299,d>0?gold:red,23);
      report('Rozdíl základny a vrcholu je '+fmt(d)+' ft. '+(d>0?'Tato vzdálenost ještě nezohledňuje minima, odstup od oblaků ani navigační rezervu.':'Vrchol dosahuje do modelové vrstvy. Neplánuj průlet pod oblačností přes tento hřeben.'));
    });
  }
}

// Interactive PPL navigation exercises. Bearings are clockwise from north.
const navNames={
 nvDms:'Co se stane při přechodu přes rovník?',
 nvParallel:'Jak rychle se poledníky přibližují?',
 nvArc:'Dvě cesty na Mercatorově mapě',
 nvTime:'Kolik je právě UTC?',
 nvLight:'Čas příletu vůči západu Slunce a konci soumraku',
 nvNorth:'Tři severy na jedné růžici',
 nvCourse:'Od trati přes vítr ke kompasu',
 nvScale:'Pravítko na třech různých mapách',
 nvTas:'Stejný tlak na rychloměru, jiná TAS',
 nvTrip:'Přílet při větru v ose trati',
 nvFuel:'Kolik paliva zbude po úseku?',
 nvHeight:'Vliv teploty na skutečnou výšku',
 nvWind:'Předsazení přídě proti větru',
 nvReverse:'Co určíš z vektorového rozdílu?',
 nvCorrection:'Proč potřebuješ dvě úhlové opravy?',
 nvEta:'Přílet po měření skutečné GS',
 nvDescent:'Kdy začít klesat?',
 nvLog:'Doplň poslední řádek štítku',
 nvVisual:'Poznáš svůj kontrolní bod?',
 nvWave:'Vlnová délka, fáze a Dopplerův jev',
 nvHorizon:'Jak vysoko musí být obě antény?',
 nvQ:'Od stanice, nebo ke stanici?',
 nvAdf:'Z pevné stupnice k magnetickému zaměření',
 nvVor:'Změň radiál nebo otoč voličem OBS',
 nvFix:'Jak úhel křížení ovlivní přesnost?',
 nvDme:'Co bude ukazovat DME při přeletu?',
 nvRadar:'Kde vznikne druhý signál?',
 nvSat:'Kdy je možné chybu i vyloučit?',
 nvCdi:'Stejná vzdálenost při jiné citlivosti GPS'
};
function navigationDemo(el,kind){
 const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,navNames[kind]);
 const r=Math.PI/180,rad=a=>a*r,sin=a=>Math.sin(rad(a)),cos=a=>Math.cos(rad(a));
 const wrap=a=>(a%360+360)%360,delta=a=>wrap(a+180)-180,deg=a=>String(wrap(Math.round(a))).padStart(3,'0')+'°';
 const signed=(a,s=1)=>(a>0?'+':'')+fmt(a,s)+'°',bearing=(x,y)=>wrap(Math.atan2(x,y)/r);
 const two=n=>('0'+n).slice(-2),clock=(m,sec=false)=>{const s=(Math.round(m*60)%86400+86400)%86400;return two(Math.floor(s/3600))+':'+two(Math.floor(s/60)%60)+(sec?':'+two(s%60):'')};
 const pos=(x,y,len,a)=>[x+len*sin(a),y-len*cos(a)];
 const ring=(x,y,R,c=slate,w=2)=>{g.beginPath();g.arc(x,y,R,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=w;g.stroke()};
 const dial=(x,y,R,top=0)=>{
   ring(x,y,R);
   for(let j=0;j<360;j+=5){
     const a=j-top;
     line(...pos(x,y,R-1,a),...pos(x,y,R-(j%30===0?13:6),a),j%30===0?light:slate,2);
     if(j%30===0){const t=({0:'N',90:'E',180:'S',270:'W'})[j]||String(j/10);
       const [u,v]=pos(x,y,R-27,a);center(t,u,v+6,white,17)}
   }
 };
 const jet=(x,y,a,k=1)=>{g.save();g.translate(x,y);g.rotate(a*r);g.scale(k,k);poly([[0,-30],[4,-23],[5,-5],[29,7],[29,12],[4,6],[3,21],[12,26],[12,29],[0,26],[-12,29],[-12,26],[-3,21],[-4,6],[-29,12],[-29,7],[-5,-5],[-4,-23]],white);g.restore()};
 const card=(x,y,k,v,c=mint)=>{label(k,x,y,light,'left',18);label(v,x,y+34,c,'left',Math.min(28,Math.floor((575-x)*1.48/Math.max(1,v.length))))};
 const stack=rows=>rows.forEach(([k,v,c],i)=>card(320,48+94*i,k,v,c));
 const row=(y,k,v,c=mint)=>{label(k,28,y,light,'left',19);label(v,574,y,c,'right',24)};
 const choose=(names,draw,start=0)=>options(names,j=>{reset();draw(j)},start);
 function sliders(spec,draw,presets=[]){
   const paint=()=>{reset();draw(...inputs.map(o=>o.value))};
   const bar=presets.length?add(controls,'div','tb-presets'):null;
   const inputs=spec.map(v=>control(controls,...v,paint));
   for(const [name,...vals] of presets)button(bar,name,()=>{inputs.forEach((v,i)=>{v.value=vals[i]});paint()});
   paint();
 }
 const scale=(x,y,w,t,c)=>{rect(x,y,w,12,slate);rect(x,y,w*Math.max(0,Math.min(1,t)),12,c)};
 const north=(x,y)=>{arrow(x,y+47,x,y,light);center('N',x,y-8,light,16)};
 const dash=[7,7];
 if(kind==='nvDms'){
   choose(['Přes rovník','Oba na severu','240 NM na sever'],i=>{
     const a=i===2?47+50/60+27/3600:12+53.5/60,b=i===2?a+4:(i?1:-1)*(7+34.5/60);
     const d=Math.round(Math.abs(a-b)*60),y=t=>i===2?260-(t-a)*48:175-t*10;
     const val=t=>{const s=Math.round(Math.abs(t)*3600);return Math.floor(s/3600)+'°'+two(Math.floor(s/60)%60)+'′'+two(s%60)+'″ '+(t<0?'S':'N')};
     line(120,25,120,294,slate,4);
     if(i!==2){line(18,175,288,175,light,2,dash);label('0°',30,163,light)}
     for(const [t,k,c] of [[a,'A',blue],[b,'B',gold]]){line(50,y(t),229,y(t),c,3);dot(120,y(t),c);label(k,246,y(t)+7,c)}
     arrow(178,y(a),178,y(b),mint,4);
     stack([['Bod A',val(a),blue],['Bod B',val(b),gold],['Rozdíl šířek',Math.floor(d/60)+'°'+two(d%60)+'′']]);
     report((i===0?'Přecházíš rovník, velikosti sečti. ':'Na stejné polokouli ber rozdíl. ')+'Po poledníku je to přibližně '+fmt(d)+' NM.');
   });
 }else if(kind==='nvParallel'){
   sliders([['Zeměpisná šířka',0,90,1,50,'° N'],['Rozdíl délek',1,30,1,10,'°']],(a,b)=>{
     const x=150,y=159,R=125,d=60*b*cos(a),h=y-R*sin(a),w=R*cos(a);
     ring(x,y,R,light);
     for(const s of [-.8,-.4,0,.4,.8]){let prev;for(let j=-90;j<=90;j+=3){const p=[x+R*s*cos(j),y-R*sin(j)];if(prev)line(...prev,...p,slate,1.5);prev=p}}
     line(x-R,y,x+R,y,gray,2);line(x-w,h,x+w,h,gold,4);dot(x,h,gold);
     stack([['Na rovníku',fmt(60*b)+' NM',blue],['V šířce '+a+'° N',fmt(d)+' NM',gold],['Jedna minuta délky',fmt(1852*cos(a),0)+' m']]);
     report('Žlutá čára vyznačuje rovnoběžku. Pro rozdíl '+b+'° je vzdálenost podél ní '+fmt(d)+' NM. Minuta šířky přitom zůstává přibližně jedna NM.');
   });
 }else if(kind==='nvArc'){
   sliders([['Šířka obou bodů',0,70,1,50,'° N'],['Rozdíl délek',20,120,5,80,'°']],(a,b)=>{
     const maxLat=Math.atan(Math.tan(a*r)/cos(b/2))/r,M=t=>Math.asinh(Math.tan(t*r));
     const k=Math.min(500/(b*r),154/Math.max(.001,M(maxLat)-M(a))),dx=k*b*r/2,y=t=>206-(M(t)-M(a))*k;
     for(let i=0;i<=8;i++)line(300-dx+2*dx*i/8,34,300-dx+2*dx*i/8,225,slate,1);
     for(let j=0;j<=4;j++)line(300-dx,206-40*j,300+dx,206-40*j,slate,1);
     line(300-dx,206,300+dx,206,gold,5);
     let p;
     for(let j=-60;j<=60;j++){const lon=b*j/120,z=Math.atan(Math.tan(a*r)*cos(lon)/cos(b/2))/r,q=[300+lon*k*r,y(z)];if(p)line(...p,...q,mint,3);p=q}
     dot(300-dx,206,white);dot(300+dx,206,white);
     const gc=120*Math.asin(cos(a)*sin(b/2))/r,rh=b*60*cos(a);
     center('Nejsevernější bod '+fmt(maxLat)+'° N',300,24,white,18);
     center('Loxodroma',150,258,gold);center('Ortodroma',450,258,mint);center(fmt(rh,0)+' NM',150,292,gold,24);center(fmt(gc,0)+' NM',450,292,mint,24);
     report('Na kulovém modelu je rozdíl '+fmt(Math.max(0,rh-gc))+' NM. Nastav nulovou šířku. Obě trasy splynou na rovníku.');
   });
 }else if(kind==='nvTime'){
   sliders([['Místní čas v celých hodinách',0,23,1,16,' h'],['Posun vůči UTC',1,2,1,2,' h'],['Rozdíl délek na východ',0,30,1,10,'°']],(h,t,d)=>{
     row(56,'Čas '+(t===2?'CEST':'CET'),clock(h*60),white);
     row(110,h<t?'UTC • předchozí den':'UTC',clock((h-t)*60),blue);
     line(24,147,576,147,slate);
     center('Východnější místo • náskok LMT',300,185,light,18);
     scale(44,211,512,d/30,gold);center(d+'° = '+d*4+' min',300,272,gold,27);
     report('Pásmový čas a poloha Slunce jsou dvě různé věci. '+clock(h*60)+' místního času je '+clock((h-t)*60)+' UTC. Rozdíl délek ovlivňuje LMT, ne společný údaj UTC.');
   },[['Léto',16,2,10],['Zima',17,1,20],['Přes půlnoc',1,2,0]]);
 }else if(kind==='nvLight'){
   sliders([['Minuty od 19:00 UTC',0,75,1,40,' min']],t=>{
     const x=m=>41+6.9*m;
     rect(41,104,13*6.9,57,'#87633c');rect(x(13),104,43*6.9,57,'#385977');rect(x(56),104,19*6.9,57,'#192e47');
     center('SS 19:13',x(13),75,gold);center('TE 19:56',x(56),75,blue);
     for(const m of [13,56])line(x(m),85,x(m),167,white,2);
     line(x(t),95,x(t),184,mint,5);dot(x(t),182,mint,7);
     center('Přílet '+clock(1140+t)+' UTC',300,221,white,23);
     const msg=t<56?'Do TE zbývá '+(56-t)+' min':t===56?'Právě končí soumrak':'Po TE o '+(t-56)+' min';
     center(msg,300,269,t<56?mint:red,26);
     report(msg+'. Jde o časový rozdíl podle cvičné tabulky. O použitelnosti letiště, kvalifikaci pilota ani rezervě na opakování přiblížení nerozhoduje.');
   });
 }else if(kind==='nvNorth'){
   sliders([['Deklinace VAR • východ +',-20,20,1,10,'°'],['Deviace DEV • východ +',-15,15,1,-6,'°']],(v,d)=>{
     dial(150,160,132);
     for(const [a,c,k] of [[0,white,89],[v,blue,67],[v+d,gold,45]])arrow(150,160,...pos(150,160,k,a),c,4);
     dot(150,160,light);stack([['Zeměpisný sever','000°',white],['Magnetický sever',deg(v),blue],['Kompasový sever',deg(v+d),gold]]);
     report('Růžice je vztažená k zeměpisnému severu. Modrá šipka přidává VAR, žlutá ještě DEV. Pro zeměpisný kurz 090° bys na kompasu četl '+deg(90-v-d)+'.');
   });
 }else if(kind==='nvCourse'){
   sliders([['Zeměpisná trať TC',0,359,1,183,'°'],['Oprava WCA • doprava +',-30,30,1,11,'°'],['VAR • východ +',-20,20,1,-4,'°'],['DEV • východ +',-12,12,1,-2,'°']],(t,w,v,d)=>{
     const h=t+w,m=h-v;
     dial(150,160,128);arrow(150,160,...pos(150,160,87,t),gold,4);arrow(150,160,...pos(150,160,63,h),mint,4);jet(150,160,h,.78);
     stack([['TH • příď',deg(h)],['MH • magnetický',deg(m),blue],['CH • kompasový',deg(m-d),white]]);
     report('Žlutá trať '+deg(t)+' a zelený kurz '+deg(h)+' se liší o WCA '+signed(w)+'. Magnetická trať je '+deg(t-v)+'. Na kompasu držíš '+deg(m-d)+'.');
   },[['Úloha 23',137,-12,-2,2],['Úloha 24',179,-12,4,2],['Úlohy 29–31',183,11,-4,-2]]);
 }else if(kind==='nvScale'){
   sliders([['Délka na mapě',1,45,.1,5.7,' cm'],['Jmenovatel v tisících',500,1500,500,500,' tis.']],(d,m)=>{
     const km=d*m/100;
     center('1 : '+fmt(m*1000),300,44,white,27);
     line(44,150,557,150,light);for(let i=0;i<=45;i++){const x=44+i*11.4;line(x,150,x,i%5?139:124,light);if(i%5===0)center(String(i),x,112,light,16)}
     line(44,167,44+d*11.4,167,gold,6);dot(44+d*11.4,167,gold);
     center(fmt(d)+' cm',300,212,gold);center(fmt(km,2)+' km  =  '+fmt(km/1.852,2)+' NM',300,270,mint,28);
     report('Každý centimetr zde zastupuje '+fmt(m/100)+' km. Pravítko na displeji je schéma. Délku zadáváš posuvníkem.');
   },[['Vodňany',5.7,500],['Úloha 48',40.7,1000],['Úloha 51',7.5,1500]]);
 }else if(kind==='nvTas'){
   sliders([['CAS',60,180,1,155,' kt'],['Tlaková výška',0,15000,500,8000,' ft'],['OAT',-35,40,1,15,' °C']],(c,h,t)=>{
     const rho=(1-6.87535e-6*h)**5.256*288.15/(t+273.15),v=c/Math.sqrt(rho);
     row(54,'CAS',c+' kt',blue);scale(28,73,544,c/300,blue);
     row(154,'Odhad TAS',fmt(v)+' kt');scale(28,173,544,v/300,mint);
     row(266,'Hustota vůči ISA u moře',fmt(100*rho)+' %',gold);
     report('Při zanedbání stlačitelnosti vychází TAS asi '+fmt(v)+' kt. Sleduj změnu při vyšší teplotě a stejné CAS. Pro přesné údaje použij letovou příručku a předepsaný postup.');
   },[['FL 80',155,8000,15],['12 000 ft',120,12000,-9],['ISA u moře',95,0,15]]);
 }else if(kind==='nvTrip'){
   sliders([['Délka',10,300,1,210,' NM'],['TAS',60,200,1,130,' kt'],['Zadní vítr +, čelní −',-40,40,1,-15,' kt'],['Odlet v minutách od 00:00 UTC',0,1439,1,555,' min']],(d,v,w,t)=>{
     const gs=v+w,m=60*d/gs;
     row(46,'Odlet UTC',clock(t),white);row(98,'GS',gs+' kt',blue);
     line(38,155,556,155,slate,4);plane(300,152,.9);if(w)arrow(300,190,300+w*5,190,gold,4);
     row(249,'Doba letu',fmt(m,1)+' min',gold);row(292,'Přílet UTC'+(t+m>=1440?' (+1 den)':''),clock(t+m,true));
     report('Čas počítáš z GS. '+d+' NM při '+gs+' kt vychází na '+fmt(m,2)+' min. Na celé minuty zaokrouhli až výsledek.');
   },[['Úloha 54',210,130,-15,555],['Úloha 55',75,105,-12,762],['Úloha 56',100,107,0,573],['Úloha 75',100,100,25,600]]);
 }else if(kind==='nvFuel'){
   sliders([['Použitelné palivo',15,100,1,38,' l'],['Průměrná spotřeba',10,35,1,22,' l/h'],['Doba úseku',10,180,1,58,' min'],['Vyhrazená rezerva',0,60,5,45,' min']],(l,f,t,b)=>{
     const trip=f*t/60,res=f*b/60,left=l-trip-res,z=540/Math.max(l,trip+res);
     row(46,'Palivo na palubě',l+' l',white);
     rect(30,91,z*l,48,slate);rect(30,91,z*trip,48,blue);rect(30+z*trip,91,z*res,48,gold);line(30+z*l,78,30+z*l,153,white,3);
     row(193,'Úsek',fmt(trip,2)+' l',blue);row(233,'Rezerva',fmt(res,2)+' l',gold);row(283,left>=0?'Po odečtení obou zbývá':'Chybí',fmt(Math.abs(left),2)+' l',left>=0?mint:red);
     report('Bílá čárka je množství na palubě. Před vyčerpáním zvolené rezervy vychází při stálé spotřebě nejvýše '+fmt(Math.max(0,l/f*60-b))+' minut. Model nezahrnuje další fáze letu.');
   });
 }else if(kind==='nvHeight'){
   sliders([['Tlaková výška',3000,10000,500,7500,' ft'],['Výška na QNH',3000,10000,500,6500,' ft'],['Teplota',-30,30,1,-9,' °C']],(p,h,t)=>{
     const isa=15-p/500,d=t-isa,z=h*(1+.004*d);
     line(25,278,575,278,slate,3);
     for(const [x,v,k,c] of [[40,p,'Tlaková',blue],[225,h,'Na QNH',gold],[410,z,'Skutečná',mint]]){
       rect(x,278-v*.019,148,v*.019,slate);line(x,278-v*.019,x+148,278-v*.019,c,4);
       center(fmt(v,0)+' ft',x+74,264-v*.019,c,21);center(k,x+74,306,light,18)}
     report('ISA je asi '+fmt(isa)+' °C. Odchylka '+(d>0?'+':'')+fmt(d)+' °C mění výšku v tomto školním odhadu o '+fmt(z-h,0)+' ft na přibližně '+fmt(z,0)+' ft. Reference je na hladině moře.');
   },[['Úloha 64',7500,6500,-9],['Úloha 66',7000,6500,11],['Úloha 67',7000,6500,21]]);

 }else if(kind==='nvWind'){
   sliders([['Trať TC',0,359,1,100,'°'],['TAS',60,240,1,70,' kt'],['Odkud fouká',0,359,1,60,'°'],['Síla větru',0,55,1,16,' kt'],['Vzdálenost',10,240,1,82,' NM']],(t,v,a,w,d)=>{
     const u=w*sin(a-t),h=w*cos(a-t),z=Math.asin(u/v)/r,gs=v*cos(z)-h;
     const k=Math.min(213/Math.max(gs,v),120/Math.max(1,Math.abs(u))),x=139,y=267,b=x+k*u,c=y-k*v*cos(z);
     line(x,34,x,284,slate,2,dash);arrow(x,y,x,y-k*gs,mint,5);
     arrow(x,y,b,c,blue,3);if(w)arrow(b,c,x,y-k*gs,gold,4);
     jet(x,y,z,.67);center('Trať '+deg(t)+' ↑',143,24,white,18);
     center('TAS',54,307,blue,17);center('Vítr',139,307,gold,17);center('GS',226,307,mint,17);
     stack([['Kurz TH',deg(t+z),blue],['Oprava WCA',signed(z,2),gold],['GS',fmt(gs)+' kt']]);
     report('Trať míří nahoru. Vítr '+(w?deg(a)+' / '+w+' kt':'je nulový')+'. '+(Math.abs(u)<.01?'Bez boční složky. ':'Boční složka '+fmt(Math.abs(u))+' kt '+(u>0?'zprava. ':'zleva. '))+(h<0?'Zadní vítr ':'Protivítr ')+fmt(Math.abs(h))+' kt. '+d+' NM uletíš za '+fmt(60*d/gs,2)+' min.');
   },[['Počítadlo',100,70,60,16,82],['Úloha 68',255,100,200,10,82],['Úloha 69',165,90,130,20,153],['Úloha 71',220,220,270,50,82],['Úlohy 72 a 73',40,180,350,30,82],['Úloha 77',120,120,150,12,82],['B23',40,95,350,15,20]]);
 }else if(kind==='nvReverse'){
   choose(['Hledám vítr','Hledám kurz','Bezvětří'],j=>{
     const [t,s,v,a]=[[110,100,115,95],[177,160,20,140],[40,100,100,40]][j];
     const x=v*sin(a-t),y=v*cos(a-t),vx=j===1?x:-x,vy=j===1?s+y:s-y;
     const dir=wrap(t+bearing(vx,vy)+(j===1?0:180)),speed=Math.hypot(vx,vy);
     const z=225/Math.max(s,v,speed),A=[161,273],B=[161,273-z*s],D=j===1?[161+vx*z,273-vy*z]:[161+x*z,273-y*z];
     arrow(...A,...B,mint,5);arrow(...A,...D,blue,3);if(j!==2)arrow(...D,...B,gold,4);
     center('TC '+deg(t)+' ↑',154,26,white,18);
     stack([['GS',s+' kt'],['TAS',(j===1?fmt(speed):v)+' kt',blue],[j===1?'Hledaný TH':'Vítr od',j===2?'Bezvětří':j===1?deg(dir):deg(dir)+' / '+fmt(speed)+' kt',gold]]);
     report(['Zelená minus modrá dá pohyb vzduchu. Opačný směr udává, odkud fouká. Vstupem je TH 095°, TAS 115 kt, TC 110° a GS 100 kt.','Od zelené GS odečti vítr 140°/20 kt. Získáš modrou TAS a zeměpisný kurz '+deg(dir)+'. Žlutá šipka ukazuje pohyb vzduchu.','V bezvětří se modrá a zelená překrývají. Příď i pohyb nad zemí mají stejný směr a TAS se rovná GS.'][j]);
   });
 }else if(kind==='nvCorrection'){
   sliders([['Uletěno od posledního bodu',10,100,1,55,' NM'],['Do cíle',8,100,1,65,' NM'],['Odchylka • vpravo +',-8,8,.5,7,' NM']],(a,b,d)=>{
     const A=42,B=558,x=A+(B-A)*a/(a+b),y=153+d*11,u=60*d/a,v=60*d/b;
     line(A,153,B,153,gray,3,dash);line(A,153,x,y,blue,4);line(x,y,B,y,gold,3,dash);arrow(x,y,B,153,mint,4);
     line(x,153,x,y,white,2,dash);dot(A,153,blue);dot(x,y,white);dot(B,153,mint);
     center('A',A,132,blue);center('B',B,132,mint);
     center('Otevření '+fmt(Math.abs(u))+'°',151,33,blue,21);center('Zavření '+fmt(Math.abs(v))+'°',445,33,gold,21);
     center('Oprava '+fmt(Math.abs(u+v))+'° '+(d>0?'vlevo':d<0?'vpravo':''),300,283,mint,25);
     report('Plánovaná trať vede zleva doprava. Žlutá je pouhé srovnání rovnoběžně, zelená cesta do B. Boční měřítko je zvětšené. '+(Math.max(Math.abs(u),Math.abs(v))>15?'Při tak velkém úhlu je pomůcka nepřesná. Přepočítej trať.':'Sečti oba příspěvky a oprav směrem k trati.'));
   },[['Úloha 78',55,65,7],['Úloha 79',45,45,-4.5],['Příklad z Wordu',12,8,2]]);
 }else if(kind==='nvEta'){
   sliders([['Čas na prvních 70 NM',25,55,1,30,' min']],m=>{
     const v=4200/m,t=m+150*60/v;
     center('Odlet 12:00 UTC',300,36,white,22);
     line(46,125,555,125,slate,5);line(46,125,208,125,blue,5);plane(208,120,.72);
     center('A',46,94,white);center('70 NM',208,84,blue);center('220 NM',526,92,mint);
     row(189,'Skutečná GS',fmt(v)+' kt',blue);row(239,'Zbývá 150 NM',fmt(t-m)+' min',gold);row(289,'Nová ETA',clock(720+t,true));
     report('Přelet bodu v '+clock(720+m)+'. Při stejné skutečné GS doletíš v '+clock(720+t,true)+' UTC. Plán při 120 kt původně počítal s příletem ve 13:50.');
   });
 }else if(kind==='nvDescent'){
   sliders([['Výška ke ztracení',500,9000,100,7500,' ft'],['Rychlost klesání',300,1500,50,1200,' ft/min'],['Průměrná GS',55,160,1,105,' kt']],(h,s,v)=>{
     const m=h/s,d=v*m/60;
     const x=522-425*Math.sqrt(d/80),y=239-h/58;
     line(27,239,566,239,slate,3);line(35,y,x,y,blue);arrow(x,y,522,239,mint,4);
     plane(x,y,.67,Math.atan2(239-y,522-x));line(x,y,x,239,light,2,dash);
     center('Ztráta '+fmt(h)+' ft',302,31,light,20);
     center(clock(m,true).slice(3)+' min : s',152,289,gold,22);center(fmt(d,2)+' NM',451,289,mint,25);
     report('Klesání trvá '+fmt(m,3)+' min. Začni přibližně '+fmt(d,2)+' NM před bodem, navíc počítej s rezervou pro zpomalení. Sklon na obrázku je ilustrativní.');
   },[['Úloha 82',7500,1200,105],['Úloha 83',6300,800,105],['Cvičný návrat',2500,500,96]]);
 }else if(kind==='nvLog'){
   choose(['Zadání','Doplň TH','Doplň MH','Doplň MC'],j=>{
     const names=['TC','WCA','TH','VAR','MH','MC'],values=['179°','+6°','185°','1° E','184°','178°'],step=[0,0,1,0,2,3];
     for(let i=0;i<6;i++){const x=18+94*i,c=step[i]&&step[i]<=j?mint:white;
       rect(x,77,91,55,slate);rect(x,135,91,66,'#19324c');center(names[i],x+45,111,light,21);center(step[i]>j?'?':values[i],x+45,176,c,22)}
     center('Kurz a trať ve štítku',300,38,white,23);center(['Která čísla chybí?','179° + 6° = 185°','185° − 1° = 184°','179° − 1° = 178°'][j],300,265,gold,26);
     report(['Začni sloupcem TC. Nejdřív si zkus všechny hodnoty určit na papíře.','K zeměpisné trati přičti opravu snosu. Získáš zeměpisný kurz TH.','Odečti východní deklinaci od TH. Dostaneš magnetický kurz MH.','Pro magnetickou trať MC vyjdi z TC. Zde se oprava větru nepoužije.'][j]);
   });
 }else if(kind==='nvVisual'){
   choose(['Najdi křížení','A • obec','B • most','C • les'],j=>{
     rect(18,18,564,284,'#163637');
     for(let n=0;n<40;n++)dot(464+53*sin(37*n),106+47*cos(43*n),'#275448',14);
     for(let n=0;n<18;n++)rect(76+24*(n%5),69+24*Math.floor(n/5),14,13,'#b89979');
     const road=(x,y,u,v)=>{line(x,y,u,v,white,9);line(x,y,u,v,gray,4)};
     const river=[[18,236],[128,231],[230,197],[306,169],[375,162],[499,205],[582,190]];
     river.slice(1).forEach((p,i)=>line(...river[i],...p,blue,13));
     road(155,20,306,169);road(306,169,480,302);
     line(24,279,545,76,gold,2,dash);
     for(const [i,[x,y,k]] of [[130,104,'A'],[306,169,'B'],[468,106,'C']].entries()){
       if(j===i+1)ring(x,y,39,j===2?mint:red,4);dot(x,y,dark,20);center(k,x,y+7,white,21)}
     north(548,52);
     report(['Žlutá je plánovaná trať. Hledáš bod přeletu silnice přes řeku mezi obcí na západě a lesem na severovýchodě. Který to je?','Obec ověří okolí, ale nesedí poloha silnice vůči vodě. Vyber jiný bod.','Správně. Most je průsečík dvou linií, obec i les potvrzují správné místo. Porovnej ještě čas.','Plocha lesa nemusí mít ve všech ročních obdobích stejný kontrast. Hledej most.'][j]);
   });
 }else if(kind==='nvWave'){
   sliders([['Frekvence',1,150,1,110,' MHz'],['Fázový posun',0,360,15,90,'°'],['Přibližování +, vzdalování −',-100,100,5,50,' m/s']],(f,p,v)=>{
     line(26,132,573,132,slate);const n=1+f/66;
     for(const [offset,c] of [[0,blue],[p,gold]]){
       let y=132-56*sin(offset);
       for(let i=1;i<=270;i++){const z=132-56*sin(offset+i*n*360/270);line(26+2*i-2,y,26+2*i,z,c,3);y=z}}
     center('Referenční signál',152,36,blue);center('Posun '+p+'°',448,36,gold);
     row(246,'Vlnová délka',fmt(300/f,2)+' m');row(292,'Dopplerův posun',fmt(v*f/300,2)+' Hz',gold);
     report('Křivky ukazují relativní fázi. Při posunu 360° se kryjí. Při pohybu k vysílači frekvence stoupne. Posun v Hz je odhad pro jednosměrný příjem, graf nemá pevnou časovou stupnici.');
   });
 }else if(kind==='nvHorizon'){
   sliders([['Výška letadla',500,15000,100,9000,' ft'],['Výška antény',0,2500,1,364,' ft']],(h,p)=>{
     const a=1.23*Math.sqrt(h),b=1.23*Math.sqrt(p),x=550-480*(a+b)/215;
     const z=x+(550-x)*b/(a+b),y=t=>113+.00072*(t-z)**2;
     for(let k=5;k<596;k+=3)line(k,y(k),k,283,'#214844',3.3);
     line(x,y(x),x,113,light,5);dot(x,113,blue,6);plane(550,110,.63);
     line(x,113,550,113,mint,3,dash);dot(z,113,gold,6);
     line(550,124,550,y(550),gray,2,dash);
     center('Příspěvky k rádiovému obzoru',300,32,white,20);
     center(fmt(b)+' NM  +  '+fmt(a)+' NM',300,68,light,21);
     center('Odhad '+fmt(a+b)+' NM',300,304,mint,24);
     report('Zlatý bod je společný obzor. Odhad '+fmt(a+b)+' NM je idealizovaný pro hladký povrch. Výšky jsou vztažené ke stejnému povrchu. Překážku mezi anténami výpočet neodhalí.');
   },[['Zaměření',9000,364],['Vysoký let',14000,380],['Nízký let',1500,150]]);
 }else if(kind==='nvQ'){
   sliders([['QDR • poloha od stanice',0,359,1,239,'°'],['Deklinace VAR • východ +',-20,20,1,-10,'°']],(q,v)=>{
     dial(147,154,129);const end=pos(147,154,77,q);
     arrow(147,154,...end,gold,4);dot(147,154,mint,7);jet(...end,wrap(q+180),.47);
     for(const [j,[k,x,c]] of [['QDR',q,gold],['QDM',q+180,mint],['QTE',q+v,gold],['QUJ',q+v+180,mint]].entries()){
       label(k,310,78+j*59,light);label(deg(x),568,78+j*59,c,'right',26)}
     center('Magnetický sever ↑',149,309,light,17);
     report('Žlutá čísla míří od stanice, zelená k ní. Nahoře jsou magnetické směry, dole zeměpisné. Mezi QDR a QDM je vždy půl otáčky.');
   },[['Úloha 93',239,-10],['Úloha 97',152,-5],['JZ',225,0],['JV',135,0],['SZ',315,0]]);
 }else if(kind==='nvAdf'){
   sliders([['Magnetický kurz MH',0,359,1,30,'°'],['Relativní směrník RB',0,359,1,230,'°']],(h,b)=>{
     dial(145,145,124,h);dial(455,145,124);
     jet(145,145,0,1);jet(455,145,0,.66);
     poly([[136,14],[154,14],[145,28]],gold);
     arrow(...pos(455,145,-79,b),...pos(455,145,84,b),gold,5);
     center('MH '+deg(h),145,299,white);center('RB '+deg(b),455,299,gold);
     report('QDM = '+deg(h)+' + '+deg(b)+' po převodu do jedné otáčky dává '+deg(h+b)+'. Maják je '+(b===0?'před přídí':b===180?'za letadlem':b<180?'vpravo':'vlevo')+'. QDR je '+deg(h+b+180)+'.');
   },[['Příloha',30,230],['Před změnou',95,355],['Po změně',95,358]]);

 }else if(kind==='nvVor'){
   sliders([['Radiál od stanice',0,359,1,234,'°'],['Zvolený směr OBS',0,359,1,60,'°'],['Kurz letadla',0,359,1,60,'°']],(a,o,h)=>{
     const diff=delta(a-o),off=Math.abs(diff)===90,to=Math.abs(diff)>90;
     const dev=to?delta(a-o-180):-diff,x=442+Math.max(-10,Math.min(10,dev))*7;
     const X=144,Y=144;
     dial(X,Y,124);line(...pos(X,Y,-117,o),...pos(X,Y,117,o),blue,2,dash);
     arrow(X,Y,...pos(X,Y,67,a),gold,3);dot(X,Y,mint,7);jet(...pos(X,Y,68,a),h,.58);
     dial(442,144,124,o);poly([[433,12],[451,12],[442,25]],gold);
     for(let j=-5;j<=5;j++)if(j)dot(442+j*14,144,white,3);
     ring(442,144,9,white);
     if(!off)line(x,102,x,202,gold,4);
     center(off?'—':to?'TO':'FROM',442,94,off?red:mint,17);
     center('R-'+deg(a).slice(0,3),X,299,gold);center('OBS '+deg(o),442,299,blue);
     const msg=off?'Na hranici sektorů TO/FROM není směr jednoznačný.':Math.abs(dev)<.001?'Břevno je ve středu.':(Math.abs(dev)>=10?'Plná výchylka':fmt(Math.abs(dev)/2)+' '+(Math.abs(dev)%2?'dílku':Math.abs(dev)===2?'dílek':'dílky'))+(dev<0?' vlevo.':' vpravo.');
     report('Radiál '+deg(a)+', OBS '+deg(o)+' • '+(off?'hranice':to?'TO':'FROM')+'. '+msg+' Otoč jen příď. Při stejné poloze a volbě OBS zůstane konvenční CDI beze změny. Modrá je zvolená osa, žlutá skutečný radiál.');
   },[['Úloha 121',30,210,210],['Úloha 122',234,60,60],['Opačný OBS',234,240,60],['Odlet',246,240,75]]);
 }else if(kind==='nvFix'){
   sliders([['Úhel křížení',10,90,1,25,'°'],['Chyba směru z B',-5,5,1,3,'°']],(a,e)=>{
     const x=300,y=152,u=pos(x,y,139,270-a),t=-139*sin(e)/sin(a+e);
     line(46,y,551,y,blue,3);
     line(...u,...pos(x,y,130,90-a),light,2,dash);
     const hit=x+t;
     line(...u,...pos(hit,y,113,90-a-e),gold,3);dot(46,y,blue,7);dot(...u,gold,7);dot(x,y,white,6);dot(hit,y,mint,6);
     center('A',46,130,blue);center('B',u[0]-19,u[1]+18,gold);
     label('Posun průsečíku',26,37,white,'left',19);
     center(fmt(Math.abs(t)*30/139,2)+' NM',461,280,mint,24);
     report('Bílá je skutečná poloha, zelená odhad. Stanice B je 30 NM od skutečné polohy. Jediné zaměření s chybou '+signed(e)+' posune výsledek o '+fmt(Math.abs(t)*30/139,2)+' NM. Vyzkoušej úhel blízký 90°.');
   });
 }else if(kind==='nvDme'){
   sliders([['Vodorovná vzdálenost',0,20,.1,3,' NM'],['Výška nad anténou',0,15000,50,9550,' ft']],(x,h)=>{
     const v=h*.3048/1852,s=Math.hypot(x,v),k=Math.min(136/Math.max(.15,v),407/Math.max(.1,x));
     const X=80+x*k,Y=239-v*k;
     line(20,239,566,239,slate,5);line(80,239,X,239,blue,4);line(X,239,X,Y,white,2,dash);line(80,239,X,Y,gold,4);dot(80,239,mint,6);plane(X,Y,.68);
     label('DME '+fmt(s,2)+' NM',25,49,gold,'left',24);label('Navíc '+fmt(s-x,2)+' NM',575,49,mint,'right',21);
     center('Vodorovně '+fmt(x)+' NM',300,293,blue,22);
     report('Výškový rozdíl '+fmt(v,2)+' NM a vodorovná vzdálenost '+fmt(x)+' NM dávají šikmou vzdálenost '+fmt(s,2)+' NM. Měřítko se přizpůsobuje. Uvažujeme ideální geometrii bez omezení příjmu.');
   },[['Nad stanicí',0,9550],['Blízko',3,9550],['Daleko',20,9550]]);
 }else if(kind==='nvRadar'){
   choose(['Primární','Sekundární A','Sekundární C','Mód S'],i=>{
     const title=['Odraz od cíle','Kód odpovídače','Tlaková výška','Selektivní dotaz'][i];
     rect(54,118,58,70,slate);line(83,116,83,82,light,4);line(61,74,102,90,blue,7);
     plane(506,133,.95);
     arrow(129,109,435,109,blue,4);arrow(435,171,129,171,gold,4);
     center(i?'Dotaz':'Impuls',285,88,blue,19);center(i?'Odpověď':'Odraz',285,204,gold,19);
     center(title,300,261,mint,26);
     report(['Čas návratu a orientace svazku dávají vzdálenost a směr. Palubní odpovídač není k samotnému odrazu potřeba.','Mód A umožňuje odeslat přidělený čtyřmístný kód. Tlačítko IDENT má odlišnou funkci.','Mód C poskytuje tlakovou výšku vzhledem k 1 013,25 hPa. Nejde o výšku nad terénem.','Mód S umožňuje oslovit konkrétní letadlo pomocí jeho adresy a přenášet také další informace.'][i]);
   });
 }else if(kind==='nvSat'){
   choose(['3 družice','4 družice','5 družic','6 družic','Ve shluku'],j=>{
     const n=j===4?6:3+j;
     for(let i=0;i<n;i++){
       const a=j===4?-35+i*12:-67+i*134/(n-1),[x,y]=pos(300,238,205,a);
       line(300,238,x,y,slate,2);rect(x-18,y-5,36,10,blue);rect(x-7,y-10,14,20,(j===3&&i===2)?red:white)
     }
     jet(300,238,0,.62);line(35,257,565,257,gray);
     center(['Chybí měření','Základní 3D řešení','Detekce chyby','Možnost vyloučení','Nevhodná geometrie'][j],300,298,mint,23);
     report(['Bez dalšího zdroje potřebuješ řešit i chybu hodin. Tři měření běžně na plnou 3D polohu nestačí.','Za vhodné geometrie lze vyřešit tři souřadnice a chybu hodin. To samo nezajišťuje kontrolu integrity.','V klasickém RAIM bez barometrické podpory může páté měření umožnit detekci chyby.','Šest vhodných měření může umožnit i vyloučení chybné družice a pokračování s kontrolou integrity.','Přestože je družic šest, přicházejí z podobných směrů. Nepříznivá geometrie zvyšuje nejistotu polohy.'][j]+' Jde o schéma bez barometrické podpory.');
   },1);
 }else if(kind==='nvCdi'){
   sliders([['Poloha vůči trati • vpravo +',-1,1,.05,.2,' NM']],d=>{
     for(const [j,v] of [5,1,.3].entries()){
       const y=70+j*92,x=371-161*Math.max(-1,Math.min(1,d/v));
       label('±'+fmt(v)+' NM',22,y+6,white,'left',21);
       line(210,y,532,y,slate,2);for(let n=-5;n<=5;n++)if(n)dot(371+n*32.2,y,light,3);
       ring(371,y,9,white);line(x,y-26,x,y+26,Math.abs(d)>v?red:gold,5);
     }
     report('Letadlo je '+(d===0?'na trati':fmt(Math.abs(d),2)+' NM '+(d>0?'vpravo':'vlevo')+' od trati')+'. Červená znamená odchylku mimo stupnici. Změna citlivosti může pohnout ručkou i při nezměněné poloze.');
   });
 }
}
// ULL aerodynamic models. Educational examples, independent of any aircraft's operating data.
const aeroNames={
 uaForces:'Je výsledná síla nulová?',uaTube:'Co se stane v užším místě?',uaWing:'Stejná plocha, jiné rozpětí',
 uaGust:'První okamžik v poryvu',uaPressure:'Odkud se bere tlakový rozdíl?',uaLift:'Unese křídlo letadlo při nižší rychlosti?',
 uaBoundary:'Kdy se proud přestane držet povrchu?',uaPolar:'Který bod poláry je nejvýhodnější?',uaConfig:'Co udělá náhlé zasunutí klapek?',
 uaStall:'Proč další přitažení přestane pomáhat?',uaRoll:'Knipl a křidélka z pohledu pilota',uaPitch:'Pohyb výškovky a reakce přídě',
 uaYaw:'Na kterou stranu se pohne ocas?',uaCG:'Změň rameno stejného zavazadla',uaMass:'Stačí dodržet limit posádky?',
 uaStable:'Co nastane po první odchylce?',uaBall:'Kam se posune kulička?',uaRadius:'Vejde se zatáčka do stejného prostoru?',
 uaSpin:'Jak odlišíš spirálu od vývrtky?',uaEnvelope:'Která mez tě omezuje?',uaRun:'Co se změní při větru do zad?',
 uaGround:'Jak nízko je křídlo nad povrchem?',uaPower:'Kolik výkonu zbývá na stoupání?',uaGlide:'Kam dosáhneš při protivětru?',
 uaQuiz:'Čtyři rozhodnutí při letu z Líní'
};
function aeroDemo(el,kind){
 const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,aeroNames[kind]);
 const rad=Math.PI/180,cos=a=>Math.cos(a*rad),sin=a=>Math.sin(a*rad),dash=[6,6];
 const signed=(n,d=1)=>(n>0?'+':'')+fmt(n,d);
 const pick=(ls,draw,start=0)=>options(ls,j=>{reset();draw(j)},start);
 const slide=(defs,draw,presets=[])=>{
   const render=()=>{reset();draw(...ls.map(e=>e.value))};
   const bar=presets.length?add(controls,'div','tb-presets'):null;
   const ls=defs.map(v=>control(controls,...v,render));
   presets.forEach(([s,...vs])=>button(bar,s,()=>{ls.forEach((v,j)=>v.value=vs[j]);render()}));render();
 };
 const row=(y,s,v,c=mint)=>{label(s,25,y,light,'left',20);label(v,575,y,c,'right',24)};
 const pair=(x,y,s,val,col=mint)=>{center(s,x,y,light,18);center(val,x,y+34,col,25)};
 const curve=(x0,x1,f,c,w=3)=>{g.beginPath();for(let x=x0;x<=x1;x+=1)g.lineTo(x,f(x));g.lineWidth=w;g.strokeStyle=c;g.stroke()};
 const foil=(x,y,w,a=0)=>{g.save();g.translate(x,y);g.rotate(a*rad);g.scale(w/400,w/400);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(10,-53,155,-57,400,0);g.bezierCurveTo(220,-6,32,31,0,0);g.fillStyle=slate;g.fill();line(0,0,400,0,white,2,dash);g.restore()};
 const axis=(x,y,a,b)=>{arrow(x,y,a,y,gray,2);arrow(x,y,x,b,gray,2)};
 if(kind==='uaForces'){
  pick(['Horizont','Přidání tahu','Podpora v zatáčce','Kluz'],j=>{
   const x=278,y=154,a=j===3?14:0,l=j===3?100*cos(a):100;
   const dx=j===2?78:l*sin(a);
   arrow(x,y,x+dx,y-l*cos(a),mint,4);arrow(x,y,x,y+100,red,4);
   center('Vztlak',x+dx,35,mint);center('Tíha',x,287,red);
   if(j===2){
    line(x,y-100,x+78,y-100,light,2,dash);arrow(x,y,x+78,y,gold,4);
    g.save();g.translate(x,y);g.rotate(.66);line(-67,0,67,0,white,7);dot(0,0,white,10);g.restore();
    label('Do středu',372,161,gold);
   }else{
    const d=j===3?100*sin(a):76;
    if(a)plane(x,y,.88,a*rad);
    arrow(x,y,x-d*cos(a),y-d*sin(a),blue,4);label('Odpor',a?219:185,144-d*sin(a),blue,'right');
    if(!a){const t=j===1?150:76;arrow(x,y,x+t,y,gold,4);label('Tah',x+t+13,161,gold)}
    if(!a)plane(x,y,.88);
   }
   report(['Při ustáleném přímém letu se síly po dvojicích vyrovnají. Výslednice je nulová.','Tah je teď větší než odpor. V prvním okamžiku má letadlo zrychlení vpřed.','Pohled zezadu. Svislá složka se rovná tíze, zlatá vodorovná část vztlaku zakřivuje dráhu.','V ustáleném kluzu bez tahu se součet vztlaku a odporu vyrovná tíze. Vztlak je kolmý k sestupné dráze. Jeho dopřednou složku vyrovná vodorovná složka odporu.'][j]);
  });
 }else if(kind==='uaTube'){
  slide([['Průřez hrdla proti vstupu',35,125,5,50,' %'],['Vstupní rychlost',5,20,1,10,' m/s']],(p,v)=>{
   const u=v*100/p,h=49*p/100;
   for(const s of [-1,1]){g.beginPath();g.moveTo(30,118+s*49);g.bezierCurveTo(184,118+s*49,183,118+s*h,300,118+s*h);g.bezierCurveTo(415,118+s*h,431,118+s*49,570,118+s*49);g.lineWidth=4;g.strokeStyle=light;g.stroke()}
   for(const [x,a]of [[84,v],[300,u],[516,v]]){arrow(x-1.6*a,118,x+1.6*a,118,x===300?gold:blue,4);center(fmt(a)+' m/s',x,36,x===300?gold:blue)}
   row(236,'Změna dynamického tlaku',signed(.6*(u*u-v*v))+' Pa',gold);row(286,'Změna statického tlaku',signed(.6*(v*v-u*u))+' Pa');
   report('Při hustotě 1,2 kg/m³ vyjde v prostředním průřezu '+fmt(u,2)+' m/s. Součet obou tlaků se v ideálním modelu nemění. Zkus průřez 100 %. Tvar kanálu je schematický.');
  });
 }else if(kind==='uaWing'){
  slide([['Rozpětí',7,13,.1,9,' m'],['Plocha',9,16,.5,12,' m²']],(b,S)=>{
   const w=38*b,h=38*S/b;
   center('Rozpětí '+fmt(b)+' m',300,34,white);
   line(300-w/2,57,300+w/2,57,blue,3);for(const x of [300-w/2,300+w/2])line(x,49,x,65,blue,3);
   rect(300-w/2,139-h/2,w,h,slate);line(300,78,300,204,white,10);line(253,194,347,194,white,7);
   arrow(300+w/2+17,139+h/2,300+w/2+17,139-h/2,gold,3);
   pair(146,253,'Hloubka',fmt(S/b,2)+' m',gold);pair(449,253,'Štíhlost',fmt(b*b/S,2));
   report('Příklad obdélníku. Při stejné ploše a větším rozpětí je hloubka menší a štíhlost větší. Pro tento půdorys vychází b² / S = '+fmt(b*b/S,2)+'.');
  });
 }else if(kind==='uaGust'){
  slide([['Svislý proud • vzhůru +',-5,5,.5,-3,' m/s'],['Rychlost vzduchem před poryvem',70,160,5,100,' km/h']],(w,v)=>{
   const a=Math.atan2(w,v/3.6)/rad,z=7+a;
   line(28,154,572,154,gray,2,dash);
   foil(139,154,350,7);
   line(139,154,468,154-329*Math.tan(a*rad),blue,3,dash);
   arrow(24,154+115*Math.tan(a*rad),134,154+5*Math.tan(a*rad),blue,4);
   center('Tětiva +7°',300,33,white);pair(144,257,'Změna náběhu',signed(a)+'°',gold);pair(443,257,'Nový náběh',fmt(z)+'°');
   report('Modrá znázorňuje nový relativní proud. '+(!w?'Bez poryvu zůstává původních 7°.':w>0?'Vzestupný poryv náběh zvětšil.':'Klesající poryv náběh zmenšil.')+' Model zachovává polohu a pohyb letadla vůči zemi v prvním okamžiku.');
  },[['Dolů',-3,100],['Beze změny',0,100],['Nahoru',3,100]]);
 }else if(kind==='uaPressure'){
  slide([['Podtlak nahoře vůči okolí',0,400,10,250,' Pa'],['Přetlak dole vůči okolí',0,300,10,100,' Pa']],(u,b)=>{
   foil(100,160,400);
   for(let j=0;j<7;j++){
    const x=128+j*57;
    if(u)arrow(x,113,x,113-u*.16,blue,3);
    if(b)arrow(x,190+b*.17,x,190,gold,3);
   }
   center('Sání nahoře  '+u+' Pa',300,31,blue);center('Přetlak dole  '+b+' Pa',300,267,gold);
   center('Na ploše 1 m² celkem '+(u+b)+' N',300,302,mint,23);
   report('Šipky představují svislé příspěvky vzhledem k okolnímu tlaku. V tomto zjednodušeném průměru dává horní strana '+(b+u?fmt(100*u/(b+u))+' % výsledku.':'nulu.')+' Skutečný tlak je podél profilu proměnný.');
  });
 }else if(kind==='uaLift'){
  slide([['Hmotnost',300,600,5,450,' kg'],['Rychlost TAS',60,160,1,100,' km/h'],['Hustota',.9,1.25,.005,1.225,' kg/m³'],['Plocha',9,16,.5,12,' m²']],(m,v,r,S)=>{
   const q=.5*r*(v/3.6)**2,cl=m*9.81/(q*S),lim=1.5;
   row(44,'Dynamický tlak',fmt(q,0)+' Pa',blue);row(93,'Plošné zatížení',fmt(m/S,2)+' kg/m²',white);
   row(142,'Potřebný součinitel vztlaku',fmt(cl,2),cl>lim?red:mint);
   rect(30,182,540,23,slate);rect(30,182,540*Math.min(1,cl/2),23,cl>lim?red:mint);line(435,164,435,222,gold,4);
   center('Modelové maximum 1,5',427,248,gold,18);center(cl>lim?'Potřebný vztlak už chybí':'V rámci modelové křivky',300,293,cl>lim?red:mint);
   report('Pro 1 g potřebuješ '+fmt(m*9.81,0)+' N. Cíl je '+fmt(cl,2)+'. Stupnice končí na 2. Maximum 1,5 je jen modelové. Udržení výšky vyžaduje také dostatek výkonu.');
  },[['Horizont',450,100,1.225,12],['Zpomalení',450,80,1.225,12],['Řidší vzduch',450,80,1,12]]);
 }else if(kind==='uaBoundary'){
  pick(['Laminární','Turbulentní','Odtržení'],j=>{
   center('Rychlost v mezní vrstvě',300,33,white);
   line(36,250,560,250,light,5);line(163,65,163,250,gray,2,dash);
   const v=t=>j===2?230*t*t-72*Math.sin(Math.PI*t):230*t**(j===0?.68:.16);
   let last=[163,250];
   for(let i=1;i<=9;i++){
    const t=i/9,x=163+v(t),y=250-t*172;
    arrow(163,y,x,y,x<163?red:blue,2.6);line(...last,x,y,gold,3);last=[x,y];
   }
   center(['Pozvolný nárůst','Plnější profil rychlosti','Zpětný proud u stěny'][j],300,296,j===2?red:mint);
   report(['Dole u povrchu stojí vzduch vůči desce. Dále od stěny rychlost narůstá.','Promíchávání dodává k povrchu hybnost. Přechod do turbulence neznamená automaticky odtržení.','Červené šipky dole míří zpět. Tak může vypadat profil rychlosti uvnitř již odtržené oblasti.'][j]+' Zlatá čára spojuje konce vektorů. Jde o schéma.');
  });
 }else if(kind==='uaPolar'){
  slide([['Součinitel vztlaku',0,1.5,.05,.8,'']],cl=>{
   const cd=t=>.032+.05*t*t,x=t=>49+2100*cd(t),y=t=>262-t*138;
   axis(49,262,388,27);label('CL',17,31,light);label('CD',302,292,light);
   let p=[x(0),y(0)];
   for(let i=1;i<=150;i++){const t=i/100;line(...p,x(t),y(t),blue,3);p=[x(t),y(t)]}
   line(49,262,x(.8)*1.5-24.5,262-1.2*138,mint,2,dash);dot(x(.8),y(.8),mint,6);
   line(49,262,x(cl),y(cl),gold,3);dot(x(cl),y(cl),gold,7);
   pair(482,78,'Součinitel CD',fmt(cd(cl),4),blue);pair(482,175,'Poměr L / D',fmt(cl/cd(cl),2),gold);
   center('Nejlepší poměr 12,5',478,296,mint,18);
   report('Zlatý bod na modelové poláře CD = 0,032 + 0,05 × CL². Se zelenou tečnou splyne při CL = 0,8. Nejmenší CD na této křivce je při CL = 0, tam ale chybí vztlak.');
  },[['Minimum CD',0],['Nejlepší poměr',.8],['Vysoký vztlak',1.4]]);
 }else if(kind==='uaConfig'){
  pick(['Klapka vysunutá','Ihned po zasunutí','Nová rovnováha'],j=>{
   const L=j===1?.7:1;
   plane(290,159,1.25,j===2?-.12:0);arrow(290,135,290,135-84*L,mint,5);arrow(290,184,290,268,red,5);
   label('Vztlak '+fmt(100*L)+' %',315,140-84*L,mint);label('Tíha 100 %',309,265,red);
   if(j===1)arrow(146,148,146,209,gold,4);
   center(['Původní vztlak','Vztlak dočasně klesl','Jiné podmínky letu'][j],300,305,white);
   report(['V ustáleném horizontu se vztlak rovná tíze. Zkus klapku náhle zasunout.','Zvolili jsme ilustrační pokles součinitele vztlaku o 30 % při stejném náběhu a rychlosti. Výsledná síla míří dolů.','Obnovit stejný vztlak vyžaduje odpovídající rychlost či náběh, dost výkonu a rezervu do pádu. Nejde o postup opakování přiblížení.'][j]);
  });
 }else if(kind==='uaStall'){
  slide([['Úhel náběhu',-2,22,1,10,'°']],a=>{
   const cl=t=>t<=12?.1*(t+2):t<=15?1.55-(t-15)**2/60:1.55-.8*(1-Math.exp(-(t-15)/3));
   const x=t=>42+20*(t+2),y=t=>258-125*cl(t);
   axis(42,258,556,40);label('CL',13,30,light);label('α',565,265,light);
   line(x(15),42,x(15),260,gold,2,dash);
   for(let j=0;j<240;j++){const v=j/10-2;line(x(v),y(v),x(v+.1),y(v+.1),v<15?mint:red,4)}
   dot(x(a),y(a),white,7);center('Modelové maximum při 15°',382,31,gold,18);
   center('α = '+a+'°',125,298,blue);center('CL = '+fmt(cl(a),2),394,298,white);
   report((a>15?'Další zvýšení náběhu už zmenšuje součinitel vztlaku.':a===15?'Právě na modelovém maximu.':'V této části se při zvýšení náběhu součinitel vztlaku zvětšuje.')+' Maximum 15° je zvolené pro tuto ilustraci. U tvého profilu se může lišit.');
  },[['Malý náběh',4],['Blízko maxima',13],['Kritický',15],['Za vrcholem',19]]);
 }else if(kind==='uaRoll'){
  slide([['Knipl • vpravo +',-100,100,5,80,' %'],['Poměr dolní výchylky',40,100,5,50,' %']],(u,f)=>{
   const a=u/5,left=a>0?-a*f/100:-a,right=a<0?a*f/100:a;
   center('Pohled dopředu ve směru letu',300,28,white,19);
   const desc=t=>!t?'V ose':(t>0?'↑ ':'↓ ')+fmt(Math.abs(t))+'°';
   for(const [x,t,k]of [[145,left,'Levé'],[455,right,'Pravé']]){
    center(k+' křidélko',x,65,light,19);center(desc(t),x,99,t>0?gold:blue,24);
    line(x-121,166,x+121,166,slate,13);rect(x-61,154-t*2.15,122,22,t>0?gold:blue);
    if(t)arrow(x+89,166,x+89,166-t*2.15,t>0?gold:blue,4);
   }
   line(300,213,300,280,slate,9);dot(300,166,white,20);
   line(300,280,300+u*.58,218,white,7);dot(300+u*.58,218,mint,10);
   center('Levý vztlak',104,246,light,17);center('Pravý vztlak',496,246,light,17);
   center(!u?'Stejný':u>0?'Roste':'Klesá',104,278,mint,20);center(!u?'Stejný':u>0?'Klesá':'Roste',496,278,mint,20);
   report(!u?'V neutrálu jsou obě křidélka v modelu v ose. Zkus nejprve posunout knipl doprava.':'Počáteční klonění '+(u>0?'doprava. Pravá polovina klesá.':'doleva. Levá polovina klesá.')+' Polohy jsou zvýrazněné. Při 100 % jsou obě výchylky stejně velké, při 50 % jde křidélko dolů jen o polovinu.');
  },[['Vlevo',-100,50],['Neutrál',0,50],['Vpravo',100,50],['Souměrně',100,100]]);
 }else if(kind==='uaPitch'){
  pick(['Potlačit','Neutrál','Přitáhnout'],j=>{
   const d=j-1;center('Boční pohled • příď vpravo',300,31,light);
   line(26,144,238,144,gray,2,dash);line(132,144,242,144,blue,14);line(132,144,42,144-40*d,gold,12);dot(132,144,white,7);
   plane(441,145,2,-d*.22);
   if(d){arrow(186,144,186,144+78*d,mint,4);arrow(554,144,554,144-d*76,white,4)}
   center(['Výškovka dolů','V ose','Výškovka nahoru'][j],137,268,gold);center(['Příď dolů','Bez změny','Příď nahoru'][j],445,268,white);
   report(['Odtoková hrana klesá. Změna síly na ocase míří nahoru. Příď se klopí dolů.','Modrá část je stabilizátor. Zlatá je pohyblivá výškovka, kterou sleduješ z boku.','Odtoková hrana stoupá. Změna síly na ocase míří dolů, což zvedá příď.'][j]+' Zelená ukazuje změnu síly proti původnímu stavu.');
  },2);
 }else if(kind==='uaYaw'){
  pick(['Levý pedál','Neutrál','Pravý pedál'],j=>{
   const d=j-1;
   center('Pohled shora',139,38,light);
   line(300,29,300,284,slate,2,dash);line(300,50,300,227,white,15);line(176,117,424,117,white,14);line(248,215,352,215,white,10);
   dot(300,120,blue,9);line(300,227,300+26*d,273,gold,8);
   if(d){arrow(300,50,300+78*d,50,blue,4);arrow(300,216,300-91*d,216,mint,4)}
   center(['Příď vlevo','Rovně','Příď vpravo'][j],475,57,blue,20);
   center(['Ocas vpravo','Bez změny','Ocas vlevo'][j],112,221,mint,19);
   center(['Směrovka vlevo','V ose','Směrovka vpravo'][j],441,302,gold,20);
   report(!d?'Směrové kormidlo v ose. V modelu zanedbáváme vliv vrtule a bočního proudění.':'Zlatá odtoková hrana jde '+(d>0?'doprava. Aerodynamická síla tlačí ocas doleva.':'doleva. Aerodynamická síla tlačí ocas doprava.')+' Příď se stáčí opačně než ocas. To ještě nezaručuje koordinovanou zatáčku.');
  },2);
 }else if(kind==='uaCG'){
  slide([['Hmotnost zavazadla',0,30,1,10,' kg'],['Rameno od vztažné roviny',.1,2.1,.05,1.8,' m']],(m,a)=>{
   const x=(184+m*a)/(380+m),scale=z=>48+232*z;
   row(42,'Moment zavazadla',fmt(m*a,2)+' kg·m',gold);
   line(48,127,558,127,light,3);line(48,70,48,150,gray,3);
   for(const i of [0,.5,1,1.5,2])center(fmt(i),scale(i),165,light,17);
   dot(scale(.4),127,blue,8);dot(scale(.8),127,blue,8);rect(scale(a)-10,89,20,20,gold);line(scale(a),105,scale(a),127,gold,2);
   poly([[scale(x),129],[scale(x)-10,144],[scale(x)+10,144]],mint);
   row(225,'Společné rameno',fmt(x,3)+' m');row(281,'Změna polohy',signed((x-184/380)*100,2)+' cm',white);
   report('Počítáš ('+fmt(184+m*a,2)+' kg·m) / '+fmt(380+m)+' kg. Modře je stroj a pilot, zlatě zavazadlo, zeleně společné těžiště. Kladná změna znamená posun dozadu. Provozní meze zde nejsou zadány.');
  },[['Bez nákladu',0,1.8],['Vpředu',10,.15],['Vzadu',10,1.8]]);
 }else if(kind==='uaMass'){
  slide([['Posádka',70,160,1,150,' kg'],['Palivo',0,65,1,30,' l'],['Zavazadla',0,20,1,0,' kg']],(crew,f,b)=>{
   const sum=300+crew+f*.74+b,ok=sum<=450&&crew<=150;
   row(41,'Celkem',fmt(sum,2)+' kg',ok?mint:red);
   let x=30;for(const [v,c] of [[300,slate],[crew,blue],[f*.74,gold],[b,white]]){rect(x,91,v,36,c);x+=v}
   line(480,70,480,145,red,4);center('450 kg',480,168,red,19);
   row(222,'Hmotnost paliva',fmt(f*.74,2)+' kg',gold);row(273,sum>450?'Překročení':'Zbývá do MTOM',fmt(Math.abs(450-sum),2)+' kg',sum>450?red:mint);
   report((crew>150?'Je překročen i samostatný limit posádky 150 kg. ':ok?'Oba zadané hmotnostní limity jsou splněné. Ověřit ještě musíš centráž, další limity a palivo na let. ':'Hmotnost přesahuje 450 kg. ')+'Školní příklad počítá s prázdnou hmotností 300 kg a hustotou 0,74 kg/l.');
  },[['Zadání 76',150,30,0],['Bez paliva',150,0,0],['Dva limity',128,30,0]]);
 }else if(kind==='uaStable'){
  pick(['Útlum','Stejné kmity','Růst'],j=>{
   const q=[-.48,0,.19][j],a=[98,78,27][j];
   line(28,154,574,154,light,2,dash);arrow(28,276,563,276,gray);label('Čas',555,302,light,'right',17);
   curve(32,568,x=>154-a*Math.exp(q*(x-32)/72)*Math.cos((x-32)/24),[mint,gold,red][j],4);
   center(['Dynamicky stabilní','Netlumené','Dynamicky nestabilní'][j],300,31,white,21);
   report(['Další výchylky se zmenšují a letoun se blíží rovnováze.','Počáteční pohyb k rovnováze ještě nezajistí útlum. Vrcholy jsou stejně vysoké.','Po prvním návratu následuje stále větší překmit. To je dynamická nestabilita.'][j]+' Křivky jsou pro čitelnost samostatně zvětšené.');
  });
 }else if(kind==='uaBall'){
  slide([['Zatáčka • vlevo −, vpravo +',-1,1,2,-1,''],['Kulička • vlevo −, uprostřed 0, vpravo +',-1,1,1,1,'']],(dir,t)=>{
   const name=dir<0?'Levá':'Pravá',mode=t===0?'Koordinovaná':t===dir?'Skluzová':'Výkluzová';
   center(name+' zatáčka • 30°',300,33,white);
   g.save();g.translate(300,100);g.rotate(dir*Math.PI/6);line(-94,0,94,0,blue,9);dot(0,0,white,12);g.restore();
   const y=x=>221-(x-300)**2*.0011;
   curve(154,446,y,slate,39);for(const x of [278,322])line(x,198,x,243,white,3);
   const x=300+t*88;dot(x,y(x),t?gold:mint,15);
   center(mode+' zatáčka',300,288,t?gold:mint,24);
   report(name+' zatáčka. '+(!t?'Kulička uprostřed ukazuje koordinaci. Neříká nic o rezervě do pádu.':t===dir?'Kulička uvnitř. Náklon je příliš velký vůči stáčení.':'Kulička vně. Stáčení je při daném náklonu příliš velké. Pozor na kombinaci s přetažením.'));
  },[['Úloha 59',-1,1],['Koordinovaná',-1,0],['Pravá zatáčka',1,1]]);
 }else if(kind==='uaRadius'){
  slide([['Skutečná rychlost',70,160,5,100,' km/h'],['Náklon',15,60,1,30,'°']],(v,a)=>{
   const b=v/3.6,R=b*b/(9.81*Math.tan(a*rad)),t=Math.PI*R/2/b,k=200/Math.max(R,150);
   for(const [radius,col]of [[150,gray],[R,blue]]){
    g.beginPath();g.arc(45,253,radius*k,-Math.PI/2,0);g.lineWidth=4;g.strokeStyle=col;g.stroke();
   }
   line(45,253,45+R*k,253,blue,2);dot(45,253,white);
   pair(428,70,'Poloměr',fmt(R,0)+' m',blue);pair(428,178,'Čas na 90°',fmt(t)+' s');
   center('Šedý oblouk má poloměr 150 m',300,298,light,19);
   report('Za bezvětří při '+fmt(v/1.852)+' kt TAS vyjde poloměr '+fmt(R)+' m. Porovnej modrou se šedou. Měřítko se přizpůsobuje. Výpočet neověřuje rezervu do pádu ani dostupný výkon.');
  });
 }else if(kind==='uaSpin'){
  pick(['Vývrtka','Spirála'],j=>{
   center(j?'Strmá sestupná spirála':'Vývrtka s autorotací',300,35,white);
   let prev;
   for(let i=0;i<=215;i++){
    const a=6*i,R=j?116-.29*i:26,x=158+R*cos(a),y=72+i*.86+R*.17*sin(a);
    if(prev)line(...prev,x,y,j?gold:red,3);prev=[x,y];
   }
   dot(...prev,white,6);pair(439,101,'Stav křídla',j?'Obtékáno':'Přetažené',j?mint:red);pair(439,201,'Rychlost obvykle',j?'Roste':'Spíše stálá',gold);
   report(j?'Křídlo stále vytváří vztlak, rychlost obvykle narůstá. Přitažení při velkém náklonu může výrazně zvýšit zatížení. Dráha je ilustrační.':'Přetažení a rotace se podporují. Ustálená vývrtka mívá nižší rychlost. Samotný rychloměr nestačí k určení režimu. Postup patří do příručky konkrétního typu.');
  });
 }else if(kind==='uaEnvelope'){
  slide([['Rychlost v modelu',40,200,5,100,' km/h'],['Požadovaný kladný násobek',.5,5,.25,2,' g']],(v,n)=>{
   const x=v=>42+v*1.94,y=n=>266-n*44;
   const lift=(v/65)**2,reason=v>185?'Rychlost':n>4?'Pevnost':n>lift?'Vztlak':'Uvnitř';
   axis(42,266,455,26);line(42,y(4),x(185),y(4),gold,3);line(x(185),y(4),x(185),266,red,3);
   curve(42,x(130),i=>y(((i-42)/1.94/65)**2),blue,4);
   for(const k of [1,2,3,4,5])label(String(k),27,y(k)+6,light,'right',15);
   for(const k of [65,130,185])center(String(k),x(k),289,light,16);
   center('km/h',267,312,light,15);center('g',53,23,light,16);
   dot(x(v),y(n),reason==='Uvnitř'?mint:red,8);
   pair(515,110,'Výsledek',reason,reason==='Uvnitř'?mint:red);
   report('Model ukazuje jen horní polovinu obálky. Zvolené 1g minimum 65 km/h, limit +4 g a mez 185 km/h jsou smyšlené. Modrá omezuje vztlak, žlutá zatížení a červená rychlost. Bod uvnitř sám nepotvrzuje bezpečnost.');
  },[['Pádová mez',80,2],['Zlom',130,4],['Přetížení',160,4.5],['Vysoká rychlost',195,2]]);
 }else if(kind==='uaRun'){
  slide([['Vzdušná rychlost TAS',65,110,1,80,' km/h'],['Vítr do zad +, protivítr −',-25,25,1,10,' km/h']],(v,w)=>{
   const bar=(y,k,n,c)=>{row(y,k,fmt(n)+' km/h',c);rect(27,y+17,n*3.93,16,c)};
   bar(43,'Rychlost vzduchem',v,blue);bar(132,'Rychlost po zemi',v+w,gold);
   row(243,'Poměr pozemních energií',fmt(100*((v+w)/v)**2,0)+' %',white);
   center('Bezvětří = 100 %',300,292,light,19);
   report('Při stejné TAS '+fmt(v/1.852)+' kt se rychlost vůči dráze změní na '+fmt((v+w)/1.852)+' kt. Poměr energií platí při stejné hmotnosti. Nejde o výpočet délky rozjezdu.');
  },[['Protivítr',80,-10],['Bezvětří',80,0],['Do zad',80,10]]);
 }else if(kind==='uaGround'){
  slide([['Výška křídla',.2,10,.1,.9,' m'],['Rozpětí',7,12,.5,9,' m']],(h,b)=>{
   const y=243-18*h;
   line(33,243,568,243,mint,4);
   line(48,243-9*b,553,243-9*b,gray,2,dash);
   line(300-9*b,y,300+9*b,y,white,6);dot(300,y,white,7);line(300,y,300,y-24,white,4);
   line(109,y,109,243,blue,3);line(100,y,118,y,blue,3);
   center('Poměr h / b = '+fmt(h/b,2),300,29,white);
   pair(146,271,'Výška',fmt(h)+' m',blue);pair(449,271,'Polovina rozpětí',fmt(b/2,2)+' m',gold);
   report('Křídlo je ve výšce '+fmt(h/.3048)+' ft, '+(h>b/2?'nad':h<b/2?'pod':'přesně na')+' úrovní poloviny rozpětí. Šedá linka je orientační. Přízemní efekt se mění spojitě. Model nepočítá velikost síly.');
  },[['Desetina',.9,9],['Polovina',4.5,9],['Celé rozpětí',9,9]]);
 }else if(kind==='uaPower'){
  slide([['Využitelný výkon tahu',10,55,1,33,' kW'],['Potřebný v horizontu',15,45,1,25,' kW'],['Hmotnost',300,600,10,450,' kg']],(a,b,m)=>{
   const v=(a-b)*1000/(9.81*m),c=v>=0?mint:red;
   row(41,'K dispozici',a+' kW',blue);rect(26,60,9.7*a,19,blue);
   row(122,'Pro horizont',b+' kW',gold);rect(26,141,9.7*b,19,gold);
   row(220,'Rozdíl',signed(a-b)+' kW',c);
   center(signed(v,2)+' m/s   ·   '+signed(v*60/.3048,0)+' ft/min',300,284,c,24);
   report('Při zachování rychlosti a přibližně stejném odporu se '+(v>0?'přebytek může změnit ve stoupání.':v<0?'chybějící výkon musí pokrýt klesáním.':'využitelný výkon vyrovná potřebnému.')+' Zadáváš výkon tahu po započtení účinnosti vrtule. Pro velké sklony jde jen o hrubý odhad.');
  });
 }else if(kind==='uaGlide'){
  slide([['Výška nad cílem',200,1500,50,1000,' m'],['Klouzavost',6,18,1,10,' : 1'],['Vodorovná rychlost vzduchem',70,130,5,90,' km/h'],['Vítr do zad +',-40,40,1,-20,' km/h']],(h,k,v,w)=>{
   const still=h*k/1000,d=still*(1+w/v),t=60*still/v,s=457/Math.max(still,d);
   line(37,203,566,203,slate,4);line(64,72,64,203,gray,2,dash);
   line(64,72,64+s*still,203,light,3,dash);arrow(64,72,64+s*d,203,mint,4);plane(64,72,.6,.23);
   center('Bezvětří '+fmt(still)+' km',300,33,light);
   pair(141,250,'Vzdálenost',fmt(d,2)+' km');pair(445,250,'Čas',fmt(t,2)+' min',gold);
   report('Zeleně '+fmt(d/1.852,2)+' NM vůči zemi. Šedá dráha platí v bezvětří. Model předpokládá přímý let ve vzduchu bez svislého pohybu, stejnou klouzavost a rychlost. Neodečítá rezervu na manévry. Měřítka os se liší.');
  },[['Bezvětří',1000,10,90,0],['Proti větru',1000,10,90,-20],['S větrem',1000,10,90,20]]);
 }else if(kind==='uaQuiz'){
  const rounds=[
   ['Na stojánce','Taška putuje dál za těžiště. Co roste?',['Celková hmotnost','Moment tašky','Množství paliva'],1,'Hmotnost se nezměnila. Delší rameno zvětší moment a posune společné těžiště dozadu.'],
   ['Na dráze','Při stejné TAS vítr do zad zvýší…',['Rychlost vůči zemi','Úhel náběhu','Hustotu'],0,'Vítr do zad zvětší rychlost vůči dráze potřebnou k dosažení stejné rychlosti vzduchem.'],
   ['Levá zatáčka','Kulička je vpravo. Co vidíš?',['Skluz','Koordinaci','Výkluz'],2,'Vpravo je vně levé zatáčky. Nepřitahuj v přebytku vnitřní nohy, nestabilní přiblížení včas opakuj.'],
   ['Nad dráhou','Co v přízemním efektu obvykle klesá?',['Indukovaný odpor','Hmotnost','Rozpětí'],0,'Při stejném vztlaku klesá indukovaný odpor. Přebytečná rychlost navíc prodlouží nesení.']
  ];
  let j=0,answer=-1;
  const tabs=add(controls,'div','tb-presets'),ans=add(controls,'div','tb-presets');
  const stages=rounds.map((r,i)=>button(tabs,(i+1)+' · '+r[0],()=>{j=i;answer=-1;paint()}));
  const buttons=[0,1,2].map(i=>button(ans,'',()=>{answer=i;paint()}));
  function paint(){
   reset();const [t,q,choices,ok,why]=rounds[j];
   stages.forEach((b,k)=>b.setAttribute('aria-pressed',String(j===k)));
   buttons.forEach((b,k)=>{b.textContent=choices[k];b.setAttribute('aria-pressed',String(answer===k))});
   center(t,300,53,light,23);line(58,149,542,149,slate,4);
   rounds.forEach((r,k)=>dot(58+k*161,149,k===j?gold:gray,7));plane(58+j*161,132,.83);
   center(q,300,218,white,Math.min(23,Math.floor(840/q.length)));
   center(answer<0?'Vyber odpověď':answer===ok?'Správně':'Zkus to znovu',300,284,answer<0?blue:answer===ok?mint:red,23);
   report(q+' '+(answer<0?'Nejdřív si odhadni, co se stane. Pak vyber jednu ze tří možností.':answer===ok?why:'Tato možnost nesedí. '+['Odděl hmotnost od součinu s ramenem.','Uvažuj pohyb vzduchu vůči dráze.','Nejdřív urči vnitřní a vnější stranu zatáčky.','Uvažuj vírovou stopu v blízkosti země.'][j]));
  }
  paint();
 }
}
function demo(el,kind,data){
  if(Object.prototype.hasOwnProperty.call(aeroNames,kind))return aeroDemo(el,kind);
  if(Object.prototype.hasOwnProperty.call(navNames,kind))return navigationDemo(el,kind);
  if(Object.prototype.hasOwnProperty.call(wxNames,kind))return weatherDemo(el,kind);
  if(Object.prototype.hasOwnProperty.call(radioNames,kind))return radioDemo(el,kind);
  if(Object.prototype.hasOwnProperty.call(humanNames,kind))return humanDemo(el,kind);
  if(Object.prototype.hasOwnProperty.call(lawNames,kind))return lawDemo(el,kind,data);
  if(Object.prototype.hasOwnProperty.call(agkNames,kind))return aircraftDemo(el,kind,data);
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
// Only for ULL_STRUCTURE. These are schematic examples, never aircraft limits.
function structureDemo(el,kind){
 const names={
  usParts:'Který celek právě sleduješ?',usBend:'Kam působí stejná síla?',usBox:'Co uzavírá torzní skříň?',usFrame:'Proč má příhradovina diagonály?',
  usLayup:'Kudy vedou vlákna?',usSandwich:'Co získáš oddálením vrstev?',usFlap:'Čtyři pohyby odtokové hrany',usTail:'Stejná síla před a za těžištěm',
  usLever:'Kratší dráha, nebo menší síla?',usGear:'Kolik tíhy nesou jednotlivá kola?',usImpact:'S jakou energií letoun dosedá?',
  usCam:'Od vačky k ventilu',usProp:'Co leží před vrtulovým kotoučem?',usFuel:'Proč se může zastavit přívod paliva?',
  usPorts:'Jak spolu souvisejí tři přístroje?',usLoad:'Pomalá změna, nebo krátký ráz?',usTurn:'Vztlak při zachování výšky',
  usEnvelope:'Jak číst svislý řez obálkou?',usMass:'B17 · Kam se vejde palivo?',usCG:'Posuň náklad a změň množství paliva',
  usDocs:'Která podmínka chybí?',usWalk:'Čtyři zastávky u letadla'
 };
 if(!Object.prototype.hasOwnProperty.call(names,kind))return;
 const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,names[kind]);
 const rad=Math.PI/180,dash=[6,6];
 const pick=(ls,draw,start=0)=>options(ls,j=>{reset();draw(j)},start);
 const slide=(defs,draw,presets=[])=>{
   const paint=()=>{reset();draw(...ls.map(e=>e.value))};
   const row=presets.length?add(controls,'div','tb-presets'):null;
   const ls=defs.map(v=>control(controls,...v,paint));
   for(const [s,...values] of presets)button(row,s,()=>{ls.forEach((v,j)=>v.value=values[j]);paint()});
   paint();
 };
 const stat=(x,y,title,v,c=mint)=>{center(title,x,y,light,18);center(v,x,y+34,c,24)};
 const row=(y,t,v,c=mint)=>{label(t,24,y,light,'left',20);label(v,576,y,c,'right',23)};
 const circle=(x,y,r,c,w=3)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=w;g.stroke()};
 const curve=(a,b,f,c,w=3)=>{g.beginPath();for(let x=a;x<=b;x++)g.lineTo(x,f(x));g.lineWidth=w;g.strokeStyle=c;g.stroke()};
 const tick=(x,y,v,c=light)=>{line(x,y-5,x,y+5,c,2);center(v,x,y+27,c,17)};
 const mark=(x,y)=>{dot(x,y,white,12);dot(x,y,dark,8);line(x-9,y,x+9,y,white);line(x,y-9,x,y+9,white)};
 if(kind==='usParts'){
  pick(['Drak','Pohon','Palivo','Výstroj'],i=>{
   const col=j=>i===j?gold:slate;
   center('Pohled shora  ·  příď nahoru',300,29,light,18);
   poly([[263,105],[96,127],[96,166],[273,160],[327,160],[504,166],[504,127],[337,105]],col(0));
   poly([[289,244],[226,262],[226,284],[374,284],[374,262],[311,244]],col(0));
   poly([[270,82],[330,82],[336,159],[309,290],[291,290],[264,159]],col(0));
   rect(274,63,52,37,col(1));line(224,56,376,56,col(1),7);
   for(const x of [198,347]){rect(x,128,55,23,col(2));line(x+28,132,300,91,col(2),3)}
   rect(279,107,42,18,col(3));dot(290,116,dark,5);dot(307,116,dark,5);
   center(['Křídlo','Motor','Nádrž','Přístroje'][i],120,225,gold);
   const [x,y]=[[139,169],[278,75],[215,151],[278,117]][i];arrow(130,201,x,y,white,2);
   report(['Křídlo, trup a ocas na půdorysu tvoří viditelnou část draku. Patří sem i řízení a přistávací zařízení.','Motor s vrtulí mění energii paliva na mechanickou práci a vytvářejí tah.','Zlatě jsou vyznačeny dvě nádrže a přívod k motoru. Nádrž v křídle přitom patří k palivovému systému.','V kabině najdeš například navigační a komunikační přístroje. Porovnej toto členění s otázkou A2.'][i]);
  });
 }else if(kind==='usBend'){
  slide([['Síla',200,1200,100,800,' N'],['Rameno od kořene',.5,4,.25,2,' m']],(f,r)=>{
   const x=75+112*r;
   rect(45,83,30,125,slate);line(75,159,535,159,white,11);arrow(x,147,x,142-f*.088,mint,5);
   label('Kořen',24,60,light);label(fmt(f)+' N',x>430?x-15:x+16,83,mint,x>430?'right':'left');
   line(75,195,x,195,gold,3);tick(75,195,'0');tick(x,195,fmt(r,2)+' m',gold);
   row(280,'Ohybový moment u kořene',fmt(f*r)+' N·m');
   report('Zlatá délka je kolmé rameno. '+fmt(f)+' N × '+fmt(r,2)+' m = '+fmt(f*r)+' N·m. Svislá reakce u kořene má při stejném zatížení stejnou velikost, i když se mění moment.');
  },[['Blíž k trupu',800,2],['Na konci',800,4]]);
 }else if(kind==='usBox'){
  pick(['Nosník','Uzavřená skříň','Přerušená stěna'],i=>{
   center('Řez ve směru rozpětí',300,36,light);
   g.beginPath();g.moveTo(51,168);g.bezierCurveTo(56,44,299,65,557,169);g.bezierCurveTo(262,174,69,235,51,168);g.strokeStyle=gray;g.lineWidth=3;g.stroke();
   for(const x of [157,354]){const y=x===157?90:108,h=x===157?103:72;line(x,y,x,y+h,blue,7);for(const t of [y,y+h])line(x-19,t,x+19,t,gold,10)}
   if(i){
    const c=i===1?mint:red;
    line(157,90,i===1?354:237,i===1?108:97,c,6);line(157,193,354,180,c,6);
    if(i===2){line(276,101,354,108,c,6);arrow(254,50,254,91,red,4)}
    if(i===1){arrow(184,115,318,125,mint);arrow(330,129,330,160,mint);arrow(315,162,183,170,mint);arrow(178,159,178,126,mint)}
   }
   center(['Pásnice a stojiny','Uzavřená cesta smyku','Mezera v horní stěně'][i],300,264,[gold,mint,red][i],24);
   report(['Zlaté pásnice jsou spojeny modrými stojinami. Obrys profilu je šedý.','Potah propojí obě stojiny. Šipky ukazují, jak se smykový tok může uzavřít kolem dutiny.','Po přerušení stěny se tok musí přerozdělit. Uzavřený průřez ztrácí svou výhodu v krutu. Kresba neurčuje zbytkovou pevnost.'][i]);
  },1);
 }else if(kind==='usFrame'){
  pick(['Čtyři klouby','S úhlopříčkou'],i=>{
   const s=i?0:71,h=Math.sqrt(160**2-s**2),y=242-h;
   for(const x of [114,417]){line(x,242,x,82,gray,2,dash);line(x,242,x+s,y,blue,8)}
   line(114,242,417,242,blue,8);line(114+s,y,417+s,y,blue,8);if(i)line(114,242,417,82,mint,7);
   for(const x of [114,417]){dot(x,242,white,10);dot(x+s,y,white,10)}
   arrow(244,49,390,49,gold,4);center(i?'Dva trojúhelníky':'Změna tvaru',300,294,i?mint:gold);
   report(i?'Při bočním zatížení by se musela změnit i délka úhlopříčky. Tím pruty brání složení rámu.':'Ideální kloubový čtyřúhelník se může sklopit bez prodloužení prutů. Šedá ukazuje původní polohu. Zkus přidat úhlopříčku.');
  });
 }else if(kind==='usLayup'){
  slide([['Směr vláken vůči síle',0,90,5,45,'°']],a=>{
   center('Tah ve vodorovném směru',300,39,white);
   rect(135,72,330,136,slate);g.save();g.beginPath();g.rect(135,72,330,136);g.clip();g.translate(300,140);g.rotate(-a*rad);
   for(let j=-210;j<211;j+=14)line(-201,j,201,j,blue,4);g.restore();
   arrow(128,140,37,140,gold,5);arrow(472,140,563,140,gold,5);
   center(a===0?'Podél vláken':a===90?'Napříč vlákny':'Šikmo k vláknům',300,266,mint,24);
   report((a===0?'Vlákna jsou ve směru tahu.':a===90?'V příčném směru výrazně záleží na matrici a vazbě mezi složkami.':'Zatížení působí šikmo. Ve vícevrstvém laminátu se úlohy jednotlivých směrů doplňují.')+' Model znázorňuje orientaci jedné vrstvy, nikoli pevnostní výpočet.');
  },[['Podél',0],['Šikmo',45],['Napříč',90]]);
 }else if(kind==='usSandwich'){
  slide([['Vzdálenost středů vrstev',10,50,5,20,' mm'],['Ohybový moment',10,80,5,40,' N·m']],(d,m)=>{
   const a=132-1.42*d,b=132+1.42*d;
   rect(113,a,373,b-a,slate);
   for(let x=119;x<453;x+=32){line(x,a,x+16,b,gray);line(x+16,b,x+32,a,gray)}
   line(111,a,490,a,gold,11);line(111,b,490,b,blue,11);
   arrow(45,a,101,a,gold);arrow(556,a,500,a,gold);arrow(101,b,45,b,blue);arrow(500,b,556,b,blue);
   center('Tlak',300,32,gold);center('Tah',300,239,blue);
   row(291,'Síla v každé vrstvě',fmt(m*1000/d,0)+' N');
   report('Model dvojice sil. F = M / d = '+fmt(m)+' N·m / '+fmt(d/1000,3)+' m. Se stejným momentem a dvojnásobným odstupem stačí poloviční síla. Jádro musí zvládnout smyk.');
  });
 }else if(kind==='usFlap'){
  pick(['Jednoduchá','Odklápěcí','Štěrbinová','Fowlerova'],i=>{
   const x=[355,355,374,418][i],y=[145,161,166,166][i];
   g.beginPath();g.moveTo(71,149);g.bezierCurveTo(81,87,211,95,355,128);g.lineTo(355,161);g.bezierCurveTo(214,157,86,191,71,149);g.fillStyle=slate;g.fill();
   line(355,128,495,153,gray,2,dash);line(355,161,495,153,gray,2,dash);line(495,81,495,251,gray,2,dash);
   if(i===1)poly([[355,128],[495,153],[355,161]],slate);
   g.save();g.translate(x,y);g.rotate(.48);
   if(i===1)line(0,0,138,0,gold,6);else{g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-6,-22,65,-10,140,4);g.bezierCurveTo(82,9,10,26,0,0);g.fillStyle=gold;g.fill()}
   g.restore();
   if(i>=2){line(322,201,356,178,mint,3);line(356,178,363,142,mint,3);arrow(363,142,408,146,mint,3)}
   if(i===3)arrow(355,82,418,82,blue);
   center('Původní hrana',465,52,light,18);
   center(['Otáčí se celý konec','Odchází jen spodní deska','Proud štěrbinou','Posun dozadu i dolů'][i],300,288,gold);
   report(['Jednoduchá klapka mění prohnutí profilu otočením jeho zadní části.','Všimni si horního obrysu. Zadní konec zůstává, dolní deska se vychyluje.','Zelená šipka sleduje vzduch přes mezeru na horní stranu vychýlené klapky.','Modrá šipka vyjadřuje posun vzad. Konec se dostal za šedou čáru. Zde má Fowlerova klapka i štěrbinu.'][i]);
  },3);
 }else if(kind==='usTail'){
  pick(['Klasický ocas','Kachní plocha'],i=>{
   poly([[79,146],[249,131],[284,101],[327,101],[365,133],[446,143],[467,158],[431,174],[270,181],[79,162]],light);
   poly([[79,146],[58,90],[85,90],[133,144]],light);
   poly([[269,130],[289,108],[324,108],[352,130]],slate);
   const wing=i?234:284;
   poly([[wing,159],[wing+96,159],[wing+27,207],[wing-44,207]],slate);
   mark(290,156);center('Těžiště',290,250,light);
   const x=i?432:144;line(x-28,154,x+25,154,blue,9);arrow(x,142,x,49,mint,5);
   arrow(510,146,510,i?78:217,gold,5);
   center(i?'Příď nahoru':'Příď dolů',300,298,gold);center('Síla vzhůru',i?278:294,59,mint);
   report(i?'Stejná síla vzhůru působí před těžištěm a vytváří moment zvedající příď. Sleduj jen vyznačenou sílu.':'Příď je vpravo. Kladný přírůstek síly vzhůru na ocase vytváří moment sklápějící příď. Pro přitažení potřebuješ opačnou změnu.');
  });
 }else if(kind==='usLever'){
  slide([['Vstupní rameno',5,20,1,16,' cm'],['Výstupní rameno',5,20,1,8,' cm']],(a,b)=>{
   const x=298-11*a,z=298+11*b;
   line(x,134,z,134,white,9);poly([[298,135],[271,182],[325,182]],slate);dot(298,134,gold,10);
   arrow(x,54,x,119,blue,4);arrow(z,118,z,54,mint,4);
   center('50 N',x,35,blue);center(fmt(50*a/b)+' N',z,35,mint);center('Čep',298,208,gold);
   stat(138,246,'Vstupní dráha','10 mm',blue);stat(466,246,'Výstupní dráha',fmt(10*b/a)+' mm');
   report('Ideální páka bez tření. Vlevo působíš silou 50 N dolů. Vpravo páka tlačí na navazující člen vzhůru. Poměr sil je '+fmt(a/b,2)+' a poměr drah je obrácený.');
  });
 }else if(kind==='usGear'){
  slide([['Těžiště od hlavních kol',10,45,5,30,' cm'],['Uspořádání • 0 příď, 1 ostruha',0,1,1,0,'']],(d,i)=>{
   const a=i?140:450,b=i?450:140,t=a+(i?1:-1)*d*1.55;
   center(i?'Ostruhový podvozek':'Příďový podvozek',300,34,white);
   line(59,130,534,130,white,9);line(512,130,546,84,white,8);line(60,103,60,159,gray,4);line(34,215,566,215,gray,3);
   for(const [x,r,c] of [[a,24,mint],[b,14,blue]]){line(x,134,x,210-r,light,5);circle(x,215-r,r-2,c,4)}
   arrow(t,62,t,182,gold,4);mark(t,130);label('T',t+13,78,gold);
   stat(a,253,'Hlavní kola',fmt(100-d/2)+' %');stat(b,253,i?'Ostruha':'Příďové kolo',fmt(d/2)+' %',blue);
   report('Příď směřuje doleva. Těžiště je '+d+' cm '+(i?'za':'před')+' hlavními koly. Při vzdálenosti opěr 200 cm připadá na vedlejší kolo '+fmt(d/2)+' % tíhy. Model stojí na rovině.');
  },[['Příďové',30,0],['Ostruhové',30,1]]);
 }else if(kind==='usImpact'){
  slide([['Hmotnost',300,600,10,450,' kg'],['Svislá rychlost',.5,3,.1,1,' m/s']],(m,v)=>{
   const e=.5*m*v*v;
   row(43,'Při 1 m/s',fmt(m/2)+' J',blue);rect(26,68,540*m/5400,23,blue);
   row(147,'Při '+fmt(v)+' m/s',fmt(e,1)+' J',gold);rect(26,168,e/5,23,gold);
   center(fmt(v*v,2)+'× energie proti 1 m/s',300,267,white,24);
   report('Počítá se jen svislá kinetická energie. Při '+fmt(m)+' kg a '+fmt(v)+' m/s vyjde '+fmt(e)+' J. Graf neurčuje sílu v konkrétní podvozkové noze ani kritérium tvrdého přistání.');
  },[['1 m/s',450,1],['2 m/s',450,2]]);

 }else if(kind==='usCam'){
  slide([['Otočení vačky',0,360,5,180,'°']],deg=>{
   const a=deg*rad,h=17*(1-Math.cos(a)),u=88-h,v=88+h;
   dot(160+17*Math.sin(a),236+17*Math.cos(a),blue,29);dot(160,236,dark,8);
   line(160,u,160,222-h,blue,8);line(132,222-h,188,222-h,light,7);
   line(160,u,376,v,white,10);dot(268,88,gold,10);
   line(376,v,376,217+h,mint,8);line(345,217+h,407,217+h,mint,10);
   line(316,211,344,211,gray,9);line(408,211,441,211,gray,9);
   for(let j=0;j<7;j++){
    const step=(192-v-11)/7;line(355,v+11+j*step,397,v+11+(j+1)*step,gray,3);
   }
   label('Vačka',23,259,blue);label('Tyčka',32,145,blue);center('Vahadlo',270,38,white);label('Ventil',452,181,mint);
   if(h>4)arrow(427,224,427,224+h,mint,3);
   center(h<0.01?'Ventil zavřený':'Ventil otevřený',310,300,gold);
   report('Schematický rozvod OHV s výstředníkem. '+(h<0.01?'Pružina drží ventil v sedle.':'Tyčka zvedla levý konec vahadla. Pravý konec zatlačil ventil dolů.')+' Tvar vačky a časování jsou zjednodušené.');
  },[['Zavřeno',0],['Otevírání',90],['Max. zdvih',180],['Zavírání',270]]);
 }else if(kind==='usProp'){
  pick(['Tažná','Tlačná'],i=>{
   const x=i?385:195;
   center('Příď vlevo',118,44,white,18);arrow(411,39,529,39,blue);center('Proud',470,25,blue,17);
   rect(232,117,118,84,slate);line(x,159,i?350:232,159,light,8);
   line(x,68,x,250,mint,7);dot(x,159,white,9);center('Motor',291,168,white);
   dot(318,97,gold,8);arrow(332,96,463,96,i?red:gold,4);
   if(i)circle(x,96,17,red,4);
   center(i?'Riziko zásahu vrtule':'Vrtule před motorem',300,292,i?red:mint,23);
   report(i?'Předmět uvolněný z motoru může zasáhnout vrtuli za ním. Uvolnitelné příslušenství vyžaduje zajištění podle zástavby.':'Šipka je možná dráha uvolněné části unášené proudem. I u tažné vrtule musí příslušenství spolehlivě držet.');
  },1);
 }else if(kind==='usFuel'){
  pick(['Volná cesta','Ucpané odvětrání','Zavřený kohout'],i=>{
   const col=i===0?mint:i===1?gold:red;
   rect(37,103,158,78,slate);rect(37,136,158,45,blue);line(115,103,115,63,light,7);line(115,63,164,63,light,7);
   center('Odvětrání',112,36,i===1?red:light);center('Palivo',116,168,dark);
   if(i===1){line(152,49,178,77,red,6);line(152,77,178,49,red,6)}else arrow(173,83,127,83,mint);
   line(114,184,114,221,blue,6);line(114,221,283,221,blue,6);line(315,221,476,221,col,6);
   dot(300,221,white,20);line(i===2?300:288,i===2?209:221,i===2?300:312,i===2?233:221,dark,6);
   center('Kohout',300,174,white);rect(476,174,95,88,slate);center('Motor',524,225,white);
   if(i===0)arrow(359,204,446,204,mint);
   center(['Průtok možný','Průtok může slábnout','Přívod uzavřen'][i],300,296,col,22);
   report(['Nad hladinu může vstupovat vzduch. Předpokládáme průchodnou cestu a dostatečný tlak pro dodávku paliva.','Při odběru paliva bez náhrady odcházejícího objemu vzduchem může klesat tlak v nádrži. Palivo přitom zůstává vidět.','Nádrž je odvětraná, ale uzavřený kohout přeruší přívod. Motor může krátce využít palivo za kohoutem.'][i]);
  });
 }else if(kind==='usPorts'){
  pick(['Stoupání','Beze změny','Klesání'],i=>{
   center('Ucpaná statika  ·  volný Pitot',300,40,gold);
   for(const [j,s] of ['Výškoměr','Variometr','Rychloměr'].entries()){
    const x=108+j*191;
    circle(x,144,66,slate,6);dot(x,144,white,6);
    for(let k=-2;k<=2;k++){const a=k*.77;line(x+53*Math.sin(a),144-53*Math.cos(a),x+62*Math.sin(a),144-62*Math.cos(a),gray,3)}
    const a=j===2?(i-1)*1.12:0;
    arrow(x,144,x+48*Math.sin(a),144-48*Math.cos(a),j===2?gold:blue,4);
    center(s,x,246,white,20);center(j===0?'Stojí':j===1?'K nule':['Podměřuje','Bez chyby','Přeměřuje'][i],x,282,j===2?gold:blue,19);
   }
   report('Relativní ukazatele, nikoli stupnice přístrojů. '+['Nad hladinou ucpání odečítá rychloměr příliš velký statický tlak. Proto ukáže méně.','Ve výšce ucpání se při nezměněném okolním tlaku chyba může skrýt.','Pod hladinou ucpání je uzavřený tlak menší než okolní. Rozdíl tlaků vychází příliš velký.'][i]);
  });
 }else if(kind==='usLoad'){
  pick(['Pomalu','Ráz','Vibrace'],i=>{
   arrow(55,259,567,259,gray);arrow(55,259,55,43,gray);label('Síla',35,30,light);label('Čas',555,292,light,'right');
   line(55,208,545,208,gray,1.5,dash);
   curve(57,546,x=>{const t=(x-57)/489;return 208-[96*(1-Math.cos(Math.PI*t))/2,154*Math.exp(-((t-.36)**2)/.0025),44*Math.sin(20*Math.PI*t)][i]},[blue,gold,mint][i],4);
   center(['Pozvolný nárůst','Krátká špička','Opakované změny'][i],316,36,white);
   report(['Přidávání zatížení po malých krocích. Pružná soustava se stíhá přizpůsobovat.','Ráz trvá jen krátce. Špička zatížení může být vysoká, i když průměr je nízký.','Střídavé zatížení přidává mnoho cyklů. Při posuzování únavy záleží na počtu i velikosti změn.'][i]+' Osy jsou schematické.');
  });
 }else if(kind==='usTurn'){
  slide([['Náklon',0,60,1,45,'°']],a=>{
   const u=a*rad,n=1/Math.cos(u),x=174+107*Math.tan(u);
   line(174,184,174,77,blue,3,dash);line(174,77,x,77,blue,3,dash);arrow(174,184,x,77,mint,4);arrow(174,184,174,291,red,4);
   g.save();g.translate(174,184);g.rotate(u);line(-84,0,84,0,white,8);dot(0,0,white,12);g.restore();
   label('Vztlak',x,52,mint,'center');label('Tíha',110,289,red);
   stat(470,104,'Násobek',fmt(n,2)+' g');stat(470,212,'Vztlak pro 450 kg',fmt(n*4.4145,2)+' kN',gold);
   report('Ustálená vodorovná koordinovaná zatáčka. Svislá složka zůstává stejně velká jako tíha. Vztlak je '+fmt(100*n,1)+' % tíhy. Kresba neudává povolený náklon konkrétního letounu.');
  },[['Přímo',0],['30°',30],['45°',45],['60°',60]]);
 }else if(kind==='usEnvelope'){
  slide([['Modelová rychlost',60,180,5,90,' km/h'],['Režim • 0 obrat, 1 poryv',0,1,1,0,'']],(v,k)=>{
   const X=t=>42+t*1.95,Y=n=>195-37*n,top=t=>k?1+t/85:Math.min(4,(t/60)**2),bottom=t=>k?1-t/85:Math.max(-2,-((t/82)**2));
   arrow(42,276,42,21,gray);arrow(42,Y(0),417,Y(0),gray);
   for(const n of [-2,1,4]){label(String(n),29,Y(n)+5,light,'right',16);line(43,Y(n),396,Y(n),slate,1.5,dash)}
   for(const t of [60,120,180])center(String(t),X(t),301,light,16);
   for(const f of [top,bottom])curve(42,393,x=>Y(f((x-42)/1.95)),blue,3);
   const x=X(v);line(x,Y(top(v)),x,Y(bottom(v)),gold,4);for(const f of [top,bottom])dot(x,Y(f(v)),gold,6);
   center(k?'Poryv':'Obrat',505,57,white,24);stat(505,113,'Horní n',fmt(top(v),2));stat(505,213,'Dolní n',fmt(bottom(v),2),blue);
   report('Výukový graf v km/h, záměrně zjednodušený. '+(k?'Při stejném modelovém poryvu roste odchylka od n = 1 s rychlostí.':'Vlevo je mez vztlaku, vodorovná část ukazuje zvolené meze pevnosti.')+' Zlatý řez patří k '+v+' km/h. Toto není obálka žádného konkrétního letounu.');
  },[['Obrat',90,0],['Poryv',90,1],['Vyšší rychlost',155,1]]);
 }else if(kind==='usMass'){
  slide([['Posádka',70,160,1,150,' kg'],['Využitelné palivo',0,60,1,30,' l'],['Zavazadla',0,20,1,0,' kg']],(c,f,b)=>{
   const m=300+c+f*.74+b,cap=m>450||c>150;
   row(42,'Celkem',fmt(m,2)+' kg',cap?red:mint);let x=26;
   for(const [v,k] of [[300,slate],[c,blue],[f*.74,gold],[b,white]]){rect(x,82,v,36,k);x+=v}
   line(476,68,476,134,red,4);center('450 kg',476,158,red);
   row(211,'Palivo',fmt(f*.74,2)+' kg',gold);row(268,m>450?'Nad limitem':'Do limitu',fmt(Math.abs(m-450),2)+' kg',m>450?red:mint);
   report('Prázdný letoun 300 kg, palivo 0,74 kg/l. '+(c>150?'Je překročen i samostatný limit posádky. ':m>450?'Je překročena vzletová hmotnost. ':'Obě hmotnostní meze zatím vycházejí. ')+(!f?'S nulovou zásobou paliva neodletíš.':'Ověř i palivo na let s rezervou a centráž.'));
  },[['Podle B17',150,30,0],['Bez paliva',150,0,0],['Lehčí posádka',125,30,0]]);
 }else if(kind==='usCG'){
  slide([['Rameno tašky',.35,2.4,.05,1.9,' m'],['Taška',0,25,1,10,' kg'],['Palivo',0,50,1,30,' l']],(r,b,f)=>{
   const m=380+b+.74*f,t=380*.83+b*r+.74*f*.48,x=t/m,ok=x>=.795&&x<=.865;
   row(39,'Celkový moment',fmt(t,2)+' kg·m',blue);
   const X=p=>55+480*(p-.76)/.18;
   rect(X(.795),104,X(.865)-X(.795),28,slate);line(48,118,551,118,gray,2);tick(X(.795),118,'0,795',mint);tick(X(.865),118,'0,865',mint);
   dot(X(x),118,ok?mint:red,9);center('T',X(x),88,ok?mint:red);
   row(214,'Hmotnost',fmt(m,2)+' kg',white);row(273,'Společné rameno',fmt(x,3)+' m',ok?mint:red);
   report('Modelová základní sestava 380 kg na 0,83 m, palivo 0,74 kg/l na 0,48 m. '+(ok?'T je v modelovém rozsahu.':'T je mimo modelový rozsah!')+' Modrý pás je 0,795 až 0,865 m. Zkus nejprve posunout tašku, potom odebrat palivo.');
  },[['Více paliva',1.9,10,40],['Po spotřebě',1.9,10,8],['Těžká taška vzadu',2.4,22,8]]);
 }else if(kind==='usDocs'){
  pick(['Vše doloženo','Údržba po lhůtě','Nová závada','Chybí doklad'],i=>{
   const items=['Technický průkaz','Údržba v termínu','Technický stav','Pojištění'];
   for(const [j,s] of items.entries()){const bad=i>0&&i===j;row(47+j*58,s,bad?['','Po lhůtě','K posouzení','Nedoloženo'][j]:'Doloženo',bad?red:mint)}
   center(i?'Odlet odložit':'Pokračuj v kontrole',300,287,i?red:blue);
   report(['V tomto dílčím příkladu jsou všechny čtyři podmínky doložené. K rozhodnutí o letu zbývá celá další předletová příprava.','Datum na technickém průkazu nenahrazuje údržbu. Vyřeš předepsaný úkon a jeho záznam.','Novou závadu s nejasným dopadem je třeba posoudit a vyřešit před letem.','Zkontroluj platný certifikát o pojištění. I místní let vyžaduje splnění povinností.'][i]);
  });
 }else if(kind==='usWalk'){
  const rounds=[
   ['U přídě','Čerstvá stopa po kontaktu pod krytem','Prověřit uložení','Zakrytovat a letět',0,'Je třeba zjistit příčinu změny vůle. Posoudit kryt, uložení a přilehlé díly.'],
   ['U křídla','Důlek u nosné řady nýtů','Stačí že je malý','Vyžádat posouzení',1,'Malý důlek může ovlivnit nosnou stěnu. Rozhoduje umístění a dokumentace k poškození.'],
   ['U ocasu','Kormidlo se při kontrole zadrhává','Přetlačit odpor','Zastavit kontrolu',1,'Pohyb nevynucuj. Závadu vyřeš před dalším letem.'],
   ['V kabině','Výpočet překročil zadní mez centráže','Upravit naložení','Použít trim',0,'Změň rozmístění v povolených mezích a znovu spočítej všechny stavy. Trim těžiště neposune.']
  ];
  let j=0;
  const paint=answer=>{
   reset();const [t,q,a,b,k,why]=rounds[j];
   center((j+1)+' / 4   '+t,300,45,white,24);
   line(65,128,535,128,slate,5);rounds.forEach((v,n)=>dot(65+470*n/3,128,n===j?gold:gray,8));
   plane(65+470*j/3,108,1);
   center(q,300,200,light,19);
   const empty=answer===undefined;
   center(empty?'Vyber postup':answer===k?'Správně':'Zkus to znovu',300,268,empty?blue:answer===k?mint:red,24);
   first.textContent=a;second.textContent=b;next.textContent=j===3?'Od začátku':'Další zastávka';
   report(empty?q+'. Který ze dvou postupů zvolíš? Každá zastávka je samostatný příklad.':why);
  };
  const group=add(controls,'div','tb-presets');
  const first=button(group,'',()=>paint(0)),second=button(group,'',()=>paint(1)),next=button(group,'',()=>{j=(j+1)%4;paint()});paint();
 }
}

function scanButton(root,row,q,src,pictures,open){
  if(!src&&!pictures?.has(q.scan))return;
  const label='Původní zadání '+q.code;
  const trigger=button(row,label,async()=>{
    if(!src){
      trigger.disabled=true;trigger.textContent='Načítám zadání…';
      try{
        src=await pictures.get(q.scan);
        trigger.textContent=label;
      }catch{
        trigger.textContent='Zkusit znovu · '+label;
        return;
      }finally{trigger.disabled=false}
    }
    if(root.isConnected&&/^data:image\/(jpeg|png|webp);base64,/.test(src))open(src);
  });
}
function structureScan(root,row,q,source,pictures){
  scanButton(root,row,q,source,pictures,src=>{
    const dlg=add(root,'dialog','tb-zoom');
    dlg.setAttribute('aria-label','Zadání '+q.code);
    const close=button(dlg,'Zavřít',()=>dlg.close());
    const img=add(dlg,'img');img.src=src;img.alt=q.code+' · '+q.q;
    const reveal=button(dlg,'Ukázat řešení',()=>{
      answer.hidden=!answer.hidden;
      reveal.setAttribute('aria-expanded',String(!answer.hidden));
      reveal.textContent=answer.hidden?'Ukázat řešení':'Skrýt řešení';
      if(!answer.hidden)answer.scrollIntoView?.({block:'nearest'});
    });
    reveal.setAttribute('aria-expanded','false');
    const answer=add(dlg,'p','tb-practice',q.a);answer.hidden=true;
    answer.style.margin='12px 16px 18px';
    dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
    dlg.onclose=()=>dlg.remove();dlg.showModal();close.focus();
  });
}
// ULL air law. Questions and feedback stay in the private textbook record.
function ullRules(el,key,data){
 const titles={
   urAge:'Do které věkové skupiny patří pilot?', urMass:'Co musí zůstat na zemi?', urClimb:'Kolik metrů urazíš při stoupání?',
   urField:'Která vzdálenost nevyhovuje?', urShelf:'Podletíš obě části TMA?', urCall:'Kolik mil jsou tři minuty?',
   urAtz:'Jsi uvnitř modelové ATZ?', urCircuit:'Kde leží poloha po větru?', urAxes:'Kolem které osy se otáčíš?',
   urClosing:'Za jak dlouho by se letadla setkala?', urCloud:'Stačí spočítat osminy?'
 };
 const name=data?.title||titles[key];
 if(!name)return;
 const {out,g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,name);
 const rad=Math.PI/180;
 const stat=(x,y,t,v,c=mint)=>{center(t,x,y,light,18);center(v,x,y+34,c,24)};
 function slide(defs,draw,presets=[]){
   const paint=()=>{reset();draw(...ls.map(e=>e.value))};
   const row=presets.length?add(controls,'div','tb-presets'):null;
   const ls=defs.map(v=>control(controls,...v,paint));
   for(const [s,...values] of presets)button(row,s,()=>{ls.forEach((v,j)=>v.value=values[j]);paint()});
   paint();
 }
 function top(x,y,deg,c,k=1,glider=false){
   g.save();g.translate(x,y);g.rotate(deg*rad);g.scale(k,k);
   const t=glider?61:38;
   poly([[0,-37],[5,-29],[6,-8],[t,-1],[t,5],[5,4],[3,25],[14,29],[14,34],[-14,34],[-14,29],[-3,25],[-5,4],[-t,5],[-t,-1],[-6,-8],[-5,-29]],c);g.restore();
 }
 const ring=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.lineWidth=3;g.strokeStyle=c;g.stroke()};
 const fit=(s,x,y,limit,sz=22,col=white)=>{g.fillStyle=col;g.textAlign='center';g.font='600 '+sz+'px system-ui';g.fillText(s,x,y,limit)};
 if(data?.tasks?.length){
   const tasks=data.tasks;
   out.setAttribute('aria-live','polite');
   let j=0;
   const prompt=add(controls,'b'),row=add(controls,'div','tb-presets');
   prompt.setAttribute('aria-live','polite');
   const choices=[0,1].map(i=>button(row,'',()=>paint(i)));
   const next=button(controls,'',()=>{j=(j+1)%tasks.length;paint()});
   prompt.style.gridColumn=row.style.gridColumn=next.style.gridColumn='1 / -1';
   const marks={jump:'Čtyři oranžové díly s mezerou',bars:'Činka se dvěma pruhy',plain:'Čistě bílá činka',sail:'Dvojitý bílý kříž',single:'Jedna žlutá úhlopříčka',cross:'Dvě žluté úhlopříčky',g0:'Stálá zelená',g1:'Zelené záblesky',r0:'Stálá červená',r1:'Červené záblesky',w1:'Bílé záblesky'};
   function paint(answer){
     reset();
     const [q,a,b,right,reason,code]=tasks[j],done=answer!==undefined,good=answer===right;
     const state=done?(good?'Správně':'Zkus si projít důvod'):'Vyber odpověď';
     const color=done?(good?mint:gold):light;
     next.textContent=j===tasks.length-1?'Znovu od začátku':'Další situace →';
     prompt.textContent=q;
     choices.forEach((v,i)=>{v.textContent=i?b:a;v.setAttribute('aria-pressed',String(i===answer))});
     const n=tasks.length;
     for(let i=0;i<n;i++)rect(32+i*540/n,18,540/n-6,6,i===j?blue:slate);
     center((j+1)+' / '+n,300,58,light,18);
     if(key==='urSigns'){
       if(code==='jump')for(let t of [-1,1]){rect(281,153+t*55-27,38,54,'#ff8026');rect(300+t*55-27,134,54,38,'#ff8026')}
       else if(code==='sail'){rect(178,140,244,26,white);rect(241,86,26,134,white);rect(331,86,26,134,white)}
       else if(code==='bars'||code==='plain'){rect(205,136,190,34,white);for(const x of [205,395]){dot(x,153,white,56);if(code==='bars')rect(x-9,98,18,110,dark)}}
       else{rect(226,79,148,148,'#cf2834');line(235,219,365,88,'#ffdd45',16);if(code==='cross')line(235,88,365,219,'#ffdd45',16)}
     }else if(key==='urLights'){
       const col=code[0]==='g'?'#65f59b':code[0]==='r'?'#ff665c':white;
       if(code[1]==='1')for(let i=0;i<5;i++)dot(142+i*79,132,col,21);
       else line(145,132,455,132,col,30);
       center(marks[code],300,207,col,23);
     }else if(key==='urRight'){
       top(379,221,0,mint,.79);arrow(379,184,379,102,mint);
       top(205,110,90,gold,.78,code==='glider');arrow(248,110,416,110,gold,3);
       if(code==='tow'){top(63,110,90,gold,.67,true);line(89,110,177,110,white,2)}
       center('Ty',480,226,mint);center('Pohled shora',154,221,light,18);
     }else{
       const f=key==='urFlight';
       if(f){line(66,153,534,153,slate,6);for(let i=0;i<5;i++)dot(66+117*i,153,i===j?gold:light,i===j?13:7);plane(66+j*117,120,.72)}
       else{plane(300,126,1.35);line(169,162,431,162,slate,3)}
       fit(q,300,213,548);
     }
     center(state,300,273,color,22);
     if(done)fit(right?b:a,300,306,549,19,mint);
     const desc=(marks[code]?marks[code]+'. ':'')+q;
     report(desc+' '+(done?state+'. '+reason:'Zvol odpověď pod obrázkem a přečti si vysvětlení.'));
   }
   paint();return;
 }
 if(key==='urAge'){
   slide([['Věk v modelovém příkladu',18,90,1,39,' let']],age=>{
     const i=age<40?0:age<75?1:2;
     for(let j=0;j<3;j++){
       const t=79+j*78,col=i===j?mint:gray;
       label(['Do 40 let','40 až 74 let','Od 75 let'][j],21,t,white);
       rect(201,t-24,[250,100,50][j],29,col);label([60,24,12][j]+' měs.',577,t,col,'right');
     }
     center('Věk při posouzení  ·  '+age+' let',300,292,blue);
     report('Posudek pilota ULL podle § 84c. Pro danou věkovou skupinu je to '+[60,24,12][i]+' měsíců. Lékař může určit kratší dobu. Vždy čti vystavený posudek.');
   },[['39 let',39],['40 let',40],['75 let',75]]);
 }else if(key==='urMass'){
   slide([['Zavazadlo',0,15,1,8,' kg'],['Palivo při vzletu',10,35,1,20,' l']],(bag,fuel)=>{
     const fuelKg=fuel*.74,total=403+bag+fuelKg,d=420-total;
     stat(146,46,'Palivo',fmt(fuelKg,2)+' kg',blue);stat(454,46,'Celkem',fmt(total,2)+' kg',d<0?red:mint);
     const X=m=>36+(m-400)*10.4;rect(36,136,520,36,slate);rect(36,136,X(total)-36,36,d<0?red:mint);
     line(X(420),113,X(420),189,gold,4);center('420 kg',X(420),217,gold);
     center((d<0?'Nad mezí ':'Zbývá ')+fmt(Math.abs(d),2)+' kg',300,282,d<0?red:mint,26);
     report('Modelová hmotnost bez zavazadla a využitelného paliva je 403 kg. Přičti '+bag+' kg a '+fuel+' l × 0,74 kg/l. '+(d<0?'Limit je překročen.':'Hmotnost vychází, ještě ověř centráž, palivo a výkony.'));
   },[['S taškou',8,20],['Bez tašky',0,20]]);
 }else if(key==='urClimb'){
   slide([['Stoupavost',1,5,.25,2,' m/s'],['Rychlost vůči zemi',15,40,1,25,' m/s']],(v,gs)=>{
     const t=15/v,d=gs*t,x=55+d*.78;
     stat(143,37,'Čas do 15 m',fmt(t,2)+' s');stat(453,37,'Vzdálenost',fmt(d,1)+' m',blue);
     line(55,255,560,255,gray,3);line(55,255,x,116,mint,4);line(x,116,x,255,light,2,[6,6]);plane(x,112,.66,-Math.atan(v/gs));
     center('15 m',29,183,gold,17);center('Pouze ustálené stoupání',300,298,light,20);
     report('Při '+fmt(v,2)+' m/s trvá získání 15 m výšky '+fmt(t,2)+' s. GS je '+fmt(gs*1.944,0)+' kt. Chybí rozjezd a přechod do stoupání. Obrázek má zvětšenou svislou stupnici.');
   },[['25 m/s',2,25],['35 m/s',2,35]]);
 }else if(key==='urField'){
   slide([['Plocha od obytného domu',25,180,5,120,' m'],['Nezúčastněná osoba od SLZ',5,100,5,45,' m']],(h,p)=>{
     for(const [i,t,v,lo] of [[0,'Plocha od domu',h,100],[1,'Člověk od SLZ',p,50]]){
       const y=43+i*107,c=v>=lo?mint:red;
       label(t,32,y,light);label(v+' m',563,y,c,'right');rect(32,y+18,530,23,slate);rect(32,y+18,250*v/lo,23,c);
       line(282,y+10,282,y+49,gold,3);center(lo+' m',282,y+70,gold,18);
     }
     fit(h<100||p<50?'Nedostatečná vzdálenost':'Obě vzdálenosti vyhovují',300,290,551,24,h<100||p<50?red:mint);
     report('Pro další plochu při nepravidelném provozu motorového SLZ. '+(h<100?'Plocha je blízko domu. ':'')+(p<50?'Divák je příliš blízko letadla. ':'')+'Zbývá souhlas vlastníka, poloha mimo obytné území, ochrana přírody a vody i provozní podmínky.');
   },[['Příliš blízko',90,45],['Na mezích',100,50]]);
 }else if(key==='urShelf'){
   slide([['Nadmořská výška letu',1700,4200,100,2800,' ft']],h=>{
     const y=a=>280-(a-1000)*.065;
     for(let i=0;i<2;i++){
       let x=20+280*i,b=i?2500:3500;
       rect(x,16,280,y(b)-16,slate);center('TMA od '+fmt(b)+' ft',x+140,49,blue,20);
       line(x,y(b),x+280,y(b),gold,3);
       center(h<b?'Pod základnou':'Na mezi či výše',x+140,254,h<b?mint:red,19);
     }
     line(18,y(h),582,y(h),white,2,[6,6]);plane(90,y(h),.65);plane(390,y(h),.65);center('Výšky v ft AMSL',300,301,light,19);
     report('Modelové sektory. '+(h<2500?'Jsi níže než obě základny.':h<3500?'Druhému sektoru se v této výšce bez povolení vyhni.':'Jsi u obou sektorů na hranici nebo výše.')+' Nezapomeň na terén, další prostory, počasí a rezervu.');
   },[['2 200 ft',2200],['2 800 ft',2800]]);
 }else if(key==='urCall'){
   slide([['Rychlost vůči zemi',45,150,5,95,' kt'],['Čas k hranici',1,7,.5,3,' min']],(gs,t)=>{
     const d=gs*t/60,x=527-d*26;
     rect(527,23,68,205,slate);center('CTR',560,60,blue,19);line(527,23,527,236,gold,3);
     plane(x,158,Math.min(.74,(527-x)/52));arrow(x+3,206,525,206,light);center(fmt(d,2)+' NM',283,72,white,28);
     center(fmt(d*1.852,1)+' km',283,107,blue);
     center(t<3?'Do hranice už méně než 3 min':t===3?'Právě 3 minuty':'Více než 3 minuty',300,284,t<3?red:mint);
     report('GS × minuty / 60 = '+fmt(d,2)+' NM. Model běžného příletu k CTR. Ověř místní postup, předávej údaje s rezervou a bez povolení nevstupuj.');
   },[['95 kt',95,3],['120 kt',120,3]]);
 }else if(key==='urAtz'){
   slide([['Od vztažného bodu',0,5,.25,2,' NM'],['Nadmořská výška',1800,5000,100,3400,' ft']],(d,h)=>{
     const inside=d<3&&h<4000,edge=(d===3&&h<=4000)||(d<=3&&h===4000);
     dot(138,151,slate,88);ring(138,151,88,blue);dot(138,151,white,4);top(138+88*d/3,151,90,mint,.47);center('3 NM',138,265,light);
     const y=a=>235-(a-1300)*.048;
     rect(334,y(4000),137,235-y(4000),slate);line(334,y(4000),471,y(4000),blue,3);line(323,235,577,235,gray,4);
     center('4 000 ft AMSL',402,67,light,18);plane(334+d*137/3,y(h),.54);center('1 300 ft AMSL',442,265,light,17);
     center(edge?'Na hranici':inside?'Uvnitř modelové ATZ':'Mimo modelovou ATZ',300,307,edge?gold:mint);
     report('Nad modelem letiště jsi '+fmt(h-1300)+' ft. Zkontroluj poloměr i horní mez. Hranice mohou být upraveny a za nimi může začínat jiný prostor.');
   },[['Uvnitř',2,3400],['Nad zónou',2,4300],['Za okrajem',4,2800]]);
 }
 else if(key==='urCircuit'){
   options(['Vzlet na sever · levý','Vzlet na sever · pravý','Vzlet na jih · levý','Vzlet na jih · pravý'],i=>{
     reset();const south=i>1,right=i%2>0,dx=right!==south?1:-1,x=300+dx*192;
     center('Sever ↑',300,25,light,17);
     rect(282,81,36,163,slate);line(300,94,300,234,white,2,[7,7]);
     const up=south?264:55,dn=south?55:264;
     arrow(300,dn,300,up,blue);arrow(300,up,x,up,blue);arrow(x,up,x,dn,mint);arrow(x,dn,300,dn,blue);
     top(300,160,south?180:0,white,.7);top(x,160,south?0:180,mint,.75);
     center('Po větru',x-dx*76,218,mint,17);center((right?'Pravý':'Levý')+' okruh',300,306,white);
     report('Po vzletu míříš na '+(south?'jih':'sever')+'. Zatáčíš '+(right?'doprava':'doleva')+'. Poloha po větru leží '+(dx>0?'východně':'západně')+' od dráhy. Model nemá vazbu na konkrétní letiště.');
   });
 }else if(key==='urAxes'){
   slide([['Náklon',-65,65,5,30,'°'],['Podélný sklon',-35,35,5,10,'°']],(bank,pitch)=>{
     const a=Math.abs(bank)>60,b=Math.abs(pitch)>30;
     stat(146,41,'Podélná osa',bank+'°',a?red:mint);stat(452,41,'Příčná osa',pitch+'°',b?red:mint);
     for(const x of [146,452])line(x-126,182,x+126,182,gray,2,[6,6]);
     g.save();g.translate(146,182);g.rotate(bank*rad);line(-102,0,102,0,blue,9);dot(0,0,white,15);line(0,0,0,-38,white,6);g.restore();
     plane(452,182,2.1,-pitch*rad);
     center(a||b?'Za úhlovou mezí UL 1':'Zkontroluj i příručku a druh obratu',300,307,a||b?red:gold,20);
     report('Vlevo pohled zezadu, vpravo z boku. '+(a?'Náklon přes 60°. ':'')+(b?'Sklon přes 30°. ':'')+'Úhlové hranice samy nepotvrzují bezpečnost manévru. Toto je názorná ukázka na zemi.');
   },[['Rovně',0,0],['Náklon',45,0],['Příď nahoru',0,20]]);
 }else if(key==='urClosing'){
   slide([['Počáteční vzdálenost',500,6000,250,1500,' m'],['GS každého letadla',50,140,5,90,' kt']],(d,v)=>{
     const gs=v*2*1852/3600,t=d/gs;
     stat(155,35,'Rychlost sbližování',fmt(gs)+' m/s',blue);stat(440,35,'Zbývající čas',fmt(t)+' s',gold);
     line(35,178,566,178,slate,2,[5,6]);
     for(const dir of [-1,1]){const x=300+dir*d/26;top(x,178,-dir*90,dir>0?gold:mint,.45)}
     center(fmt(d)+' m',300,239,light);center('Model čelního setkání',300,297,white);
     report('Sečti obě protisměrné rychlosti. '+fmt(d)+' m / '+fmt(gs,2)+' m/s = '+fmt(t,1)+' s. Čas počítáme do setkání při nezměněných tratích. Ve skutečnosti začni řešit střet ihned.');
   },[['1,5 km',1500,90],['5 km',5000,90]]);
 }else if(key==='urCloud'){
   options(['3/8 · výhled','4/8 · mezera','4/8 · zakrytý cíl','6/8 · vrstva'],j=>{
     reset();const count=[3,4,4,6][j];
     for(let i=0;i<8;i++)rect(32+i*68,31,60,28,i<count?white:slate);
     plane(285,113,.83);rect(21,253,558,23,'#2d685c');rect(418,239,67,13,gold);
     line(285,121,450,243,j===2?red:mint,3,[4,5]);
     for(const x of [[108,188],[77,151,226],[202,278,360],[90,172,251,330,410,489]][j]){
       dot(x,187,light,27);dot(x+26,187,light,18);dot(x-26,187,light,18);rect(x-25,187,50,18,light);
     }
     center(count+'/8  ·  '+(count>4?'přes polovinu oblohy':j===2?'cíl za oblakem':'cíl v dohledu'),300,306,count>4||j===2?red:mint);
     report('Horní řada znázorňuje celkové pokrytí v osminách, řez dole jen místní pohled. '+(j===2?'Čtyři osminy samy nestačí, pokud nelze bezpečně pokračovat podle země a klesat.':count>4?'Překročena mez pro probíraný let nad oblaky.':'Prověř i srovnávací navigaci, odstupy, viditelnost země a možnost nouzového přistání.'));
   });
 }
}

// The navigation labs are available only in the ULL navigation book.
// All toy models and presets are for ground study, not operational data.
function ullNavigation(el,key,data){
 if(key==='unQuiz')return ullRules(el,'urFlight',data);
 const names={
  unScale:'Kolik kilometrů znamená čára na mapě?',
  unTurn:'Ze směru 150° na západ',
  unCompass:'Co uvidíš na přímém magnetickém kompasu?',
  unLeg:'Větrný trojúhelník ze skript',
  unEtp:'Kde je stejně daleko v minutách?',
  unGlide:'Jak vítr posune tečnu k poláře?',
  unFuel:'Kolik litrů zbude po příletu?',
  unHeight:'Co udělá přestavení výškoměru?',
  unContours:'Kde je kopec nejstrmější?',
  unCatch:'Jak se dostaneš z odchylky do cíle?'
 };
 if(!names[key])return;
 const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,names[key]);
 const r=Math.PI/180,deg=a=>String((Math.round(a)%360+360)%360).padStart(3,'0')+'°';
 const stat=(x,y,t,v,c=mint)=>{center(t,x,y,light,18);center(v,x,y+34,c,24)};
 const slide=(spec,presets,draw)=>{
   const row=add(controls,'div','tb-presets');
   const paint=()=>{reset();draw(...ls.map(e=>e.value))};
   const ls=spec.map(v=>control(controls,...v,paint));
   for(const [s,...values] of presets)button(row,s,()=>{ls.forEach((v,j)=>v.value=values[j]);paint()});
   paint();
 };
 const point=(a,d)=>[157+d*Math.sin(a*r),160-d*Math.cos(a*r)];
 function dial(){
   for(let j=0;j<360;j+=5){
     line(...point(j,j%30?114:105),...point(j,120),j%30?slate:light,2);
     if(j%90===0)center('NESW'[j/90],point(j,136)[0],point(j,136)[1]+7,white,20);
   }
   dot(157,160,white);
 }
 if(key==='unScale'){
   slide([['Délka na mapě',1,25,.5,9,' cm'],['Jmenovatel v tisících',100,1000,50,500,' tis.']],
   [['Otázka 2',10,200],['Otázka 61',9,500],['Most → Mnichovo Hradiště',18.5,500]],(d,m)=>{
     const km=d*m/100;
     center('1 : '+fmt(m*1000),300,44,white,28);
     line(35,132,560,132,light);
     for(let i=0;i<=25;i++){const x=35+21*i;line(x,132,x,i%5?119:105,light);if(i%5===0)center(String(i),x,94,light,18)}
     line(35,151,35+d*21,151,gold,5);dot(35+d*21,151,gold);
     center(fmt(d)+' cm',300,193,gold);stat(151,245,'Kilometry',fmt(km,2)+' km');stat(442,245,'Námořní míle',fmt(km/1.852,2)+' NM',blue);
     report('Každý cm představuje '+fmt(m/100,2)+' km. Vynásob délkou '+fmt(d)+' cm a výsledek v km vyděl číslem 1,852 pro převod na NM. Pravítko na displeji je schematické.');
   });
 }else if(key==='unTurn'){
   slide([['Výchozí kurz',0,355,5,150,'°'],['Cílový kurz',0,355,5,270,'°']],
   [['Zadání 20',150,270],['Přes sever',315,45],['Opačný směr',45,225]],(a,b)=>{
     const right=(b-a+360)%360,left=(360-right)%360;
     dial();arrow(157,160,...point(a,89),blue);arrow(157,160,...point(b,98),mint);
     g.beginPath();g.arc(157,160,74,(a-90)*r,(a+right-90)*r);g.strokeStyle=gold;g.lineWidth=4;g.stroke();
     stat(444,53,'Výchozí kurz',deg(a),blue);stat(444,141,'Cílový kurz',deg(b));stat(444,229,'Doprava',right+'°',gold);
     report('Od '+deg(a)+' do '+deg(b)+' doprava o '+right+'°, doleva o '+left+'°. Žlutý oblouk měří pravou změnu kurzu. Náklon mění dobu zatáčky při stejné rychlosti.');
   });
 }else if(key==='unCompass'){
   options(['Na sever','Na jih','E · zrychlení','W · zrychlení','E · zpomalení','W · zpomalení','Ustálený let'],j=>{
     reset();dial();
     const hdg=[0,180,90,270,90,270,90][j],offset=[-21,21,-21,21,21,-21,0][j];
     arrow(157,160,...point(hdg,104),mint,5);arrow(157,160,...point(hdg+offset,78),gold,4);
     stat(441,56,'Skutečný směr',deg(hdg));stat(441,153,'Údaj kompasu',['Zaostává','Předbíhá','K severu','K severu','K jihu','K jihu','Ustálený'][j],gold);
     center(j<2?'Pravá zatáčka':'Přímý let',441,278,white,21);
     const msg=['Při pravé zatáčce na sever údaj zaostává. Na stupnici skončíš před severem.','Při pravé zatáčce na jih údaj předbíhá. Na stupnici přejdeš přes jih.','Při zrychlení na východ údaj klesá k severu.','Při zrychlení na západ údaj roste k severu.','Při zpomalení na východ údaj roste k jihu.','Při zpomalení na západ údaj klesá k jihu.','V ustáleném letu přechodná chyba mizí.'][j];
     report(msg+' Severní polokoule, bez deviace. Žlutá ukazuje smysl chyby ve zvětšeném měřítku. Velikost výchylky nepoužívej jako opravu.');
   });
 }else if(key==='unLeg'){
   slide([['Trať',0,359,1,89,'°'],['Vítr od',0,359,1,45,'°'],['Rychlost větru',0,60,1,40,' km/h'],['TAS',80,240,5,120,' km/h']],
   [['Nákres 088°',88,45,40,120],['Počítadlo 089°',89,45,40,120],['V zádech',265,85,20,120],['Zprava',90,180,30,120],['Bezvětří',89,45,0,120]],(t,a,w,v)=>{
     const cross=w*Math.sin((a-t)*r),against=w*Math.cos((a-t)*r),corr=Math.asin(cross/v),gs=v*Math.cos(corr)-against;
     const k=Math.min(190/v,234/gs,98/Math.max(1,Math.abs(cross))),x=158+k*v*Math.cos(corr),y=153+k*cross,z=158+k*gs;
     center('Trať '+deg(t)+' směřuje vpravo →',300,26,white,19);
     line(40,153,565,153,slate,2,[5,6]);
     arrow(158,153,x,y,blue,5);if(w)arrow(x,y,z,153,gold,4);arrow(158,153,z,153,mint,3);
     dot(158,153,white);dot(z,153,mint);if(w)dot(x,y,gold);
     stat(102,269,'Kurz',deg(t+corr/r),blue);stat(300,269,'Oprava WCA',(corr>0?'+':'')+fmt(corr/r,2)+'°',gold);stat(494,269,'GS',fmt(gs,2)+' km/h');
     report('Modrá je TAS, žlutá pohyb vzduchu a zelená GS. '+(Math.abs(cross)<.001?'Bez boční složky. ':'Vítr '+(cross>0?'zprava':'zleva')+' má boční složku '+fmt(Math.abs(cross))+' km/h. ')+'Kurz '+fmt((t+corr/r+360)%360,2)+'°. Na 92,5 km vychází '+fmt(92.5/gs*60,2)+' min a při 11 l/h spotřeba '+fmt(92.5/gs*11,2)+' l bez rezerv.');
   });
 }else if(key==='unEtp'){
   slide([['Celá trať',50,300,5,120,' km'],['GS k cíli',60,240,5,150,' km/h'],['GS zpět',60,240,5,90,' km/h']],
   [['S větrem k cíli',120,150,90],['Bezvětří',120,120,120],['S větrem domů',120,90,150]],(d,out,back)=>{
     const x=d*back/(out+back),s=40+520*x/d,m=60*d/(out+back);
     center('A',40,93,blue);center('B',560,93,mint);
     line(40,128,560,128,slate,6);line(300,106,300,160,gray,2,[5,6]);
     arrow(s,128,40,128,blue,4);arrow(s,128,560,128,mint,4);
     dot(s,128,gold,9);center('ETP',s,92,gold);center('Obě možnosti za '+fmt(m,2)+' min',300,36,white,22);
     stat(145,207,'Zpět do A',fmt(x)+' km',blue);stat(455,207,'Dál do B',fmt(d-x)+' km');
     center('Polovina vzdálenosti je na '+fmt(d/2)+'. km',300,300,light,18);
     report('Zpět '+fmt(x,2)+' km při '+back+' km/h. Dál '+fmt(d-x,2)+' km při '+out+' km/h. '+(out===back?'Oba úseky jsou stejně dlouhé.':'K pomalejší straně zbývá kratší vzdálenost.')+' Výpočet předpokládá přímou trať a stálé rychlosti.');
   });
 }else if(key==='unGlide'){
   slide([['Vítr v ose (+ proti, − do zad)',-30,40,5,20,' km/h'],['Vodorovná rychlost vůči vzduchu',70,145,1,100,' km/h']],
   [['Bezvětří',0,100],['Protivítr',30,100],['Zadní vítr',-20,100]],(w,v)=>{
     // Positive downward. Tangency when f'(u) = f(u)/(u-w).
     const f=u=>1.35+.00052*(u-78)**2,b=w+Math.sqrt((78-w)**2+1.35/.00052);
     const x=u=>125+2.9*u,y=u=>55+42*u,ratio=u=>(u-w)/3.6/f(u);
     line(28,55,572,55,gray);line(125,44,125,230,gray);
     for(let i=65;i<150;i++)line(x(i),y(f(i)),x(i+1),y(f(i+1)),blue,3);
     line(x(w),55,x(v),y(f(v)),gold,2,[4,4]);
     line(x(w),55,x(149),y((149-w)*f(b)/(b-w)),mint,3);
     dot(x(w),55,mint);dot(x(b),y(f(b)),mint,7);dot(x(v),y(f(v)),gold,5);
     center('Vítr '+w,x(w)+23,35,mint,18);label('km/h →',566,36,light,'right',18);label('↓ m/s',35,96,light,'left',18);
     stat(144,265,'Klouzavost k zemi',fmt(ratio(v))+' : 1',gold);stat(451,265,'Optimální rychlost',fmt(b)+' km/h');
     report('Modrá křivka je smyšlená rychlostní polára. Při '+v+' km/h klesáš '+fmt(f(v),2)+' m/s. GS je '+(v-w)+' km/h. Zelená tečna dává nejdelší dolet, asi '+fmt(ratio(b),2)+' km na 1 000 m výšky. Hodnoty nepatří žádnému typu ULL.');
   });
 }else if(key==='unFuel'){
   slide([['Použitelné palivo',1,70,.5,10,' l'],['Průměrná spotřeba',5,30,1,15,' l/h'],['Zbývající let',0,180,5,45,' min'],['Zvolená rezerva',0,60,5,30,' min']],
   [['N83',10,15,45,30],['N84',17,11,90,30],['N85 · plán',15,8,90,30],['N85 · vítr',15,8,120,30]],(l,h,m,p)=>{
     const need=m*h/60,keep=p*h/60,balance=l-need,free=balance-keep,k=520/Math.max(l,need+keep);
     stat(151,38,'Spotřeba na úsek',fmt(need,2)+' l',blue);stat(449,38,'Zvolená rezerva',fmt(keep,2)+' l',gold);
     rect(40,124,520,39,slate);rect(40,124,need*k,39,blue);rect(40+k*need,124,k*keep,39,gold);
     line(40+k*l,108,40+k*l,179,white,4);
     center('Na palubě '+fmt(l)+' l',300,209,white,21);
     center(balance<0?'Na úsek chybí '+fmt(-balance,2)+' l':free<0?'Do rezervy chybí '+fmt(-free,2)+' l':'Nad rezervu '+fmt(free,2)+' l',300,274,free<0?red:mint,26);
     report('Bílá čárka značí použitelné množství. Teoretická výdrž '+fmt(l/h*60,2)+' min do vyčerpání. '+(balance<0?'Palivo nevyjde ani na úsek.':'Po úseku zbude '+fmt(balance,2)+' l.')+' Zadaná rezerva slouží jen ke cvičení. Další fáze letu a mimořádnosti se zde nepočítají.');
   });
 }else if(key==='unHeight'){
   slide([['Výchozí QNH',980,1040,1,1023,' hPa'],['Výchozí údaj na QNH',1000,7000,100,5000,' ft']],
   [['Otázka 36',1023,5000],['Nízké QNH',995,5000]],(p,h)=>{
     const delta=(1013.25-p)*27;
     stat(151,57,'QNH '+p,fmt(h,0)+' ft',blue);stat(449,57,'STD 1013,25',fmt(h+delta,0)+' ft',gold);
     line(41,174,560,174,gray,2,[4,6]);line(65,174,233,174,blue,6);
     line(367,174-delta*.072,535,174-delta*.072,gold,6);
     plane(305,174,.85);
     center('Rozdíl asi '+(delta>0?'+':'')+fmt(delta,0)+' ft',300,292,white,24);
     report('Letoun se nepohnul. Změnilo se nastavení o '+fmt(1013.25-p,2)+' hPa. Pro představu počítáme 27 ft na hPa. Model nevybírá použitelnou hladinu ani okamžik přestavení.');
   });
 }else if(key==='unContours'){
   slide([['Poloha vrcholu od západu',20,80,5,70,' %'],['Výška letadla AMSL',700,1300,50,900,' m']],
   [['Strmý západ',20,900],['Uprostřed',50,900],['Strmý východ',80,900]],(p,h)=>{
     center('Mapa',146,28,white);center('Profil W → E',445,28,white);
     const dx=(p-50)*2.1;
     for(let i=0;i<5;i++){
       g.beginPath();g.ellipse(145+dx*i/4,156,111-22*i,103-21*i,0,0,2*Math.PI);
       g.strokeStyle=i===4?gold:mint;g.lineWidth=2;g.stroke();
     }
     line(28,156,264,156,light,2,[5,5]);dot(145+dx,156,gold);
     const peak=444+dx*1.22;
     poly([[313,255],[peak,162],[575,255]],'#325f5d');
     const y=255-(h-100)*.155;
     line(315,y,574,y,blue,2,[5,6]);plane(peak,y,.56);
     center('700 m',peak,204,gold,17);
     center(p===50?'Stejný sklon':p<50?'Strmější západ':'Strmější východ',145,298,mint,19);
     center('AGL '+(h-700)+' m',445,298,h===700?red:blue,21);
     report('Vrchol má 700 m AMSL. Přímo nad ním při '+h+' m AMSL zbývá '+(h-700)+' m nad terénem. Hustší vrstevnice znamenají kratší vodorovnou vzdálenost na stejný výškový rozdíl. Schéma bez bezpečnostních odstupů.');
   });
 }else if(key==='unCatch'){
   slide([['Uletěno podél trati',20,80,5,30,' km'],['Do cíle podél trati',20,100,5,60,' km'],['Odchylka (+ vpravo)',-4,4,.5,2,' km']],
   [['Vpravo',30,60,2],['Vlevo',40,40,-2],['Na čáře',30,60,0]],(a,b,d)=>{
     const x=42+516*a/(a+b),y=158+d*22,u=60*d/a,v=60*d/b;
     line(42,158,558,158,light,2,[6,6]);line(42,158,x,y,blue,4);line(x,y,558,y,gold,2,[6,6]);arrow(x,y,558,158,mint,4);
     dot(x,y,white);line(x,158,x,y,gray,2);center('A',42,139,white);center('B',558,139,white);
     center('Odchýlení '+fmt(Math.abs(u))+'°',149,33,blue,20);center('Návrat '+fmt(Math.abs(v))+'°',448,33,mint,20);
     center('Celkem '+fmt(Math.abs(u+v))+'° '+(d>0?'vlevo':d<0?'vpravo':''),300,294,white,24);
     report('Přibližná změna směru postupu podle pravidla 1 ku 60. Samotné srovnání rovnoběžně se žlutou čárou neodstraní boční odchylku. Zelená míří do B. Boční měřítko je zvětšené. Pro kurz ještě zohledni vítr.');
   });
 }
}

// Private ULL meteorology lesson. Illustrations are schematic, not live weather.
function ullWeather(el,key,data){
 if(key==='uwQuiz')return ullRules(el,'urFlight',data);
 const names={
  uwBarb:'Odkud vane a kolik má uzlů?',
  uwWave:'Co se skrývá pod horskou vlnou?',
  uwBurst:'Přelet výtoku v řezu · proč se oblasti vyhnout',
  uwRead:'Vyber zprávu a potom skupinu kódu',
  uwTaf:'Která část TAFu platí při příletu?'
 };
 if(!names[key])return;
 const {out,g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,names[key]);
 out.setAttribute('aria-live','polite');
 const fit=(s,y,c=white,sz=23)=>{g.fillStyle=c;g.textAlign='center';g.font='600 '+sz+'px system-ui';g.fillText(s,300,y,556)};
 const oval=(x,y,w,h,c)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fillStyle=c;g.fill()};
 if(key==='uwRead'){
  if(!Array.isArray(data)||!data.length)return;
  const tokens=document.createElement('div');tokens.className='tb-presets';
  tokens.style.gridColumn='1 / -1';
  tokens.style.flexWrap='wrap';
  tokens.setAttribute('role','group');tokens.setAttribute('aria-label','Skupiny zprávy');
  options(data.map(d=>d[0]),i=>{
   const [title,list]=data[i];
   tokens.replaceChildren();
   const select=j=>{
    const [code,meaning,why]=list[j];
    buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(j===k)));
    reset();fit(title+'   ·   '+(j+1)+' / '+list.length,36,light,19);
    const step=536/list.length;
    list.forEach((_,k)=>rect(32+k*step,59,step-4,6,j===k?gold:slate));
    rect(23,94,554,87,'#183951');fit(code,150,mint,35);
    fit(meaning,232,white,26);
    fit(j===list.length-1?'Konec zprávy':'Další skupina    '+list[j+1][0],290,gold,18);
    report(title+' · '+code+' · '+meaning+'. '+why);
   };
   const buttons=list.map(([code],j)=>button(tokens,code,()=>select(j)));
   select(0);
  });
  controls.append(tokens);
  return;
 }
 if(key==='uwBarb'){
  const d=control(controls,'Směr odkud',0,355,5,315,'°',paint);
  const v=control(controls,'Rychlost',0,95,5,25,' kt',paint);
  function paint(){
   const a=d.value*Math.PI/180,u=v.value;
   reset();
   for(let j=0;j<8;j++){
    const t=j*Math.PI/4;
    center(['N','NE','E','SE','S','SW','W','NW'][j],155+130*Math.sin(t),165-130*Math.cos(t),gray,17);
   }
   oval(155,160,6,6,white);oval(155,160,4,4,dark);
   const p=Math.floor(u/50),b=Math.floor(u%50/10),h=u%10===5?1:0;
   if(u){
    g.save();g.translate(155,160);g.rotate(a);
    line(0,-6,0,-94,white,3);
    let y=-94;
    if(p){poly([[0,y],[34,y-12],[0,y+18]],gold);y+=25}
    for(let i=0;i<b;i++,y+=12)line(0,y,32,y-12,mint,3);
    if(h){if(!b&&!p)y+=12;line(0,y,16,y-6,blue,3)}
    g.restore();
   }else{oval(155,160,14,14,white);oval(155,160,11,11,dark);oval(155,160,5,5,white)}
   const from=String(d.value||360).padStart(3,'0')+'°';
   center(u?'Od '+from:'Bezvětří',444,62,white,25);
   center(p+' × 50 kt',444,106,gold);center(b+' × 10 kt',444,145,mint);
   center(h+' × 5 kt',444,184,blue);line(351,208,537,208,slate,3);
   center(u+' kt',444,249,white,30);center(fmt(u*1.852,1)+' km/h',444,285,light,18);
   report(u?'Od '+from+' rychlostí '+u+' kt. Od stanice ve středu sleduj tyčku k opeření. Proud vzduchu míří opačně.':'Dvojitý kroužek značí bezvětří, takže směr nemá význam.');
  }
  paint();return;
 }
 if(key==='uwWave'){
  options(['Vlna','S rotorem','Suchý vzduch'],i=>{
   reset();
   poly([[0,268],[62,217],[148,144],[238,251],[322,267],[600,248],[600,320],[0,320]],'#275653');
   const y=(x,k)=>105+k*31-44*Math.cos((x-148)*Math.PI/108);
   for(let k=0;k<3;k++){
    for(let x=14;x<575;x+=4)line(x,y(x,k),x+4,y(x+4,k),k===1?blue:slate,2.7);
    for(let x of [70,192,305,412,529])arrow(x,y(x,k),x+9,y(x+9,k),k===1?blue:slate,2.6);
   }
   if(i!==2){oval(362,65,57,9,light);oval(362,59,40,9,white);fit('Čočka na hřebeni vlny',27,white,18)}
   else fit('Vlnění bez viditelné čočky',27,gold,18);
   if(i){
    for(let j=0;j<27;j++){
     const a=j*.215,b=a+.22;
     line(350+69*Math.cos(a),200+32*Math.sin(a),350+69*Math.cos(b),200+32*Math.sin(b),red,3);
    }
    arrow(417,191,419,199,red,4);center('Rotor',350,207,red,20);
   }else center('Závětří',350,209,gold);
   center('Návětří',97,283,white,18);center('Vítr',468,284,white,18);arrow(503,277,569,277,mint,4);
   report(['Stabilní vzduch kmitá za hřebenem. Ve výstupu může vzniknout čočka, v sestupu se opět vypaří.','Rotující vzduch pod první závětrnou vlnou může způsobit mimořádně silnou turbulenci.','Stejný profil proudění bez oblaků. Při posuzování rizika zkontroluj i výškový vítr a stabilitu vrstvy.'][i]);
  },1);return;
 }
 if(key==='uwBurst'){
  options(['Před čelem','Pod sestupem','Za jádrem'],i=>{
   reset();oval(302,42,198,28,gray);oval(292,33,138,27,light);
   for(let j=0;j<13;j++)line(221+14*j,74,201+14*j,205,'#325673',2);
   for(let x of [235,300,365])arrow(x,83,x,211,blue,5);
   line(12,265,588,265,'#507768',8);
   arrow(283,239,42,239,blue,5);arrow(317,239,560,239,blue,5);
   arrow(27,95,145,95,gold,3);center('Směr letu',86,79,gold,16);
   plane([107,300,501][i],[166,155,204][i],.91);
   fit(['Protivítr může krátce zesílit','Sestup strhává letadlo dolů','Zadní vítr snižuje rychlost vůči vzduchu'][i],302,red,20);
   report(['Pilot může nejdřív zaznamenat nečekaný přírůstek rychlosti. Výtok se šíří proti němu.','Silný sestup může překonat schopnost letadla stoupat. Jde o výukový řez nebezpečím, průlet neplánuj.','Při přechodu do zadního větru může rychlost vůči vzduchu rychle klesat. Skutečný průběh závisí na poloze a stáří výtoku.'][i]);
  });return;
 }
 if(key==='uwTaf'){
  const time=control(controls,'Přílet 25. dne',12,21,.5,14,' UTC',paint);
  const clock=t=>Math.floor(t)+(t%1?'.30':'.00');
  const x=t=>166+44*(t-12);
  function paint(){
   reset();const t=time.value;
   fit('Přílet v '+clock(t)+' UTC',33,white,23);
   for(let h=12;h<=21;h++)center(String(h),x(h),77,light,16);
   const rows=[['Platnost',12,21],['Přeháňky',13,16],['Změna větru',16,18],['Bouřka 30 %',18,21]];
   rows.forEach(([s,a,b],j)=>{
    const y=108+j*40,c=t>=a&&t<b?(j===3?red:mint):gray;
    label(s,16,y+6,c,'left',18);rect(x(12),y-6,396,12,slate);rect(x(a),y-7,x(b)-x(a),14,c);
   });
   line(x(t),86,x(t),250,gold,3);
   fit(t===21?'Konec platnosti':t<16?'240° / 8 kt':t<18?'Přechod na 310° / 14 G 24 kt':'310° / 14 G 24 kt',291,gold,22);
   const why=t===21?'Platnost právě skončila. Potřebuješ předpověď pro další období.':t<13?'Výchozí stav. Dohlednost alespoň 10 km, SCT ve 3 000 ft.':t<16?'Dočasně mohou přijít přeháňky se 4 km a BKN ve 1 400 ft s Cb.':t<18?'V tomto okně se má změnit vítr. Není určeno, v které minutě se stočí a zesílí.':'Změna větru má být dokončená. S pravděpodobností 30 % může přechodně nastat bouřka s deštěm, 3 km a BKN ve 1 000 ft s Cb.';
   report(clock(t)+' UTC. '+why);sync();
  }
  function sync(){
   const t=clock(time.value)+' UTC';
   controls.children[0].children[1].textContent=t;
   controls.children[0].children[2].setAttribute('aria-valuetext',t);
  }
  paint();
 }
}

// ULL · Motory, vrtule a přístroje. All exercise values are illustrative.
function ullEngines(el,key,data){
  if(key==='ueQuiz')return ullRules(el,'urFlight',data);
  if(key==='ueCompass')return ullNavigation(el,'unCompass');
  const shared={ueCam:'usCam',ueLayout:'usProp',ueFuel:'usFuel'};
  if(shared[key])return structureDemo(el,shared[key]);
  const names={
    ueCrank:'Stejná poloha kliky, jiná pracovní doba',ueTwo:'Co se při dvoutaktu děje pod pístem?',
    ueCool:'Dvě cesty tepla do okolí',ueCarb:'Od plovákové komory ke škrticí klapce',
    ueGear:'Jak rychle se pohybuje konec listu?',ueStress:'Jak roste odstředivé zatížení listu?',
    ueTwist:'Jak se liší kořen a konec listu?',ueModes:'Co se stane s pevnou vrtulí při stejném plynu?',
    ueGov:'Kdy regulátor udrží otáčky?',ueBlades:'Kolikrát za sekundu tudy projde list?',
    ueAlt:'Přečti všechny tři ručičky',ueVsi:'Jak rychle se ustálí ručička variometru?',
    ueVenturi:'K čemu slouží podtlak v hrdle?',ueAtt:'Přečti polohu letadla podle horizontu'
  };
  if(!names[key])return;
  const {g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,plane,options}=trainingFigure(el,names[key]);
  const r=Math.PI/180;
  const stat=(x,y,t,v,c=mint)=>{center(t,x,y,light,18);center(v,x,y+34,c,24)};
  const slide=(spec,presets,draw)=>{
    const row=add(controls,'div','tb-presets');
    const paint=()=>{reset();draw(...ls.map(e=>e.value))};
    const ls=spec.map(v=>control(controls,...v,paint));
    for(const [s,...values] of presets)button(row,s,()=>{ls.forEach((v,j)=>v.value=values[j]);paint()});
    paint();
  };
  const pick=(ls,draw,start=0)=>options(ls,j=>{reset();draw(j)},start);
  function circle(x,y,radius,c,w=2){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.stroke()}
  function pipe(y){
    poly([[35,y-65],[137,y-65],[211,y-29],[263,y-29],[365,y-65],[562,y-65],[562,y+65],[365,y+65],[263,y+29],[211,y+29],[137,y+65],[35,y+65]],slate);
    for(const d of [-1,1]){
      const nodes=[[35,65],[137,65],[211,29],[263,29],[365,65],[562,65]];
      nodes.slice(1).forEach(([x,v],i)=>line(nodes[i][0],y+d*nodes[i][1],x,y+d*v,light,4));
    }
  }
  if(key==='ueCrank'){
    slide([['Úhel otočení kliky',0,720,5,90,'°']],[['Sání',90],['Komprese',270],['Expanze',450],['Výfuk',630],['Horní úvrať',360],['Dolní úvrať',540]],a=>{
      const j=Math.floor(a/180)%4,x=150+40*Math.sin(a*r),y=221-40*Math.cos(a*r),p=y-Math.sqrt(112**2-(x-150)**2);
      const c=[blue,gold,red,gray][j],title=['Sání','Komprese','Expanze','Výfuk'][j];
      rect(95,32,110,p-44,c+'68');
      line(95,32,95,170,light,6);line(205,32,205,170,light,6);line(95,32,205,32,light,6);
      if(j===0)arrow(119,8,119,51,blue,5);if(j===3)arrow(181,51,181,8,gray,5);
      rect(99,p-12,102,24,white);rect(99,p-7,102,3,slate);
      circle(150,221,40,slate,4);line(x,y,150,p,light,10);line(150,221,x,y,gold,13);dot(150,p,dark,6);dot(x,y,blue,7);dot(150,221,white,7);
      if(a%180)arrow(239,p+(j%2?25:-25),239,p+(j%2?-25:25),c,5);
      stat(427,43,'Otočení kliky',a+'°',gold);stat(427,138,a%180?'Fáze cyklu':'Začíná další doba',title,c);
      const move=a%180?(j%2?'Nahoru':'Dolů'):(a%360?'Dolní úvrať':'Horní úvrať');
      stat(427,231,'Píst',move,white);center('Kliková hřídel',150,302,light,18);
      report(a+'° · '+title+'. '+[ 'Čerstvá náplň proudí do válce.','Zmenšující se prostor stlačuje náplň.','Rozpínající se plyny přes ojnici roztáčejí kliku.','Píst vytlačuje spaliny z válce.'][j]+' Zjednodušené časování po 180°. V úvrati je rychlost pístu nulová.');
    });
  }else if(key==='ueTwo'){
    pick(['Nahoru','Dolů','Výměna náplně'],j=>{
      const p=[72,95,177][j];
      rect(117,29,146,224,'#13314d');rect(117,29,146,p-29,j===0?'#846331':'#904d39');
      line(117,29,263,29,white,5);line(117,29,117,146,white,5);line(263,29,263,117,white,5);
      line(117,176,117,231,white,5);line(263,148,263,253,white,5);line(117,253,263,253,white,5);
      for(const y of [117,148])line(263,y,348,y,gray,3);
      for(const [x,y,z] of [[52,146,228],[82,176,200]]){line(117,y,x,y,light);line(x,y,x,z,light);line(x,z,117,z,light)}
      rect(116,p,148,29,white);dot(190,p+14,slate,7);
      if(j===2){
        arrow(137,214,67,214,blue,5);arrow(67,211,67,162,blue,5);arrow(70,161,158,161,blue,5);arrow(158,161,173,81,blue,5);
        arrow(211,132,333,132,red,5);
      }else{
        rect(116,p+29,6,74,light);rect(258,p+29,6,74,light);
        arrow(190,p+(j?13:45),190,p+(j?48:13),gold,5);
        if(!j)arrow(40,243,156,243,blue,5);
      }
      center('Kliková skříň',190,292,blue,20);
      stat(457,53,'Nad pístem',['Komprese','Expanze','Výplach'][j],j?red:gold);
      stat(457,176,'Pod pístem',['Sání','Stlačování','Přepouštění'][j],blue);
      report(['Píst stoupá. Ve válci stlačuje náplň a dole nasává další dávku.','Po zapálení píst klesá. Pod ním se nová dávka stlačuje. Výfuk se začne otevírat jako první.','Výfuk vpravo už je otevřený. Modrá šipka ukazuje čerstvou náplň z přepouštěcího kanálu vlevo.'][j]+' Schéma toku bez klikového mechanismu.');
    });
  }else if(key==='ueCool'){
    pick(['Za letu','Slabý proud vzduchu','Bez oběhu kapaliny'],j=>{
      rect(120,51,143,69,j===2?'#8f4036':'#6d4237');center('Hlavy',192,94,white);
      rect(140,126,102,117,slate);
      for(let y=133;y<245;y+=12)line(120,y,264,y,light,5);
      for(const y of [157,190,223]){
        arrow(20,y,j===1?73:111,y,blue,4);arrow(272,y,j===1?318:380,y,j===1?red:gold,4);
      }
      rect(411,48,93,175,slate);for(let x=422;x<504;x+=10)line(x,55,x,215,light,4);
      line(262,65,412,65,red,5);line(412,108,262,108,blue,5);
      if(j!==2){arrow(304,65,372,65,red,5);arrow(372,108,304,108,blue,5)}
      else{line(321,44,352,122,gold,6);line(352,44,321,122,gold,6)}
      for(const y of [145,180,215])arrow(387,y,j===1?439:568,y,blue,4);
      center('Kapalina',331,30,light,18);center('Válce a žebra',190,283,white);center('Chladič',458,283,white);
      report(['Teplo válců přebírá vzduch přímo. Z hlav proudí ohřátá kapalina k chladiči a ochlazená se vrací.','Při slabém proudění je omezen odvod tepla ze žeber i z chladiče, přestože kapalina obíhá.','Teplo hlav se k chladiči nepřenáší běžným oběhem. Samotné proudění přes žebra válců tuto závadu nevyřeší.'][j]+' Ukázka kombinovaného chlazení bez olejového okruhu.');
    });
  }else if(key==='ueCarb'){
    pick(['Otevřeno','Přivřeno','Námraza'],j=>{
      pipe(121);arrow(38,121,146,121,blue,5);arrow(163,108,304,108,blue,4);
      center('Vzduch',89,34,blue);center('Hrdlo',234,66,light,19);center('Klapka',442,35,white);
      rect(130,203,159,78,slate);rect(134,233,151,44,'#846331');rect(152,226,48,14,gold);
      line(237,262,237,131,gold,8);arrow(237,141,273,120,gold,4);
      for(let i=0;i<6;i++)dot(276+i*12,113+(i%3)*10,gold,3);
      const a=(j===0?0:64)*r,dx=63*Math.cos(a),dy=63*Math.sin(a);
      line(442-dx,121-dy,442+dx,121+dy,white,8);dot(442,121,dark,6);
      if(j===2){line(442-dx,121-dy,442+dx,121+dy,blue,17);line(442-dx,121-dy,442+dx,121+dy,white,6);line(383,61,439,61,blue,10);line(444,181,504,181,blue,10)}
      arrow(500,98,j===2?519:564,98,j===2?red:mint,4);
      center('Plováková komora',209,306,gold,18);
      stat(445,234,'Průchod směsi',['Volný','Omezený','Zúžený ledem'][j],j===2?red:mint);
      report(['Nižší statický tlak v hrdle umožní přívod paliva tryskou. Plovák udržuje hladinu.','Klapka omezuje plnění. I tenká vrstva ledu pak může zabrat velkou část volného průřezu.','Led na klapce a stěnách dále škrtí proudění. Zhoršení bývá pozvolné.'][j]+' Schéma hlavní trysky, bez volnoběžného okruhu.');
    });
  }
  else if(key==='ueGear'){
    slide([['Motor',3000,5500,100,4800,' ot/min'],['Převod',2,3,0.01,2.43,''],['Průměr vrtule',140,190,5,170,' cm']],[['2,43',4800,2.43,170],['2,27',4800,2.27,170],['Delší listy',4800,2.43,185]],(n,i,d)=>{
      const rpm=n/i,v=Math.PI*d/100*rpm/60;
      const wheel=(cx,R,c)=>{
        dot(cx,141,slate,R-4);circle(cx,141,R-3,c,4);
        for(let j=0;j<Math.round(R*.55);j++){
          const a=j*2*Math.PI/Math.round(R*.55);
          line(cx+(R-4)*Math.cos(a),141+(R-4)*Math.sin(a),cx+(R+2)*Math.cos(a),141+(R+2)*Math.sin(a),c,3);
        }
        dot(cx,141,dark,12);dot(cx,141,c,6)
      };
      wheel(60,33,gold);wheel(93+33*i,33*i,blue);
      center('Motor',60,71,gold,18);center('Převod '+fmt(i,2),164,282,light);
      stat(448,40,'Motor',fmt(n,0)+' ot/min',gold);
      stat(448,137,'Vrtule',fmt(rpm,0)+' ot/min',blue);
      stat(448,235,'Obvodová rychlost',fmt(v,1)+' m/s');
      report(fmt(n,0)+' ÷ '+fmt(i,2)+' = '+fmt(rpm,0)+' ot/min po zaokrouhlení. Špička urazí za otáčku '+fmt(Math.PI*d/100,2)+' m. Výpočet nezahrnuje dopřednou rychlost letadla.');
    });
  }else if(key==='ueStress'){
    slide([['Relativní otáčky',80,110,1,110,' %']],[['−10 %',90],['Výchozí',100],['+10 %',110]],n=>{
      const load=n*n/100;
      for(const [j,t,v,c] of [[0,'Otáčky',n,blue],[1,'Odstředivé zatížení',load,gold]]){
        const y=76+j*121;label(t,51,y,c);line(51,y+38,451,y+38,slate,23);line(51,y+38,51+3.2*v,y+38,c,23);center(fmt(v,2)+' %',525,y+45,c,21);
      }
      line(371,63,371,262,white,2,[5,6]);center('Základ 100 %',371,295,white,18);
      report('Při '+n+' % otáček je odstředivé zatížení '+fmt(load,2)+' % původní hodnoty. Počítáme se stejnou hmotností a poloměrem. Jde o poměr k výchozím otáčkám, nikoli k povolené mezi.');
    });
  }else if(key==='ueTwist'){
    slide([['Vzdálenost od osy',30,100,1,60,' % R']],[['Blíž k náboji',30],['Polovina',50],['Tři čtvrtiny',75],['Konec',100]],f=>{
      const u=2*Math.PI*.85*(f/100)*2000/60,a=Math.atan2(40,u),b=a+5*r,x=35+3.1*f;
      poly([[35,42],[110,26],[300,32],[345,44],[345,64],[110,89],[35,68]],slate);dot(35,55,gray,20);line(x,20,x,93,gold,5);
      const ox=47,oy=263;
      line(ox,oy,362,oy,light,2,[4,5]);arrow(ox,oy,ox+u*1.65,oy,blue,4);arrow(ox+u*1.65,oy,ox+u*1.65,oy-66,mint,4);
      arrow(ox,oy,ox+u*1.65,oy-66,white,3);
      line(ox,oy,ox+203*Math.cos(b),oy-203*Math.sin(b),gold,5);
      center('Obvodová složka',183,297,blue,18);
      stat(479,38,'Obvodová rychlost',fmt(u,1)+' m/s',blue);stat(479,136,'Úhel přítoku',fmt(a/r,1)+'°',white);stat(479,232,'Nastavení listu',fmt(b/r,1)+'°',gold);
      report('Řez v '+f+' % poloměru, 2 000 ot/min, poloměr 0,85 m. Zelená je osová složka 40 m/s. Bílá ukazuje směr výsledného pohybu řezu vůči vzduchu. Žlutá tětiva má o 5° větší úhel. Protékající vzduch míří proti směru pohybu.');
    });
  }else if(key==='ueModes'){
    pick(['Zpomalení','Ustálený let','Zrychlení'],j=>{
      const a=[-16,0,16][j]*r,dy=125*Math.tan(a);
      line(25,145,331,145,slate,2,[5,7]);arrow(32,145-dy,322,145+dy,blue,3);plane(164,145,1.73,a);
      center('Pevné nastavení listu',176,246,white,19);
      stat(452,43,'Rychlost letu',['Klesá','Stálá','Roste'][j],blue);
      stat(452,139,'Zatížení vrtule',['Roste','Stálé','Klesá'][j],gold);
      stat(452,235,'Otáčky',['Mohou klesat','Stálé','Mohou růst'][j]);
      report(['Při zpomalení ve stoupání nejprve roste náběh listu. Vrtule vyžaduje vyšší moment.','Při ustáleném režimu jsou moment motoru a odporový moment vrtule v rovnováze.','Při zrychlení v klesání se náběh listu nejprve zmenší. Vrtule se může roztočit rychleji.'][j]+' Typická tendence v běžném pracovním rozsahu. Předpokládáme stejnou přípusť a malou změnu výšky.');
    },1);
  }else if(key==='ueGov'){
    pick(['Nad zvolenými','Pod zvolenými','Na dorazu'],j=>{
      const b=[39,16,45][j],a=j===2?45:27;
      for(const [i,t,c] of [[0,a,light],[1,b,gold]]){
        const dx=141*Math.cos(t*r),dy=141*Math.sin(t*r);
        line(178-dx,158+dy,178+dx,158-dy,c,i?10:4,i?[]:[6,6]);
      }
      line(26,158,324,158,slate,2,[4,5]);dot(178,158,white,8);center('Původní tětiva',171,32,light,18);center('Nová poloha',172,300,gold,19);
      stat(452,44,'Úhel listu',['Větší','Menší','Už se nezvětší'][j],gold);
      stat(452,140,'Zatížení',['Vzroste','Klesne','Omezené'][j],white);
      stat(452,234,'Otáčky',['Klesají k cíli','Rostou k cíli','Mohou růst'][j],j===2?red:mint);
      report(['Otáčky mají tendenci růst. Regulátor zvětší nastavení listu, aby vrtule pohltila větší moment.','Otáčky mají tendenci klesat. Regulátor zmenší nastavení a odlehčí vrtuli.','Na dorazu velkého úhlu už regulátor nedokáže dalším přestavením růst otáček zastavit. Obě čáry se překrývají.'][j]+' Schéma normálního letového rozsahu.');
    });
  }else if(key==='ueBlades'){
    pick(['Dva listy','Tři listy','Čtyři listy'],j=>{
      const n=j+2;circle(160,160,130,slate,3);
      for(let i=0;i<n;i++){
        g.save();g.translate(160,160);g.rotate(i*2*Math.PI/n);poly([[-8,0],[-21,-75],[-13,-125],[3,-129],[14,-83],[8,0]],blue);g.restore()
      }
      line(160,13,160,87,gold,4);dot(160,160,white,21);dot(160,160,slate,12);
      stat(448,45,'Otáčky','2 000 ot/min',blue);stat(448,142,'Listů za otáčku',n,gold);stat(448,237,'Frekvence průchodu',fmt(n*2000/60,1)+' Hz');
      report('Žlutá čára značí sledované místo. '+n+' × 2 000 ÷ 60 = '+fmt(n*2000/60,1)+' průchodů za sekundu. Rychlost špiček při stejném průměru a otáčkách zůstává stejná.');
    });
  }
  else if(key==='ueAlt'){
    slide([['Výška na stupnici',0,15000,20,2500,' ft']],[['2 500 ft',2500],['3 500 ft',3500],['12 500 ft',12500],['Těsně před',2980],['Těsně za',3020]],h=>{
      circle(161,159,141,slate,6);
      const pt=(a,d)=>[161+Math.sin(a)*d,159-Math.cos(a)*d];
      for(let i=0;i<50;i++){
        const a=i/50*2*Math.PI;
        line(...pt(a,133),...pt(a,i%5?126:119),light,i%5?1:3);
        if(i%5===0){const [x,y]=pt(a,101);center(String(i/5),x,y+7,white,22)}
      }
      const parts=[[100000,44,gold,12],[10000,76,blue,8],[1000,117,white,4]];
      for(const [i,[div,len,c,w]] of Array.from(parts.entries()).reverse()){
        const a=h/div*2*Math.PI;
        line(...pt(a,-9),...pt(a,len),c,w);
        const t=Math.floor(h/(div/10))%10;
        label(['Desetitisíce','Tisíce','Stovky a dílky'][i],338,48+56*i,c,'left',18);
        center(fmt(i===2?h%1000:t*(div/10),0),526,49+56*i,c,21);
      }
      dot(161,159,dark,11);dot(161,159,white,5);stat(451,221,'Celkem',fmt(h,0)+' ft');center('≈ '+fmt(h*.3048,0)+' m',451,289,light,19);
      report(fmt(h,0)+' ft. Zlatá ukazuje desetitisíce, modrá tisíce a bílá stovky. Malý dílek dlouhé ručičky je 20 ft. U pomalejších ručiček čti poslední dosaženou číslici ve směru hodinových ručiček.');
    });
  }else if(key==='ueVsi'){
    slide([['Čas od začátku',0,35,1,16,' s'],['Svislá rychlost do 15. sekundy',-1000,1000,100,500,' ft/min']],[['Začátek',1,500],['Stoupání',12,500],['Srovnání',16,500],['Po ustálení',32,500],['Klesání',12,-800]],(t,v)=>{
      const shown=s=>v*(1-Math.exp(-Math.min(s,15)/3))*Math.exp(-Math.max(0,s-15)/3);
      const x=s=>48+s*14.5,y=a=>179-a*.09,actual=t<15?v:0;
      stat(145,24,'Skutečný průběh',fmt(actual,0)+' ft/min',blue);stat(453,24,'Údaj přístroje',fmt(shown(t),0)+' ft/min',gold);
      line(48,80,48,276,slate);line(48,179,560,179,light,2,[4,5]);
      for(let i=0;i<=35;i+=5){line(x(i),79,x(i),276,slate,1);center(i+' s',x(i),301,light,16)}
      line(x(0),y(v),x(15),y(v),blue,4);line(x(15),y(v),x(15),y(0),blue,4);line(x(15),y(0),x(35),y(0),blue,4);
      for(let k=1;k<=140;k++)line(x((k-1)/4),y(shown((k-1)/4)),x(k/4),y(shown(k/4)),gold,3);
      line(x(t),82,x(t),273,white,2);dot(x(t),y(actual),blue,8);dot(x(t),y(shown(t)),gold,6);
      report('V čase '+t+' s je skutečná svislá rychlost '+actual+' ft/min, přístroj ukazuje asi '+fmt(shown(t),0)+' ft/min. Po 15 sekundách letadlo přechází do vodorovného letu. Model s časovou konstantou 3 s ukazuje princip zpoždění. Skutečná odezva závisí na přístroji.');
    });
  }else if(key==='ueVenturi'){
    pick(['Bez proudění','Za letu','Ucpané vedení'],j=>{
      pipe(105);
      line(240,136,240,244,light,9);line(240,244,335,244,light,9);
      circle(384,244,46,light,4);dot(384,244,blue,8);
      for(let i=0;i<6;i++)line(384,244,384+34*Math.cos(i*r*60),244+34*Math.sin(i*r*60),j===1?mint:gray,6);
      if(j){arrow(60,106,135,106,blue,4);arrow(161,106,311,106,blue,4);arrow(404,106,530,106,blue,4)}
      if(j===1){arrow(529,244,438,244,mint,4);arrow(322,244,255,244,mint,4);arrow(240,221,240,128,mint,4)}
      if(j===2){line(219,180,261,218,red,7);line(261,180,219,218,red,7)}
      center(j?'Nižší tlak':'Okolní tlak',238,51,gold,19);center('Rotor',501,216,light,19);
      stat(116,218,'Pohon',j===1?'Funguje':'Chybí',j===1?mint:red);
      report(['Bez proudu v hrdle není tlakový rozdíl, který by poháněl rotor.','Vzduch proudí z okolí přes přístroj do hrdla s nižším tlakem. Zelené šipky ukazují směr proudění přes rotor.','I při proudu vzduchu v hrdle může být přívod podtlaku k přístroji neúčinný. Rotor postupně ztrácí otáčky.'][j]);
    });
  }else if(key==='ueAtt'){
    slide([['Náklon (− vlevo, + vpravo)',-60,60,5,30,'°'],['Podélný sklon',-20,20,1,0,'°']],[['A',0,0],['B',0,8],['C',0,-6],['D',-30,0],['E',30,0],['F',-30,8],['G',60,8],['H',-20,-6]],(b,p)=>{
      g.save();g.translate(160,161);g.beginPath();g.arc(0,0,131,0,Math.PI*2);g.clip();
      g.rotate(-b*r);g.translate(0,p*3);
      rect(-205,-210,410,210,'#246f9b');rect(-205,0,410,210,'#8b5336');
      line(-160,0,160,0,white,4);
      for(let j=-30;j<=30;j+=5)if(j){
        const w=j%10?14:33;line(-w,j*3,w,j*3,white,2);if(w>14)center(Math.abs(j),w+20,j*3+5,white,14)
      }
      g.restore();
      circle(160,161,134,slate,6);
      for(const a of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){
        const v=a%30===0?114:122;line(160+131*Math.sin(a*r),161-131*Math.cos(a*r),160+v*Math.sin(a*r),161-v*Math.cos(a*r),white,3);
      }
      const mx=160+146*Math.sin(b*r),my=161-146*Math.cos(b*r);
      line(mx,my,160+133*Math.sin(b*r),161-133*Math.cos(b*r),gold,6);
      for(const c of [dark,gold])for(const d of [-1,1]){
        const w=c===dark?11:6;
        line(160+92*d,161,160+35*d,161,c,w);line(160+35*d,161,160+35*d,174,c,w);
      }
      dot(160,161,dark,8);dot(160,161,gold,5);
      const bank=b?Math.abs(b)+'° '+(b<0?'vlevo':'vpravo'):'0°',pitch=p?Math.abs(p)+'° '+(p>0?'nahoru':'dolů'):'0°';
      stat(448,49,'Náklon',bank,gold);stat(448,144,'Příď',pitch,white);
      center('Sleduj žlutá křídla',448,261,light,19);center('vůči bílé čáře.',448,285,light,19);
      report('Náklon '+bank+', podélný sklon '+pitch+'. '+(b?'Níže je '+(b<0?'levé':'pravé')+' křídlo. ':'Křídla jsou vodorovně. ')+(p?'Střed symbolu leží '+(p>0?'nad':'pod')+' čárou horizontu.':'Střed symbolu leží na horizontu.')+' Samotný sklon neurčuje svislou rychlost.');
    });
  }
}

// ULL radio procedures. Scans, choices and solutions come from the user's textbook.
function ullComScan(root,row,q,source,pictures){
  scanButton(root,row,q,source,pictures,src=>{
    const dlg=add(root,'dialog','tb-zoom');
    dlg.setAttribute('aria-label','Zadání '+q.code);
    const bar=add(dlg,'div','tb-presets');
    Object.assign(bar.style,{alignItems:'center',padding:'8px 12px',color:'#e6f4ff'});
    add(bar,'b','',q.code);
    let enlarged=false;
    const zoom=button(bar,'Zvětšit',()=>{
      enlarged=!enlarged;
      img.style.width=enlarged?'max(760px, 145%)':'100%';
      zoom.textContent=enlarged?'Celý obrázek':'Zvětšit';
      zoom.setAttribute('aria-pressed',String(enlarged));
      wrap.scrollLeft=0;
    });
    zoom.style.margin='0 0 0 auto';zoom.setAttribute('aria-pressed','false');
    const close=button(bar,'Zavřít',()=>dlg.close());close.style.margin='0';
    const wrap=add(dlg,'div');wrap.style.width='min(95vw, 950px)';wrap.style.overflowX='auto';
    const img=add(wrap,'img');img.src=src;img.alt=q.code+' · '+q.q;
    Object.assign(img.style,{width:'100%',maxWidth:'none',maxHeight:'none',touchAction:'auto'});
    const form=add(dlg,'div','tb-presets');form.style.padding='12px 14px';form.style.alignItems='center';
    const msg=add(dlg,'div');msg.setAttribute('role','status');
    Object.assign(msg.style,{margin:'0 16px',color:'#b8d7f0',lineHeight:'1.45'});
    const answer=add(dlg,'p','tb-practice',q.a);
    Object.assign(answer.style,{margin:'12px 16px 18px',lineHeight:'1.6'});
    const selectable=['A','B','C'].includes(q.choice);
    const choices=selectable?['A','B','C'].map(letter=>{
      const b=button(form,letter,()=>paint(true,letter));
      b.style.margin='0';b.style.minWidth='46px';b.style.minHeight='44px';
      b.setAttribute('aria-label','Odpověď '+letter);return b;
    }):[];
    const reveal=button(form,'Ukázat řešení',()=>paint(answer.hidden));
    reveal.style.margin='0 0 0 auto';
    function paint(show,selected){
      for(const b of choices)b.setAttribute('aria-pressed',String(selected===b.textContent));
      answer.hidden=!show;
      reveal.setAttribute('aria-expanded',String(show));
      reveal.textContent=show?'Skrýt řešení':'Ukázat řešení';
      msg.textContent=selected?(selected===q.choice?'Správně.':'Tvoje volba je '+selected+'. Správně je '+q.choice+'.'):
        show?'Vysvětlení ke skenu '+q.code:selectable?'Vyber A, B nebo C podle skenu.':'Bez hodnocení. Porovnej zadání s vysvětlením a současným postupem.';
      msg.style.color=selected?(selected===q.choice?mint:gold):'#b8d7f0';
      if(show)answer.scrollIntoView?.({block:'nearest'});
    }
    paint(false);
    dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
    dlg.onclose=()=>dlg.remove();dlg.showModal();close.focus();
  });
}
function ullComDemo(el,key,data){
  if(key==='ucQuiz')return ullRules(el,'urFlight',data);
  const title={
    ucPress:'Co se opravdu dostane do éteru?',
    ucZone:'Letíš ve třídě G. Co ještě potřebuješ zjistit?',
    ucDigits:'Stejné číslice, jiná výslovnost',
    ucWords:'Co máš udělat po posledním slově?',
    ucGround:'Kde je letadlo vůči vyčkávacímu místu?',
    ucCircuit:'Dráha 27 · kde právě hlásíš polohu?',
    ucTransit:'Dvě hlášení popisují jedinou trať',
    ucEmergency:'Sestav zprávu pro stanoviště na zemi',
    ucIntercept:'Následovat, nebo pokračovat ve vlastním letu?'
  }[key];
  if(!title)return;
  const {out,g,line,arrow,label,dot,controls,white,light,slate,dark,reset,center,rect,poly,report,options}=trainingFigure(el,title);
  out.setAttribute('aria-live','polite');
  const r=Math.PI/180;
  const pick=(ls,draw,start=0)=>options(ls,j=>{reset();draw(j)},start);
  const fit=(s,x,y,limit,c=white,sz=22)=>{
    g.font='600 '+sz+'px system-ui';g.fillStyle=c;g.textAlign='center';g.fillText(s,x,y,limit);
  };
  function circle(x,y,radius,c,w=2,dashes=[]){
    g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dashes);g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.stroke();g.setLineDash([]);
  }
  function top(x,y,hdg,c=mint,k=.65){
    g.save();g.translate(x,y);g.rotate(hdg*r);g.scale(k,k);
    poly([[0,-40],[5,-34],[6,-10],[39,-5],[39,4],[5,4],[3,26],[14,29],[14,34],[-14,34],[-14,29],[-3,26],[-5,4],[-39,4],[-39,-5],[-6,-10],[-5,-34]],c);
    poly([[-4,-13],[0,-17],[4,-13],[4,-6],[-4,-6]],slate);
    g.restore();
  }
  function runway(x,y,w=182){
    rect(x-w/2,y-14,w,28,slate);
    line(x-w/2+30,y,x+w/2-30,y,light,2,[10,7]);
    line(x-w/2,y-14,x+w/2,y-14,gray);line(x-w/2,y+14,x+w/2,y+14,gray);
    center('09',x-w/2+16,y+6,white,16);center('27',x+w/2-16,y+6,white,16);
  }
  function north(x,y){arrow(x,y+24,x,y-6,light,2);center('N',x,y-12,light,17)}
  if(key==='ucPress'){
    pick(['Pozdní stisk','Celá zpráva','Předčasné puštění','Zaseknuté PTT'],j=>{
      const from=[181,26,26,26][j],to=[526,526,375,590][j];
      center('Co říkáš do mikrofonu',300,29,light,19);
      const parts=['Delta RADIO','OK-EUI21','finále','dráhy 27'];
      const blocks=[55,185,305,392,506];
      parts.forEach((s,i)=>{
        const x=blocks[i],w=blocks[i+1]-x-6,heard=x>=from&&x+w<=to;
        rect(x,49,w,56,slate);fit(s,x+w/2,85,w-10,white,19);
        rect(x,199,w,54,heard?'#164b49':'#542e38');fit(heard?s:'…',x+w/2,233,w-9,heard?mint:red,19);
      });
      line(15,152,585,152,slate,3);
      rect(from,134,to-from,36,j===3?'#793a3b':'#1f5477');center('PTT  ·  vysílání',(from+to)/2,159,j===3?red:blue,18);
      for(const x of [from,to])line(x,42,x,261,gold,2,[5,6]);
      center(['Chybí oslovení','Zpráva je celá','Chybí označení dráhy','Kanál zůstává obsazený'][j],300,296,j===1?mint:gold,21);
      report(['Stanice uslyší značku a polohu, ale chybí jí oslovení. Stiskni PTT ještě před prvním slovem.','Obě žluté čáry leží mimo řeč. Po posledním slově tlačítko pusť a přejdi na poslech.','Slova „dráhy 27“ se ztratila. Na letišti s více dráhami může být taková zpráva matoucí.','Indikace vysílání nepřestala ani po domluvení. Vysílač může bránit vysílání ostatních a ty je nemusíš slyšet.'][j]+' Časová osa je schematická.');
    },1);
  }else if(key==='ucZone'){
    const rows=[
      ['G','Volný úsek VFR','Bez dalšího požadavku','Samotná třída G v tomto příkladu spojení nevyžaduje. Dál sleduj hranice prostorů a provoz.'],
      ['ATZ','Neřízené letiště','Před vstupem ohlas polohu','U ULL s rádiem se představ a předej typ, výšku i záměr. Prověř další podmínky, vysílej a poslouchej i mimo dobu služby.'],
      ['RMZ','Povinné rádio','Volej už před hranicí','Počáteční volání zahrnuje volanou stanici, značku, druh letadla, polohu, hladinu, úmysly a další předepsané informace. Dodrž požadavek na poslech a spojení.'],
      ['D','Řízený prostor','Vyžaduje povolení ATC','Přechod z G do D. Zůstaň mimo D, dokud nemáš výslovné povolení. Naplánuj změnu směru s předstihem.']
    ];
    pick(['Jen G','G a ATZ','G a RMZ','Z G do D'],j=>{
      const [id,name,action,s]=rows[j],c=[mint,blue,gold,red][j];
      center(name,300,38,white,24);line(30,231,565,231,slate,3);
      if(j){rect(285,63,269,165,c+'16');line(285,64,285,229,c,3,[7,5]);center('hranice',286,254,light,16)}
      center('G',98,107,gray,32);center(id,417,161,c,46);
      top(94,168,90);arrow(139,168,j?255:340,168,c,4);
      if(j===1)runway(420,198,130);
      center(action,300,300,c,23);report(s+' Schéma nerozhoduje o skutečných hranicích ani výškách.');
    },1);
  }else if(key==='ucDigits'){
    const rows=[
      ['Kurz','200°','DVA NULA NULA','TWO ZERO ZERO','U kurzu odděl každou ze tří číslic.'],
      ['Výška','200 ft','DVA STA STOP','TWO HUNDRED FEET','Zde jde o počet celých stovek stop.'],
      ['Kód SSR','2400','DVA ČTYRY NULA NULA','TWO FOUR ZERO ZERO','Kód netvoří celý tisíc. Zachovej každou číslici včetně obou nul.'],
      ['Výška','2 400 ft','DVA TISÍCE ČTYRY STA STOP','TWO THOUSAND FOUR HUNDRED FEET','Stejné číslice jako u sousedního kódu. Výšku vyslovíš po skupinách.'],
      ['QNH','1000 hPa','QNH JEDEN TISÍC','QNH ONE THOUSAND','Zvláštní případ nastavení 1 000 hPa.'],
      ['QNH','1009 hPa','QNH JEDNA NULA NULA DEVĚT','QNH ONE ZERO ZERO NINER','Nejde o rovný tisíc. Přečti i obě nuly.'],
      ['Čas UTC','10.04','JEDNA NULA NULA ČTYRY','ONE ZERO ZERO FOUR','Při možné záměně přidej i hodinu. Tečka odděluje hodiny a minuty.']
    ];
    pick(['Kurz 200','200 ft','SSR 2400','2 400 ft','QNH 1000','QNH 1009','Čas'],j=>{
      const [name,v,cs,en,why]=rows[j];
      center(name,300,34,light,20);center(v,300,111,gold,61);
      for(const [i,t] of [cs,en].entries()){
        const y=147+i*87;
        rect(14,y,572,73,slate+'80');center(i?'ENGLISH':'ČESKY',300,y+22,light,15);fit(t,300,y+55,549,i?blue:mint,25)
      }
      report(name+' '+v+' · '+cs+' / '+en+'. '+why);
    });
  }else if(key==='ucWords'){
    const pairs=[
      ['ČEKEJTE','STANDBY','Zůstaň na příjmu','Zavolá tě druhá stanice. Nezačínej požadovaný manévr jen na základě této odpovědi.'],
      ['OPAKUJTE','SAY AGAIN','Vyslov svou zprávu znovu','Druhé straně něco uniklo. Zopakuj požadovanou část svého vysílání.'],
      ['OPAKUJTE ZPRÁVU','READ BACK','Zopakuj, co jsi přijal','Druhá strana chce slyšet, jak jsi přijal její zprávu. Zopakuj ji v požadovaném rozsahu.'],
      ['OHLASTE FINÁLE','REPORT FINAL','Potvrď a ohlas ve správné chvíli','Potvrď požadavek. Finále ohlas, až na něm skutečně budeš.'],
      ['PŘEJDĚTE','CONTACT','Navaž další spojení','Zopakuj předaný kanál, ověř naladění a zavolej určenou stanici úplnou značkou.'],
      ['MONITORUJTE','MONITOR','Poslouchej','Zahaj poslech na určeném kanálu. Samotné MONITOR nevyžaduje úvodní zavolání.']
    ];
    pick(['Standby','Say again','Read back','Report','Contact','Monitor'],j=>{
      const [cs,en,act,s]=pairs[j];
      center('Slyšíš',300,34,light,21);
      rect(34,56,532,111,slate);center(cs,300,101,white,27);center(en,300,143,blue,24);
      arrow(300,178,300,222,gold,4);fit(act,300,275,565,mint,26);
      report(cs+' / '+en+'. '+s);
    },2);
  }
  else if(key==='ucGround'){
    pick(['Vyčkávám','Vstupuji','Vyjíždím','Uvolněno'],j=>{
      const y=[227,113,188,225][j],c=j===2?gold:mint;
      rect(155,57,90,201,slate);line(200,62,200,257,gold,2);
      runway(160,55,286);
      for(let i=0;i<4;i++)line(155,152+6*i,245,152+6*i,gold,3,i<2?[9,5]:[]);
      line(252,161,308,161,gold,2);
      label('Vyčkávací místo',320,167,gold,'left',20);
      label('K dráze',320,72,white,'left',22);arrow(280,124,280,84,light,2);
      label('Od dráhy',320,245,white,'left',22);arrow(280,191,280,239,light,2);
      top(200,y,j<2?0:180,c,.86);
      if(j===2)circle(200,y-26,21,red,3);
      fit(['Stojíš před čarou','Vstup už byl ohlášen','Ocas je ještě na hranici','Celé letadlo minulo čáru'][j],300,296,575,c,24);
      report(['Připraven k odletu. Před vstupem zkontroluj provoz. Stojíš na ploše neřízeného letiště Delta.','„Delta RADIO, OK-EUI21, vstupuji na dráhu 27.“ Ohlášení zaznělo před překročením čáry, po kontrole prostoru.','Po přistání vyjíždíš z dráhy. Uvolnění dráhy ještě nehlas. Ocas není venku.','Cessna je na finále, celé tvoje letadlo je nyní za příslušným vyčkávacím místem. „Delta RADIO, OK-EUI21, dráha 27 uvolněna.“'][j]);
    });
  }else if(key==='ucCircuit'){
    let right=0,pos=0;
    function draw(){
      reset();
      const side=right?'pravého':'levého',sgn=right?-1:1,dy=150+95*sgn;
      north(42,45);runway(209,150);
      if(pos!==3){
        const path=[[102,150],[81,150],[81,dy],[473,dy],[473,150],[306,150]];
        for(let i=1;i<path.length;i++)line(...path[i-1],...path[i],blue,3,[9,5]);
        arrow(160,dy,211,dy,blue,3);arrow(414,150,389,150,blue,3);
        if(!pos)line(300,150+17*sgn,300,dy, gold,2,[5,6]);
        if(pos===4){rect(166,141,32,18,red);arrow(210,119,112,119,gold,3)}
      }else arrow(571,150,309,150,blue,3);
      const [x,y,h]=[[300,dy,90],[473,150+sgn*54,right?180:0],[349,150,270],[512,150,270],[262,119,270]][pos];
      top(x,y,h);
      center(pos===3?'Přímé přiblížení':(right?'Pravý':'Levý')+' okruh',310,right?248:67,light,22);
      fit(['Po větru','Před poslední zatáčkou','Finále','V prodloužené ose','Průlet · dráha obsazena'][pos],300,305,565,mint,24);
      const msg=['po větru '+side+' okruhu dráhy 27','před poslední zatáčkou '+side+' okruhu dráhy 27','finále dráhy 27, úplné přistání','přímé přiblížení na dráhu 27','provádím průlet, pokračuji na další '+(right?'pravý':'levý')+' okruh dráhy 27'][pos];
      report('„Delta RADIO, OK-EUI21, '+msg+'.“ '+['Žlutá kolmice ukazuje úroveň praporků u začátku dráhy.','Do směru přistání budeš teprve zatáčet.','Teď už míříš přímo k prahu dráhy.','Polohy po větru a před poslední zatáčkou neletíš. Ohlas také finále.','Červeně je vyznačen jiný provoz. Oznam svůj záměr, jakmile to vedení letadla dovolí.'][pos]+' Schéma poloh, bez měřítka.');
    }
    options(['Levý okruh','Pravý okruh'],i=>{right=i;draw()});
    options(['Po větru','Před 4. zatáčkou','Finále','Přímé přiblížení','Průlet'],i=>{pos=i;draw()});
  }else if(key==='ucTransit'){
    pick(['Vstup a výstup','Poloha a trať'],j=>{
      const c=j?light:mint;
      circle(316,164,119,blue,2,[7,5]);runway(316,164,132);
      center('ATZ',316,249,blue,21);north(558,49);
      line(48,106,206,106,j?mint:light,2,[8,5]);
      arrow(209,106,423,106,mint,3);
      top(109,106,90);center('8 km SZ',97,65,j?mint:light,20);
      if(j)line(109,119,243,154,mint,2,[5,5]);
      dot(212,106,c,7);dot(420,106,c,7);
      center('Rybník',200,81,c,18);center('Most',439,81,c,18);
      if(!j){center('2 500 ft',193,138,c,18);center('2 500 ft',447,138,c,18)}
      else center('2 500 ft',316,96,mint,20);
      fit(j?'Severně od letiště k východu':'Rybník → most',300,313,570,mint,21);
      report('„Delta RADIO, OK-EUI21, ultralehké letadlo, 8 kilometrů severozápadně od letiště, 2 500 stop, průlet ATZ, '+(j?'severně od letiště po trati na východ, 2 500 stop.':'vstup u rybníka ve 2 500 stopách, výstup u mostu ve 2 500 stopách.')+'“ Body na hranici i trať jsou v obou případech stejné. Cvičné schéma bez měřítka.');
    });
  }else if(key==='ucEmergency'){
    let urgent=0,stage=0;
    const cases=[
      ['MAYDAY, MAYDAY, MAYDAY','Praha INFORMATION, OK-EUI21','vysazení motoru','nouzově přistávám do pole','4 km jižně od letiště Delta, 2 000 stop, kurz 270','dvě osoby na palubě'],
      ['PAN PAN, PAN PAN, PAN PAN','Praha INFORMATION, OK-EUI21','nevolnost cestujícího','odkláním na letiště Delta','6 km západně od letiště Delta, 2 500 stop, kurz 090','žádám zdravotnickou pomoc po přistání']
    ];
    const prompts=['Signál','Stanice a značka','Co se stalo','Co udělám','Poloha, výška a kurz','Další údaje'];
    const hints=['Už jsi na spojení s Praha INFORMATION. Kdo volá?','Popiš problém několika slovy.','Jaké je tvoje rozhodnutí?','Odkud voláš a kam směřuješ?','Co dalšího potřebuje stanice vědět?','Zkus zprávu říct znovu zpaměti. Přednost má vždy řízení letadla.'];
    function paint(){
      reset();
      const c=urgent?gold:red,parts=cases[urgent];
      parts.forEach((s,i)=>{
        const y=8+51*i,shown=i<=stage;
        rect(15,y,570,45,i===stage?slate:'#142a40');
        center(String(i+1),39,y+30,i===stage?mint:light,18);
        fit(shown?s:prompts[i],318,y+30,517,!shown?gray:i===0?c:i===stage?mint:white,21);
      });
      report(parts.slice(0,stage+1).join(', ')+'. '+hints[stage]);
    }
    options(['Tíseň · motor vysadil','Pilnost · stabilní cestující'],i=>{urgent=i;paint()});
    options(prompts,i=>{stage=i;paint()});
  }else if(key==='ucIntercept'){
    pick(['Výzva','Potvrzení','Následování','Uvolnění'],j=>{
      const rocking=(x,y,c)=>{
        for(const sign of [-1,1]){
          const a=x+sign*37;
          line(a-7,y+6,a,y+15,c,2);line(a,y+15,a+7,y+6,c,2);
          for(const d of [-1,0,1])line(a+sign*4,y-8,a+sign*12,y-8+d*8,c,2);
        }
      };
      center('Pohled shora',150,31,light,18);line(291,18,291,265,slate,2);
      if(j===3){
        line(142,149,142,100,gold,3);line(142,100,69,100,gold,3);
        arrow(209,167,209,59,mint,2);top(60,100,270,gold,.78);
      }else if(j===2){
        arrow(190,189,111,112,mint,3);arrow(107,108,58,66,gold,3);
        top(104,106,311,gold,.74);
      }else{
        top(109,99,0,gold,.8);if(j===0)rocking(109,99,gold);
      }
      top(209,211,j===2?317:0,mint,.8);if(j===1)rocking(209,211,mint);
      if(j===3){line(165,208,173,218,mint,3);line(245,207,253,197,mint,3)}
      const rows=[
        ['Kývá křídly','a nepravidelně bliká','Rozpoznej výzvu','k následování'],
        ['Čeká na potvrzení','mírně výše a vlevo','Kývej, nepravidelně','blikej a následuj'],
        ['Po potvrzení','mírně zatáčí','Následuj jej','v novém směru'],
        ['Ostře se odpoutá','ve stoupavé zatáčce','Zakývej křídly','a můžeš pokračovat']
      ][j];
      center('Zakročující letadlo',442,50,gold,21);center('Tvoje ULL',442,174,mint,21);
      rows.forEach((s,i)=>fit(s,442,[84,110,208,234][i],275,white,21));
      fit(['Následujte mě','Rozumím, provedu','Změna směru','Můžete pokračovat'][j],300,300,550,white,24);
      report(['Zakročující letadlo je obvykle mírně nad tebou, vpředu a vlevo. Sleduj kývání a nepravidelné blikání polohovými světly.','Tvoje odpověď zahrnuje kývání z křídla na křídlo, nepravidelné blikání polohovými světly a následování.','Po potvrzení přejde zakročující letadlo do mírné zatáčky. Stále platí výzva k následování.','Ostrá stoupavá zatáčka o 90° nebo více bez křižování tvého směru znamená uvolnění. Odpověz kýváním z křídla na křídlo.'][j]);
    });
  }
}

window.MyPilotIllustratedReader=function(root,book,remotePictures){
  const ullRadio=book.track==='ULL'&&book.subject==='ULL_COM';
  const ullEngine=book.track==='ULL'&&book.subject==='ULL_MVP';
  const ullMet=book.track==='ULL'&&book.subject==='ULL_MET';
  const ullNav=book.track==='ULL'&&book.subject==='ULL_NAV';
  const ullLaw=book.track==='ULL'&&book.subject==='ULL_RULES';
  const structure=book.track==='ULL'&&book.subject==='ULL_STRUCTURE';
  root.classList.add('tb-reader');
  const controls=add(root,'aside','tb-toc');
  const head=add(controls,'div','tb-controls-head');
  const select=add(head,'select');select.setAttribute('aria-label','Přejít na téma');
  const find=add(head,'div','tb-find'),input=add(find,'input');
  input.placeholder='Č. otázky';input.inputMode='numeric';input.type='text';input.maxLength=4;input.setAttribute('aria-label',book.questionSource==='ÚCL'?'Číslo otázky ÚCL':book.track==='ULL'?'Číslo otázky v učebnici ULL':'Číslo otázky z Wordu');
  if(ullRadio){
    input.inputMode='text';input.placeholder='Č. / K';input.autocomplete='off';
    input.setAttribute('aria-label','Číslo otázky 1 až 68 nebo K1 až K64');
  }
  if(ullEngine){
    input.inputMode='text';input.placeholder='Č. / K';input.autocomplete='off';
    input.setAttribute('aria-label','Číslo otázky 1 až 84 nebo K1 až K10');
  }
  if(ullMet){
    input.inputMode='text';input.placeholder='Č. / M';input.autocomplete='off';
    input.setAttribute('aria-label','Číslo otázky 1 až 184 nebo M1 až M100');
  }
  if(ullNav){
    input.inputMode='text';input.placeholder='Č. / N';input.autocomplete='off';
    input.setAttribute('aria-label','Číslo otázky 1 až 148 nebo N1 až N86');
  }
  if(structure){
    input.inputMode='text';input.placeholder='Č. / A / B';input.autocomplete='off';
    input.setAttribute('aria-label','Číslo otázky 1 až 157, A1 až A46 nebo B1 až B50');
  }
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
    const match=(structure||ullNav||ullMet||ullEngine||ullRadio)?content.get(String(input.value).trim().toUpperCase().replace(/\s+/g,''))||content.get(Number(input.value)):content.get(Number(input.value));
    if(ullRadio&&!match){info.textContent='Zadej 1–68 nebo K1–K64.';return}
    if(ullEngine&&!match){info.textContent='Zadej 1–84 nebo K1–K10.';return}
    if(ullMet&&!match){info.textContent='Zadej 1–184 nebo M1–M100.';return}
    if(ullNav&&!match){info.textContent='Zadej 1–148 nebo N1–N86.';return}
    if(structure&&!match){info.textContent='Zadej 1–157, A1–A46 nebo B1–B50.';return}
    if(!match){
      const last=Math.max(0,...content.keys()),n=Number(input.value);
      info.textContent=Number.isInteger(n)&&n>0&&n<=last?'Číslo '+n+' v původním podkladu chybí.':'Zadej číslo otázky od 1 do '+last+'.';
      return;
    }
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
  // Keep the caption and target in the document even before the bitmap arrives.
  const deferred=new WeakMap();
  const near=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting)deferred.get(entry.target)?.();
    }
  },{rootMargin:'650px 0px'}):null;
  function illustration(parent,it){
    const src=book.figures?.[it.key];
    if(!src&&!remotePictures?.has(it.key))return;
    const fig=add(parent,'figure','tb-original');
    const picture={fig};pictures.set(it.key,picture);
    if(src){
      if(/^data:image\/(jpeg|png|webp);base64,/.test(src))drawIllustration(picture,it,src);
      return;
    }
    const preview=button(fig,'Načítám obrázek…',()=>load());
    preview.style.color='#234160';
    preview.style.alignItems='center';
    const dim=it.dim||(it.guide?[it.guide.w,it.guide.h]:null);
    if(dim?.[0]>0&&dim[1]>0){
      preview.style.aspectRatio=dim[0]+' / '+dim[1];
      preview.style.maxHeight='450px';
    }else preview.style.minHeight='180px';
    const caption=add(fig,'figcaption','',it.s);
    let loading=false,focus;
    picture.focusQuestion=n=>{focus=n;load()};
    async function load(){
      if(loading||!root.isConnected)return;
      near?.unobserve(fig);
      loading=true;preview.disabled=true;preview.textContent='Načítám obrázek…';
      try{
        const data=await remotePictures.get(it.key);
        if(!root.isConnected)return;
        preview.remove();caption.remove();
        delete picture.focusQuestion;
        drawIllustration(picture,it,data);
        if(focus!=null)picture.focusQuestion?.(focus);
      }catch{
        preview.textContent='Načíst obrázek znovu';preview.disabled=false;loading=false;
      }
    }
    if(near){deferred.set(fig,load);near.observe(fig)}
    else load();
  }
  function drawIllustration(picture,it,src){
    const {fig}=picture;
    let selectedPath=null;
    const guide=it.guide?.paths?.length?it.guide:null;
    const zoom=button(fig,'',()=>{const dialog=add(root,'dialog','tb-zoom');
      const close=button(dialog,'Zavřít',()=>dialog.close());if(guide)guidedChart(dialog,src,it.s,guide,true)(selectedPath);
      else{const big=add(dialog,'img');big.src=src;big.alt=it.s}
      dialog.onclick=e=>{if(e.target===dialog)dialog.close()};dialog.onclose=()=>dialog.remove();dialog.showModal();close.focus();
    });zoom.setAttribute('aria-label','Zvětšit obrázek. '+it.s);
    if(guide){
      const draw=guidedChart(zoom,src,it.s,guide);
      picture.focusQuestion=chartSwitches(fig,guide,path=>{selectedPath=path;draw(path);zoom.setAttribute('aria-label','Zvětšit obrázek. '+it.s+' '+(path?.desc||''))});
    }else{
      const img=add(zoom,'img');img.loading='lazy';img.decoding='async';
      if(it.dim){
        img.style.aspectRatio=it.dim[0]+' / '+it.dim[1];
        img.style.width='min(100%, '+Math.round(Math.min(it.dim[0],430*it.dim[0]/it.dim[1]))+'px)';
      }
      img.src=src;img.alt=it.s;
    }
    add(fig,'figcaption','',it.s);
  }
  for(const [index,s] of book.sections.entries()){
    const topic=add(body,'section','tb-topic');
    const title=add(topic,'h3','',s.title);anchor(s.title,title);
    for(const it of s.items){
      if(it.kind==='heading')add(topic,'h4','',it.s);
      else if(ullRadio&&it.kind==='demo'&&it.key?.startsWith('uc'))ullComDemo(topic,it.key,it.data);
      else if(ullEngine&&it.kind==='demo'&&it.key?.startsWith('ue'))ullEngines(topic,it.key,it.data);
      else if(ullMet&&it.kind==='demo'&&it.key?.startsWith('uw'))ullWeather(topic,it.key,it.data);
      else if(ullNav&&it.kind==='demo'&&it.key?.startsWith('un'))ullNavigation(topic,it.key,it.data);
      else if(structure&&it.kind==='demo'&&it.key?.startsWith('us'))structureDemo(topic,it.key);
      else if(ullLaw&&it.kind==='demo'&&it.key?.startsWith('ur'))ullRules(topic,it.key,it.data);
      else if(it.kind==='demo')demo(topic,it.key,it.data);
      else if(it.kind==='radio')radioPair(topic,it.data);
      else if(it.kind==='image')illustration(topic,it);
      else if(it.kind==='gallery'&&Array.isArray(it.pics)){
        const extra=add(topic,'details','tb-reading tb-gallery');
        add(extra,'summary','',it.s+' ('+it.pics.length+')');
        if(it.desc)prose(add(extra,'p'),it.desc);
        const showPictures=()=>{for(const pic of it.pics)illustration(extra,pic)};
        if(book.lazyGalleries){
          extra.ontoggle=()=>{
            if(!extra.open)return;
            extra.ontoggle=null;
            showPictures();
          };
        }else showPictures();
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
    add(details,'summary','',(book.questionSource==='ÚCL'?'Otázky ÚCL':'Otázky z podkladu')+' ('+s.questions.length+')');
    for(const q of s.questions){
      const row=add(details,'div','tb-question');content.set(q.n,[details,row,title,index]);
      add(row,'b','',q.n+'. '+q.q);
      if(q.origin)add(row,'small','tb-info',q.origin);
      if((structure||ullNav||ullMet||ullEngine||ullRadio)&&q.code&&q.scan){
        content.set(q.code,content.get(q.n));
        (ullRadio?ullComScan:structureScan)(root,row,q,book.figures?.[q.scan],remotePictures);
        const solution=add(row,'details');
        add(solution,'summary','','Řešení a vysvětlení');
        add(solution,'p','',q.a);
      }else if(ullNav||ullMet||ullEngine||ullRadio){
        const solution=add(row,'details');
        add(solution,'summary','','Řešení a vysvětlení');
        add(solution,'p','',q.a);
      }else add(row,'p','',q.a);
      if(q.note)add(row,'div','tb-practice',q.note);
      if(q.figure)button(row,'K obrázku ↑',()=>{
        const picture=pictures.get(q.figure);if(!picture)return;
        picture.focusQuestion?.(q.n);
        navigate(picture.fig);
      });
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
  add(sources,'p','tb-safety','Výukový materiál pro teorii '+(book.track==='ULL'?'ULL(A)':'PPL(A)')+'. Modelové příklady nejsou provozní údaje pro konkrétní letoun. Při výcviku používej platnou letovou příručku a postupy instruktora.');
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
  const watch=new MutationObserver(()=>{if(!root.isConnected){window.removeEventListener('scroll',track);near?.disconnect();observer?.disconnect();watch.disconnect()}});
  watch.observe(document.getElementById('module'),{childList:true});
  window.addEventListener('scroll',track,{passive:true});resize();
};
})();
