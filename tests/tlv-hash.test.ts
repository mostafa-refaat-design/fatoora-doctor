import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { encodeTlv, decodeTlv, sha256, toHex, parseXml, invoiceHash, chainCheck, kids, text } from '../packages/core/src/index.ts';

const root = new URL('..', import.meta.url).pathname;

test('sha256 known vector', () => {
  assert.equal(toHex(sha256(new TextEncoder().encode('abc'))), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  // The ZATCA seed PIH is base64 of the hex sha256 of "0"
  assert.equal(toHex(sha256(new TextEncoder().encode('0'))), '5feceb66ffc86f38d9527 86c6d696c79c2dbc239dd4e91b46729d73a27fb57e9'.replace(' ', ''));
});

test('TLV round trip', () => {
  const b64 = encodeTlv({ 1: 'شركة اختبار', 2: '399999999900003', 3: '2026-12-01T10:15:00Z', 4: '230.00', 5: '30.00' });
  const r = decodeTlv(b64);
  assert.ok(r.ok, r.problems.join(','));
  assert.equal(r.fields[0].text, 'شركة اختبار');
  assert.equal(decodeTlv('AQ==').ok, false);
});

test('chain sample verifies, and a tampered chain is caught', () => {
  const files = readdirSync(root + 'data/chain').sort().map((f) => ({ name: f, xml: readFileSync(root + 'data/chain/' + f, 'utf8') }));
  assert.deepEqual(chainCheck(files).flatMap((e) => e.problems), []);
  files[1].xml = files[1].xml.replace('Keyboard', 'Mouse');
  assert.ok(chainCheck(files).flatMap((e) => e.problems).some((p) => p.includes('PIH')));
});

// Real ZATCA-signed invoice from the SDK samples: the invoice digest in the XAdES SignedInfo
// is the same hash as the PIH of the next invoice. Skipped when the fixture is not present.
const fixture = root + 'tests/fixtures/zatca-sdk-signed-sample.xml';
test('invoice hash matches the digest ZATCA signed (SDK sample)', { skip: !existsSync(fixture) }, () => {
  const xml = readFileSync(fixture, 'utf8');
  const root_ = parseXml(xml);
  const digest = (xml.match(/<ds:Reference Id="invoiceSignedData"[\s\S]*?<ds:DigestValue>([^<]+)<\/ds:DigestValue>/) ?? [])[1];
  assert.ok(digest, 'digest found in fixture');
  assert.equal(invoiceHash(root_).base64, digest);
  void kids; void text;
});
