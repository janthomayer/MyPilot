import {norm,delta,rad,angle,num,logAngle,scaleValue,paAngle,oatAngle,densityAt,windRead} from './math.js';
import {begin,line,poly,circle,label,box,point,colors,TAU} from './drawing.js';
const ink='#152936',red='#b03625',teal='#007461',navy='#16354d',cream='#fff9e8';
const rotate=(g,a,fn)=>{g.save();g.rotate(a*rad);fn();g.restore()};
export const windScale=2.65;
export const hubState=()=>({side:'calc',rot:0,cursor:logAngle(60),dial:0,gs:100,mark:false,from:0,speed:0,pa:4000,oat:15,cas:90,window:false});
function rim(g){
 const metal=g.createLinearGradient(-220,-210,210,210);
 for(const [p,c] of [[0,'#eff2e7'],[.25,'#9b9e91'],[.5,'#fffae5'],[.81,'#a5aca4'],[1,'#eee4c6']])metal.addColorStop(p,c);
 circle(g,0,0,282,metal,'#05151f',3);
 for(let i=0;i<360;i+=2)line(g,[point(i,275),point(i,280)],'#192a374a',1.8);
 circle(g,0,0,272,cream,ink,1.3);
}
function tickRing(g,inner){
 const sign=inner?-1:1;
 for(let i=100;i<1000;i++){
  if(i>=600?i%5:i>=300?i%2:0)continue;
  const n=i/10,major=i%10===0,show=major&&(n<=30||(n<40?n%2===0:n%5===0));
  const a=logAngle(n);
  line(g,[point(a,inner?227:230),point(a,(inner?227:230)+sign*(show?16:major?11:(i%5===0?8:5)))],ink,show?1.4:.82);
  if(show)rotate(g,a,()=>label(g,String(n),0,inner?-200:-258,inner&&n===60?red:ink,inner?13:15,700));
 }
}
function atmosphereWindow(g,o){
 // Magnified, non-linear alignment strip. Shared horizontal position = equal disk angle.
 const mid=paAngle(o.pa),px=12;
 box(g,-141,-131,282,109,navy,14);
 label(g,'TLAKOVÁ VÝŠKA  ·  ft',0,-116,colors.white,11,700);
 g.save();g.beginPath();g.rect(-130,-109,260,76);g.clip();
 for(let p=-3000;p<=23000;p+=500){
  const x=(paAngle(p)-mid)*px;
  if(Math.abs(x)>150)continue;
  if(p%2000===0&&Math.abs(x)>46)label(g,String(p),x,-94,colors.white,12,700);
  line(g,[[x,-79],[x,-85]],colors.white,1.2);
 }
 // A computed pressure altitude need not coincide with a printed tick.
 label(g,String(o.pa),0,-94,colors.orange,12,700);
 line(g,[[0,-79],[0,-89]],colors.orange,3);
 line(g,[[-133,-77],[133,-77]],colors.muted);
 for(let t=-85;t<=90;t++){
  const x=(oatAngle(t)+delta(o.rot)-mid)*px;
  if(Math.abs(x)>148)continue;
  const hot=t===o.oat,col=hot?colors.mint:colors.white;
  line(g,[[x,-75],[x,hot?-65:t%5?-71:-68]],col,hot?3:1);
  if(hot||t%10===0&&Math.abs(t-o.oat)>7)label(g,t+'°',x,-56,col,12,700);
 }
 g.restore();label(g,'OAT  ·  °C',0,-40,colors.white,10);
 label(g,'HUSTOTNÍ VÝŠKA',0,50,navy,12);
 const d=densityAt(o.rot);
 label(g,d>=-6000&&d<=26000?num(Math.round(d))+' ft':'mimo rozsah',0,77,teal,21,800);
}
function disk(g,o){
 rim(g);tickRing(g,false);
 circle(g,0,0,229,'#ede6d3',ink,1.6);
 circle(g,0,0,189,'#fff8e4','#968c73');
 rotate(g,o.rot,()=>{
  tickRing(g,true);
  // Time scale with hours and minutes, rotated together with red rate arrow.
  for(let m=60;m<600;m+=5){
   if(m>180&&m%10)continue;
   const a=logAngle(m),major=m<120?m%15===0:m<240?m%30===0:m%60===0;
   line(g,[point(a,186),point(a,major?180:183)],teal,1.2);
   if(major)rotate(g,a,()=>label(g,Math.floor(m/60)+':'+String(m%60).padStart(2,'0'),0,-171,teal,11));
  }
  rotate(g,logAngle(60),()=>{
   poly(g,[[0,-228],[-7,-211],[7,-211]],red);
   label(g,'60',0,-200,red,15,800);
  });
 });
 circle(g,0,0,157,'#f1ecd9','#b2a689',1);
 if(o.window)atmosphereWindow(g,o);
 else{
  label(g,'MY PILOT',0,-108,'#8e7755',14,800);
  label(g,'E6-B',0,-69,ink,44,800);
  label(g,'R Y C H L O S T   •   Č A S',0,-34,ink,10);
  label(g,'VNĚJŠÍ',-65,44,teal,12);label(g,'VNITŘNÍ',65,44,teal,12);
  label(g,num(scaleValue(o.cursor)),-65,72,ink,25,800);
  label(g,num(scaleValue(o.cursor-o.rot)),65,72,ink,25,800);
 }
 label(g,'▲  60   /   1 h',0,112,red,14,800);
 // Red index locates the rate, translucent ruler reads the two rings.
 const idx=o.rot+logAngle(60);
 rotate(g,idx,()=>poly(g,[[-7,-288],[7,-288],[0,-274]],'#ff9766'));
 rotate(g,o.cursor,()=>{
  box(g,-13,-291,26,132,'#17b59f30',6,'#00877991');
  line(g,[[0,-288],[0,-165]],'#008572',1.2);
  poly(g,[[-8,-290],[8,-290],[0,-277]],teal);
 });
 circle(g,0,0,13,'#b29b6d',ink,1.1);circle(g,0,0,7,'#f8eabd',ink);
}
function grid(g,o){
 const k=windScale,offset=o.gs*k;
 g.save();g.beginPath();g.arc(0,0,208,0,TAU);g.clip();
 g.translate(0,offset);
 for(let a=-90;a<=90;a++){
  if(Math.abs(a)>35&&a%5)continue;
  const major=a%5===0;
  line(g,[point(a,0),point(a,offset+240)],a===0?red:major?'#4355689c':'#81939959',a===0?1.8:major?1.2:.68);
 }
 for(let n=0;n<o.gs+85;n++){
  if(n<o.gs-82)continue;
  const major=n%10===0;
  if(major||n%2===0){
   g.beginPath();g.arc(0,0,n*k,-Math.PI,0);g.strokeStyle=major?'#354657b8':'#6b7b8942';g.lineWidth=major?1.15:.72;g.stroke();
  }
  line(g,[[-(n%5===0?10:4),-n*k],[n%5===0?10:4,-n*k]],red,.92);
  if(major)for(const s of [-1,1]){
   const x=s*22,y=-n*k;
   box(g,x-10,y-6,20,12,'#fcf8e9',2);label(g,String(n),x,y,ink,11,700);
  }
 }
 const radius=Math.max(60,Math.round((o.gs+33)/10)*10);
 for(let a=-40;a<=40;a+=5)if(a&&Math.abs(a*rad*radius*k)>29){
  const [x,y]=point(a,radius*k);
  box(g,x-10,y-7,20,14,'#fff5dc',3);label(g,Math.abs(a)+'°',x,y,teal,11,800);
 }
 g.restore();
}
function wind(g,o){
 rim(g);
 for(let i=0;i<360;i++){
  const a=i-o.dial;
  line(g,[point(a,211),point(a,i%10===0?232:i%5===0?226:219)],ink,i%10?1:1.6);
  if(i%10===0)rotate(g,a,()=>label(g,i%90===0?['N','E','S','W'][i/90]:String(i),0,-250,i%90===0?red:ink,i%90===0?22:14,700));
 }
 circle(g,0,0,209,'#f6f1dc',ink,2);grid(g,o);
 poly(g,[[0,-268],[-11,-291],[11,-291]],'#ff905e');
 line(g,[[0,-229],[0,-266]],red,2);
 circle(g,0,0,7,'#ffffffaa',ink,2);circle(g,0,0,2,ink);
 if(o.mark){
  const [x,y]=point(o.from-o.dial,o.speed*windScale);
  const {wca,tas}=windRead(o.dial,o.gs,o.from,o.speed);
  const origin=[0,o.gs*windScale];
  g.save();g.beginPath();g.arc(0,0,207,0,TAU);g.clip();
  line(g,[origin,[x,y]],teal,2.1,[7,4]);
  line(g,[[0,0],[x,y]],red,2,[4,4]);
  circle(g,x,y,6,'#de452c',cream,2);circle(g,x,y,9,'',red,1.5);
  g.restore();
  const baseline=y>116&&Math.abs(x)<96?-151:151;
  box(g,-83,baseline-18,166,35,navy,7);
  label(g,tas>.01?'WCA   '+(wca>0?'+':'')+num(wca)+'°':'TAS 0 kt',0,baseline,colors.white,16,700);
 }
}
export function wheel(canvas,o,zoom=1,center=[0,0]){
 if(!canvas.clientWidth)return;
 const g=begin(canvas,zoom,center);
 if(o.side==='wind')wind(g,o);else disk(g,o);
}
