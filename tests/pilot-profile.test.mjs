import {createRequire} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const {summary,instant,wall,dateKey,state,flightKey,linked,validateEvent}=createRequire(import.meta.url)('../pilot-profile.js');

test('combined hours and ULL landing fallback; airport visits are deduplicated and not inferred from notes',()=>{
 const flights=[
  {category:'ULL',total:90,pic:60,dual:30,landings:4,dayLand:0,nightLand:0,date:'2026-12-01',type:'A',dep:'lklN',arr:'LKLN',notes:'LKZZ'},
  {category:'GA',total:70,dual:70,dayLand:2,nightLand:1,date:'2026-12-17',type:'B',dep:'LKLN',arr:'LKTO'},
  {category:'OTHER',total:999,dep:'XXXX',arr:'XXXX'}
 ];
 const s=summary(flights,[{code:'lkto',name:'Toužim'},{code:'LKMO',name:'Most'}],'2026-12-18');
 assert.deepEqual([s.total,s.pic,s.dual,s.landings,s.count,s.ga,s.ull],[160,60,100,7,2,70,90]);
 assert.deepEqual(s.airports.map(a=>[a.code,a.count]),[['LKLN',2],['LKTO',1],['LKMO',0]]);
 assert.equal(s.months.at(-1).ga,70);assert.equal(s.months.at(-1).ull,90);
 assert.equal(s.recent[0][1],160);
});
test('Prague times round trip across winter and summer; invalid DST rejected',()=>{
 assert.equal(instant('2027-01-25T10:00'),'2027-01-25T09:00:00.000Z');
 assert.equal(instant('2027-07-25T10:00'),'2027-07-25T08:00:00.000Z');
 assert.equal(wall('2027-07-25T08:00:00Z'),'2027-07-25T10:00');
 assert.equal(dateKey('2027-01-25T23:30:00Z'),'2027-01-26');
 assert.throws(()=>instant('2027-03-28T02:30'));
});
test('past calendar entries never imply completed flights',()=>{
 const now=Date.parse('2027-01-25T12:00:00Z'),e={id:'a',end:'2027-01-25T12:00:00Z',status:'planned'};
 assert.equal(state(e,now-1),'upcoming');assert.equal(state(e,now),'past');
 assert.equal(state({...e,status:'cancelled'},now),'cancelled');
 assert.equal(state({...e,status:'completed'},now),'completed');
 const f={category:'GA',registration:'TEST',date:'2027-01-25',off:'09:00',on:'10:00'};
 assert.equal(linked(e,[f]),undefined);
 assert.equal(linked({...e,flightKey:flightKey(f)},[f]),f);
 assert.equal(linked(e,[{...f,profileEventId:'a'}]).profileEventId,'a');
});
test('reject end before start and invalid flight airport code',()=>{
 const e={title:'Training',kind:'flight',dep:'LKLN',arr:'LKTO',start:'2027-01-25T09:00:00Z',end:'2027-01-25T11:00:00Z'};
 assert.equal(validateEvent(e),e);assert.throws(()=>validateEvent({...e,end:e.start}));assert.throws(()=>validateEvent({...e,dep:''}));
});
