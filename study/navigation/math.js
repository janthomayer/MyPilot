// Clockwise angles in degrees, east and north in a local Cartesian plane.
// All wind directions are FROM and use the same true reference as the track.
export const rad=Math.PI/180,clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const norm=a=>((a%360)+360)%360;
export const delta=(to,from=0)=>norm(to-from+180)-180;
export const polar=(d,r=1)=>[r*Math.sin(d*rad),r*Math.cos(d*rad)];
export const bearing=([x,y])=>norm(Math.atan2(x,y)/rad);
export const sum=([x,y],[u,v])=>[x+u,y+v];
export const angle=a=>String(norm(Math.round(a))).padStart(3,'0')+'°';
const decimal=new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:1});
export const num=n=>decimal.format(Math.abs(n)<.05?0:n);
export const signed=n=>(n<-.05?'−':n>.05?'+':'')+num(Math.abs(n))+'°';
export const ew=n=>n===0?'0°':num(Math.abs(n))+'° '+(n>0?'E':'W');
export const compass=[
 ['N','sever','severně','ze severu','na sever'],
 ['NE','severovýchod','severovýchodně','ze severovýchodu','na severovýchod'],
 ['E','východ','východně','z východu','na východ'],
 ['SE','jihovýchod','jihovýchodně','z jihovýchodu','na jihovýchod'],
 ['S','jih','jižně','z jihu','na jih'],
 ['SW','jihozápad','jihozápadně','z jihozápadu','na jihozápad'],
 ['W','západ','západně','ze západu','na západ'],
 ['NW','severozápad','severozápadně','ze severozápadu','na severozápad']
];
export const direction=a=>compass[Math.floor(norm(a+22.5)/45)];
export function intersections(pos,d,r=1){
 const v=polar(d),dot=pos[0]*v[0]+pos[1]*v[1];
 const q=dot*dot+r*r-pos[0]**2-pos[1]**2;
 if(q<=1e-10)return [];
 return [-dot-Math.sqrt(q),-dot+Math.sqrt(q)].map((s,i)=>{
  const p=sum(pos,polar(d,s));
  return {s,p,az:bearing(p),entry:i===0};
 });
}
export function ground(heading,tas,from,speed){
 const air=polar(heading,tas),wind=polar(from,-speed),path=sum(air,wind);
 const gs=Math.hypot(...path),track=bearing(path);
 if(gs<1e-8)return null;
 return {heading:norm(heading),track,gs,air,wind,path,wca:delta(heading,track)};
}
export function solve(track,tas,from,speed){
 const ratio=speed*Math.sin((from-track)*rad)/tas;
 if(tas<=0||Math.abs(ratio)>1)return null;
 const wca=Math.asin(ratio)/rad;
 const result=ground(track+wca,tas,from,speed);
 return result&&Math.abs(delta(result.track,track))<1e-5?result:null;
}
// Positive (east) variation and deviation are subtracted going true to compass.
export function flight({mode,course,tas,from,speed,variation,deviation}){
 const result=mode==='track'?solve(course,tas,from,speed):ground(norm(course+(mode==='compass'?variation+deviation:0)),tas,from,speed);
 if(!result)return null;
 const {track,heading}=result;
 return {...result,magTrack:norm(track-variation),magHeading:norm(heading-variation),ch:norm(heading-variation-deviation)};
}
// E6-B log scales. A full turn spans one factor of ten.
export const logAngle=value=>norm(360*Math.log10(value/10));
export const scaleValue=degrees=>10*10**(norm(degrees)/360);
export const setting=(outer,inner)=>norm(logAngle(outer)-logAngle(inner));
export const readOuter=(inner,rot)=>scaleValue(logAngle(inner)+rot);
export const readInner=(outer,rot)=>scaleValue(logAngle(outer)-rot);
export const nearDecade=(n,reference)=>n*10**Math.round(Math.log10(reference/n));
// Dry ISA troposphere, ft, °C and hPa. Low-speed slide rule (CAS ≈ EAS).
const H=145442.16,K=5.25588;
export const pressureRatio=pa=>(1-pa/H)**K;
export const pressureAltitude=(elev,qnh)=>H*(1-(qnh/1013.25)**(1/K)*(1-elev/H));
export const paAngle=pa=>-180*Math.log10(pressureRatio(pa));
export const oatAngle=oat=>-180*Math.log10((273.15+oat)/288.15);
export const densityAt=rot=>H*(1-10**(-delta(rot)/(180*(K-1))));
export function atmosphere(pa,oat,cas){
 const rot=paAngle(pa)-oatAngle(oat);
 return {rot,tas:cas*10**(rot/360),da:densityAt(rot)};
}
// On the wind side the dot is UPWIND of the hub. Its vector from the grid
// origin is the aircraft's velocity. The hub's distance is ground speed.
export function windRead(dial,gs,from,speed){
 const [east,north]=polar(from-dial,speed);
 const tas=Math.hypot(east,gs+north),wca=delta(bearing([east,gs+north]));
 return {tas,wca,heading:norm(dial+wca),east,north};
}
