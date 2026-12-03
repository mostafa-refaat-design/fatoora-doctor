// EN 16931 arithmetic rules as ZATCA's SDK runs them (CEN-EN16931-UBL.xsl in SDK 3.4.8).
import { type Rule, type Hit } from './model.ts';
import { kids, deep, val } from './query.ts';

const num = (s: string | undefined): number | undefined => (s === undefined || s.trim() === '' || isNaN(Number(s)) ? undefined : Number(s));
const r2 = (x: number) => Math.round(x * 100 + (x >= 0 ? 1e-9 : -1e-9)) / 100;
const eq = (a: number | undefined, b: number) => a !== undefined && Math.abs(a - b) < 1e-7;
const A = (id: string, severity: 'error' | 'warning', check: Rule['check']): Rule => ({ id, tier: 'arithmetic', severity, check });
const lmt = (root: Parameters<Rule['check']>[0]['root']) => kids(root, 'cac:LegalMonetaryTotal');

export const en16931Rules: Rule[] = [
  A('BR-CO-10', 'warning', ({ root }) =>
    lmt(root).flatMap((m) => {
      const lines = [...deep(root, 'cac:InvoiceLine'), ...deep(root, 'cac:CreditNoteLine')];
      const sum = lines.reduce((s, l) => s + (num(val(kids(l, 'cbc:LineExtensionAmount'))) ?? 0), 0);
      const got = num(val(kids(m, 'cbc:LineExtensionAmount')));
      return eq(got, r2(sum)) ? [] : [{ field: 'cac:LegalMonetaryTotal/cbc:LineExtensionAmount', value: `${val(kids(m, 'cbc:LineExtensionAmount')) ?? '(missing)'} vs lines ${r2(sum).toFixed(2)}` } as Hit];
    })),
  A('BR-CO-14', 'error', ({ root }) =>
    kids(root, 'cac:TaxTotal').flatMap((t) => {
      const subs = kids(t, 'cac:TaxSubtotal');
      if (!subs.length) return [];
      const sum = subs.reduce((s, x) => s + (num(val(kids(x, 'cbc:TaxAmount'))) ?? 0), 0);
      const got = num(val(kids(t, 'cbc:TaxAmount')));
      return eq(got, r2(sum)) ? [] : [{ field: 'cac:TaxTotal/cbc:TaxAmount', value: `${val(kids(t, 'cbc:TaxAmount')) ?? '(missing)'} vs subtotals ${r2(sum).toFixed(2)}` } as Hit];
    })),
  A('BR-CO-15', 'error', ({ root }) => {
    const m = lmt(root)[0];
    if (!m) return [];
    const cur = val(kids(root, 'cbc:DocumentCurrencyCode')) ?? '';
    const taxTotals = kids(root, 'cac:TaxTotal');
    const hasCur = taxTotals.some((t) => kids(t, 'cbc:TaxAmount').some((a) => a.attrs.currencyID === cur));
    const excl = num(val(kids(m, 'cbc:TaxExclusiveAmount')));
    const incl = num(val(kids(m, 'cbc:TaxInclusiveAmount')));
    const sub = kids(taxTotals, 'cac:TaxSubtotal').reduce((s, x) => s + (num(val(kids(x, 'cbc:TaxAmount'))) ?? 0), 0);
    const ok = hasCur && excl !== undefined && eq(incl, r2(excl + sub));
    return ok ? [] : [{ field: 'cac:LegalMonetaryTotal/cbc:TaxInclusiveAmount', value: `${val(kids(m, 'cbc:TaxInclusiveAmount')) ?? '(missing)'}${excl !== undefined ? ` vs ${r2(excl + sub).toFixed(2)}` : ''}` }];
  }),
  A('BR-CO-16', 'warning', ({ root }) => {
    const m = lmt(root)[0];
    if (!m) return [];
    const incl = num(val(kids(m, 'cbc:TaxInclusiveAmount')));
    const prepaid = num(val(kids(m, 'cbc:PrepaidAmount'))) ?? 0;
    const rounding = num(val(kids(m, 'cbc:PayableRoundingAmount'))) ?? 0;
    const pay = num(val(kids(m, 'cbc:PayableAmount')));
    const ok = incl !== undefined && eq(pay, r2(incl - prepaid + rounding));
    return ok ? [] : [{ field: 'cac:LegalMonetaryTotal/cbc:PayableAmount', value: `${val(kids(m, 'cbc:PayableAmount')) ?? '(missing)'}${incl !== undefined ? ` vs ${r2(incl - prepaid + rounding).toFixed(2)}` : ''}` }];
  }),
];
