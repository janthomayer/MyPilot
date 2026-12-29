import {angle,num,signed,delta,setting,logAngle,solve,atmosphere} from './math.js';
import {hubState} from './wheel.js';

// The states are absolute, so any demonstration can be replayed and stepped backwards.
function lesson(name,summary,steps,initial={}){
 let state={...hubState(),...initial};
 return {name,summary,steps:steps.map(([title,text,task,patch,focusRate])=>{
  state={...state,...patch};
  return {title,text,task,state,focusRate};
 })};
}
const find=(v,title,text)=>[title,text,'cursor',{cursor:logAngle(v)}];
const align=(outer,inner,title,text)=>[title,text,'rot',{rot:setting(outer,inner)}];
const rate=(n,unit='kt')=>[...align(n,60,'Nastav '+num(n)+' '+unit+' proti 60','Otáčej vnitřním kotoučem. Červený trojúhelník u vnitřní 60 patří pod vnější '+num(n)+'. Jedna hodina má 60 minut.'),true];
const windInit={side:'wind',gs:100};
const f=solve(60,100,330,20);
const air=atmosphere(5000,20,90);
const windSteps=[
 ['Vítr přichází z 330°','Otáčej obvodem až pod horní značkou přečteš 330°. Vítr zadáváme odkud fouká, ve stejném systému jako trať. Tady používáme zeměpisné směry.','dial',{dial:330}],
 ['Udělej bod 20 kt nad středem','Středový otvor leží na 100. Od něj odpočítej vzhůru dva velké dílky po deseti až na 120. Tam klepni. Bod představuje vítr 330° / 20 kt.','dot',{mark:true,from:330,speed:20}],
 ['Nastav trať 060°','Natoč 060° pod horní značku. Bod se otočí s kotoučem doleva. Vítr přichází zleva, proto musíš namířit nos vlevo od trati.','dial',{dial:60}],
 ['Posouvej síť pod bodem','Náš letoun má TAS 100 kt. Posuň síť svisle tak, aby červená tečka ležela na oblouku 100. Sleduj oblouk v místě tečky, ne vodorovnou čáru.','gs',{gs:f.gs}]
];
const readGS=['Rychlost nad zemí','Uprostřed otvoru přečti GS přibližně '+num(f.gs)+' kt. Na oblouku pod červenou tečkou je TAS 100 kt. Každou rychlost tedy odečítáš na jiném místě.'];
const readWCA=['Úhel opravy o vítr','Od středové osy počítej zeleně popsané paprsky k tečce. Je asi '+num(-f.wca)+'° vlevo, proto je WCA '+signed(f.wca)+'. Tečka vpravo by znamenala kladnou opravu.'];
const readHDG=['Kam natočit nos','K trati 060° přičti zápornou opravu '+signed(f.wca)+'. Dostaneš zeměpisný kurz přibližně '+angle(f.heading)+'. Při převodu na kompas ještě zohledni deklinaci a deviaci.'];
const atmospheric=['Srovnej výšku s teplotou','V okénku je nahoře tlaková výška 5 000 ft. Otáčej vnitřkem, až pod ní na dolní stupnici leží teplota venkovního vzduchu +20 °C. Jemné doladění zvládneš tlačítky.','rot',{rot:air.rot}];
const airInit={window:true,pa:5000,oat:20,cas:90};
const resetDisk={side:'calc',rot:0,cursor:logAngle(60)};
export const lessons=[
 lesson('První otočení','45 NM při 90 kt · doba letu',[
  ['Najdi červenou šedesátku','Vnější kruh stojí. Vnitřní se otáčí. Na něm najdi červenou značku 60. Zelené pravítko teď ukazuje na stejné místo. Jeden uzel znamená jednu námořní míli za hodinu.'],
  rate(90),
  find(45,'Přesuň pravítko na 45','Rychlost už neměň. Nastav zelené pravítko na vnější vzdálenost 45 NM. Na stejném paprsku čti vnitřní čas. Hledej 45 v polovině mezi 40 a 50.'),
  ['Výsledek je 30 minut','Na vnitřním kruhu je 30. Za hodinu uletíš 90 NM, takže na polovinu vzdálenosti potřebuješ půl hodiny. Takto si vždy zkontroluj řád výsledku.']
 ]),
 lesson('Stupnice a desetinná čárka','Jeden dílek může znamenat 1, 10 i 100',[
  ['Čti od 10 po směru hodin','Dvě sousední čísla nejsou vždy stejně daleko. Stupnice je logaritmická. Mezi 10 a 11 vidíš deset dílků. Mezi 80 a 81 jsou jen dva.'],
  find(15,'Najdi 15 na vnějším kruhu','Hodnota 15 může podle úlohy znamenat 1,5 nebo 150. Kolečko násobí poměry. Desetinnou čárku doplníš podle odhadu.'),
  find(75,'Přečti 75 jako čas','Při shodných stupnicích je i uvnitř 75. Jako minuty je to 1 h 15 min. Malý zelený kruh převádí minuty na hodiny a minuty. Zápis 1,25 h také znamená 75 minut.')
 ]),
 lesson('Násobení','12 × 3 = 36',[
  find(12,'Nastav pravítko na 12','První číslo hledej na pevné vnější stupnici.'),
  align(12,10,'Přisuň vnitřní 10 pod 12','Desítka zde zastupuje jedničku. Nastavil jsi poměr obou kruhů.'),
  find(36,'Najdi uvnitř 30','Pravítkem vyhledej vnitřní 30, která zde znamená 3. Proti ní na vnějším kruhu najdeš 36. Je to rozumné, protože 10 × 3 je 30.')
 ]),
 lesson('Dělení','84 ÷ 4 = 21',[
  find(84,'Vyhledej dělence','Na vnější stupnici označ 84.'),
  align(84,40,'Přisuň 40 pod 84','Dělitele 4 hledej na vnitřní stupnici jako 40.'),
  find(21,'Odečti výsledek proti 10','Posuň pravítko na vnitřní 10. Vně přečteš 21. Řád si ověř dělením 80 čtyřmi.')
 ]),
 lesson('Čas letu','120 NM při GS 96 kt',[
  ['Nejdřív si čas odhadni','Vzdálenost nad zemí dělíš rychlostí vůči zemi. Za hodinu uletíš 96 NM. Na 120 NM tedy potřebuješ něco přes hodinu.'],
  rate(96),
  find(120,'Označ vnější 12','Dvanáctka zastupuje 120 NM. Uvnitř je 75 minut a na malé zelené stupnici 1 h 15 min. Počítáš jen čas na tomto úseku.')
 ]),
 lesson('Uletěná vzdálenost','GS 90 kt po dobu 40 minut',[
  ['Začni rychlostí','Na vnější stupnici budeš číst námořní míle, na vnitřní minuty.'],
  rate(90),
  find(60,'Pravítko na vnitřní 40','Hledej čas 40 minut uvnitř. Venku proti němu leží vzdálenost 60 NM. Čtyřicet minut jsou dvě třetiny hodiny.')
 ]),
 lesson('Rychlost vůči zemi','72 NM za 45 minut',[
  find(72,'Označ vnějších 72 NM','Znáš vzdálenost mezi dvěma body a čas, za který jsi ji uletěl.'),
  align(72,45,'Srovnej 45 minut se 72 NM','Otáčej vnitřní stupnicí, až bude čas 45 proti vnější vzdálenosti 72.'),
  find(96,'Najdi červený index 60','Přesuň pravítko nad vnitřní 60. Venku přečti 96. Za 60 minut bys uletěl 96 NM, takže GS je 96 kt.')
 ]),
 lesson('Spotřeba paliva','16 l/h po dobu 1 h 15 min',[
  ['Převeď čas','Hodina a čtvrt je 75 minut. Stejná červená šedesátka funguje pro jakoukoli hodinovou sazbu.'],
  rate(16,'l/h'),
  find(20,'Najdi vnitřních 75 minut','Na vnější stupnici proti času 75 odečti 20 litrů. Jde o spotřebu úseku při konstantním průtoku. Další fáze letu a rezervy se řeší zvlášť.')
 ]),
 lesson('Převody jednotek','Námořní míle, kilometry, stopy a metry',[
  ['Použij známý poměr','1 NM je přesně 1,852 km. Na tomto modelu použijeme běžné stupnice. Vnější bude ukazovat kilometry, vnitřní míle.'],
  align(18.52,10,'Srovnej 18,52 s vnitřní 10','Vnější 18,52 představuje 1,852 km. Vnitřní 10 představuje 1 NM. Nastav je co nejpřesněji.'),
  find(92.6,'Najdi uvnitř 50 NM','Přečti venku 92,6 km. Stejný poměr platí pro převod uzlů na km/h. V opačném směru stačí číst zvenku dovnitř.'),
  align(30.48,10,'Stopy na metry','1 ft je přesně 0,3048 m. Proti vnitřní 10 nastav vnější 30,48. Odhadni, že metrů bude zhruba třetina počtu stop.'),
  find(91.44,'Najdi uvnitř 30 pro 3 000 ft','Proti ní leží vnější 91,44. Odhad určí řád, takže výsledek je přibližně 914 m.')
 ]),
 lesson('Pravá vzdušná rychlost','Z CAS na TAS v okénku teploty',[
  ['Proč je TAS jiná','CAS je rychlost opravená o chybu přístroje a jeho zástavby. V řidším vzduchu při stejné CAS obvykle letíš rychleji vůči okolnímu vzduchu. Použijeme nízkorychlostní aproximaci.'],
  atmospheric,
  find(air.tas,'Pravítko na vnitřní CAS 90','Na vnitřní stupnici označ 90 kt. Na vnější vychází TAS asi '+num(air.tas)+' kt. V této ukázce zanedbáváme stlačitelnost. Vítr do tohoto převodu nevstupuje.')
 ],airInit),
 lesson('Tlaková a hustotní výška','QNH, tlaková výška, teplota a hustota',[
  ['Nejprve tlaková výška','Tlaková výška je výška ve standardní atmosféře odpovídající danému tlaku. Odpovídá údaji výškoměru při nastavení 1013,25 hPa. Při výšce letiště 1 500 ft a QNH 1 000 hPa vychází zhruba 1 860 ft.'],
  ['Zohledni teplotu','Teď použijeme jiný příklad. Letíme v tlakové výšce 5 000 ft při +20 °C. Teplejší vzduch má při stejném tlaku menší hustotu.'],
  atmospheric,
  ['Přečti hustotní výšku','Uprostřed kotouče vidíš přibližně '+num(Math.round(air.da))+' ft. V této výšce by měl standardní suchý vzduch stejnou hustotu. Pro posouzení výkonů použij data konkrétního letadla.']
 ],airInit),
 lesson('Větrná strana','Kompasový kotouč, síť a označení větru',[
  ['Otoč počítadlo','Přepni na větrnou stranu. Horní trojúhelník je pevný. Pod ním nastavuješ směr větru nebo trať. Ve středu je otvor, pod kotoučem je posuvná síť.','side',windInit],
  ...windSteps.slice(0,2),
  ['Co se otáčí společně','Bod je na průhledném kotouči. Když otočíš obvodem, otočí se i bod. Když posuneš síť, bod zůstane na svém místě. Vzdálenost bodu od otvoru pořád odpovídá 20 kt.']
 ]),
 lesson('Oprava o vítr','Od větrného bodu k úhlu WCA',[...windSteps,readWCA],windInit),
 lesson('Rychlost a kurz s větrem','Trať 060° · TAS 100 kt · vítr 330° / 20 kt',[...windSteps,readGS,readWCA,readHDG],windInit),
 lesson('Celý navigační úsek','49 NM · kurz, rychlost, čas a palivo',[
  ['Od mapy až ke spotřebě','Na mapě jsi změřil 49 NM po trati 060°. TAS je 100 kt. Fouká z 330° rychlostí 20 kt. Na úseku počítej se 16 l/h. Nejprve vyřeš vítr.'],
  ...windSteps,readGS,readHDG,
  ['Převod na kompas','Pro tento příklad zvolíme deklinaci 4° E a deviaci 2° W. Od zeměpisného kurzu asi 048° odečti 4° a přičti 2°. Kompasový kurz vyjde asi 046°.'],
  ['Otoč na výpočetní stranu','Zapamatuj si zaokrouhlenou GS 98 kt. Na druhé straně z ní zjistíš čas na úseku.','side',resetDisk],
  rate(98),find(49,'Označ 49 NM venku','Uvnitř přečti 30 minut. Za půl hodiny urazíš polovinu hodinové vzdálenosti.'),
  rate(16,'l/h'),find(80,'Najdi uvnitř 30 minut','Proti 30 je venku 80. Za půl hodiny spotřebuješ polovinu z 16 litrů, tedy 8 l. Výpočet nezahrnuje rezervu.'),
  ['Souhrn úseku','Trať 060° · zeměpisný kurz asi 048° · kompasový kurz asi 046° · GS 98 kt · 49 NM · 30 min · 8 l. Kurz a čas vždy odvozuj pro daný úsek a podmínky.']
 ],windInit)
];

export function matches(o,step){
 const t=step.state,k=step.task;
 if(!k)return true;
 if(k==='side')return o.side===t.side;
 if(o.side!==t.side)return false;
 if(k==='dot')return o.mark&&Math.abs(delta(o.from,t.from))<2.1&&Math.abs(o.speed-t.speed)<=1;
 if(k==='gs')return Math.abs(o.gs-t.gs)<=.55;
 return Math.abs(delta(o[k],t[k]))<=(k==='dial'?1:o.window?.35:1.05);
}
