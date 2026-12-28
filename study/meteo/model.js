// Five surface observations per scenario. Times refer to one stationary site.
// T, Td (°C), QNH (hPa), wind FROM (true °), mean and gust (kt),
// visibility (km), lowest cloud base (ft AGL), lowest zero level (m AGL).
export const fronts=[
  {id:'tepla',name:'Teplá fronta',color:'#ff9587',keys:['warm'],lead:'Proč může začít pršet dlouho před přechodem fronty?',short:'Teplý vzduch stoupá po chladnější vrstvě. Sleduj, jak houstne oblačnost od vysokých řas až po dešťovou clonu.'},
  {id:'studena',name:'Studená fronta',color:'#70c7ff',keys:['slow','fast'],lead:'Kdy déšť pokračuje i za frontou?',short:'Chladnější vzduch se podsouvá pod teplý. Porovnej rozsáhlý pás srážek s úzkou linií bouřkových oblaků.'},
  {id:'okluzni',name:'Okluzní fronta',color:'#d2a4ff',keys:['ow','oc'],lead:'Kam zmizel teplý sektor u země?',short:'Sleduj spojení dvou front. O typu okluze rozhoduje, která ze dvou chladnějších vzduchových hmot je studenější.'},
  {id:'stacionarni',name:'Stacionární fronta',color:'#83e2d3',keys:['still'],lead:'Jak může foukat, když se fronta skoro nehýbe?',short:'Proudění sleduje rozhraní. Nad stejným místem se může po mnoho hodin obnovovat déšť a nízká oblačnost.'}
];
const moving=['Před frontou','Přechod','Za frontou'];
export const scenes={
 warm:{
  label:'Teplá fronta',hours:12,km:480,
  data:[[6,0,1017,110,7,10,35,26000,1150],[7,3,1013,130,10,15,20,11500,1350],[8,7.6,1007,165,14,20,3,550,1450],[13,12,1008,205,12,18,6,950,2200],[15,11,1008,220,10,15,17,2600,2600]],
  times:[0,.5,.86],stages:moving,
  explain:[
   ['Ledové krystalky vysoko nad letištěm','Teplý vlhký vzduch klouže po chladném klínu a při výstupu se ochlazuje. Nejdřív se objeví řasy Ci a závoj Cs. Kolem Slunce může vzniknout halo.'],
   ['Slunce ztrácí obrysy','Přibývá vrstev As. Jak se vzduch nasycuje i níž, obloha šedne a základna klesá. První srážky se mohou ještě před zemí odpařit.'],
   ['Déšť pod šedou vrstvou','Z rozsáhlého Ns už vytrvale prší. Déšť zvlhčuje přízemní vzduch a pod hlavní vrstvou vznikají cáry nízkého St. Frontální čára je u letiště.'],
   ['Tepleji, ale stále nízko','Směr větru se v tomto příkladu stáčí k jihozápadu a tlak se stabilizuje. Vlhký vzduch nad chladnou zemí ještě udržuje nízké mraky a mrholení.'],
   ['V teplém sektoru','Srážky ustaly a vrstva Sc se trhá. Dohlednost se zlepšuje postupně. V jiné situaci může po přechodu zůstat mlha.']
  ],
  weather:['Bez srážek','Slabý déšť','Vytrvalý déšť','Mrholení','Bez srážek'],
  risks:[0,1,2,1,0],turb:[0,1,1,1,0],storm:[0,0,0,0,0],
  take:['Typické pořadí při přibližování je Ci → Cs → As → Ns. Nízký St se může přidat pod hlavní vrstvou.','Rozsáhlé srážky přicházejí často už před přízemní teplou frontou.','Samotný přechod nezaručuje zlepšení podmínek VFR.'],
  quiz:['Na mapě je fronta ještě daleko. Proč už na letišti prší?','Teplý vzduch stoupá nad studený daleko před přízemním rozhraním. Srážky padají z oblaků nad tímto klínem.']
 },
 slow:{
  label:'I. druhu',hours:10,km:350,
  data:[[23,13,1013,185,10,14,30,5100,3600],[24,15,1009,205,14,20,21,4200,3500],[18,16,1005,255,20,34,4,1500,2900],[12,11,1009,290,15,23,6,1200,2000],[11,7,1013,300,10,16,19,4500,1750]],
  stages:moving,times:[.13,.5,.72],
  explain:[
   ['V teplém vzduchu','Letiště je ještě v teplém sektoru. Tlak pozvolna klesá, v přízemní vrstvě se tvoří jednotlivé kupovité oblaky.'],
   ['Rostoucí kupy na západě','Začíná se prosazovat výstup teplého vzduchu nad klín chladného. Na čele mohou za vhodné instability vyrůst Cb.'],
   ['Čelo studené fronty','Studený vzduch nadzvedává teplý. V této ukázce přichází přeháňka s nárazy větru. Teplota klesá, vítr mění směr a tlak začíná růst.'],
   ['Čelo je pryč, déšť zůstává','Teplý vzduch stoupá po celé skloněné frontální ploše. Za čelem proto přetrvává vrstevnatá oblačnost Ns a rozsáhlé pásmo vytrvalých srážek.'],
   ['Zadní okraj srážek','Oblačnost přechází do vyšších vrstev As a Cs. U země už je chladněji, zlepšení přichází s odstupem několika hodin.']
  ],
  weather:['Bez srážek','Bez srážek','Silná přeháňka','Vytrvalý déšť','Déšť ustává'],
  risks:[0,1,3,2,1],turb:[1,1,3,1,1],storm:[0,1,2,0,0],
  take:['Výstup teplého vzduchu pokračuje i dál po frontální ploše.','Na čele mohou být Cb, za nimi Ns, As a Cs. Pásmo srážek může být široké stovky kilometrů.','Nárůst QNH a ochlazení neznamenají, že už déšť skončil.'],
  quiz:['Na letišti se ochladilo a tlak stoupá. Proč stále prší?','Přízemní čelo přešlo, ale nad chladným vzduchem ještě stoupá vlhký teplý vzduch. Z vrstevnaté oblačnosti za frontou dál padají srážky.']
 },
 fast:{
  label:'II. druhu',hours:2,km:120,
  data:[[25,14,1010,190,11,17,35,5500,3800],[26,16,1008,210,14,22,22,4100,3700],[19,17,1005,270,24,43,1.5,1200,3200],[14,9,1010,305,17,30,26,3800,2400],[13,7,1012,310,13,21,40,4600,2050]],
  stages:moving,times:[.18,.5,.83],
  explain:[
   ['Teplý a labilní vzduch','Před frontou je teplo. Chladný vzduch rychle postupuje k letišti. Vlhký labilní vzduch při nuceném výstupu podporuje vznik bouřek.'],
   ['Čelo s kovadlinou','Oblak Cb roste vzhůru a v horní vrstvě se rozlévá do stran. Nárazový výtok studeného vzduchu může dorazit dříve než déšť.'],
   ['Úzký pás intenzivních jevů','Výstup při zemi je prudký, v Cb jsou vedle sebe výstupné a sestupné proudy. Přívalový déšť sráží dohlednost. Hrozí střih větru, kroupy a blesky.'],
   ['Za čelem se obloha otevírá','Ve vyšších vrstvách za frontou vzduch sestupuje a vysušuje se. Pás silných srážek je úzký. Na zemi ještě přetrvávají nárazy.'],
   ['Chladnější vzduch','Dohlednost se zlepšila a QNH stoupá. V chladném vzduchu se mohou tvořit další kupy a přeháňky.']
  ],
  weather:['Bez srážek','Přeháňky v dálce','Přívalový déšť','Déšť ustal','Bez srážek'],
  risks:[0,1,3,0,0],turb:[1,2,3,2,1],storm:[0,1,2,1,0],
  take:['V dolní části frontální plochy vzduch stoupá, výše za čelem sestupuje.','Pás Cb může být úzký, projevy velmi prudké. Bouřka nevzniká na každé studené frontě.','Výtok z bouřky a střih větru mohou zasáhnout letiště ještě před srážkami.'],
  quiz:['Znamená úzký srážkový pás menší nebezpečí?','Ne. Intenzita výstupných a sestupných proudů, střih větru a kroupy mohou být mimořádné. Do Cb ani pod jeho základnu nevstupuj.']
 },
 still:{
  label:'Stacionární fronta',hours:12,km:240,
  data:[[9,6,1015,340,7,10,14,2500,1400],[8,7,1014,335,9,14,6,1150,1300],[8,7.8,1013,330,11,16,2.5,500,1300],[9,8,1013,340,7,12,8,1400,1500],[8,7.5,1012,335,9,15,4,800,1250]],
  stages:['Začátek','Po 12 hodinách','Po 24 hodinách'],times:[0,.5,1],
  explain:[
   ['Rozhraní se téměř nehýbe','Na chladné straně poblíž letiště vane vítr podél fronty. Teplejší vzduch na opačné straně proudí přibližně opačným směrem. Přepni na mapu.'],
   ['Další pás srážek','Nad chladný vzduch se dostává vlhký teplejší vzduch. Vystupuje a vytváří vrstevnaté oblaky. Déšť se může opakovat nad stejným územím.'],
   ['Rozhraní zůstává poblíž','Déšť nasytil přízemní vrstvu. Malý rozdíl teploty a rosného bodu doprovází nízkou oblačnost a špatnou dohlednost.'],
   ['Krátké zlepšení','Srážky slábnou a základna stoupá. Téměř stálá poloha fronty ale dovoluje dalšímu srážkovému pásmu přijít podél rozhraní.'],
   ['Po jednom dni','Znovu prší. Fronta letiště nepřešla. Časem se může rozpadnout, rozvlnit nebo se dát do pohybu jako teplá či studená.']
  ],
  weather:['Bez srážek','Slabý déšť','Vytrvalý déšť','Mrholení','Déšť'],
  risks:[1,1,2,1,2],turb:[0,1,1,0,1],storm:[0,0,0,0,0],
  take:['Stacionární znamená malý pohyb rozhraní kolmo k jeho délce.','Proudění podél rozhraní může být výrazné. Na mapě jsou trojúhelníky a půlkruhy na opačných stranách.','Dohlednost a základna se mohou měnit i bez přechodu fronty.'],
  quiz:['Jak může foukat vítr, když fronta stojí?','Vzduch proudí převážně podél rozhraní. Příčná složka posouvající frontu je malá.']
 }
};
for(const warm of [true,false]){
 const key=warm?'ow':'oc';
 scenes[key]={
  label:warm?'Teplá okluze':'Studená okluze',hours:8,km:240,
  data:warm?
   [[-4,-7,1015,100,6,10,23,13000,0],[-2,-3,1011,120,10,16,8,3900,0],[0,-.2,1006,160,14,22,2,650,0],[4,3.5,1007,230,12,19,6,1250,720],[6,4,1009,255,10,16,17,3200,1050]]:
   [[12,7,1014,135,8,12,23,13000,2100],[13,10,1010,155,12,19,12,4100,2100],[10,9,1005,235,19,32,3,900,1750],[6,5,1009,285,15,24,9,2000,1100],[5,2,1012,295,11,19,26,4200,850]],
  stages:['Vznik','Před frontou','Přechod','Za frontou'],times:[.03,.37,.5,.84],
  explain:[
   ['Dvě oddělená čela','V klasickém modelu cyklony postupuje studená fronta rychleji než teplá. Mezi nimi se u země stále drží teplý sektor. Sleduj, jak se zužuje.'],
   ['Teplý sektor se uzavírá','Obě fronty se setkávají. Po spojení se teplý vzduch ocitá nad zemí. U povrchu zůstávají dvě různě chladné vzduchové hmoty.'],
   warm?['Chladný vzduch stoupá nad ještě studenější','Za původní studenou frontou je u země méně chladno než před teplou. Vzduch zezadu se nasouvá nad nejstudenější klín před sebou. Na letišti se otepluje k nule a padá mokrý sníh.']:
   ['Nejstudenější vzduch se podsouvá','Za původní studenou frontou je studeněji než před teplou. Nejchladnější vzduch proniká při zemi pod obě ostatní hmoty. Na letišti se ochlazuje.'],
   ['Za okluzí',warm?'Při oteplení se sněžení mění v déšť. Zbytky vrstevnaté oblačnosti mohou přinášet mrholení i po přechodu.':'Přízemní vítr se stočil k severozápadu. Část deště zůstává v oblačném pásu za čárou a může se měnit v přeháňky.'],
   ['Teplý vzduch zůstal ve výšce','Nejteplejší ze tří hmot přímo nad letištěm u země neprošla. Srážky slábnou a oblačnost se pomalu trhá.']
  ],
  weather:['Bez srážek',warm?'Sněžení':'Slabý déšť',warm?'Mokrý sníh':'Silný déšť',warm?'Mrholení':'Přeháňky','Bez srážek'],
  risks:[0,2,2,2,1],turb:warm?[0,1,2,1,1]:[0,1,3,2,1],storm:warm?[0,0,0,0,0]:[0,0,1,0,0],
  take:['V klasickém schématu studená fronta dostihne teplou. Teplý sektor ztrácí kontakt se zemí.',warm?'Nejchladnější vzduch je před okluzí. Vzduch zezadu po něm vystupuje.':'Nejchladnější vzduch je za okluzí. Vzduch zezadu se podsouvá pod chladnější vzduch vpředu.','Obě varianty mají stejnou fialovou značku. Skutečné okluze mohou vznikat i složitěji.'],
  quiz:['Co rozlišuje teplou a studenou okluzi?','Porovnej obě chladnější hmoty u povrchu. Je-li studenější vpředu, jde o teplou okluzi. Je-li studenější vzadu, jde o studenou okluzi.']
 };
}
export const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
export const mix=(a,b,t)=>a+(b-a)*t;
export const ft=m=>m/.3048;
export function observe(key,t){
 t=clamp(t);
 const scene=scenes[key],still=key==='still',occ=key==='ow'||key==='oc';
 const i=Math.min(3,Math.floor(t*4)),fraction=t*4-i;
 const [temp,dew,qnh,dir,kt,gust,vis,base,zero]=scene.data[i].map((v,j)=>mix(v,scene.data[i+1][j],fraction));
 const distance=still?15+4*Math.cos(2*Math.PI*t):(2*t-1)*scene.km;
 // Position in the cross-section, west to east, station at x=.5.
 const x=.5+distance/(scene.km*2.7);
 const gap=occ ? .29*clamp(1-t/.29) : 0;
 const stage=still?Math.round(t*2):occ&&t<.29?0:(t<.44?0:t<=.56?1:2)+(occ?1:0);
 const frame=still?Math.round(4*t):t<.14?0:t<.44?1:t<=.56?2:t<.86?3:4;
 const minutes=Math.round((still?t*2:2*t-1)*scene.hours*60);
 const clock=(minutes<0?'−':minutes>0&&!still?'+':'')+Math.floor(Math.abs(minutes)/60)+' h '+String(Math.abs(minutes)%60).padStart(2,'0')+' min';
 return {key,t,scene,occ,still,stage,frame,x,gap,distance,clock,temp,dew,qnh,dir,kt,gust,vis,base,zero,
  snow:key==='ow'&&t<=.56,weather:scene.weather[frame],icing:scene.risks[frame],turb:scene.turb[frame],storm:scene.storm[frame]};
}
