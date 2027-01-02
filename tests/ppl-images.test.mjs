import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import vm from 'node:vm';

const root = new URL('../study/ppl-tests/', import.meta.url);
const source = readFileSync(new URL('questions.js', root), 'utf8');
const {questions} = vm.runInNewContext(source, {window: {}});

test('Air Law signs match their source question numbers', () => {
  const law = questions.filter(q => q.category === 'Pravo');
  for (const [number, code] of [[89, 'ALW-019'], [90, 'ALW-020'], [91, 'ALW-011'], [92, 'ALW-012']]) {
    const q = law.find(q => Number(q.sourceNumber) === number);
    assert.equal(q?.imageCode, code, 'Air Law ' + number);
  }
});

test('every figure reference resolves to a matching local image', () => {
  for (const q of questions) {
    const code = q.question.match(/\b[A-Z]{3}-\d{3}[a-z]?\b/i)?.[0].toUpperCase();
    if (code) assert.equal(q.imageCode, code, q.id);
    if (!q.image && !q.imageCode) continue;
    assert.ok(q.imageCode && q.image, q.id);
    assert.equal(q.image.replace(/\.[^.]+$/, ''), './assets/questions/' + q.imageCode, q.id);
    const asset = statSync(new URL(q.image, root));
    assert.ok(asset.isFile() && asset.size > 0, q.id);
  }
});
