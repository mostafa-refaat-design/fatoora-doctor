import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { validate, allRules, documentedCodes } from '../packages/core/src/index.ts';

const root = new URL('..', import.meta.url).pathname;
const rules = JSON.parse(readFileSync(root + 'packages/rules-data/rules.json', 'utf8'));
const opts = { today: '2026-12-03' };

test('every valid sample passes with no findings', () => {
  for (const f of readdirSync(root + 'data/valid')) {
    const r = validate(readFileSync(root + 'data/valid/' + f, 'utf8'), opts);
    assert.deepEqual(r.findings.map((x) => `${x.code}${x.value ? ' ' + x.value : ''}`), [], f);
  }
});

test('every broken sample fails with exactly its own code', () => {
  const files = readdirSync(root + 'data/broken');
  assert.equal(files.length, documentedCodes().length);
  for (const f of files) {
    const code = f.replace('.xml', '').toUpperCase();
    const r = validate(readFileSync(root + 'data/broken/' + f, 'utf8'), opts);
    assert.deepEqual([...new Set(r.findings.map((x) => x.code))], [code], f);
  }
});

test('engine severity matches the severity the SDK 3.4.8 flags', () => {
  for (const r of allRules) assert.equal(r.severity, rules.rules.find((x: any) => x.id === r.id).severity, r.id);
});

test('every engine rule is documented in rules.json in both languages', () => {
  for (const r of allRules) {
    const d = rules.rules.find((x: any) => x.id === r.id);
    assert.ok(d, r.id);
    for (const l of ['en', 'ar']) for (const k of ['title', 'meaning', 'fix']) assert.ok(d[l][k].length > 10, `${r.id} ${l}.${k}`);
  }
});

test('malformed XML and wrong root give an engine finding, not a crash', () => {
  assert.equal(validate('<a><b></a>').findings[0].code, 'FD-XML');
  assert.equal(validate('<Foo/>').findings[0].code, 'FD-ROOT');
});

test('executed-condition quirks: BR-KSA-17 passes with no PaymentMeans; BR-KSA-04 ignores malformed dates', () => {
  const credit = readFileSync(root + 'data/valid/standard-credit-note.xml', 'utf8');
  const noPm = credit.replace(/\n    <cac:PaymentMeans>[\s\S]*?<\/cac:PaymentMeans>/, '');
  assert.ok(!validate(noPm, opts).findings.some((f) => f.code === 'BR-KSA-17'));
  const badDate = credit.replace('2026-12-01</cbc:IssueDate>', '03/12/2026</cbc:IssueDate>');
  assert.ok(!validate(badDate, opts).findings.some((f) => f.code === 'BR-KSA-04'));
});
