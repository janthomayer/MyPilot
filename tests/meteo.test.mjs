import test from 'node:test';
import assert from 'node:assert/strict';
import {fronts,scenes,observe,ft} from '../study/meteo/model.js';
import {layers} from '../study/meteo/art.js';
import {guide} from '../study/meteo/guide.js';

test('four front cards group six distinct scenarios',()=>{
 assert.deepEqual(fronts.map(f=>f.keys),[['warm'],['slow','fast'],['ow','oc'],['still']]);
 assert.equal(new Set(fronts.flatMap(f=>f.id)).size,4);
 assert.deepEqual(fronts.flatMap(f=>f.keys).sort(),Object.keys(scenes).sort());
 assert.equal(Math.round(ft(3048)),10000);
});
test('all observations, inspector topics and jump points are internally consistent',()=>{
 for(const [key,s] of Object.entries(scenes)){
  assert.equal(s.stages.length,s.times.length);
  s.times.forEach((value,i)=>assert.equal(observe(key,value).stage,i));
  for(let i=0;i<=100;i++){
   const o=observe(key,i/100);
   assert.ok(o.dew<=o.temp+.001&&o.kt<=o.gust&&o.vis>0&&o.base>0);
   assert.ok(o.zero>=0&&o.temp>=0||o.temp<0&&o.zero===0);
   for(const n of [o.kt,o.dir,o.icing,o.turb,o.storm,o.qnh])assert.ok(Number.isFinite(n));
   assert.ok(s.stages[o.stage]&&s.explain[o.frame][1]&&o.weather);
   for(const l of layers(o)){
    assert.ok(guide[l.type]);assert.ok(l.top>l.base&&l.base>=0);
   }
  }
  assert.equal(observe(key,-1).t,0);
  assert.equal(observe(key,5).t,1);
 }
});
test('a moving surface front crosses the fixed observation site at zero hours',()=>{
 for(const key of ['warm','slow','fast','ow','oc']){
  const [a,b,c]=[0,.5,1].map(t=>observe(key,t));
  assert.ok(a.x<.5&&c.x>.5);
  assert.equal(b.x,.5);assert.equal(b.clock,'0 h 00 min');
  assert.ok(b.qnh<a.qnh&&c.qnh>=b.qnh);
  assert.equal(c.temp>a.temp,['warm','ow'].includes(key));
 }
 assert.ok(scenes.slow.km/scenes.slow.hours<scenes.fast.km/scenes.fast.hours);
 assert.equal(observe('slow',.75).weather,'Vytrvalý déšť');
 assert.equal(observe('fast',.75).weather,'Déšť ustal');
 assert.equal(observe('fast',.5).storm,2);
});
test('occlusions narrow the warm sector before reaching the site, winter case includes snow',()=>{
 for(const key of ['ow','oc']){
  const a=observe(key,0),b=observe(key,.2),c=observe(key,.29);
  assert.ok(a.gap>b.gap&&b.gap>c.gap&&c.gap===0&&c.x<.5);
 }
 assert.equal(observe('ow',.25).snow,true);
 assert.equal(observe('ow',.75).snow,false);
});
test('stationary scenario covers a day, staying on the same side of the site',()=>{
 for(let i=0;i<=24;i++)assert.ok(observe('still',i/24).distance>0);
 assert.equal(observe('still',1).clock,'24 h 00 min');
});
