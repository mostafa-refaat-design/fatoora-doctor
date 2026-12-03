// BR-KSA rules, written against the condition the SDK 3.4.8 executes (see packages/rules-data/sdk-3.4.8-executed.json),
// not against the published text. Where the two differ, the comment says how.
import { type Rule, type Hit, type Ctx } from './model.ts';
import { kids, deep, text, norm, val, someNonEmpty, pathOf } from './query.ts';

const S = (id: string, severity: 'error' | 'warning', check: (c: Ctx) => Hit[]): Rule => ({ id, tier: 'ksa', severity, check });
const SUP = 'cac:AccountingSupplierParty/cac:Party';
const BUY = 'cac:AccountingCustomerParty/cac:Party';
const isStandard = (c: Ctx) => deep(c.root, 'cbc:InvoiceTypeCode').some((e) => /01\d{5}/.test(e.attrs.name ?? '')) || /01\d{5}/.test(c.root.attrs.name ?? '');
const isSimplified = (c: Ctx) => deep(c.root, 'cbc:InvoiceTypeCode').some((e) => /02\d{5}/.test(e.attrs.name ?? ''));
const hit = (field: string, value?: string): Hit => ({ field, value });
const nonEmpty = (v: string | undefined) => v !== undefined && v !== '';

export const ksaRules: Rule[] = [
  // Executed: only the first character is tested (letter, digit, '.', '-'). The published text says "only letters, digits and dashes".
  S('BR-KSA-03', 'error', ({ root }) => {
    const u = kids(root, 'cbc:UUID');
    const v = val(u);
    return !(u.length && v !== '' && /^[\p{L}\p{M}\p{N}\p{S}.-]/u.test(v!)) ? [hit('cbc:UUID', v)] : [];
  }),
  // Executed: only a well-formed date later than the SDK machine's current date fires. A malformed date does not.
  S('BR-KSA-04', 'error', ({ root, today }) => {
    const d = kids(root, 'cbc:IssueDate')[0];
    if (!d) return [];
    const v = norm(text(d));
    return /^\d{4}-\d{2}-\d{2}(Z|[+-]\d{2}:\d{2})?$/.test(v) && v.slice(0, 10) > today ? [hit('cbc:IssueDate', v)] : [];
  }),
  // Executed list includes 386 (prepayment), which the published text leaves out.
  S('BR-KSA-05', 'error', ({ root }) =>
    kids(root, 'cbc:InvoiceTypeCode').flatMap((e) => {
      const v = norm(text(e));
      return !(!v.includes(' ') && ' 388 383 381 386 '.includes(` ${v} `)) ? [hit('cbc:InvoiceTypeCode', v)] : [];
    })),
  // Executed: 7 characters (NNPNESB) or 9 (NNPNESBCG).
  S('BR-KSA-06', 'error', ({ root }) =>
    kids(root, 'cbc:InvoiceTypeCode').flatMap((e) => {
      const n = e.attrs.name ?? '';
      const ok = /^0[12][01]{5}$/.test(n) || /^0[12][01]{7}$/.test(n);
      return ok ? [] : [hit('cbc:InvoiceTypeCode/@name', e.attrs.name)];
    })),
  // Executed: seller cac:PartyIdentification/cbc:ID with @schemeID in CRN MOM MLS SAG OTH 700. The alphanumeric check in the published text is not executed.
  S('BR-KSA-08', 'warning', ({ root }) => {
    const id = kids(root, `${SUP}/cac:PartyIdentification/cbc:ID`);
    const sch = id.length ? norm(id[0].attrs.schemeID ?? '') : '';
    return !(id.length && sch.length > 2 && 'CRN MOM MLS SAG OTH 700'.includes(sch)) ? [hit(`${SUP}/cac:PartyIdentification/cbc:ID/@schemeID`, id.length ? sch : undefined)] : [];
  }),
  // Executed: six elements. cbc:PlotIdentification is in the published assertion but is not executed.
  S('BR-KSA-09', 'warning', ({ root }) => {
    const need = ['cbc:StreetName', 'cbc:BuildingNumber', 'cbc:CityName', 'cbc:PostalZone', 'cbc:CitySubdivisionName', 'cac:Country/cbc:IdentificationCode'];
    return kids(root, `${SUP}/cac:PostalAddress`).flatMap((a) => {
      const missing = need.filter((p) => !kids(a, p).length);
      return missing.length ? [hit(`${SUP}/cac:PostalAddress`, `missing: ${missing.join(', ')}`)] : [];
    });
  }),
  // Executed for standard invoices (type 01): buyer street, city and country code present and non-empty, for any buyer country.
  S('BR-KSA-10', 'warning', (c) => {
    if (!isStandard(c)) return [];
    const a = kids(c.root, `${BUY}/cac:PostalAddress`);
    const ok = a.length > 0 && ['cac:Country/cbc:IdentificationCode', 'cbc:StreetName', 'cbc:CityName'].every((p) => { const v = val(kids(a, p)); return v !== undefined && v.length > 0; });
    return ok ? [] : [hit(`${BUY}/cac:PostalAddress`)];
  }),
  // Executed only when a buyer cbc:ID exists. A missing buyer identification is not caught by this rule.
  S('BR-KSA-14', 'error', ({ root }) =>
    kids(root, `${BUY}/cac:PartyIdentification/cbc:ID`).flatMap((e) => {
      const s = norm(e.attrs.schemeID ?? '');
      return !(s.length > 2 && 'TIN NAT IQA PAS CRN MOM MLS 700 SAG GCC OTH'.includes(s)) ? [hit(`${pathOf(e)}/@schemeID`, e.attrs.schemeID)] : [];
    })),
  // Executed for type code 388 with transaction code 01 only.
  S('BR-KSA-15', 'warning', (c) => {
    const std388 = kids(c.root, 'cbc:InvoiceTypeCode').some((e) => /^01/.test(e.attrs.name ?? '') && norm(text(e)) === '388');
    if (!std388) return [];
    const d = deep(c.root, 'cac:Delivery').flatMap((x) => kids(x, 'cbc:ActualDeliveryDate'));
    return d.length && norm(text(d[0])) !== '' ? [] : [hit('cac:Delivery/cbc:ActualDeliveryDate')];
  }),
  // Executed once per cac:PaymentMeans, and only for 381/383. A credit or debit note with no PaymentMeans at all passes.
  S('BR-KSA-17', 'error', (c) => {
    const t = norm(val(kids(c.root, 'cbc:InvoiceTypeCode')) ?? '');
    if (t !== '381' && t !== '383') return [];
    return deep(c.root, 'cac:PaymentMeans').flatMap((pm) => (kids(pm, 'cbc:InstructionNote').length ? [] : [hit('cac:PaymentMeans/cbc:InstructionNote')]));
  }),
  // Executed only when a PIH reference exists. Checks presence and mimeCode text/plain. It does not recompute the hash.
  S('BR-KSA-26', 'warning', ({ root }) =>
    kids(root, 'cac:AdditionalDocumentReference').filter((r) => norm(val(kids(r, 'cbc:ID')) ?? '') === 'PIH').flatMap((r) => {
      const b = kids(r, 'cac:Attachment/cbc:EmbeddedDocumentBinaryObject');
      const ok = b.length > 0 && text(b[0]) !== '' && norm(b[0].attrs.mimeCode ?? '') === 'text/plain';
      return ok ? [] : [hit('cac:AdditionalDocumentReference[PIH]/cac:Attachment/cbc:EmbeddedDocumentBinaryObject', b.length ? text(b[0]) : undefined)];
    })),
  // Executed for simplified invoices (type 02) only. Checks the QR reference is present, non-empty, mimeCode text/plain. It does not decode the QR.
  S('BR-KSA-27', 'warning', (c) => {
    if (!isSimplified(c)) return [];
    const r = kids(c.root, 'cac:AdditionalDocumentReference').filter((x) => norm(val(kids(x, 'cbc:ID')) ?? '') === 'QR');
    const b = r.length ? kids(r[0], 'cac:Attachment/cbc:EmbeddedDocumentBinaryObject') : [];
    const ok = b.length > 0 && norm(text(b[0])) !== '' && norm(b[0].attrs.mimeCode ?? '') === 'text/plain';
    return ok ? [] : [hit('cac:AdditionalDocumentReference[QR]/cac:Attachment/cbc:EmbeddedDocumentBinaryObject')];
  }),
  // The counter is in cbc:UUID of the ICV reference, not in cbc:ID.
  S('BR-KSA-33', 'error', ({ root }) => {
    const refs = kids(root, 'cac:AdditionalDocumentReference');
    const icv = refs.some((r) => norm(val(kids(r, 'cbc:ID')) ?? '') === 'ICV');
    return icv && someNonEmpty(kids(refs, 'cbc:UUID')) ? [] : [hit('cac:AdditionalDocumentReference[ICV]/cbc:UUID')];
  }),
  S('BR-KSA-34', 'error', ({ root }) => {
    const u = kids(root, 'cac:AdditionalDocumentReference/cbc:UUID');
    const v = val(u) ?? '';
    return /^[0-9]*$/.test(v) ? [] : [hit('cac:AdditionalDocumentReference[ICV]/cbc:UUID', v)];
  }),
  S('BR-KSA-37', 'warning', ({ root }) =>
    kids(root, SUP).flatMap((p) => {
      const v = val(kids(p, 'cac:PostalAddress/cbc:BuildingNumber')) ?? '';
      return /^[0-9]{4}$/.test(v) ? [] : [hit(`${SUP}/cac:PostalAddress/cbc:BuildingNumber`, v === '' ? undefined : v)];
    })),
  S('BR-KSA-39', 'error', ({ root }) => {
    const pts = kids(root, `${SUP}/cac:PartyTaxScheme`);
    const idOk = someNonEmpty(kids(pts, 'cbc:CompanyID'));
    const vat = kids(pts, 'cac:TaxScheme').some((t) => norm(val(kids(t, 'cbc:ID')) ?? '') === 'VAT');
    return idOk && vat ? [] : [hit(`${SUP}/cac:PartyTaxScheme/cbc:CompanyID`)];
  }),
  // Executed only when a seller CompanyID exists (a missing one is BR-KSA-39). The 15-digit, starts-and-ends-with-3 rule.
  S('BR-KSA-40', 'error', ({ root }) => {
    const pts = kids(root, `${SUP}/cac:PartyTaxScheme`);
    const vatBlocks = pts.filter((p) => kids(p, 'cac:TaxScheme').some((t) => (val(kids(t, 'cbc:ID')) ?? '') === 'VAT'));
    if (!vatBlocks.length || !kids(pts, 'cbc:CompanyID').length) return [];
    const v = val(kids(pts, 'cbc:CompanyID')) ?? '';
    return /^[0-9]{15}$/.test(v) && v.startsWith('3') && v.endsWith('3') ? [] : [hit(`${SUP}/cac:PartyTaxScheme/cbc:CompanyID`, v)];
  }),
  // Executed for standard invoices when a buyer party exists.
  S('BR-KSA-42', 'warning', (c) => {
    if (!isStandard(c)) return [];
    return kids(c.root, BUY).flatMap((p) => ((val(kids(p, 'cac:PartyLegalEntity/cbc:RegistrationName')) ?? '') !== '' ? [] : [hit(`${BUY}/cac:PartyLegalEntity/cbc:RegistrationName`)]));
  }),
  // Executed for standard invoices: every cac:InvoiceLine needs a non-empty cac:TaxTotal/cbc:TaxAmount.
  S('BR-KSA-52', 'error', (c) => {
    if (!isStandard(c)) return [];
    const bad = deep(c.root, 'cac:InvoiceLine').filter((l) => !(kids(l, 'cac:TaxTotal/cbc:TaxAmount').length && val(kids(l, 'cac:TaxTotal/cbc:TaxAmount')) !== ''));
    return bad.length ? [hit('cac:InvoiceLine/cac:TaxTotal/cbc:TaxAmount', `${bad.length} line(s)`)] : [];
  }),
  S('BR-KSA-70', 'error', ({ root }) => {
    const t = kids(root, 'cbc:IssueTime');
    const v = val(t);
    const ok = t.length > 0 && v !== '' && /^([01][0-9]|2[0-3]):([0-5][0-9]):([0-5][0-9])Z?$/.test(v!);
    return ok ? [] : [hit('cbc:IssueTime', v)];
  }),
];
void nonEmpty;
