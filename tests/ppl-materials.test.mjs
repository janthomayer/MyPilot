import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../study/ppl-tests/' + file, import.meta.url), 'utf8');
const lib = vm.runInNewContext(read('law-materials.js') + '\nLawMaterials',
  {AbortController, setTimeout, clearTimeout, Blob, URL, atob});
const {questions} = vm.runInNewContext(read('questions.js'), {window:{}});
const example = i => ({sourceNumber:98+i, question:'Q'+i, options:['A','B','C','D'],
  correctIndex:i%4, explanation:'Note', category:'other', id:'override'});
function setup(get) {
  const calls=[];
  const db={from(table){
    const query={table, select(cols){this.cols=cols;return this},
      eq(k,v){this[k]=v;return this}, abortSignal(signal){this.signal=signal;return this},
      maybeSingle(){calls.push(this);return get(this)}};
    return query;
  }};
  return {calls,source:lib.connect(db,'owner')};
}

test('supplement follows the unchanged ÚCL order with distinct stable exam IDs',()=>{
  const items=lib.parse({questions:Array.from({length:110},(_,i)=>example(i))});
  const all=[...questions,...items];
  assert.equal(new Set(all.map(q=>q.id)).size,994);
  assert.deepEqual(all.filter(q=>q.category==='Pravo').map(q=>q.sourceNumber),
    Array.from({length:207},(_,i)=>i+1));
  assert.equal(items[0].id,'private-law-98');
  assert.equal(items[109].correctIndex,1);
  assert.ok(items.every(q=>q.supplement&&!q.page));
});

test('rejects gaps, invalid keys, duplicate options and external image injection',()=>{
  for(const patch of [{sourceNumber:99},{correctIndex:4},{options:['x','y','z','x']},
    {sign:'https://example.com/image'},{map:'another-map'}]){
    assert.throws(()=>lib.parse({questions:[{...example(0),...patch}]}));
  }
});

test('map is fetched on demand only once, scoped to the current account and revoked on close',async()=>{
  const {calls,source}=setup(async q=>({data:{payload:q.material_key==='law-supplement'
    ? {questions:[{...example(0),map:'AL-001'}]}:{webp:'UklGRg=='}}}));
  const items=await source.questions();
  assert.equal(items[0].map,'AL-001');
  assert.equal(calls.length,1);
  const [a,b]=await Promise.all([source.map(),source.map()]);
  assert.equal(a,b);
  assert.equal((await fetch(a)).headers.get('content-type'),'image/webp');
  assert.deepEqual(calls.map(q=>q.material_key),['law-supplement','alw-001']);
  assert.ok(calls.every(q=>q.table==='mypilot_ppl_materials'&&q.user_id==='owner'&&q.cols==='payload'));
  source.close();
  await assert.rejects(fetch(a));
  await assert.rejects(source.questions());
});

test('an empty account gets the base bank and a late private read is discarded after logout',async()=>{
  const empty=setup(async()=>({data:null}));
  assert.equal((await empty.source.questions()).length,0);
  let finish;
  const {calls,source}=setup(()=>new Promise(r=>{finish=r}));
  const pending=source.questions();
  source.close();
  assert.equal(calls[0].signal.aborted,true);
  finish({data:{payload:{questions:[example(0)]}}});
  await assert.rejects(pending);
});

const com = questions.filter(q => q.category === 'Komunikace');
const missing = [49,60,61,62,69,80,81,82,83,86,87];
const key = 'BACABDACDACBBCDBDCADABDACBABDABCBCDBCDDBDABDABCDBABCDCCCDABABCCABDDACBAAAAABCBBDDABCACB';
const pageEnds = [5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,79,84,87];
const pageOf = n => pageEnds.findIndex(end => n<=end)+1;
const gaps = missing.map(n=>({...example(n),sourceNumber:n,page:pageOf(n),correctIndex:'ABCD'.indexOf(key[n-1])}));

test('Communication uses ÚCL numbers, answer indices and page breaks without changing saved IDs',async()=>{
  const {source,calls}=setup(async()=>({data:{payload:{questions:gaps}}}));
  const full=await source.official(com);
  assert.equal(calls[0].material_key,'com-ucl-2020');
  assert.equal(calls[0].user_id,'owner');
  assert.equal(full.length,87);
  for(const [i,q] of full.entries()){
    assert.equal(q.category,'Komunikace');
    assert.equal(q.sourceNumber,i+1);
    assert.equal(q.page,pageOf(i+1));
    assert.equal(q.id,'komunikace-p'+q.page+'-'+(i+1));
    assert.equal('ABCD'[q.correctIndex],key[i]);
    assert.ok(q.explanation.trim()&&q.options.length===4);
  }
  assert.ok(com.every(q=>full[q.sourceNumber-1]===q));
  assert.equal(com.length,76);
  assert.equal(questions.length+missing.length+110,1005);
});

test('missing private rows leave guest numbers unchanged and invalid sets cannot partially merge',async()=>{
  const {source}=setup(async()=>({data:null}));
  assert.equal(await source.official(com),com);
  assert.throws(()=>lib.mergeOfficial(com,{questions:gaps.slice(1)}));
  assert.throws(()=>lib.mergeOfficial(com,{questions:[gaps[1],...gaps.slice(1)]}));
  assert.throws(()=>lib.mergeOfficial(com,{questions:gaps.map(q=>({...q,page:1}))}));
});

for (const [category,material,number,page,prefix,answers] of [
  ['Letove zasady','pof-ucl-2021',8,2,'letove-zasady-letoun-',
    'AAAAAADABACAADABDCBCACABDDAADCABCBDACDAAABADCCDAABCDAABACDABDADBCDBABBBCABAABCBCDBBADDDABAAACAAAAAAA'],
  ['Provozni postupy','opr-ucl-2020',30,7,'6-provozni-postupy-letoun-2-',
    'AAAACCAACACAACABCABADBCAAAABAACAAACAAAAAABCAABAAABACBADAABAA']
]) {
  test(category+' matches the printed ÚCL sequence, pages and answer key',async()=>{
    const base=questions.filter(q=>q.category===category);
    const gap={...example(0),sourceNumber:number,page};
    const {source,calls}=setup(async()=>({data:{payload:{questions:[gap]}}}));
    const full=await source.official(base);
    assert.equal(calls[0].material_key,material);
    assert.equal(full.length,answers.length);
    assert.equal(full.map(q=>'ABCD'[q.correctIndex]).join(''),answers);
    assert.ok(base.every(q=>full[q.sourceNumber-1]===q));
    for(const [i,q] of full.entries()){
      assert.equal(q.category,category);
      assert.equal(q.sourceNumber,i+1);
      assert.equal(q.page,lib.subjects[category].ends.findIndex(n=>i<n)+1);
      assert.equal(q.id,prefix+'p'+q.page+'-'+(i+1));
      assert.ok(q.explanation.trim()&&q.options.length===4);
    }
    assert.throws(()=>lib.mergeOfficial(base,{questions:[{...gap,page:page+1}]}));
    assert.throws(()=>lib.mergeOfficial(base,{questions:[gap,gap]}));
    assert.equal(lib.mergeOfficial(base,null),base);
  });
}

test('PFP is complete offline and follows the ÚCL 1.2 answer sheet and page numbers',async()=>{
  const pfp=questions.filter(q=>q.category==='Provedeni a planovani letu');
  const {calls,source}=setup(async()=>{throw new Error('Unexpected cloud read')});
  assert.equal(await source.official(pfp),pfp);
  assert.equal(calls.length,0);
  assert.equal(pfp.length,101);
  const ends=[5,9,14,19,24,29,34,38,43,48,53,58,63,67,71,76,80,85,90,94,97,101];
  assert.equal(pfp.map(q=>'ABCD'[q.correctIndex]).join(''),
    'AADCAACAAAADBBBAAAAAACABDCCAABAACDCAAAAAAAAABABBDABCDAADADCCBDBABADBCBBCABAACAAAAACACCADAAAAAAAAAACAC');
  for(const [i,q] of pfp.entries()){
    assert.equal(q.sourceNumber,i+1);
    assert.equal(q.page,ends.findIndex(n=>i<n)+1);
    assert.equal(q.id,'7-vykonnost-a-planovani-letu-letoun-2-p'+q.page+'-'+(i+1));
    assert.equal(new Set(q.options).size,4);
    assert.ok(q.explanation.trim());
    if(q.image)assert.ok(read(q.image).length);
  }
  assert.equal(pfp.filter(q=>q.image).length,41);
  assert.ok(pfp[7].question.endsWith(':'));
  assert.ok(pfp[7].options[0].startsWith('hmotnost letadla'));
  assert.ok(pfp[7].options[1].startsWith('celkovou hmotnost'));
  assert.equal(pfp[32].imageCode,'PFP-004');
  assert.equal(pfp[32].options[pfp[32].correctIndex],'3');
  assert.equal(pfp[93].imageCode,'CAP697_TABLE-2-2-3');
  assert.match(pfp[93].options[pfp[93].correctIndex],/142 kt FF = 11[.]5/);
});

test('AGK matches all 128 ÚCL v1.0 questions, pages and answer positions offline',async()=>{
  const agk=questions.filter(q=>q.category==='Obecna znalost o letadle');
  const {calls,source}=setup(async()=>{throw new Error('Unexpected cloud read')});
  assert.equal(await source.official(agk),agk);
  assert.equal(calls.length,0);
  assert.equal(agk.length,128);
  const ends=[5,10,15,20,25,30,35,40,45,50,55,60,65,70,74,79,83,88,93,98,103,108,113,118,123,128];
  assert.equal(agk.map(q=>'ABCD'[q.correctIndex]).join(''),
    'AADDDADABAACABBBADABBAAAAAAAAAAADAABABBABBDADADCABCBAADBADABAABBBABBBBAAAAABCAAAAAACCBAAAAABAAAAAAAAAAAAAAAAACAABAAAAAAAADAAAAAA');
  for(const [i,q] of agk.entries()){
    const n=i+1;
    assert.equal(q.sourceNumber,n);
    assert.equal(q.page,ends.findIndex(end=>n<=end)+1);
    const originalNumber=n===109||n===119?1:n;
    assert.equal(q.id,'8-obecne-znalosti-o-letadle-letoun-2-p'+q.page+'-'+originalNumber);
    assert.equal(new Set(q.options).size,4);
    assert.ok(q.explanation.trim());
    if(q.image)assert.ok(read(q.image).length);
  }
  assert.deepEqual(Array.from(agk.filter(q=>q.image),q=>q.sourceNumber),[4,6,16,18,22,49,50,65]);
  assert.equal(agk[82].options[3],'stejná jako standardní výška');
  assert.match(agk[83].question,/^Za letu ve vzduchu, jehož teplota .*správně nastaveným QNH/);
  assert.match(agk[108].question,/^Setrvačník/);
  assert.match(agk[118].question,/^Kdy/);
});
