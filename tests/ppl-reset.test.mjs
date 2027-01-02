import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read = file => readFileSync(new URL('../study/ppl-tests/' + file, import.meta.url), 'utf8');
const {reconcile} = vm.runInNewContext(read('progress.js') + '\nExamProgress');
const {questions} = vm.runInNewContext(read('questions.js'), {window: {}});
const byId = new Map(questions.map(q => [q.id, q]));
const nav = questions.filter(q => q.category === 'Navigace').map(q => q.id);
const met = questions.filter(q => q.category === 'Meteorologie').map(q => q.id);
const marker = (category='all', stamp=30) => ({kind:'reset', category, stamp});
function session(ids, start=10) {
  return {kind:'session', start, stamp:start+1, ids, i:0, finished:false,
    answers:Object.fromEntries(ids.map((id,i)=>[i,{id,ok:i%2===0}])),
    optionOrder:Object.fromEntries(ids.map(id=>[id,[1,0,2,3]]))};
}
const plain = x => JSON.parse(JSON.stringify(x));

test('full reset removes finished and open tests and imported progress, retaining favorites and account markers', () => {
  const fav = {kind:'favorite',qid:nav[0],value:true,stamp:12};
  const records = {
    done:{...session(nav),finished:true}, open:session(met), favorite:fav,
    'legacy-import':{kind:'legacy',answers:[{id:nav[1]}],history:[{total:1}],stamp:13},
    'guest-claimed':{kind:'marker',stamp:8},
  };
  const pending = {open:records.open};
  reconcile(records,pending,byId,[['reset:1',marker()]]);
  for(const key of ['open','done','legacy-import']){
    assert.deepEqual(Object.keys(records[key]).sort(),['kind','stamp']);
    assert.equal(records[key].kind,'cleared');
    assert.equal(pending[key],records[key]);
  }
  assert.equal(records.favorite,fav);
  assert.equal(records['guest-claimed'].stamp,8);
  assert.equal(pending['reset:1'].category,'all');
  assert.equal(byId.size,questions.length);
});

test('each of the nine subject resets removes only that subject from the full bank', () => {
  const cats = new Set(questions.map(q=>q.category));
  assert.equal(cats.size,9);
  for(const cat of cats){
    const records = {bank:session([...byId.keys()])};
    reconcile(records,{},byId,[['r',marker(cat)]]);
    const kept = questions.filter(q=>q.category!==cat).map(q=>q.id);
    assert.deepEqual(plain(records.bank.ids),plain(kept));
    assert.deepEqual(plain(Object.values(records.bank.answers).map(a=>a.id)),plain(kept));
    assert.deepEqual(plain(Object.keys(records.bank.optionOrder)),plain(kept));
  }
});

test('mixed exams keep unanswered slots, shuffled order, timing and a valid current question', () => {
  const mixed = session([nav[0],met[0],nav[1],met[1],nav[2]]);
  Object.assign(mixed,{i:2,limit:360000,mode:'Simulace zkoušky'});
  delete mixed.answers[1];
  const metOnly = session(met);
  const records = {mixed,metOnly,navOnly:session(nav),done:{...mixed,finished:true,i:4}};
  reconcile(records,{},byId,[['r',marker('Navigace')]]);
  assert.equal(records.metOnly,metOnly);
  assert.equal(records.navOnly.kind,'cleared');
  for(const row of [records.mixed,records.done]){
    assert.deepEqual(plain(row.ids),[met[0],met[1]]);
    assert.equal(row.answers[0],undefined);
    assert.equal(row.answers[1],mixed.answers[3]);
    assert.equal(row.i,1);
    assert.equal(row.partial,true);
    assert.equal(row.limit,mixed.limit);
    assert.equal(row.optionOrder[met[1]],mixed.optionOrder[met[1]]);
  }
  assert.equal(records.done.finished,true);
  assert.equal(records.mixed.finished,false);
});

test('v1 history is recomputed per block and a second identical reset is idempotent', () => {
  const records = {legacy:{kind:'legacy',stamp:2,answers:[
    {id:nav[0],ok:true},{id:met[0],ok:false},{id:nav[1],ok:true},{id:met[1],ok:true}
  ],history:[{total:2,correct:1},{total:1,correct:1},{total:1,correct:1}]}};
  reconcile(records,{},byId,[['r',marker('Navigace')]]);
  assert.deepEqual(plain(records.legacy.history),[{total:1,correct:0,partial:true},{total:1,correct:1}]);
  assert.deepEqual(plain(records.legacy.answers).map(a=>a.id),[met[0],met[1]]);
  assert.equal(reconcile(records,{},byId,[['r',marker('Navigace')]],true).changed,false);
});

test('two offline devices converge, including a late edit to an old exam and a new test', () => {
  const old = session([nav[0],met[0]]);
  const a = {old}, b = {old:structuredClone(old)}, queue = {};
  reconcile(a,queue,byId,[['r',marker('Navigace')]]);
  b.old.stamp=55;
  b.old.answers[1].ok=true;
  b.fresh=session([nav[1]],40);
  reconcile(a,queue,byId,Object.entries(b),true);
  assert.deepEqual(plain(a.old.ids),[met[0]]);
  assert.equal(a.old.answers[0].ok,true);
  assert.equal(a.fresh,b.fresh);
  reconcile(b,{},byId,Object.entries(a),true);
  assert.deepEqual(plain(a),plain(b));
  const pending = {};
  reconcile(a,pending,byId,[['old',{...old,stamp:55}]],true);
  assert.equal(pending.old,a.old);
  assert.deepEqual(plain(pending.old.ids),[met[0]]);
});

test('unseen pre-reset attempts disappear, independent resets compose and new work survives', () => {
  const records = {'global':marker('all',20),'navigation':marker('Navigace',50)};
  const incoming = [
    ['stale',{...session(met,10),stamp:99}], ['between',session([nav[0],met[0]],30)],
    ['latest',session(nav,60)], ['same-ms',{...session(nav,50),createdAt:51}],
    ['other',marker('Komunikace',70)]
  ];
  const pending = {};
  reconcile(records,pending,byId,incoming,true);
  assert.equal(records.stale.kind,'cleared');
  assert.equal(pending.stale.kind,'cleared');
  assert.deepEqual(plain(records.between.ids),[met[0]]);
  assert.equal(records.latest.ids.length,nav.length);
  assert.equal(records['same-ms'].ids.length,nav.length);
});

const progress = vm.runInNewContext(read('progress.js') + '\nExamProgress');
const pfp='Provedeni a planovani letu';
const calc=progress.calculations;
test('calculation practice links the selected PFP originals, including both tables',()=>{
  const selected=progress.calculationQuestions(questions);
  assert.deepEqual(plain(selected.map(q=>q.sourceNumber)),[26,27,28,29,30,31,79,80,90,91,92,97,98]);
  assert.ok(selected.every(q=>q.category===pfp&&byId.get(q.id)===q));
  assert.deepEqual(plain(selected.filter(q=>q.image).map(q=>[q.sourceNumber,q.imageCode])),
    [[26,'PFP-052E'],[31,'PFP-053E']]);
  assert.equal(questions.filter(q=>q.category===pfp).length,101);
});
test('same IDs, independent attempts, history and subject resets for calculation practice',()=>{
  const ids=progress.calculationQuestions(questions).map(q=>q.id);
  const original={...session(ids),category:pfp,finished:true};
  const practice={...session(ids),category:calc,kind:calc};
  const records={original,practice};
  assert.equal(progress.attempts(records)[0],original);
  assert.equal(progress.attempts(records,calc)[0],practice);
  assert.equal(progress.attempts(records,pfp).length,1);
  assert.equal(progress.attempts(records,calc).length,1);
  reconcile(records,{},byId,[['reset-pfp',marker(pfp)]]);
  assert.equal(records.original.kind,'cleared');
  assert.equal(records.practice,practice);
  const separate={original,practice};
  reconcile(separate,{},byId,[['reset-calculations',marker(calc)]]);
  assert.equal(separate.original,original);
  assert.equal(separate.practice.kind,'cleared');
  const newer={...practice,start:31,stamp:32};
  reconcile(separate,{},byId,[['later',newer],['old',practice]],true);
  assert.equal(separate.old.kind,'cleared');
  assert.equal(separate.later,newer);
  reconcile(separate,{},byId,[['reset-all',marker('all',40)]]);
  assert.equal(separate.original.kind,'cleared');
  assert.equal(separate.later.kind,'cleared');
});
