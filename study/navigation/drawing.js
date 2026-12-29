import {rad,polar,bearing,angle,direction,norm,clamp,sum,intersections,delta} from './math.js';
export const colors={mint:'#69eed1',blue:'#7bd1ff',orange:'#ffbb70',rose:'#ff8c8a',white:'#f2f7ff',muted:'#9cbad0',lav:'#c6a9ff'};
const {mint,blue,orange,rose,white,muted,lav}=colors;
export const TAU=Math.PI*2;
export function begin(canvas,zoom=1,center=[0,0]){
 const d=Math.min(window.devicePixelRatio||1,2.4),n=Math.max(1,Math.round(canvas.clientWidth*d));
 if(canvas.width!==n||canvas.height!==n){canvas.width=n;canvas.height=n}
 const g=canvas.getContext('2d');
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,n,n);g.setTransform(n/600,0,0,n/600,n/2,n/2);
 g.scale(zoom,zoom);g.translate(-center[0],-center[1]);
 g.lineCap='round';g.lineJoin='round';
 return g;
}
export function line(g,points,color,width=1,dash=[]){
 g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
 g.lineWidth=width;g.strokeStyle=color;g.setLineDash(dash);g.stroke();g.setLineDash([]);
}
export function poly(g,points,col,edge='',weight=1){
 g.beginPath();for(const p of points)g.lineTo(...p);g.closePath();g.fillStyle=col;g.fill();
 if(edge){g.strokeStyle=edge;g.lineWidth=weight;g.stroke()}
}
export function circle(g,x,y,r,color,edge='',w=1){
 g.beginPath();g.arc(x,y,r,0,TAU);
 if(color){g.fillStyle=color;g.fill()}
 if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}
}
export function label(g,s,x,y,color=white,size=16,bold=600,align='center'){
 g.textAlign=align;g.textBaseline='middle';g.font=bold+' '+size+'px system-ui, sans-serif';g.fillStyle=color;g.fillText(s,x,y);
}
export function box(g,x,y,w,h,fill,r=8,edge=''){
 g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);
 g.fillStyle=fill;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=1.5;g.stroke()}
}
export function tag(g,s,x,y,col=white,size=17){
 g.font='600 '+size+'px system-ui, sans-serif';const w=g.measureText(s).width+22;
 box(g,x-w/2,y-size*.85,w,size*1.7,'#061322eb',7,col+'66');label(g,s,x,y,col,size);
}
export function point(a,r){const [x,y]=polar(a,r);return [x,-y]}
export function arrow(g,a,b,color,width=3,dash=[]){
 const dist=Math.hypot(b[1]-a[1],b[0]-a[0]);if(dist<.1)return;
 const rot=Math.atan2(b[1]-a[1],b[0]-a[0]);
 g.save();g.translate(...a);g.rotate(rot);
 const size=Math.min(9+width,dist*.45);
 line(g,[[0,0],[dist-size*.65,0]],color,width,dash);
 poly(g,[[dist,0],[dist-size,-size*.49],[dist-size*.75,0],[dist-size,size*.49]],color);
 g.restore();
}
export function arc(g,start,end,r,col,w=2,dash=[]){
 const a=delta(end,start);if(Math.abs(a)<.01)return;
 g.beginPath();g.arc(0,0,r,(start-90)*rad,(start-90+a)*rad,a<0);
 g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash);g.stroke();g.setLineDash([]);
}
export function airplane(g,x,y,azimuth,s=1,col=white){
 g.save();g.translate(x,y);g.rotate(azimuth*rad);g.scale(s,s);
 g.shadowColor='#031421b3';g.shadowBlur=6;g.shadowOffsetY=4;
 const half=[[0,-40],[4,-34],[5,-14],[40,-4],[42,4],[5,1],[3,23],[16,29],[16,34],[1,31],[0,38]];
 poly(g,[...half,...half.slice().reverse().map(([u,v])=>[-u,v])],col,'#123149',1.2);
 g.shadowBlur=0;g.shadowOffsetY=0;
 poly(g,[[-3,-21],[3,-21],[4,-14],[-4,-14]],'#265678');
 line(g,[[0,17],[0,36]],'#71a8bf',1.5);
 circle(g,-40,1,1.8,'#ff746f');circle(g,40,1,1.8,'#53edab');g.restore();
}
function compassRing(g){
 const color=g.createRadialGradient(0,0,15,0,0,290);
 color.addColorStop(0,'#1c4860');color.addColorStop(.79,'#12344d');color.addColorStop(1,'#0c2137');
 circle(g,0,0,292,color,'#36516b',2);
 for(let i=0;i<360;i++){
  const major=i%10===0;if(i%2&&i%45)continue;
  line(g,[point(i,major?233:241),point(i,248)],major?'#b9d1df':'#6585a2',major?2:1);
  if(i%45===0)label(g,direction(i)[0],...point(i,271),i===0?rose:i%90===0?white:blue, i%90===0?27:19,700);
  else if(i%30===0)label(g,i,...point(i,268),muted,17);
 }
 for(let a=0;a<180;a+=45)line(g,[point(a,-231),point(a,231)],'#dcefff35',1,[4,6]);
 circle(g,0,0,230,'','#5d839c80',1.5);
}
function compassArt(g,heading){
 for(let a=0;a<360;a+=45){
  const edge=a%90===0?213:152;
  poly(g,[[0,0],point(a-24,72),point(a,edge)],'#b9e8ff20');
  poly(g,[[0,0],point(a+24,72),point(a,edge)],'#b9e8ff0b');
 }
 for(const r of [78,146,204])circle(g,0,0,r,'','#a0d4ef25',1.2);
 if(heading<=180)arc(g,0,heading,110,mint,4);
 if(heading>180){
  g.beginPath();g.arc(0,0,110,-Math.PI/2,(heading-90)*rad);
  g.strokeStyle=mint;g.lineWidth=4;g.stroke();
 }
 line(g,[point(heading,-207),[0,0]],'#90c2d788',2,[5,6]);
 arrow(g,[0,0],point(heading,237),mint,5);
 airplane(g,0,0,heading,1.55);
 circle(g,...point(heading,225),9,mint,white,2);
}
function airport(g){
 g.save();g.rotate(55*rad);
 box(g,-9,-41,18,82,'#425664',1,'#f1f7ed');
 line(g,[[0,-31],[0,31]],white,1.8,[4,5]);
 for(let i=0;i<2;i++)line(g,[[-6,i?36:-36],[6,i?36:-36]],white,3);
 box(g,14,-28,10,26,'#dde4df',2);
 g.restore();
}
function atzArt(g,o){
 const r=157;
 g.save();g.beginPath();g.arc(0,0,230,0,TAU);g.clip();
 for(let i=0;i<12;i++){
  const pts=[];
  for(let n=-246;n<=246;n+=7)pts.push([n,i*41-225+Math.sin(.025*n+i)*17+8*Math.cos(n*.047-i*3)]);
  line(g,pts,'#4caf9c22',1.6);
 }
 const river=Array.from({length:120},(_,i)=>[-256+i*4.4,66+41*Math.sin(i*.084)+12*Math.cos(i*.19)]);
 line(g,river,'#4eaad437',9);line(g,river,'#77c3e943',2);
 circle(g,0,0,r,'#4ebc9e0e',mint,2);
 g.setLineDash([2,6]);circle(g,0,0,r-6,'',mint,1);g.setLineDash([]);
 label(g,'ATZ',-77,-94,'#9bffdfba',18);
 const p=o.pos.map(x=>x*r),v=polar(o.track,650);
 const px=[p[0],-p[1]],dir=[v[0],-v[1]];
 line(g,[sum(px,dir),sum(px,dir.map(u=>-u))],'#e9f8ff70',2,[7,7]);
 const hits=intersections(o.pos,o.track);
 for(const hit of hits){
  const u=[hit.p[0]*r,-hit.p[1]*r];
  const strong=o.mode==='free'||(o.mode==='in')===hit.entry;
  if(strong){
   line(g,[[0,0],u],blue,3,[4,7]);circle(g,...u,8,hit.entry?orange:mint,'#0b2435',3);
  }
 }
 airport(g);
 arrow(g,px,sum(px,point(o.track,76)),orange,4);
 airplane(g,...px,o.track,.8);g.restore();
}
function windArt(g,o){
 const {result:f,tas,variation,deviation,from,speed,progress=0}=o;
 const scale=188/Math.max(tas,f.gs);
 const north=(v,col,r)=>arrow(g,[0,0],point(v,r),col,2,[7,4]);
 if(o.tab==='north'){
  north(0,blue,228);north(variation,orange,205);north(variation+deviation,lav,182);
  for(const [a,r,col] of [[0,228,blue],[variation,205,orange],[variation+deviation,182,lav]]){
   circle(g,...point(a,r),5,col,'#08263d',1.5);
  }
  arc(g,0,variation,130,orange,5);arc(g,variation,variation+deviation,163,lav,5);
  arrow(g,[0,0],point(f.heading,225),mint,4);
  airplane(g,0,0,f.heading,1.24);
  return;
 }
 const start=point(f.track,-91),end=point(f.track,193);
 const A=sum(start,point(f.heading,tas*scale)),B=sum(start,point(f.track,f.gs*scale));
 for(const r of [85,159])circle(g,0,0,r,'','#729baf52');
 line(g,[start,end],mint,1.8,[6,6]);
 const flow=point(from+180,1);
 if(speed){
  g.save();g.beginPath();g.arc(0,0,224,0,TAU);g.clip();
  for(let i=0;i<42;i++){
   const k=((i*.618+progress*speed/80)%1)*640-320,p=sum(point(from+90,((i*71)%410)-205),flow.map(v=>v*k));
   line(g,[p,sum(p,flow.map(v=>v*(10+speed*.4)))],'#ffce8450',2);
  }
  g.restore();
 }
 if(o.tab==='motion'){
  const dest=sum(start,point(f.heading,275));
  line(g,[start,dest],blue,2.5,[9,8]);
  const p=sum(start,point(f.track,260*progress));
  arrow(g,start,p,mint,4);
  arrow(g,p,sum(p,point(from+180,speed*1.65)),orange,3);
  airplane(g,...p,f.heading,.95);
 }else{
  arrow(g,start,A,blue,4);arrow(g,start,B,mint,4);arrow(g,A,B,orange,4);
  g.save();g.translate(...start);arc(g,f.track,f.heading,77,white,3);g.restore();
  airplane(g,...start,f.heading,.89);
  circle(g,...A,4,blue);circle(g,...B,4,mint);
 }
}
export function diagram(canvas,kind,o){
 if(!canvas.clientWidth)return;
 const g=begin(canvas);compassRing(g);
 if(kind==='rose')compassArt(g,o.heading);
 else if(kind==='atz')atzArt(g,o);
 else windArt(g,o);
}
