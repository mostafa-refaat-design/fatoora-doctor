import { parseXml, XmlError } from './xml.ts';
import { NS, kids, text, norm, val } from './query.ts';
import { ksaRules } from './rules-ksa.ts';
import { en16931Rules } from './rules-en16931.ts';
import { type Ctx, type Finding, type Report, type Rule, type ValidateOptions } from './model.ts';
import rulesData from '../../rules-data/rules.json' with { type: 'json' };

export * from './model.ts';
export { parseXml, XmlError } from './xml.ts';
export { encodeTlv, decodeTlv, QR_TAGS } from './tlv.ts';
export { canonicalize, invoiceHash } from './c14n.ts';
export { sha256, toBase64, fromBase64, toHex } from './sha256.ts';
export { kids, deep, text, val, norm, NS } from './query.ts';

type RuleDoc = {
  id: string; officialText: string; specUrl?: string; sample?: string;
  en: Finding['en']; ar: Finding['ar'];
};
const docs = new Map<string, RuleDoc>((rulesData.rules as RuleDoc[]).map((r) => [r.id, r]));
export const SPEC_VERSION: string = rulesData.specVersion;
export const SITE_URL: string = rulesData.siteUrl;
export const allRules: Rule[] = [...en16931Rules, ...ksaRules];
export const documentedCodes = (): string[] => [...docs.keys()];

const engineFinding = (code: string, en: string, ar: string, enFix: string, arFix: string): Finding => ({
  code, severity: 'error', official: en,
  en: { title: en, meaning: en, fix: enFix }, ar: { title: ar, meaning: ar, fix: arFix },
  specUrl: '', pageEn: '', pageAr: '',
});

function toFinding(rule: Rule, hit: { field?: string; value?: string }): Finding {
  const d = docs.get(rule.id);
  if (!d) throw new Error(`Rule ${rule.id} has no entry in rules.json`);
  return {
    code: rule.id, severity: rule.severity, field: hit.field, value: hit.value,
    official: d.officialText, en: d.en, ar: d.ar,
    specUrl: d.specUrl ?? '',
    pageEn: `${SITE_URL}en/errors/${rule.id}/`, pageAr: `${SITE_URL}akhta/${rule.id}/`,
    sample: d.sample,
  };
}

export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function validate(xml: string, opts: ValidateOptions = {}): Report {
  const base = { specVersion: SPEC_VERSION };
  let root;
  try { root = parseXml(xml); } catch (e) {
    const msg = e instanceof XmlError ? e.message : String(e);
    const f = engineFinding('FD-XML', `The file is not well-formed XML (${msg})`, `الملف ليس XML سليماً (${msg})`,
      'Fix the XML syntax first. Check for an unclosed tag or a stray character before the first <.', 'أصلح صياغة الـ XML أولاً. تأكد من إغلاق كل وسم ومن عدم وجود رموز قبل أول علامة <.');
    return { ok: false, errors: 1, warnings: 0, findings: [f], ...base };
  }
  const isInv = root.ns === NS.inv && root.local === 'Invoice';
  const isCn = root.ns === NS.cn && root.local === 'CreditNote';
  if (!isInv && !isCn) {
    const f = engineFinding('FD-ROOT', 'The root element is not a UBL 2.1 Invoice', 'العنصر الجذر ليس فاتورة UBL 2.1',
      'ZATCA invoices (including credit and debit notes) use <Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">.', 'فواتير هيئة الزكاة (ومنها الإشعارات الدائنة والمدينة) تستخدم <Invoice> بالفضاء urn:oasis:names:specification:ubl:schema:xsd:Invoice-2.');
    return { ok: false, errors: 1, warnings: 0, findings: [f], ...base };
  }
  const tc = kids(root, 'cbc:InvoiceTypeCode')[0];
  const ctx: Ctx = {
    root, today: opts.today ?? localToday(),
    typeCode: tc ? norm(text(tc)) : undefined,
    subtype: tc?.attrs.name?.slice(0, 2),
    isCreditOrDebit: ['381', '383'].includes(tc ? norm(text(tc)) : ''),
  };
  const findings: Finding[] = [];
  for (const rule of allRules) for (const h of rule.check(ctx)) findings.push(toFinding(rule, h));
  const rank = (f: Finding) => (f.severity === 'error' ? 0 : 1);
  const tier = (f: Finding) => (f.code.startsWith('BR-CO') ? 0 : 1);
  findings.sort((a, b) => tier(a) - tier(b) || rank(a) - rank(b) || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
  const errors = findings.filter((f) => f.severity === 'error').length;
  return {
    ok: errors === 0, errors, warnings: findings.length - errors, findings, ...base,
    invoice: {
      typeCode: ctx.typeCode, transactionCode: tc?.attrs.name, id: val(kids(root, 'cbc:ID')), uuid: val(kids(root, 'cbc:UUID')),
      kind: ctx.subtype === '01' ? 'standard' : ctx.subtype === '02' ? 'simplified' : undefined,
    },
  };
}

export interface ChainEntry { file: string; icv?: number; pih?: string; hash: string; problems: string[] }
export function chainCheck(files: { name: string; xml: string }[]): ChainEntry[] {
  const out: ChainEntry[] = [];
  let prevHash: string | undefined, prevIcv: number | undefined;
  for (const f of files) {
    const problems: string[] = [];
    const root = parseXml(f.xml);
    const refs = kids(root, 'cac:AdditionalDocumentReference');
    const pick = (id: string) => refs.filter((r) => norm(val(kids(r, 'cbc:ID')) ?? '') === id)[0];
    const pih = pick('PIH') ? norm(val(kids(pick('PIH')!, 'cac:Attachment/cbc:EmbeddedDocumentBinaryObject')) ?? '') : undefined;
    const icvS = pick('ICV') ? norm(val(kids(pick('ICV')!, 'cbc:UUID')) ?? '') : undefined;
    const icv = icvS && /^\d+$/.test(icvS) ? Number(icvS) : undefined;
    const hash = invoiceHashOf(root);
    if (prevHash !== undefined) {
      if (pih !== prevHash) problems.push('PIH does not match the hash of the previous invoice');
      if (icv === undefined || prevIcv === undefined || icv !== prevIcv + 1) problems.push(`ICV is not previous + 1 (previous ${prevIcv ?? '?'}, this ${icv ?? '?'})`);
    }
    out.push({ file: f.name, icv, pih, hash, problems });
    prevHash = hash; prevIcv = icv;
  }
  return out;
}
import { invoiceHash } from './c14n.ts';
const invoiceHashOf = (root: ReturnType<typeof parseXml>) => invoiceHash(root).base64;
