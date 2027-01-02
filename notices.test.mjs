import {settings,plan} from './notice-rules.mjs'
import assert from 'node:assert/strict'
const now=Date.parse('2027-01-04T07:00Z'),run=(data,c={},t=now)=>plan(settings(c),data,t).out
const docs=['Pojištění','Medical','Průkaz'].map((title,i)=>({title,id:i,expiry:['2027-02-03','2027-01-18','2027-01-11'][i]}))
assert.deepEqual(run({docs}).map(a=>a.kind),['licence','medical','insurance','week'])
assert.equal(run({docs},{enabled:false}).length,0)
assert.equal(run({docs},{rules:{medical:{on:false}}}).length,3)
assert.equal(run({docs:docs.map(d=>({...d,unlimited:true}))}).length,1)
assert.equal(run({docs},{},now-1).length,0)
assert.equal(run({docs},{inbox:false,push:false}).length,0)
assert(plan(settings(),{},Date.parse('2027-03-28T01:00Z')).quiet)
const event={id:'a',kind:'flight',status:'planned',start:new Date(now+3*3600000),end:new Date(now+4*3600000)}
const events=[event]
assert.deepEqual(run({events}).map(a=>a.kind),['flight','brief','week'])
assert.equal(run({events:[{...event,status:'cancelled'}]}).length,1)
assert.equal(run({events,flights:[{profileEventId:'a'}]}).length,1)
assert.equal(run({events},{},now+6*3600000)[0].kind,'log')
assert.equal(run({events,flights:[{profileEventId:'a'}]},{},now+6*3600000).length,1)
assert.deepEqual(run({docs,events}).map(a=>a.event_key),run({docs,events},{},now+300000).map(a=>a.event_key))
const flights=[{date:'2027-01-03',total:90,pic:60,dual:30,dayLand:2,dep:'LKLN',arr:'LKPS'},{date:'2027-01-04',total:20}]
assert.match(run({flights})[0].body,/1:30 h · 2 přistání/)
assert.match(run({flights},{},Date.parse('2027-02-01T07:00Z')).find(a=>a.kind==='month').body,/1:50 h/)
assert.equal(run({},{rules:{week:{day:'2'}}},now+86400000)[0].kind,'week')
console.log('OK')
