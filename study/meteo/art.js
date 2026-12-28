// Procedural artwork. All geometry is in display pixels, heights are AGL.
import {clamp,mix,ft} from './model.js';
const PI=Math.PI,TAU=2*PI;
export const ink={red:'#ff7665',blue:'#49b9ff',violet:'#d7a1ff',aqua:'#77efd9',white:'#f7fbff'};
export function fit(canvas,w,h){
 const d=Math.min(2,window.devicePixelRatio||1);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 }
 const g=canvas.getContext('2d');g.setTransform(d,0,0,d,0,0);
 return g;
}
export function line(g,pts,col,width=1,dash=[]){
 g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);
 g.strokeStyle=col;g.lineWidth=width;g.setLineDash(dash);g.stroke();g.setLineDash([]);
}
function poly(g,pts,col){g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fillStyle=col;g.fill()}
function gradient(g,y,h,colors){
 const grad=g.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));return grad;
}
function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
function dot(g,x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
export function text(g,s,x,y,color,size=12,weight=600,align='left'){
 g.font=weight+' '+size+'px system-ui, sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y);
}
function pill(g,s,x,y,col=ink.white,size=12){
 g.font='600 '+size+'px system-ui, sans-serif';const w=g.measureText(s).width+16;
 g.fillStyle='rgba(6,23,41,.86)';g.beginPath();
 if(g.roundRect)g.roundRect(x-w/2,y-11,w,22,6);else g.rect(x-w/2,y-11,w,22);g.fill();
 text(g,s,x,y,col,size,600,'center');return w;
}
function rand(i){const r=Math.sin(i*12.9898+121.97)*43758.5453;return r-Math.floor(r)}
function arrow(g,x,y,u,v,col,t,scale=1){
 const len=Math.hypot(u-x,v-y);if(len<18)return;
 g.save();g.translate(x,y);g.rotate(Math.atan2(v-y,u-x));g.lineCap='round';
 line(g,[[0,0],[len,0]],'#09234255',4*scale);
 line(g,[[0,0],[len,0]],col,1.5*scale);
 for(let i=0;i<2;i++){
  const p=6+(len-9)*((t*1.1+i*.5+10)%1);
  line(g,[[p-5*scale,-4*scale],[p,0],[p-5*scale,4*scale]],col,2*scale);
 }
 g.restore();
}
// Deterministic fractal noise makes rough, sunlit cloud edges without per-frame pixel work.
const grid=Float32Array.from({length:65536},(_,i)=>rand(i));
function noise(x,y){
 x+=512;y+=512;
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
 const a=u*u*(3-2*u),b=v*v*(3-2*v),k=i+256*j;
 return mix(mix(grid[k&65535],grid[(k+1)&65535],a),mix(grid[(k+256)&65535],grid[(k+257)&65535],a),b);
}
const clouds=new Map();
function cloud(kind){
 if(clouds.has(kind))return clouds.get(kind);
 const c=document.createElement('canvas'),tower=kind==='Cb',thin=/^(Ci|Cs)$/.test(kind),cumulus=/^(Cu|Sc)$/.test(kind);
 const w=c.width=tower?380:512,h=c.height=tower?376:thin?98:176;
 const ctx=c.getContext('2d'),img=ctx.createImageData(w,h),data=img.data;
 const seed=kind.charCodeAt(1)*.49+kind.charCodeAt(0);
 const blobs=[];
 function lobe(x,y,rx,ry){blobs.push([x,y,1/rx,1/ry])}
 if(tower){
  lobe(.51,.13,.43,.075);lobe(.44,.16,.29,.12);lobe(.45,.32,.19,.28);
  lobe(.46,.59,.22,.38);lobe(.53,.73,.32,.21);lobe(.51,.85,.43,.095);
  for(let i=0;i<26;i++){
   const y=.16+.64*rand(i+8);lobe(.46+(rand(i+15)-.5)*(.31+y*.38),y,.055+.09*rand(i+83),.065+.09*rand(i+7));
  }
 }else if(cumulus){
  lobe(.5,.75,.43,.135);
  for(let i=0;i<17;i++){
   const x=.14+.72*rand(i+seed),r=.16+(.5-Math.abs(x-.5))*rand(i+5)*.8;
   lobe(x,.81-r*.78,.065+r*.16,r);
  }
 }else lobe(.5,.5,.477,.39);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=i/w,y=j/h,p=x*(tower?5:thin?4:8)+seed,q=y*(thin?8:tower?6:4)+(kind==='Ci'?x*4:0);
  let fuzz=0,amp=.55;
  for(let k=1;k<=32;k*=2){fuzz+=amp*noise(p*k,q*k);amp*=.52}
  let shape=-10;
  for(let n=0;n<blobs.length;n++){
   const l=blobs[n],a=(x-l[0])*l[2],b=(y-l[1])*l[3];shape=Math.max(shape,1-a*a-b*b);
  }
  const thick=shape*.65+(fuzz-.52)*(tower?1.18:1.55);
  const a=clamp(thick*(thin?1:2.9)) *clamp(Math.min(x,1-x,y,1-y)*24);
  if(a<=0)continue;
  const dark=kind==='Ns'||kind==='St';
  const l=clamp(1.06-(tower?.86:.61)*y+(fuzz-.5)*.7-(dark?.31:0)+(x-.5)*.13);
  const k=4*(j*w+i);
  data[k]=thin?241:43+215*l;data[k+1]=thin?250:61+197*l;data[k+2]=thin?255:82+174*l;
  data[k+3]=255*a*(thin?.81:1);
 }
 ctx.putImageData(img,0,0);clouds.set(kind,c);return c;
}
function sprite(g,type,x,y,w,h,alpha=1,flip=false){
 if(w<1||h<1)return;
 g.save();g.globalAlpha=alpha;g.translate(x,y);if(flip)g.scale(-1,1);
 g.drawImage(cloud(type),-w/2,-h,w,h);g.restore();
}
export function layers(o){
 const {key,x,gap,t}=o;
 const warm=x+.59*gap,cold=x-.41*gap;
 const a=[];
 function add(type,center,width,base,top){
  if(center+width/2>-.1&&center-width/2<1.1)a.push({type,center,width,base,top});
 }
 if(key==='warm'){
  add('Ci',x+.425,.22,8200,10800);add('Cs',x+.32,.31,6400,9200);
  add('As',x+.219,.29,3200,7400);add('Ns',x+.077,.31,850,5600);
  add('St',x-.025,.22,200,1300);add('Sc',x-.26,.32,780,2400);
 }else if(key==='slow'){
  add('Cs',x-.425,.26,6200,8800);add('As',x-.31,.32,2450,6600);
  add('Ns',x-.155,.39,520,5400);add('St',x-.135,.19,280,1220);
  add('Cu',x+.29,.35,1580,3200);add('Cb',x,.175,540,10100);
 }else if(key==='fast'){
  add('Cu',x+.32,.36,1650,3400);add('Sc',x-.36,.36,1380,2760);
  add('Cb',x-.026,.26,740,9700);add('Cb',x+.03,.31,410,11300);
 }else if(o.still){
  add('Cs',.13,.42,6400,8900);add('As',.29,.55,2100,6700);
  add('Ns',.47,.5,780,5100);add('St',.48,.29,o.base*.3048,1270);
  add('Cu',.82,.33,1610,3180);
 }else{
  add('Ci',warm+.32,.29,7550,10000);add('As',warm+.2,.32,2500,7200);
  add('As',cold-.22,.35,2450,5700);add('Ns',warm+.07,.3,760,5240);
  add('Ns',cold-.056,.32,910,6100);add('St',x,.25,230,1490);
  if(key==='oc'||t<.29)add('Cb',cold,.165,680,8500);
  if(t>.55)add('Sc',x-.31,.24,1230,2860);
 }
 return a;
}
function ridge(g,w,y,amp,col,seed){
 g.beginPath();g.moveTo(0,y+amp*1.3);
 for(let x=0;x<=w+3;x+=3){
  const n=x/w;
  g.lineTo(x,y-amp*(.58*noise(7*n,seed)+.26*noise(22*n,seed)+.13*noise(64*n,seed)+.07*rand(x)));
 }
 g.lineTo(w,y+amp*1.3);g.closePath();g.fillStyle=col;g.fill();
}
function terrain(g,w,h,ground){
 rect(g,0,ground,w,h-ground,'#294c4d');
 for(let i=0;i<3;i++)ridge(g,w,ground+3,45-12*i,['#52748788','#425f70','#294a51'][i],i*32);
 for(let i=0;i<70;i++){
  const x=rand(i)*w,y=ground-1-rand(i+80)*9;
  poly(g,[[x-3,y],[x,y-8],[x+3,y]],'#193e40');
 }
 rect(g,0,ground,w,h-ground,gradient(g,ground,h-ground,['#4a7060','#182e33','#091923']));
 for(let j=0;j<20;j++){
  const x=rand(7*j)*w,y=ground+2+rand(j)*23;
  rect(g,x,y,10+rand(61+j)*75,2,'#d7c97926');
 }
}
function tower(g,x,y,s){
 g.save();g.translate(x,y);g.scale(s,s);
 rect(g,-42,-10,24,10,'#b1babd');rect(g,-40,-8,17,8,'#465961');
 poly(g,[[-44,-10],[-31,-15],[-16,-10]],'#425361');
 rect(g,-7,-26,14,26,'#d6ddd9');rect(g,1,-26,6,26,'#748897');
 poly(g,[[-9,-23],[-12,-32],[12,-32],[9,-23]],'#142a3b');
 rect(g,-13,-33,26,2,'#e3e9e9');rect(g,-8,-30,6,5,'#66aecb');
 line(g,[[0,-33],[0,-43]],'#203546',1.8);dot(g,0,-43,1.9,'#fe6455');
 g.restore();
}
function shower(g,x,w,base,ground,t,power,storm=false,snow=false){
 if(x+w/2<0||x-w/2>g.canvas.width||base>=ground||power<=0)return;
 g.save();
 const depth=ground-base;
 if(snow){
  for(let i=0;i<Math.min(460,w*2.7);i++){
   const p=(rand(i+11)+t*(.22+.16*rand(i)))%1;
   const u=x+w*(rand(i+47)+rand(i+58)-1)*.49+5*Math.sin(i+t*2);
   dot(g,u,base+depth*p,.6+rand(i+74)*1.6,'rgba(250,254,255,'+(.35+.56*rand(i+51))+')');
  }
  g.restore();return;
 }
 const veil=g.createLinearGradient(x-w/2,0,x+w/2,0);
 for(const [s,v] of [[0,0],[.24,.5],[.55,1],[.8,.53],[1,0]])veil.addColorStop(s,'rgba(49,79,106,'+(power*v*.72)+')');
 rect(g,x-w/2,base,w,depth,veil);
 g.beginPath();
 for(let i=0;i<Math.min(600,w*power*1.9);i++){
  const p=(rand(i+5)+t*(.9+rand(i+6)))%1;
  const u=x+w*(rand(i+71)+rand(i+181)-1)*.48+10*p,v=base+depth*p;
  g.moveTo(u,v);g.lineTo(u+1.7,Math.min(ground,v+5+7*power));
 }
 g.strokeStyle='rgba(204,231,251,'+(.18+power*.29)+')';g.lineWidth=.9;g.stroke();
 if(storm){
  const p=(t*1.27)%1;
  g.globalAlpha=.9*clamp(1-p*3);
  const pts=Array.from({length:13},(_,i)=>[x+w*(.13*rand(i+Math.floor(t*1.27))-.12+.08*i/12),base+depth*i/12]);
  g.shadowColor='#9ce1ff';g.shadowBlur=10;line(g,pts,'#fffae7',2);
 }
 g.restore();
}
const sky=(g,w,h)=>rect(g,0,0,w,h,gradient(g,0,h,['#103366','#286294','#79adc7','#d6e0d7']));
function wedges(o){
 const {key,x,t,gap}=o;
 if(o.still)return [[x,0,x-.9,10100,ink.blue,-1,'Chladný']];
 if(!o.occ){
  const hot=key==='warm';
  return [[x,0,x+(hot?.61:key==='slow'?-.57:-.32),11100,hot?ink.red:ink.blue,hot?1:-1,'Studený']];
 }
 // Once the surface fronts meet, the two sloping boundaries share an elevated junction.
 const height=3800*clamp((t-.29)/.48),junction=x+(key==='ow'?1:-1)*height/28000;
 const left=gap?x-gap*.41:junction,right=gap?x+gap*.59:junction;
 return [[left,height,left-.40,10800,ink.blue,-1,key==='ow'?'Chladný':'Nejchladnější'],
         [right,height,right+.54,10800,ink.red,1,key==='ow'?'Nejchladnější':'Chladný']];
}
function rainBand(o){
 if(o.still)return [.46,.33,[0,.44,.88,.25,.68][o.frame]];
 if(o.occ)return [o.x+.02,.47,.74];
 if(o.key==='warm')return [o.x+.065,.29,.68];
 if(o.key==='slow')return [o.x-.17,.41,.69];
 return [o.x,.17,.98];
}
export function section(g,w,h,o,t,mini){
 const {x,key,occ,still}=o;
 const compact=w<600,ground=h-(mini?16:compact?35:43),sy=(ground-13)/11300;
 const X=a=>a*w,Y=m=>ground-m*sy;
 const tags=[],regions=[];
 sky(g,w,h);
 const fronts=wedges(o);
 const isWarm=key==='warm',fast=key==='fast',occluded=occ&&!o.gap;
 const fill=(points,c,alpha)=>{g.save();g.globalAlpha=alpha;poly(g,points,c);g.restore()};
 const groundX=X(x);
 rect(g,0,0,w,ground,gradient(g,0,ground,['#fe955000','#f5906138','#ff894878']));
 for(const [x0,z0,x1,z1,,side,label] of fronts){
  const edge=side<0?0:w;
  const points=[[groundX,ground],[X(x0),Y(z0)],[X(x1),Y(z1)],[edge,Y(z1)],[edge,ground]];
  if(!occluded)points.shift();
  fill(points,label==='Nejchladnější'?'#1460df':'#308dec',.47);
 }
 if(!mini){
  for(const z of [2000,4000,6000,8000,10000])line(g,[[0,Y(z)],[w,Y(z)]],'#e8f4ff35',1,[4,6]);
 }
 const list=layers(o),[rainX,rainW,rain]=rainBand(o);
 shower(g,X(rainX),X(rainW),Y(fast?1350:2080),ground,t,rain,fast,o.snow);
 if(key==='slow'||key==='oc')shower(g,groundX,X(.107),Y(1600),ground,t,.91,key==='slow');
 for(const item of list){
  const {center,width,base,top,type}=item;
  const left=X(center-width/2),cw=X(width),ch=(top-base)*sy;
  const cx=left+cw/2,cy=Y(base);
  if(left>w||left+cw<0)continue;
  sprite(g,type,cx,cy+ch*.06,cw,ch*1.12);
  regions.push({key:type,x:left,y:cy-ch,w:cw,h:ch});
  if(!mini&&cx>(compact?52:92)&&cx<w-17)tags.push([type,cx,Y(base+(top-base)*(type==='Cb'?.58:.46))]);
 }
 for(const [x0,z0,x1,z1,col,side] of fronts){
  const u=X(x0),v=Y(z0),a=X(x1),b=Y(z1);
  line(g,[[u,v],[a,b]],'#08315375',5);
  line(g,[[u,v],[a,b]],col,mini?2:2.7);
  const off=fast?-18:-10;
  arrow(g,mix(u,a,.08),mix(v,b,.08)+off,mix(u,a,fast?.21:.49),mix(v,b,fast?.21:.49)+off,'#ffddac',t);
  if(fast)arrow(g,mix(u,a,.78),mix(v,b,.78)-16,mix(u,a,.4),mix(v,b,.4)-16,'#d7f0ff',t);
  else arrow(g,mix(u,a,.57),mix(v,b,.57)-10,mix(u,a,.88),mix(v,b,.88)-10,'#ffddac',t);
  if(!still)arrow(g,X(x0+side*.19),ground-26,X(x0+side*.05),ground-26,'#c4efff',t);
 }
 if(occluded)line(g,[[groundX,ground],[X(fronts[0][0]),Y(fronts[0][1])]],ink.violet,3);
 if(!occ&&!still){
  const s=isWarm?-1:1;
  arrow(g,X(x+s*.29),ground-28,X(x+s*.13),ground-28,'#ffe0ab',t);
 }
 terrain(g,w,h,ground);
 if(mini)return;
 const zeroY=Y(o.zero);
 const zpts=[];
 for(let i=0;i<=30;i++){const u=i/30;zpts.push([X(u),Math.min(ground,zeroY+sy*620*(Math.tanh((u-x)*6)-Math.tanh((.5-x)*6))*(isWarm||key==='ow'?1:-1))])}
 if(o.zero>0||o.temp===0)line(g,zpts,'#fff6b8',1.7,[5,5]);
 const station=X(.5);
 line(g,[[station,12],[station,ground]],'#fffc',1.2,[3,4]);
 tower(g,station,ground,compact?.6:.86);
 if(o.icing&&o.base*.3048<5100){
  const low=Math.max(o.zero,o.base*.3048);
  const high=Math.min(5600,low+1800);
  if(high>low){
   rect(g,station-12,Y(high),24,Y(low)-Y(high),'#8eeeff44');
   line(g,[[station+8,Y(low)],[station+15,Y(low)],[station+15,Y(high)],[station+8,Y(high)]],'#b8ffff',2);
   if(!compact)tags.push(['Námraza',station+58,Y((high+low)/2),'ice']);
  }
 }
 if(o.turb>1&&Math.abs(x-.5)<.18){
  for(let i=0;i<3;i++){
   const cx=X(.5)+24+i*12,cy=ground-15-i*7;
   g.beginPath();g.arc(cx,cy,6,t*3,t*3+5.25);g.strokeStyle='#ffcb73';g.lineWidth=2;g.stroke();
  }
 }
 const leftW=compact?48:85;
 rect(g,0,0,leftW,ground,'#081d35a3');
 for(const z of [2000,4000,6000,8000,10000]){
  if(compact){
   text(g,fmtHeight(z),leftW/2,Y(z)-6,'#eff7ff',10,600,'center');
   text(g,fmtHeight(ft(z)),leftW/2,Y(z)+6,'#a8defa',10,500,'center');
  }else text(g,fmtHeight(z)+' / '+fmtHeight(ft(z)),leftW/2,Y(z),'#e1f4ff',10,600,'center');
 }
 function fmtHeight(n){return String(Math.round(n/10)*10)}
 text(g,'m / ft',leftW/2,13,'#c9e6ff',10,600,'center');
 const used=[];
 function place(label,px,py,col,key,size=12,optional=false){
  g.font='600 '+size+'px system-ui, sans-serif';
  const half=g.measureText(label).width/2+9;
  const u=clamp(px,leftW+half+1,w-half-2);
  for(const delta of [0,-25,25,-49,49]){
   const y=py+delta;
   if(key!=='station'&&(y>ground-12||y<14))continue;
   if(used.some(([a,b,r])=>Math.abs(a-u)<r+half&&Math.abs(b-y)<24))continue;
   if(optional&&Math.abs(delta)>25)break;
   used.push([u,y,half]);
   const width=pill(g,label,u,y,col,size);
   if(key)regions.push({key,x:u-width/2-2,y:y-12,w:width+4,h:24});
   return;
  }
 }
 if(o.zero>0||o.temp===0)place('0 °C',w-29,clamp(zpts[30][1],18,ground-14),'#fff2a1','ice',11);
 const mass=(a,b,label,c,k)=>{
  a=Math.max(leftW,X(a));b=Math.min(w,X(b));if(b-a<(compact?58:85))return;
  const px=(a+b)/2;place(label,px,ground-33,c,k,compact?10:12);
 };
 if(occ){
  mass(0,fronts[0][0],fronts[0][6],'#b2e4ff','cold');
  mass(fronts[1][0],1,fronts[1][6],'#b2e4ff','cold');
  place(compact?'Teplý':'Teplý vzduch',X(fronts[0][0]+.052),Y(fronts[0][1]+3400),'#ffd0ac','warm',11);
 }else{
  const westCold=!isWarm;
  mass(0,x,westCold?'Studený':'Teplý',westCold?'#bce3ff':'#ffce99',westCold?'cold':'warm');
  mass(x,1,westCold?'Teplý':'Studený',westCold?'#ffce99':'#bce3ff',westCold?'warm':'cold');
 }
 for(const [s,u,v,k] of tags.reverse()){
  if(u<leftW+14||v>ground-22)continue;
  place(s,u,v,k?'#b2f6ff':'#fff',k||s,compact?11:12,true);
 }
 for(const px of occ&&o.gap?[X(fronts[0][0]),X(fronts[1][0])]:[groundX]){
  const col=occluded?ink.violet:occ?(px<groundX?ink.blue:ink.red):still?ink.aqua:isWarm?ink.red:ink.blue;
  dot(g,px,ground,6,col);dot(g,px,ground,2,'white');
  regions.push({key:'front',x:px-15,y:ground-16,w:30,h:32});
 }
 place('Letiště A',station,ground+16,ink.aqua,'station',11);
 text(g,'Z',14,ground+16,'#cedeef',11);text(g,'V',w-14,ground+16,'#cedeef',11,600,'right');
 if(rain)regions.unshift({key:'rain',x:X(rainX-rainW/2),w:X(rainW),y:ground-48,h:48});
 for(const [a,b,c,d] of fronts){
  for(let i=0;i<=36;i++){
   const u=X(mix(a,c,i/36)),v=Y(mix(b,d,i/36));
   regions.splice(list.length,0,{key:'front',x:u-8,y:v-9,w:16,h:18});
  }
 }
 regions.unshift({key:isWarm?'warm':'cold',x:0,y:ground-64,w:groundX,h:72},
                 {key:isWarm||occ?'cold':'warm',x:groundX,y:ground-64,w:w-groundX,h:72});
 return regions;
}

// Synoptic symbols. The positive normal points to the right of a north/south line.
export function symbols(g,kind,points,size=9){
 const cold=kind==='slow'||kind==='fast',still=kind==='still',occ=kind==='ow'||kind==='oc';
 const color=cold?ink.blue:occ?ink.violet:ink.red;
 line(g,points,'#09162bad',size*.61);
 if(!still)line(g,points,color,2.8);
 const stride=size*(still?3.7:3.3);
 for(let i=0;i<points.length-1;i++){
  const [x,y]=points[i],[x1,y1]=points[i+1],angle=Math.atan2(y1-y,x1-x),len=Math.hypot(x1-x,y1-y);
  const count=Math.max(1,Math.round(len/stride));
  g.save();g.translate(x,y);g.rotate(angle);
  for(let n=0;n<count;n++){
   const k=i+n,triangle=cold||(occ||still)&&k%2===0;
   const col=still?triangle?ink.blue:ink.red:color;
   if(still)line(g,[[len*n/count,0],[len*(n+1)/count,0]],col,2.6);
   g.save();g.translate((n+.5)*len/count,0);
   if(triangle)poly(g,[[-size,0],[size,0],[0,-size*1.6]],col);
   else{g.fillStyle=col;g.beginPath();g.arc(0,0,size,0,PI,!still);g.fill()}
   g.restore();
  }
  g.restore();
 }
}
let land;
function mapBase(){
 if(land)return land;
 const c=document.createElement('canvas'),w=c.width=800,h=c.height=480;
 const g=c.getContext('2d'),img=g.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let z=0,d=0;
  for(let k=1;k<64;k*=2){
   const u=(i+j*.44)/185*k,v=j/115*k;
   const n=noise(u,v);
   z+=n/k;d+=(n-noise(u-.007*k,v-.008*k))/Math.sqrt(k);
  }
  const shade=clamp(34*z+170*d,5,92),p=(j*w+i)*4;
  img.data[p]=9+.56*shade;img.data[p+1]=35+shade;img.data[p+2]=48+.94*shade;img.data[p+3]=255;
 }
 g.putImageData(img,0,0);
 for(let i=0;i<6;i++){
  g.beginPath();g.moveTo(-30,i*140);
  g.bezierCurveTo(250,i*100-180,500,130+i*145,850,i*110-170);
  g.strokeStyle='#c2dfed29';g.lineWidth=1.5;g.stroke();
 }
 land=c;return c;
}
export function map(g,w,h,o,t){
 const {key,x,gap,occ,still}=o;
 const half=h/2,compact=w<550;
 g.drawImage(mapBase(),0,0,w,h);
 for(let j=-5;j<=5;j++){
  const px=w*(.5+j*.125),py=half+j*w*.125;
  line(g,[[px,0],[px,h]],'#b4d9ed26',1,[4,5]);
  line(g,[[0,py],[w,py]],'#b4d9ed26',1,[4,5]);
 }
 const curve=(a,v)=>w*(a+(still?.032:.112)*(v-.5)+.055*Math.sin((v-.5)*5));
 const [rx,rw,power]=rainBand(o);
 const normal=Array.from({length:15},(_,i)=>i/14);
 const path=a=>normal.map(v=>[curve(a,v),h*v]);
 const coldSide=key!=='warm';
 const mid=path(x);
 poly(g,[[0,0],...mid,[0,h]],coldSide?'#236fcd40':'#f9916236');
 poly(g,[[w,0],...mid,[w,h]],coldSide&&!occ?'#ea895039':'#236fcd40');
 if(gap)poly(g,[...path(x-gap*.41),...path(x+gap*.59).reverse()],'#ef774477');
 // A precipitation swath in the same relative position as the section.
 for(let i=0;i<160;i++){
  const v=(rand(i+16)+t*.017)%1;
  const px=curve(rx,v)+(rand(i+30)-.5)*w*rw*.83;
  dot(g,px,v*h,5+rand(i+8)*rw*w*.13,'rgba(87,229,199,'+.10*power+')');
  if((key==='fast'||key==='slow')&&i%2===0){
   dot(g,curve(x,v)+(rand(i)-.5)*14,v*h,3+rand(i+13)*7,'#ffc46094');
  }
 }
 const sz=compact?6.6:9;
 if(gap){
  symbols(g,'slow',path(x-gap*.41),sz);symbols(g,'warm',path(x+gap*.59),sz);
 }else symbols(g,key,mid,sz);
 const px=w*x;
 for(const v of [.25,.72]){
  if(still){
   arrow(g,curve(.27,v-.12),h*(v-.12),curve(.27,v+.12),h*(v+.12),'#b2dcff',t);
   arrow(g,curve(.76,v+.12),h*(v+.12),curve(.76,v-.12),h*(v-.12),'#ffcca5',t);
  }else{
   const u=curve(x,v);
   arrow(g,u-w*.12,h*v,u+w*.12,h*v,'#ffffff',t);
  }
 }
 line(g,[[0,half],[w,half]],'#ffffffa8',1.25,[6,6]);
 dot(g,w/2,half,9,'#061b2b');dot(g,w/2,half,6,ink.aqua);dot(g,w/2,half,3,'#051c2f');
 pill(g,'Letiště A',w/2,half+25,ink.aqua,12);
 const left=occ?key==='oc'?'Nejchladnější':'Chladný':coldSide?'Studený':'Teplý';
 const right=occ?key==='ow'?'Nejchladnější':'Chladný':coldSide?'Teplý':'Studený';
 if(x-gap*.41>.29)pill(g,left,w*(x-gap*.41)*.46,half-50,coldSide?'#bce3ff':'#ffce99',11);
 if(x+gap*.59<.7)pill(g,right,w*(.5+(x+gap*.59)*.5),half+60,coldSide&&!occ?'#ffce99':'#bce3ff',11);
 if(gap>.13)pill(g,'Teplý',w*(x+.09*gap),half+8,'#ffce99',11);
 const scale=o.scene.km<200?50:100,b=w*scale/(o.scene.km*2.7);
 line(g,[[18,h-20],[18,h-15],[18+b,h-15],[18+b,h-20]],ink.white,1.8);
 text(g,scale+' km',18+b/2,h-30,ink.white,11,600,'center');
 text(g,'S',w-24,20,'#fff',12,700,'center');poly(g,[[w-24,30],[w-30,50],[w-24,46],[w-18,50]],'#fff');
 pill(g,'Řez Z–V',39,half,'#e1ebff',10);
 pill(g,still?'Téměř bez pohybu':gap?'Přibližování čel':'Postup na východ',w-81,h-22,ink.white,11);
 return [{x:0,y:0,w,h,key:'map'},{x:px-w*.15,y:0,w:w*.3,h,key:'front'},{x:w/2-36,y:half-13,w:72,h:51,key:'station'}];
}

function runway(g,w,h,y,t,o){
 const x=w*.5,limit=h*.87,yh=limit-y;
 rect(g,0,y,w,h-y,'#526545');
 for(let i=0;i<70;i++){
  const k=rand(7*i),u=y+k*yh;
  rect(g,w*rand(i),u,3+60*k,k*2+1,'#c7c08338');
 }
 tower(g,.29*w,y+2,Math.max(.4,w/1250));
 poly(g,[[x-5,y],[x+5,y],[x+w*.49,limit],[x-w*.49,limit]],gradient(g,y,yh,['#7d8380','#363f45']));
 for(const side of [-1,1]){
  line(g,[[x+side*4,y],[x+side*w*.445,limit]],'#e4e6d9',2);
  for(let i=0;i<15;i++){
   const k=((i+1)/15)**2;
   dot(g,x+side*(7+w*.52*k),y+yh*k,1.1+k*2,'#ffe6a1');
  }
 }
 for(let i=0;i<8;i++){
  const a=(i/8)**2,b=((i+.55)/8)**2;
  poly(g,[[x-w*.008*a,y+yh*a],[x+w*.008*a,y+yh*a],[x+w*.008*b,y+yh*b],[x-w*.008*b,y+yh*b]],'#f5f6ef');
 }
}
export function cockpit(g,w,h,o,t){
 const {key,vis,base,storm}=o;
 const horizon=h*.61,poor=clamp(1.05-vis/20),wet=o.weather==='Bez srážek'||o.weather==='Déšť ustal'||o.weather==='Přeháňky v dálce'?0:clamp((16-vis)/13),low=clamp(1-base/12500);
 sky(g,w,h);
 const frac=clamp(.17+.5*poor+.29*low);
 rect(g,0,0,w,horizon,'rgba(119,134,148,'+frac+')');
 const far=clamp((o.t-.35)*3+.4);
 if(key==='warm'||o.still||o.occ||key==='slow'&&o.t>.46){
  const high=base>8500;
  for(let i=0;i<4;i++){
   const y=horizon*(.64+.31*low)-i*horizon*.19;
   sprite(g,high?(i%2?'Cs':'Ci'):i===0?'St':'Ns',w*(.26+rand(i)*.45),y,w*(1.9+.3*rand(i)),h*.63,high?.87:1,!!(i%2));
  }
  if(!high)rect(g,0,0,w,horizon*.93,gradient(g,0,horizon*.93,['#202e43bf','#3a485a72','#65819900']));
 }
 if((key==='fast'||key==='slow'||key==='oc')&&o.t<.63){
  const r=clamp(.32+o.t*1.5,.36,1.07);
  sprite(g,'Cb',w*(.56-.17*far),horizon,w*(r+.46),h*r*1.12,1);
  sprite(g,'Cb',w*.83,horizon,w*r,h*r*.88,.87,true);
  shower(g,w*.53,w*(.4+r*.35),horizon*.54,horizon,t,.42+wet*.38,storm===2);
 }
 if(o.t>.62||key==='fast'||key==='slow'){
  for(let i=0;i<4;i++)sprite(g,'Cu',w*(i*.36+.06),horizon*.88,w*.45,h*.21,.92,i%2);
 }
 ridge(g,w,horizon+6,h*.17,'#546879',13);
 ridge(g,w,horizon+3,h*.096,'#3b5354',20);
 runway(g,w,h,horizon,t,o);
 const haze=clamp(.07+poor*.88);
 rect(g,0,horizon*.2,w,h*.66,gradient(g,horizon*.2,h*.66,['#9eacb600','rgba(153,170,182,'+haze*.7+')','rgba(166,181,190,'+haze+')','#c2d0db11']));
 if(wet>.01)shower(g,w*.47,w*1.45,-10,h*.83,t,wet*.85,false,o.snow);
 if(wet>.16&&!o.snow){
  for(let i=0;i<110*wet;i++){
   const u=w*rand(i),v=(rand(i*3)+.09*t*rand(i*13))%1*h*.8,r=rand(i*4)*2;
   dot(g,u,v,r+1,'#162a423b');dot(g,u,v-1,r,'#def3ff75');
  }
 }
 // Fixed eye point of a parked aircraft. The runway never moves.
 for(const side of [-1,1]){
  g.save();if(side===1){g.translate(w,0);g.scale(-1,1)}
  g.beginPath();g.moveTo(0,0);g.lineTo(w*.14,0);g.quadraticCurveTo(w*.016,h*.18,w*.044,h*.66);
  g.lineTo(w*.105,h*.83);g.lineTo(0,h);g.fillStyle='#132230';g.fill();
  g.beginPath();g.moveTo(w*.14,0);g.quadraticCurveTo(w*.016,h*.18,w*.044,h*.66);
  g.strokeStyle='#526475';g.lineWidth=5;g.stroke();
  g.restore();
 }
 g.beginPath();g.moveTo(0,h);g.lineTo(0,h*.82);
 g.bezierCurveTo(w*.19,h*.688,w*.81,h*.688,w,h*.82);g.lineTo(w,h);
 g.fillStyle=gradient(g,h*.71,h*.3,['#455665','#111b24','#071320']);g.fill();
 const r=Math.min(w*.09,h*.109);
 for(const side of [-1,1]){
  const cx=w*.5+side*w*.27,cy=h*.88;
  dot(g,cx,cy,r+3,'#647482');dot(g,cx,cy,r+1,'#041222');
  for(let k=0;k<36;k++){
   const a=k*PI/18;
   line(g,[[cx+Math.sin(a)*r*.94,cy-Math.cos(a)*r*.94],[cx+Math.sin(a)*r*(k%3?.84:.68),cy-Math.cos(a)*r*(k%3?.84:.68)]],'#d2dee6',1);
  }
  const a=(side<0?o.dir:270)*PI/180;
  line(g,[[cx,cy],[cx+Math.sin(a)*r*.74,cy-Math.cos(a)*r*.74]],'#f6b14d',2.4);
  dot(g,cx,cy,3,'#fff');text(g,side<0?'WIND':'HDG',cx,cy+r*.37,'#d7e5ef',9,600,'center');
 }
 const boxW=Math.min(231,w*.335);
 rect(g,(w-boxW)/2,h*.806,boxW,h*.147,'#49616a');
 rect(g,(w-boxW)/2+2,h*.806+2,boxW-4,h*.147-4,'#0a1c24');
 text(g,'QNH  '+Math.round(o.qnh),w*.5,h*.85,ink.aqua,w<500?12:15,700,'center');
 text(g,'VIS  '+o.vis.toFixed(1)+' km',w*.5,h*.91,'#cfedff',w<500?11:13,600,'center');
 pill(g,'Na zemi  ·  pohled na západ',w/2,21,ink.white,11);
 return [{x:0,y:0,w,h:h*.7,key:'visibility'},{x:0,y:h*.7,w,h:h*.3,key:'station'}];
}
