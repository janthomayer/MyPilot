/* Czech radio lesson, independent of the ULL, PPL and Q&A catalogues. */
(()=>{
'use strict';
const {preview,toolLink,lessonLink,add,button}=window.MyPilotRadioCard;
const rootLink='study-komunikace',czLink='study-komunikace-cs',enLink='study-komunikace-en';
const title='Učebnice letecké komunikace',cs='Komunikace v češtině',en='Komunikace v angličtině';
const communicationLink=lessonLink+'-komunikace',cardLink=lessonLink+'-tahak';
const links=[rootLink,czLink,enLink,lessonLink,communicationLink,cardLink];
function open(link){
  if(!location.hash&&link===rootLink)history.replaceState(history.state,'','#study');
  location.hash=link;
}
function tile(parent,mark,label,description,count,action,link){
  const b=button(parent,'',()=>open(link),'mp-choice');
  add(b,'span',mark,'mp-choice-icon').setAttribute('aria-hidden','true');
  add(b,'h3',label);add(b,'p',description);
  if(count!=null){
    add(b,'span',String(count),'mp-choice-count');
    add(b,'p',count===1?'učebnice':'učebnic');
  }
  add(b,'span',action,'mp-choice-bottom');
}
function menu(grid){
  tile(grid,'◉',title,'Komunikace v češtině a angličtině',1,'Vybrat jazyk →',rootLink);
}
function render(host,key,{hero,block,renderBookCount}){
  if(key===communicationLink||key===cardLink){
    const card=key===cardLink;
    const bar=add(host,'div','','mp-study-header');
    add(bar,'h2',card?'Tahák do nákoleníku':'Komunikace');
    button(bar,'← Řízená letiště',()=>open(lessonLink));
    if(card)lesson(host);
    else add(block(host),'p','Zatím bez obsahu.','mp-muted');
    return;
  }
  const main=key===rootLink,book=key===lessonLink,czech=key===czLink;
  const name=main?title:book?'Řízená letiště':czech?cs:en;
  const parent=main?'study':book?czLink:rootLink;
  const back='← '+(main?'Přehled Study':book?cs:title);
  hero(host,name,main?'Vyber jazyk komunikace':book?cs:title);
  const bar=add(host,'div','','mp-study-header');
  add(bar,'h2',main?'Jazyky':book?'Obsah učebnice':'Učebnice');
  button(bar,back,()=>open(parent));
  if(main){
    const grid=add(host,'div',null,'mp-mode-choice');
    tile(grid,'CZ',cs,'Česká frazeologie a nácvik rozhovorů',1,'Otevřít přehled →',czLink);
    tile(grid,'EN',en,'Anglická frazeologie',0,'Otevřít přehled →',enLink);
  }else if(book){
    const grid=add(host,'div',null,'mp-mode-choice');
    tile(grid,'◉','Komunikace','Zatím bez obsahu.',null,'Otevřít →',communicationLink);
    tile(grid,'▤','Tahák do nákoleníku','Vzor A5 · ATIS, přílet, odlet a průlet CTR',null,'Otevřít tahák →',cardLink);
  }else{
    renderBookCount(host,czech?1:0);
    if(czech)tile(add(host,'div',null,'mp-study-choice'),'▤','Řízená letiště','Komunikace a tahák do nákoleníku',null,'Otevřít přehled →',lessonLink);
    else add(block(host),'p','V angličtině zatím není žádná učebnice.','mp-muted');
  }
}
// Each example adds only what is known at that stage of the exercise.
const steps=[
  {
    title:'Co patří na kartu před letem',
    intro:'Piper PA-28 přiletí z Lípy na řízené letiště Javor. Po krátké zastávce se vrátí přes bod SIERRA. Oba lety jsou VFR bez podaného letového plánu. Jak oddělíš přání od povolení?',
    reply:'Předem si připravím volací znak, stanoviště, kanály, místa odletu a určení, navržené body a požadovanou výšku. Části označené „Povolení ATC“ zatím nechám prázdné.',
    note:'V tomto modelu zajišťuje vše věž. Na jiném letišti může přílet převzít APP a na zemi můžeš pracovat s GROUND nebo DELIVERY. Ověř v AIP, koho volat a kdy. Chybějící stanoviště nevyplňuj.',
    values:{icao:'VZOR',station:'Javor Věž',type:'Piper PA-28',call:'OK-ABC',atis:'123,805',twr:'118,505',from:'Lípy',toIn:'Javoru',viaIn:'Rybník',entry:'BRAVO',fplIn:'VFR bez letového plánu',fromOut:'Javoru',to:'Lípy',viaOut:'Jezero',fplOut:'VFR bez letového plánu',leave:'SIERRA',request:'2 000 ft'}
  },
  {
    title:'Nejdřív poslechni ATIS',
    intro:'Při prvním poslechu zachyť označení zprávy, dráhu a tlak. Při dalším doplň počasí. Co patří do levého sloupce?',
    speaker:'ATIS · výňatek',
    heard:'Javor, informace HOTEL, čas 09.00 UTC. Dráha v užívání 27, převodní hladina 60. Vítr 260 stupňů 6 uzlů, dohlednost 10 kilometrů nebo více, polojasno ve 4 000 stopách. Teplota 16, rosný bod 8, QNH 1016. Dráha suchá.',
    reply:'Zapíšu H, 09.00, dráhu 27, TRL 60 a QNH 1016. Doplním vítr 260°/6 kt, dohlednost alespoň 10 km, SCT 040, teplotu 16 °C a rosný bod 8 °C.',
    note:'ATIS je vysílání letištních informací. Na tomto kanálu neposíláš odpověď. H je kód konkrétní zprávy. TRL je převodní hladina. SCT 040 zde znamená pokrytí tří až čtyř osmin oblohy se základnou 4 000 ft nad úrovní letiště. Dráhu a QNH si porovnej s tím, co později řekne řídící.',
    values:{letter:'H',time:'09.00',rwy:'27',trl:'60',windDir:'260',windKt:'6',vis:'≥ 10 km',cloud:'SCT 040',temp:'16',dew:'8',qnh:'1016',notes:'RWY 27 suchá.'}
  },
  {
    title:'První volání před CTR',
    intro:'Je 09.13 UTC. Jsi nad Rybníkem ve 2 000 stopách na QNH. Vstupní bod BRAVO očekáváš v 09.18. Už jsi ověřil, že pro tento přílet kontaktuješ věž. Co řekneš?',
    reply:'Javor Věž, OK-ABC, Piper PA-28, VFR bez letového plánu z Lípy do Javoru, nad Rybníkem, altitude 2 000 stop, BRAVO vypočítaný čas 09.18, informace HOTEL, QNH 1016, převodní hladina 60, žádám vstup do CTR.',
    note:'K prvnímu kontaktu patří celý volací znak. Značku OK-ABC vyslov Oscar Kilo Alfa Bravo Charlie. Záznam 09.18 označuje odhad času nad bodem v UTC. Poloha a skutečná výška popisují současný stav. Údaj o povolené výšce v CTR je stále prázdný.',
    values:{eta:'09.18',infoIn:'H',incomingQnh:'1016'}
  },
  {
    title:'Kdy smíš překročit hranici',
    intro:'Za chvíli doletíš k bodu BRAVO. Na žádost přišla jen krátká odpověď. Co znamená pro tvůj další let?',
    heard:'OK-ABC, Javor Věž, zůstaňte mimo řízený okrsek, přilétající provoz.',
    reply:'Zůstanu mimo řízený okrsek, OK-ABC.',
    note:'Uprav let s předstihem, aby ses nedostal za hranici. Ani navázání spojení, ani přidělený kód odpovídače samy nestačí. Vstup vyžaduje povolení. Pokud se odhad času změní, oznam nový údaj.',
    values:{notes:'09.14  ·  Zůstat mimo CTR. Čekám na povolení.'}
  },
  {
    title:'Přečti povolení zpět',
    intro:'Řídící tě znovu volá. Které slovo u výšky nesmíš při opakování ztratit?',
    heard:'OK-ABC, povolen vstup do řízeného okrsku přes BRAVO v altitude 2 000 stop nebo níže, QNH 1016, odpovídač 4213, ohlaste BRAVO.',
    reply:'Povolen vstup do řízeného okrsku přes BRAVO, altitude 2 000 stop nebo níže, QNH 1016, odpovídač 4213, ohlásím BRAVO, OK-ABC.',
    note:'„Nebo níže“ určuje horní mez. Na kartu si napiš nejvýše 2 000 ft. Nejasný údaj nech zopakovat, například „Opakujte kód odpovídače, OK-ABC“. Předchozí pokyn zůstat mimo CTR po přijetí vstupního povolení škrtni.',
    values:{routeIn:'BRAVO',limitIn:'≤ 2 000',qnhIn:'1016',ssrIn:'4213',reportIn:'BRAVO',notes:'09.16  ·  Vstup povolen přes BRAVO. Ohlásit bod.'}
  },
  {
    title:'Od vstupního bodu na okruh',
    intro:'V 09.18 přelétáš bod a hlásíš „OK-ABC, BRAVO, altitude 2 000 stop“. Věž upřesní zařazení.',
    heard:'OK-ABC, pokračujte do levého okruhu dráhy 27, ohlaste polohu po větru.',
    reply:'Pokračuji do levého okruhu dráhy 27, ohlásím polohu po větru, OK-ABC.',
    note:'Do políčka pro okruh si poznamenej stranu a následující hlášení. Jakmile jsi ve skutečné poloze, zavolej „OK-ABC, po větru levého okruhu dráhy 27“. Samotné potvrzení pokynu ještě není hlášení polohy.',
    values:{pattern:'levého okruhu',side:'levý',circuitRwy:'27',reportIn:'po větru',notes:'09.18  ·  BRAVO ohlášeno.'}
  },
  {
    title:'Pořadí a finále',
    intro:'Na úseku po větru vidíš Cessnu, kterou ti věž popisuje. Jak potvrdíš její sledování?',
    heard:'OK-ABC, pořadí dvě, následujte Cessnu na finále dráhy 27, ohlaste finále.',
    reply:'Pořadí dvě, Cessnu v dohledu, následuji, ohlásím finále dráhy 27, OK-ABC.',
    note:'Potvrď jen provoz, který opravdu vidíš. Jinak sděl „Provoz nevidím, OK-ABC“ a vyžádej si upřesnění. Na finále pak hlásíš „OK-ABC, finále dráhy 27“. Číslo dvě vyjadřuje pořadí v provozu.',
    values:{order:'2',traffic:'vidím',reportIn:'finále'}
  },
  {
    title:'Pokračování v přiblížení',
    intro:'Cessna po dosednutí ještě uvolňuje dráhu. Které pole necháš zatím prázdné?',
    heard:'OK-ABC, pokračujte v přiblížení, připravte se na možné provedení průletu.',
    reply:'Pokračuji v přiblížení, připraven na průlet, OK-ABC.',
    note:'Povolení k přistání zatím chybí. Dráhu do řádku pro přistání zapiš až po jeho přijetí. Bez povolení nepřistávej. Při pokynu „Proveďte průlet“ nebo pokud sám musíš přiblížení přerušit, proveď průlet a ohlas „Provádím průlet, OK-ABC“. Řízení letadla má přednost.',
    values:{finalRwy:'27',notes:'09.23  ·  Pokračovat v přiblížení. Přistání zatím nepovoleno.'}
  },
  {
    title:'Povolení k přistání',
    intro:'Cessna už je mimo dráhu. Teď zazní rozhodující zpráva.',
    heard:'OK-ABC, dráha 27, přistání povoleno, vítr 260 stupňů 6 uzlů.',
    reply:'Dráha 27, přistání povoleno, OK-ABC.',
    note:'Zopakuj označení dráhy i povolení. Číslo 27 vyslov DVA SEDUM. Kartu vyplňuj jen tehdy, dovolí-li to pracovní zatížení. Krátce před dosednutím máš oči venku.',
    values:{land:'27',notes:'09.24  ·  Přistání RWY 27.'}
  },
  {
    title:'Uvolnění dráhy a cesta na stání',
    intro:'Po dosednutí dostaneš instrukci k výjezdu i trase pojíždění. Kdy můžeš ohlásit uvolnění?',
    heard:'OK-ABC, opusťte dráhu po BRAVO, pojíždějte po ALFA na stání 3, ohlaste dráhu uvolněnou.',
    reply:'Opustím po BRAVO, po ALFA na stání 3, ohlásím dráhu uvolněnou, OK-ABC.\n\nPo úplném uvolnění „OK-ABC, dráha 27 uvolněna.“',
    note:'Celé letadlo včetně ocasu musí být za příslušným vyčkávacím místem. Pokud máš přejít na GROUND, zopakuj přidělený kanál a postupuj podle pokynu. V našem příkladu zůstáváš na spojení s věží.',
    values:{exit:'B',taxiIn:'A',parkIn:'3',parkOut:'3',notes:'Přílet  ·  RWY 27 opuštěna po B. Stání 3.'}
  },
  {
    title:'Odlet po krátké zastávce',
    intro:'Před návratem sis znovu poslechl ATIS. Platí informace INDIA, dráha 27, QNH 1015, převodní hladina 60. Připrav žádost o letové povolení ze stání 3.',
    reply:'Javor Věž, OK-ABC, Piper PA-28, stání 3, VFR bez letového plánu do Lípy přes SIERRA, požaduji altitude 2 000 stop, informace INDIA, QNH 1015, převodní hladina 60, žádám letové povolení.',
    note:'Aktualizuj i počasí a omezení. QNH se změnilo. Původní H a 1016 už pro odlet neplatí. Máš-li podaný letový plán, vycházej z něj a z místního postupu. Struktura hlášení se tím zkrátí.',
    values:{infoOut:'I',outgoingQnh:'1015',notes:'Odlet  ·  INDIA, RWY 27, TRL 60. Nové QNH 1015.'}
  },
  {
    title:'Odletová trať a spouštění',
    intro:'Věž povolila odlet. Zapamatuj si směr zatáčky i omezení. V našem modelu se o spouštění žádá samostatně.',
    heard:'OK-ABC, povolen let VFR do Lípy, po vzletu z dráhy 27 točte doleva, opusťte řízený okrsek přes SIERRA ne výše než altitude 2 000 stop, QNH 1015, odpovídač 4231.',
    reply:'Povolen let VFR do Lípy, po vzletu z dráhy 27 doleva, opustím řízený okrsek přes SIERRA ne výše než altitude 2 000 stop, QNH 1015, odpovídač 4231, OK-ABC.\n\nDalší volání „OK-ABC, stání 3, žádám spouštění.“',
    note:'Odletové povolení popisuje trať a podmínky letu. Následující úkony mají vlastní povolení. Postup při spouštění ověř v místních podmínkách. Všimni si také změny posledních dvou číslic kódu odpovídače.',
    values:{clearedFrom:'Javoru',clearedTo:'Lípy',clearedVia:'SIERRA',routeOut:'SIERRA',departureRwy:'27',turn:'vlevo',turnTo:'SIERRA',limitOut:'≤ 2 000',qnhOut:'1015',ssrOut:'4231'}
  },
  {
    title:'Pojíždění k dráze',
    intro:'Věž odpověděla „OK-ABC, spouštění schváleno“. Potvrdíš „Spouštění schváleno, OK-ABC“. Až jsi připraven, požádáš „OK-ABC, stání 3, žádám pojíždění“. Jak zopakuješ trasu?',
    heard:'OK-ABC, pojíždějte po ALFA na vyčkávací místo dráhy 27, vyčkávejte v blízkosti dráhy 27.',
    reply:'Po ALFA na vyčkávací místo dráhy 27, vyčkávám v blízkosti dráhy 27, OK-ABC.',
    note:'Ujasni si trasu na letištní mapě a zastav před vyčkávacím značením. Pokyn k pojíždění k dráze neumožňuje na ni vstoupit. Křižování jakékoliv dráhy vyžaduje výslovné povolení.',
    values:{start:'Spouštění schváleno',taxiOut:'A',hold:'27'}
  },
  {
    title:'Na dráhu a čekat',
    intro:'Po dokončení úkonů hlásíš „OK-ABC, vyčkávací místo dráhy 27, připraven k odletu“. Co právě povolila věž?',
    heard:'OK-ABC, vstupte na dráhu 27 a čekejte.',
    reply:'Vstoupit na dráhu 27 a čekat, OK-ABC.',
    note:'Po ověření situace smíš na dráhu a vyčkáš. Rozjezd ke vzletu stále povolený není. Vstup na dráhu a vzlet jsou dvě různá povolení. Pokyn k vyčkávání si můžeš zapsat do poznámek.',
    values:{notes:'Dráha 27 · vstoupit a čekat. Vzlet zatím nepovolen.'}
  },
  {
    title:'Vzlet a opuštění CTR',
    intro:'Srovnal ses s osou dráhy. Teď odliš povolení ke vzletu od dříve přijaté odletové tratě.',
    heard:'OK-ABC, dráha 27, vzlet povolen, vítr 260 stupňů 6 uzlů, ohlaste SIERRA.',
    reply:'Dráha 27, vzlet povolen, ohlásím SIERRA, OK-ABC.\n\nNad bodem „OK-ABC, SIERRA, altitude 2 000 stop.“',
    note:'Po vzletu platí přijatá trať a výškové omezení, pokud je řídící nezměnil. Před změnou kanálu dodrž pokyny ATC. Pokud tě předá jinému stanovišti, zopakuj jeho kanál a navaž spojení podle instrukce.',
    values:{notes:'Vzlet povolen z dráhy 27. Po vzletu vlevo přes SIERRA.\nNejvýše 2 000 ft. Ohlásit SIERRA.'}
  }
];

function lesson(host){
  const area=add(host,'section',null,'rc-area rc-book');
  const intro=add(area,'div',null,'rc-opening');
  const copy=add(intro,'div');
  add(copy,'span','Komunikace v češtině  /  VFR','rc-kicker');
  add(copy,'h3','ATIS, přílet, odlet a průlet CTR');
  add(copy,'p','Prohlédni si prázdný tahák nebo si vyzkoušej přílet a odlet na cvičném příkladu. Vlastní kartu s letadlem z My Hangar si připravíš ve Flight Tools.');
  button(intro,'Připravit tahák ve Flight Tools →',()=>open(toolLink),'rc-primary');
  const tabs=add(area,'div',null,'rc-tabs');
  const split=add(area,'div',null,'rc-split');
  const left=add(split,'div',null,'rc-lesson');
  const sheet=preview(split);
  add(area,'p','Cvičný příklad používá smyšlené letiště Javor, označení VZOR, modelové kanály, časy a povolení. Číslice jsou zapsané pro čtení. Při vysílání je vyslov podle druhu údaje. Ve Flight Tools se otevře čistá karta.','rc-sub');
  const general=add(area,'div',null,'rc-reference');
  add(general,'h3','Co si pohlídat při skutečném letu');
  const critical=[
    ['Kdy volat','Pro žádost na základě údajů o letu VFR bez předloženého letového plánu platí v ČR standardně nejméně tři minuty před vstupem do CTR nebo TMA, při odletu před zahájením pojíždění. AIP AD může určit jiný postup. Začni včas, abys mohl bezpečně zůstat mimo prostor, dokud nedostaneš povolení.'],
    ['Co zopakovat','Vždy zopakuj traťové povolení, povolení a instrukce pro vstup na dráhu, vzlet, přistání, vyčkávání před dráhou, křižování nebo pojíždění zpět po dráze. Patří sem i dráha v užívání, nastavení výškoměru, kód SSR, nově přidělený kanál, hladina, kurz, rychlost a převodní hladina předaná řídícím či v ATIS. Ostatní pokyny potvrď tak, aby řídící věděl, že jsi jim rozuměl. Připoj svůj volací znak.'],
    ['Jak pracovat s kartou','Jestliže je hlášení nejasné, vyžádej si zopakování. V případě změny přeškrtni starý údaj a nový zopakuj. Pokud povolení nemůžeš splnit, sděl to ihned řídícímu. Řiď letadlo, sleduj provoz a zapisuj jen tehdy, když ti to situace dovoluje.']
  ];
  for(const [h,s] of critical){
    const sec=add(general,'div');add(sec,'h4',h);add(sec,'p',s);
  }
  const sources=add(area,'details',null,'rc-source');
  add(sources,'summary','Zdroje a místní postupy');
  const base='https://aim.rlp.cz/',rules=base+'predpisy/predpisy/dokumenty/L/';
  for(const [name,url] of [
    ['VFR příručka ČR · 2.3.3 a 2.3.4 · vstup do řízeného prostoru a údaje o letu',base+'vfrmanual/actual/enr_2_cz.html'],
    ['VFR příručka ČR · kmitočty a sektory FIC',base+'vfrmanual/actual/enr_7_cz.html'],
    ['VFR příručka ČR · spojovací postupy a příklady hlášení pilotů',base+'vfrmanual/actual/enr_6_cz.html'],
    ['L Frazeologie · I. Spojovací postupy',rules+'L-Frazeologie/data/effective/cast_I.pdf'],
    ['L Frazeologie · II. Řízený provoz',rules+'L-Frazeologie/data/effective/cast_II.pdf'],
    ['L 11 · 3.7.3 · opakování povolení a instrukcí',rules+'L-11/data/print/L11_cely.pdf'],
    ['AIM ČR · AIP, VFR příručka, aktuální provozní informace',base]
  ]){
    const a=add(sources,'a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  }
  button(area,'Připravit tahák ve Flight Tools →',()=>open(toolLink),'rc-primary');
  let step=0;
  const modes=['Prázdný vzor','Vyplněný vzor','Krok za krokem'];
  const controls=modes.map((name,i)=>button(tabs,name,()=>show(i)));
  function explanation(title,text){
    const wrap=add(left,'div',null,'rc-paragraph');add(wrap,'h4',title);add(wrap,'p',text);
  }
  function show(mode){
    controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
    left.replaceChildren();
    sheet.scroll.scrollLeft=0;
    if(mode<2){
      const filled=mode===1;
      sheet.render(filled?Object.assign({},...steps.map(s=>s.values)):{},[],true);
      add(left,'span',filled?'02  /  Vyplněný vzor':'01  /  Prázdný vzor','rc-kicker');
      add(left,'h3',filled?'Jak číst zapsané údaje':'Kam co zapsat');
      if(filled){
        explanation('ATIS se změnil','Po příletu vidíš HOTEL a QNH 1016. Při odletu už platí INDIA a QNH 1015. Pro každou fázi porovnej čas, nové počasí a platnou informaci.');
        explanation('BRAVO při příletu','Vstupní bod BRAVO se objevil v žádosti i v povolení. Kód 4213 patřil příletu. Značka ≤ u 2 000 ft znamená nejvýše. L označuje levý okruh.');
        explanation('SIERRA při odletu','Stání 3, výstup přes SIERRA, levá zatáčka a kód 4231. Údaj o stání si můžeš přenést z předchozího příletu. Kód odpovídače si vždy ověř z nového povolení.');
        explanation('Co znamenají prázdná místa','V modelu není samostatný GROUND ani APP. Podmínky nevyžadovaly zápis další oblačné vrstvy. V tomto letu neaktivujeme letový plán ani nežádáme samostatný průlet CTR, proto tyto části nevyplňujeme.');
      }else{
        explanation('Záhlaví','Přerušovaná linka označuje volací znak. Ve Flight Tools vyber konkrétní letadlo z My Hangar. Typ a volací znak se doplní do všech hlášení včetně volání na Praha INFORMATION.');
        explanation('ATIS','Zapiš písmeno, čas UTC, dráhu, převodní hladinu, počasí a QNH. Pod počasím je vzor pro aktivaci podaného letového plánu. Kanál 126,100 patří sektoru Čechy West. Před použitím ověř sektor i místní postup.');
        explanation('Přílet','Zvol plné přistání nebo nízké přiblížení. Při hlášení doplň polohu a hladinu letu, u nízkého přiblížení také důvod. Zakroužkuj MAX, jen pokud řídící stanovil horní mez.');
        explanation('Odlet','Řídící může povolení ohlásit předem nebo ho předat rovnou. Spouštění zakroužkuj až po schválení. Přerušení poslechu předem koordinuj s ATC. Vstup na dráhu a vzlet vyžadují zvláštní povolení.');
        explanation('Průlet CTR','Ohlas také polohu a hladinu letu. Výstupní bod je v závěru žádosti. Na dlouhou linku zapiš skutečně povolenou trať a pod ni omezení, QNH, kód odpovídače a další hlášení podle pokynů ATC.');
        explanation('Poznámky','Tři řádky dole slouží pro změny, časy a delší pokyny.');
      }
      button(left,'Procvičit celý let →',()=>{step=0;show(2);focusStep()},'rc-primary');
      return;
    }
    const s=steps[step];
    const current=Object.assign({},...steps.slice(0,step).map(v=>v.values));
    sheet.render(current,[],true);
    const line=add(left,'div',null,'rc-bar');
    add(line,'span','Situace '+(step+1)+' z '+steps.length,'rc-kicker');
    const select=add(line,'select');select.setAttribute('aria-label','Vybrat situaci');
    steps.forEach((it,i)=>{const opt=add(select,'option',(i+1)+'. '+it.title);opt.value=String(i)});
    select.value=String(step);select.onchange=()=>change(Number(select.value));
    const progress=add(left,'progress');progress.max=steps.length;progress.value=step+1;
    progress.setAttribute('aria-label','Průběh modelového letu');
    add(left,'h3',s.title);add(left,'p',s.intro);
    function exchange(p,who,msg,cls){
      const block=add(p,'div',null,'rc-line '+cls);
      add(block,'span',who,'rc-kicker');add(block,'p',msg);
    }
    if(s.heard)exchange(left,s.speaker||'Javor Věž',s.heard,'rc-tower');
    const response=document.createElement('div');response.className='rc-answer';response.hidden=true;
    const prompt=step<=1?'Ukázat zápis':'Ukázat odpověď a zápis';
    const reveal=button(left,prompt,()=>{
      const visible=response.hidden;
      response.hidden=!visible;
      reveal.setAttribute('aria-expanded',String(visible));
      reveal.textContent=visible?'Skrýt řešení':prompt;
      sheet.render(visible?{...current,...s.values}:current,visible?Object.keys(s.values):[],true);
      if(visible){
        const column=step<2?0:step<10?1:2;
        sheet.scroll.scrollLeft=(sheet.scroll.scrollWidth-sheet.scroll.clientWidth)*column/2;
      }
    },'rc-primary');
    reveal.setAttribute('aria-expanded','false');left.append(response);
    exchange(response,step<=1?'Zápis na kartu':'Pilot',s.reply,'rc-pilot');
    add(response,'p',s.note);
    add(response,'p','Nové údaje jsou na vzorové kartě zvýrazněné žlutě.','rc-sub');
    const nav=add(left,'div',null,'rc-bar');
    button(nav,'← Předchozí',()=>change(step-1)).disabled=step===0;
    button(nav,step===steps.length-1?'Znovu od začátku':'Další situace →',()=>change((step+1)%steps.length));
  }
  function focusStep(){
    const select=left.querySelector('select');
    select?.focus({preventScroll:true});
    const top=left.getBoundingClientRect().top-(document.getElementById('sections')?.offsetHeight||0)-12;
    if(top<0||top>innerHeight*.45)window.scrollBy(0,top);
  }
  function change(index){step=index;show(2);focusStep()}
  show(0);
}
window.MyPilotComms={menu,render,links};
})();

