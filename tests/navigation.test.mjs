import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {angle,norm,delta,polar,bearing,sum,intersections,direction,flight,solve,ground,logAngle,setting,readOuter,readInner,nearDecade,scaleValue,atmosphere,densityAt,pressureAltitude,windRead} from '../study/navigation/math.js';
import {lessons,matches} from '../study/navigation/lessons.js';
const eq=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
test('clockwise compass and reciprocal bearings wrap through north',()=>{
 for(const [i,name] of ['N','NE','E','SE','S','SW','W','NW'].entries()){
  const a=i*45;
  eq(delta(bearing(polar(a)),a),0);
  assert.equal(direction(a-10)[0],name);
  assert.equal(direction(a+370)[0],name);
 }
 assert.equal(angle(359.9),'000°');
 assert.equal(angle(-1),'359°');eq(delta(2,358),4);eq(delta(358,2),-4);
});
test('ATZ crossings depend on position, not the nose alone',()=>{
 for(let a=0;a<360;a+=15)for(const skew of [0,-65,30,65]){
  for(const inbound of [true,false]){
   const track=a+(inbound?180:0)+skew;
   const start=sum(polar(a),polar(track,inbound?-.36:-.7));
   const hits=intersections(start,track);
   const next=hits.find(v=>v.s>=0);
   assert.equal(next.entry,inbound);
   eq(delta(next.az,a),0);
   eq(Math.hypot(...next.p),1);
  }
 }
 assert.equal(intersections([1,0],0).length,0);
 assert.equal(intersections([2,0],0).length,0);
 assert.equal(intersections([0,2],0).every(v=>v.s<0),true);
});
test('true, magnetic and compass conversion with signed variation and deviation',()=>{
 const o={mode:'track',course:2,tas:100,from:180,speed:0,variation:5,deviation:-4};
 const f=flight(o);eq(f.heading,2);eq(f.magTrack,357);eq(f.magHeading,357);eq(f.ch,1);
 for(const variation of [15,-10,0])for(const deviation of [-2,1,0])for(let a=0;a<360;a+=13){
  const u={...o,variation,deviation,course:a,speed:20};
  const f=flight(u),rev=flight({...u,mode:'compass',course:f.ch});
  eq(delta(f.track,a),0);eq(delta(rev.track,a),0);
  eq(delta(f.heading,f.magHeading),variation);eq(delta(f.magHeading,f.ch),deviation);
  eq(delta(f.heading,f.track),f.wca);eq(f.gs,rev.gs);
 }
});
test('wind FROM, correction and dot agree for arbitrary flight directions',()=>{
 eq(solve(90,100,90,25).gs,75);eq(solve(90,100,270,25).gs,125);
 eq(solve(90,100,0,20).wca,-11.536959,1e-5);
 eq(solve(90,100,180,20).wca,11.536959,1e-5);
 assert.equal(solve(90,55,0,60),null);assert.equal(solve(90,55,90,60),null);
 assert.equal(ground(20,50,20,50),null);
 for(let track=0;track<360;track+=20)for(let from=0;from<360;from+=10)for(const speed of [0,20,45]){
  const f=solve(track,95,from,speed);
  const w=windRead(track,f.gs,from,speed);
  eq(w.tas,95);eq(w.wca,f.wca);eq(delta(w.heading,f.heading),0);
 }
});
test('log scale wraps, ratios, conversions and inverse readings',()=>{
 for(const [a,b,x,y] of [[90,60,45,30],[96,60,120,75],[16,60,8,30],[72,45,96,60],[1.852,1,92.6,50],[30.48,10,914.4,3000],[84,40,21,10]]){
  const rot=setting(a,b);
  eq(nearDecade(readOuter(y,rot),x),x);
  eq(nearDecade(readInner(x,rot),y),y);
  eq(norm(logAngle(a)-logAngle(b)),rot);
 }
});
test('standard sea level, altitude window and temperature direction',()=>{
 eq(pressureAltitude(0,1013.25),0);eq(pressureAltitude(1500,1000),1860,1);
 eq(atmosphere(0,15,100).tas,100);eq(atmosphere(0,15,100).da,0);
 eq(atmosphere(5000,20,90).tas,99.52,.01);
 eq(atmosphere(5000,20,90).da,6712,1);
 for(const pa of [0,3000,10000]){
  const r=atmosphere(pa,15-pa*.0019812,100);
  eq(densityAt(r.rot),pa,1);
  eq(nearDecade(readOuter(100,r.rot),r.tas),r.tas);
 }
});
test('all guided targets are reachable and tutorial results agree with the simulated instrument',()=>{
 assert.equal(lessons.length,15);
 for(const lesson of lessons)for(const step of lesson.steps){
  const o=step.state;
  assert.ok(matches(o,step));
  if(step.task==='gs')assert.ok(matches({...o,gs:Math.round(o.gs)},step));
  if(step.task==='dot')assert.equal(matches({...o,mark:false},step),false);
  if(['rot','cursor','dial'].includes(step.task)){
   assert.equal(matches({...o,[step.task]:o[step.task]+10},step),false);
   assert.ok(matches({...o,[step.task]:Math.round(o[step.task]*20)/20},step));
  }
 }
 const readings=[[0,45,30],[2,36,30],[3,21,10],[4,12,75],[5,60,40],[6,96,60],[7,20,75],[8,91.44,30],[14,80,30]];
 for(const [i,outside,inside] of readings){
  const o=lessons[i].steps.at(-1).state;
  eq(scaleValue(o.cursor),outside);eq(nearDecade(scaleValue(o.cursor-o.rot),inside),inside);
 }
});
test('navigation is self-contained and does not import exam material or user data',()=>{
 for(const name of ['app','course','computer','basics','drawing','lessons','wheel','ui','math']){
  const src=readFileSync(new URL('../study/navigation/'+name+'.js',import.meta.url),'utf8');
  assert.doesNotMatch(src,/\b(fetch|supabase|localStorage|indexedDB|ÚCL|PPL|ULL)\b/i);
 }
});
