import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const bank = vm.runInNewContext(read('study/ppl-tests/questions.js'), {window: {}});
const law = Array.from(bank.questions).filter(q => q.category === 'Pravo');

test('Air Law follows the 97 numbered questions in ÚCL v1.0, including page breaks', () => {
  assert.deepEqual(law.map(q => q.sourceNumber), Array.from({length:97}, (_,i) => i+1));
  assert.match(law[13].question, /^Jak lze prodloužit platnost třídní kvalifikace SEP land/);
  assert.match(law[29].question, /má změnit kurz, aby se vyhnul srážce/);
  const lastOnPage = [4,9,14,19,24,29,34,39,44,49,54,59,64,69,74,79,84,89,94,97];
  for (const q of law) {
    assert.equal(q.page, lastOnPage.findIndex(last => q.sourceNumber <= last) + 1);
    assert.equal(q.id, '1-letecky-zakon-a-postupy-atc-letoun-2-p' + q.page + '-' + q.sourceNumber);
    assert.equal(q.aircraft, 'Letoun');
    assert.ok(q.explanation.trim() && q.question.trim());
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options.map(v => v.trim()).filter(Boolean)).size, 4);
  }
});

test('Air Law grading follows the checked boxes of the 29 December 2020 PDF in source order', () => {
  const key = [
    'ABBCCCAAAC', 'BBAAAAAAAA', 'AABAAAAAAB', 'AAAAAAABAB', 'BDCCADDDAC',
    'ADCBCCABAD', 'CABBCBACCC', 'CADBCDCCAD', 'DCAADDABAC', 'CDACAAD'
  ].join('');
  for (const q of law) assert.equal(q.correctIndex, 'ABCD'.indexOf(key[q.sourceNumber-1]), q.id);
});

test('PPL bank counts, per-file metadata and Study entry agree', () => {
  assert.equal(bank.total, bank.questions.length);
  assert.equal(new Set(bank.questions.map(q => q.id)).size, bank.total);
  assert.equal(Object.values(bank.files).reduce((a,b) => a+b,0), bank.total);
  const key = Object.keys(bank.files).find(file => file.endsWith('/' + law[0].sourceFile));
  assert.equal(bank.files[key], law.length);
  assert.ok(read('modules.js').includes("const baseCount=" + bank.total + ";"));
});
