#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { validate, decodeTlv, chainCheck, parseXml, kids, text, norm, val, SPEC_VERSION, allRules, documentedCodes, type Finding } from '../../core/src/index.ts';
import rules from '../../rules-data/rules.json' with { type: 'json' };
import { validateEta } from '../../eta/src/index.ts';

const argv = process.argv.slice(2);
const flag = (n: string) => { const i = argv.indexOf(n); if (i < 0) return false; argv.splice(i, 1); return true; };
const opt = (n: string) => { const i = argv.indexOf(n); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const json = flag('--json');
const lang = (opt('--lang') ?? 'en') as 'en' | 'ar' | 'both';
const today = opt('--today');
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code: number, s: string) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);

const HELP = `fatoora-check ${'0.1.0'}  (ZATCA rules from SDK ${SPEC_VERSION})
Free ZATCA e-invoice validator. Runs locally. Nothing is uploaded.

  fatoora-check <invoice.xml> [more.xml ...]   validate, exit 1 on any error
  fatoora-check <invoice.xml> --json           findings as JSON (for CI)
  fatoora-check qr <invoice.xml>               decode and check the QR code
  fatoora-check chain <dir | files...>         verify the PIH chain and ICV order (files in order, names sorted)
  fatoora-check explain <BR-KSA-40>            what a rule means and how to fix it
  fatoora-check rules                          list the documented rules
  fatoora-check eta <invoice.json>             validate an Egypt ETA document (JSON, Invoice v1.0)

Options: --lang en|ar|both (default en)   --today YYYY-MM-DD   --json
Not affiliated with ZATCA. Best-effort check against the published SDK rules, not a certification.
Signing, onboarding and submission are not part of this version.`;

function show(f: Finding): string {
  const lines: string[] = [];
  const tag = f.severity === 'error' ? c(31, 'ERROR  ') : c(33, 'WARNING');
  lines.push(`${tag} ${c(1, f.code)}  ${lang === 'ar' ? f.ar.title : f.en.title}`);
  if (f.field) lines.push(`        field: ${f.field}${f.value !== undefined ? `  (value: ${f.value})` : ''}`);
  if (lang !== 'ar') lines.push(`        fix:   ${f.en.fix}`);
  if (lang !== 'en') { lines.push(`        ${f.ar.title}`); lines.push(`        الحل: ${f.ar.fix}`); }
  if (f.pageEn) lines.push(`        more:  ${lang === 'ar' ? f.pageAr : f.pageEn}`);
  return lines.join('\n');
}

function expand(paths: string[]): string[] {
  return paths.flatMap((p) => (statSync(p).isDirectory() ? readdirSync(p).filter((f) => f.endsWith('.xml')).sort().map((f) => join(p, f)) : [p]));
}

function main(): number {
  const cmd = argv[0];
  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') { console.log(HELP); return cmd ? 0 : 1; }
  if (cmd === 'onboard' || cmd === 'submit' || cmd === 'fix' || cmd === 'sign') {
    console.error(`"${cmd}" is not in this version. This release is validation only (check, qr, chain, explain).`);
    return 2;
  }
  if (cmd === 'eta') {
    const file = argv[1];
    if (!file) { console.error('usage: fatoora-check eta invoice.json [--lang en|ar|both] [--json]'); return 1; }
    let doc: unknown;
    try { doc = JSON.parse(readFileSync(file, 'utf8')); } catch (e) {
      console.error(`${file}: not valid JSON (${(e as Error).message})`);
      return 1;
    }
    const r = validateEta(doc, today ? { now: new Date(today) } : {});
    if (json) { console.log(JSON.stringify(r, null, 2)); return r.ok ? 0 : 1; }
    const label = r.ok ? c(32, 'PASS') : c(31, 'FAIL');
    const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    console.log(`${c(1, file)}  ${label}  ${pl(r.errors, 'error', 'errors')}, ${pl(r.warnings, 'warning', 'warnings')}  (ETA ${r.documentTypeVersion ?? '?'})`);
    for (const f of r.findings) {
      const tag = f.severity === 'error' ? c(31, 'ERROR  ') : c(33, 'WARNING');
      console.log(`\n${tag} ${c(1, f.code)}  ${lang === 'ar' ? f.ar.title : f.en.title}`);
      if (f.path) console.log(`        field: ${f.path}${f.value !== undefined ? `  (value: ${f.value})` : ''}`);
      if (lang !== 'ar') console.log(`        fix:   ${f.en.fix}`);
      if (lang !== 'en') console.log(`        الحل: ${f.ar.fix}`);
    }
    return r.ok ? 0 : 1;
  }
  if (cmd === 'rules') {
    for (const r of rules.rules) console.log(`${r.id.padEnd(10)} ${r.severity.padEnd(8)} ${r.en.title}`);
    console.log(`\n${documentedCodes().length} documented, ${allRules.length} implemented, ${rules.totalRulesInSdk} rules in SDK ${SPEC_VERSION}`);
    return 0;
  }
  if (cmd === 'explain') {
    const r = rules.rules.find((x) => x.id.toLowerCase() === (argv[1] ?? '').toLowerCase());
    if (!r) { console.error(`No documented rule "${argv[1] ?? ''}". Run: fatoora-check rules`); return 2; }
    if (json) { console.log(JSON.stringify(r, null, 2)); return 0; }
    const L = (k: 'en' | 'ar') => `${r[k].title}\n${r[k].meaning}\nFix: ${r[k].fix}${r[k].executed ? `\nSDK note: ${r[k].executed}` : ''}`;
    console.log(`${r.id} (${r.severity})\nOfficial text: ${r.officialText}\n`);
    if (lang !== 'ar') console.log(L('en') + '\n');
    if (lang !== 'en') console.log(L('ar') + '\n');
    console.log(`Executed by the SDK when this is true: ${r.failsWhen}`);
    return 0;
  }
  if (cmd === 'qr') {
    const file = argv[1];
    if (!file) { console.error('usage: fatoora-check qr invoice.xml'); return 2; }
    const root = parseXml(readFileSync(file, 'utf8'));
    const ref = kids(root, 'cac:AdditionalDocumentReference').find((r) => norm(val(kids(r, 'cbc:ID')) ?? '') === 'QR');
    const b64 = ref ? norm(val(kids(ref, 'cac:Attachment/cbc:EmbeddedDocumentBinaryObject')) ?? '') : '';
    if (!b64) { console.error('No QR reference found in the invoice.'); return 1; }
    const r = decodeTlv(b64);
    if (json) { console.log(JSON.stringify(r, null, 2)); return r.ok ? 0 : 1; }
    for (const f of r.fields) console.log(`tag ${f.tag}  ${f.name.padEnd(34)} ${f.text.length > 70 ? f.text.slice(0, 70) + '…' : f.text}`);
    for (const p of r.problems) console.log(c(31, 'problem: ') + p);
    // cross-check the invoice against its own QR
    const seller = norm(val(kids(root, 'cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cbc:RegistrationName')) ?? '');
    const vat = norm(val(kids(root, 'cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme/cbc:CompanyID')) ?? '');
    const total = norm(val(kids(root, 'cac:LegalMonetaryTotal/cbc:TaxInclusiveAmount')) ?? '');
    const get = (t: number) => r.fields.find((x) => x.tag === t)?.text;
    const mism: string[] = [];
    if (get(1) !== undefined && get(1) !== seller) mism.push('seller name differs from the invoice');
    if (get(2) !== undefined && get(2) !== vat) mism.push('VAT number differs from the invoice');
    if (get(4) !== undefined && total && Number(get(4)) !== Number(total)) mism.push('total differs from TaxInclusiveAmount');
    for (const m of mism) console.log(c(31, 'mismatch: ') + m);
    if (r.ok && !mism.length) console.log(c(32, 'QR is well-formed and matches the invoice.'));
    return r.ok && !mism.length ? 0 : 1;
  }
  if (cmd === 'chain') {
    const files = expand(argv.slice(1));
    if (files.length < 2) { console.error('usage: fatoora-check chain ./invoices  (two or more files, in issue order)'); return 2; }
    const res = chainCheck(files.map((f) => ({ name: f, xml: readFileSync(f, 'utf8') })));
    if (json) { console.log(JSON.stringify(res, null, 2)); return res.some((e) => e.problems.length) ? 1 : 0; }
    for (const e of res) console.log(`${e.problems.length ? c(31, 'FAIL') : c(32, ' ok ')}  ICV ${String(e.icv ?? '?').padEnd(6)} ${e.file}${e.problems.map((p) => `\n        ${p}`).join('')}`);
    return res.some((e) => e.problems.length) ? 1 : 0;
  }
  // default: validate files
  const files = expand(argv);
  let exit = 0;
  const all: unknown[] = [];
  for (const f of files) {
    let xml: string;
    try { xml = readFileSync(f, 'utf8'); } catch { console.error(`Cannot read ${f}`); exit = 2; continue; }
    const r = validate(xml, { today });
    all.push({ file: f, ...r });
    if (!json) {
      const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
      console.log(`${c(1, f)}  ${r.ok ? c(32, 'PASS') : c(31, 'FAIL')}  ${pl(r.errors, 'error', 'errors')}, ${pl(r.warnings, 'warning', 'warnings')}`);
      for (const x of r.findings) console.log(show(x));
      if (r.findings.length) console.log('');
    }
    if (!r.ok) exit = exit || 1;
  }
  if (json) console.log(JSON.stringify(all.length === 1 ? all[0] : all, null, 2));
  return exit;
}
void text;
process.exit(main());
