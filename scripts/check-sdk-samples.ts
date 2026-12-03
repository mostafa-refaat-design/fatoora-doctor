// Run the engine over a folder of official ZATCA SDK samples (Data/Samples in the SDK): they must give 0 findings,
// and the hash we compute must equal the digest in the sample's XAdES signature.
// usage: node scripts/check-sdk-samples.ts /path/to/sdk/Data/Samples/flat
import { readFileSync, readdirSync } from 'node:fs';
import { validate, parseXml, invoiceHash } from '../packages/core/src/index.ts';
const d = (process.argv[2] ?? '.').replace(/\/?$/, '/'); // folder with ZATCA SDK sample XML files
for (const f of readdirSync(d).sort()) {
  const xml = readFileSync(d + f, 'utf8');
  const r = validate(xml, { today: '2026-12-03' });
  const dig = [...xml.matchAll(/<ds:Reference Id="invoiceSignedData"[\s\S]*?<ds:DigestValue>([^<]+)</g)][0]?.[1];
  let h = ''; try { h = invoiceHash(parseXml(xml)).base64; } catch (e) { h = 'ERR ' + e; }
  console.log(f.slice(0, 48).padEnd(48), 'E', r.errors, 'W', r.warnings, [...new Set(r.findings.map((x) => x.code))].join(','), '| hash', dig ? (dig === h ? 'MATCH' : 'DIFF') : 'nodigest');
}
