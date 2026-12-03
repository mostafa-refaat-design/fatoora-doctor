// Egypt ETA validator tests: the valid sample must pass clean, and each mutation must trip
// exactly the rule it targets. Run with: node --test tests/eta.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { validateEta } from '../packages/eta/src/index.ts';

const valid = () => JSON.parse(readFileSync(new URL('../packages/eta/data/valid/invoice.json', import.meta.url), 'utf8'));
const now = new Date('2026-12-03T12:00:00Z');
const codes = (doc: unknown) => validateEta(doc, { now }).findings.map((f) => f.code).sort();

test('the valid sample passes with no findings', () => {
  const r = validateEta(valid(), { now });
  assert.equal(r.findings.length, 0, JSON.stringify(r.findings, null, 2));
  assert.equal(r.ok, true);
  assert.equal(r.documentType, 'i');
});

test('a non-object document is rejected at the root', () => {
  assert.deepEqual(codes('not json'), ['ETA-ROOT']);
  assert.deepEqual(codes([]), ['ETA-ROOT']);
});

test('document shell rules', () => {
  const d1 = valid();
  d1.documentType = 'c';
  assert.deepEqual(codes(d1), ['ETA-006']);

  const d2 = valid();
  d2.documentTypeVersion = '1.1';
  assert.deepEqual(codes(d2), ['ETA-007']);

  const d3 = valid();
  d3.dateTimeIssued = '2027-01-01T00:00:00Z';
  assert.deepEqual(codes(d3), ['ETA-008']);

  const d4 = valid();
  d4.dateTimeIssued = '01/12/2026';
  assert.deepEqual(codes(d4), ['ETA-008']);

  const d5 = valid();
  delete d5.internalId;
  assert.deepEqual(codes(d5), ['ETA-010']);
});

test('issuer rules', () => {
  const d1 = valid();
  delete d1.issuer.name;
  assert.deepEqual(codes(d1), ['ETA-001']);

  const d2 = valid();
  d2.issuer.type = 'X';
  assert.deepEqual(codes(d2), ['ETA-002']);

  const d3 = valid();
  delete d3.issuer.address.branchId;
  assert.deepEqual(codes(d3), ['ETA-003']);

  const d4 = valid();
  d4.issuer.address.country = 'SA';
  assert.deepEqual(codes(d4), ['ETA-004']);

  const d5 = valid();
  d5.issuer.type = 'P';
  delete d5.issuer.address.branchId;
  assert.deepEqual(codes(d5), [], 'a person issuer does not need a branch id');
});

test('receiver rules', () => {
  const d1 = valid();
  delete d1.receiver;
  assert.deepEqual(codes(d1), ['ETA-005']);

  const d2 = valid();
  d2.receiver.id = d2.issuer.id;
  assert.deepEqual(codes(d2), ['ETA-005']);
});

test('line rules', () => {
  const d1 = valid();
  d1.invoiceLines = [];
  d1.totalSalesAmount = 0;
  d1.netAmount = 0;
  d1.totalAmount = 0;
  d1.taxTotals = [];
  assert.deepEqual(codes(d1), ['ETA-011']);

  const d2 = valid();
  d2.invoiceLines[0].quantity = 0;
  assert.deepEqual(codes(d2), ['ETA-012']);

  const d3 = valid();
  d3.invoiceLines[0].itemType = 'SKU';
  assert.deepEqual(codes(d3), ['ETA-013']);

  const d4 = valid();
  d4.invoiceLines[0].unitValue.currencySold = 'USD';
  assert.deepEqual(codes(d4), ['ETA-014']);

  const d5 = valid();
  d5.invoiceLines[0].unitValue.amountSold = 5;
  assert.deepEqual(codes(d5), ['ETA-014'], 'amountSold must be absent when the currency is EGP');

  const d6 = valid();
  d6.invoiceLines[0].discount = { rate: 120, amount: 10 };
  assert.deepEqual(codes(d6), ['ETA-015']);

  const d7 = valid();
  d7.invoiceLines[0].taxableItems.push({ taxType: 'T1', amount: 0, rate: 14 });
  assert.deepEqual(codes(d7), ['ETA-016']);

  const d8 = valid();
  d8.invoiceLines[0].taxableItems[0].rate = 1200;
  assert.deepEqual(codes(d8), ['ETA-016']);
});

test('total rules', () => {
  const d1 = valid();
  d1.totalSalesAmount = 260;
  assert.deepEqual(codes(d1), ['ETA-017', 'ETA-018'], 'changing the sales total also breaks netAmount');

  const d2 = valid();
  d2.netAmount = 240;
  assert.deepEqual(codes(d2), ['ETA-018', 'ETA-019'], 'a wrong net also breaks the grand total');

  const d3 = valid();
  d3.totalAmount = 280;
  assert.deepEqual(codes(d3), ['ETA-019']);

  const d4 = valid();
  d4.taxTotals[0].amount = 40;
  assert.deepEqual(codes(d4), ['ETA-019', 'ETA-020'], 'a wrong tax total also breaks totalAmount');
});

test('signature rule', () => {
  const d1 = valid();
  d1.signatures = [];
  assert.deepEqual(codes(d1), ['ETA-021']);

  const d2 = valid();
  d2.signatures = [{ type: 'S', value: 'x' }];
  assert.deepEqual(codes(d2), ['ETA-021'], 'a service provider signature alone is not enough');
});

test('the Arabic and English text is present on every finding', () => {
  const d = valid();
  d.signatures = [];
  const f = validateEta(d, { now }).findings[0];
  assert.ok(f.en.title && f.en.fix && f.ar.title && f.ar.fix);
});

test('the sample folders are honest: valid files pass, broken files fail', () => {
  const dir = (p: string) => new URL(`../packages/eta/data/${p}/`, import.meta.url);
  for (const name of readdirSync(dir('valid'))) {
    const doc = JSON.parse(readFileSync(new URL(name, dir('valid')), 'utf8'));
    const r = validateEta(doc, { now });
    assert.equal(r.ok, true, `${name} is in valid/ but reports ${codes(doc).join(', ')}`);
  }
  for (const name of readdirSync(dir('broken'))) {
    const doc = JSON.parse(readFileSync(new URL(name, dir('broken')), 'utf8'));
    const r = validateEta(doc, { now });
    assert.equal(r.ok, false, `${name} is in broken/ but passes`);
    assert.ok(r.findings.length > 0);
  }
});

test('each rule break trips exactly its own rule', async () => {
  const { ETA_BREAKS } = await import('../packages/eta/data/breaks.mjs');
  for (const [code, b] of Object.entries(ETA_BREAKS)) {
    const doc = b.mutate(valid());
    assert.deepEqual(codes(doc), [code], `${code} break produced ${codes(doc).join(', ') || 'nothing'}`);
  }
});
