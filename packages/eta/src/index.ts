// Egypt ETA (e-invoicing) document validator. Validation only: no signing, no OAuth, no submission.
// Rule set and field semantics are taken from ETA's published Invoice v1.0 document page
// (docs/eta/invoice-v1.0-source.md). Amounts are compared at 5 decimal places, which is the
// precision ETA documents use.

export type Lang = 'en' | 'ar';

export interface Finding {
  code: string;
  severity: 'error' | 'warning';
  path: string;
  value?: string;
  en: { title: string; meaning: string; fix: string };
  ar: { title: string; meaning: string; fix: string };
}

export interface Result {
  ok: boolean;
  errors: number;
  warnings: number;
  findings: Finding[];
  documentType?: string;
  documentTypeVersion?: string;
  internalId?: string;
}

type Doc = Record<string, unknown>;

const RULES: Record<string, { en: [string, string, string]; ar: [string, string, string]; sev?: 'warning' }> = {
  'ETA-ROOT': {
    en: ['The file is not a JSON object', 'ETA documents are a JSON object with issuer, receiver and invoiceLines.', 'Export the document again as JSON and check it parses before sending.'],
    ar: ['الملف ليس كائن JSON', 'مستندات الهيئة المصرية كائن JSON يحتوي على issuer وreceiver وinvoiceLines.', 'أعد تصدير المستند بصيغة JSON وتأكد أنه يُقرأ قبل الإرسال.'],
  },
  'ETA-001': {
    en: ['Issuer block is missing or incomplete', 'issuer must be an object with type, id, name and address.', 'Fill the issuer block from the company registration.'],
    ar: ['بيانات المُصدر ناقصة', 'يجب أن يحتوي issuer على type وid وname وaddress.', 'أكمل بيانات المُصدر من السجل التجاري للشركة.'],
  },
  'ETA-002': {
    en: ['Issuer type is not one of B, P, F', 'type is B for a business in Egypt, P for a natural person, F for a foreigner.', 'Set issuer.type to B for a registered Egyptian business.'],
    ar: ['نوع المُصدر ليس B أو P أو F', 'النوع B لمنشأة في مصر، وP لشخص طبيعي، وF لأجنبي.', 'اجعل issuer.type يساوي B للمنشأة المصرية المسجلة.'],
  },
  'ETA-003': {
    en: ['Branch id is missing', 'branchId is mandatory when the issuer type is B: it is the branch code registered with the tax authority.', 'Add the branch code to issuer.address.branchId.'],
    ar: ['كود الفرع ناقص', 'branchId إلزامي عندما يكون نوع المُصدر B، وهو كود الفرع المسجل لدى مصلحة الضرائب.', 'أضف كود الفرع في issuer.address.branchId.'],
  },
  'ETA-004': {
    en: ['Issuer country is not a valid EG address', 'country must be a two-letter ISO code, and EG for an Egyptian business issuer.', 'Set issuer.address.country to EG.'],
    ar: ['بلد المُصدر غير صحيح', 'country رمز من حرفين حسب ISO، ويجب أن يكون EG للمنشأة المصرية.', 'اجعل issuer.address.country يساوي EG.'],
  },
  'ETA-005': {
    en: ['Receiver is missing or is the issuer', 'receiver is required and the receiver cannot be the same party as the issuer.', 'Fill the receiver block with the buyer, not the seller.'],
    ar: ['المستلم ناقص أو مطابق للمُصدر', 'receiver مطلوب ولا يجوز أن يكون نفس المُصدر.', 'أكمل بيانات المستلم (المشتري) لا البائع.'],
  },
  'ETA-006': {
    en: ['documentType is not i', 'An invoice must declare documentType i. Credit notes use c and debit notes use d.', 'Set documentType to i, or validate it as the right document type.'],
    ar: ['نوع المستند ليس i', 'الفاتورة يجب أن تكون documentType = i، والإشعار الدائن c والمدين d.', 'اجعل documentType يساوي i أو افحص المستند بنوعه الصحيح.'],
  },
  'ETA-007': {
    en: ['documentTypeVersion is not 1.0', 'This validator implements version 1.0 of the Invoice document type.', 'Set documentTypeVersion to 1.0, and check ETA for newer published versions.'],
    ar: ['إصدار المستند ليس 1.0', 'هذا الفاحص يطبق الإصدار 1.0 من نوع الفاتورة.', 'اجعل documentTypeVersion يساوي 1.0، وتابع إصدارات الهيئة الأحدث.'],
  },
  'ETA-008': {
    en: ['dateTimeIssued is invalid or in the future', 'The issue date and time must parse and cannot be in the future; the time is supplied in UTC.', 'Correct dateTimeIssued, for example 2026-12-03T09:15:00Z.'],
    ar: ['تاريخ الإصدار غير صحيح أو في المستقبل', 'تاريخ ووقت الإصدار يجب أن يُقرأ ولا يكون في المستقبل، والوقت بتوقيت UTC.', 'صحح dateTimeIssued، مثال 2026-12-03T09:15:00Z.'],
  },
  'ETA-009': {
    en: ['taxpayerActivityCode is missing', 'The activity code of the business that issued the document is required and must be a valid activity code.', 'Add the activity code registered with ETA.'],
    ar: ['كود النشاط ناقص', 'كود النشاط للنشاط الذي أصدر المستند مطلوب ويجب أن يكون كوداً صحيحاً.', 'أضف كود النشاط المسجل لدى الهيئة.'],
  },
  'ETA-010': {
    en: ['internalId is missing', 'internalId links the document back to the ERP document number and is required.', 'Add the ERP document number as internalId.'],
    ar: ['internalId ناقص', 'internalId يربط المستند برقم المستند في نظامك وهو مطلوب.', 'أضف رقم المستند من نظامك في internalId.'],
  },
  'ETA-011': {
    en: ['The invoice has no lines', 'invoiceLines must contain at least one invoice line.', 'Add at least one line with description, quantity and price.'],
    ar: ['الفاتورة بلا بنود', 'invoiceLines يجب أن يحتوي بنداً واحداً على الأقل.', 'أضف بنداً واحداً على الأقل بالوصف والكمية والسعر.'],
  },
  'ETA-012': {
    en: ['Line quantity is zero or negative', 'quantity must be larger than 0.', 'Correct the quantity on the line.'],
    ar: ['كمية البند صفر أو سالبة', 'quantity يجب أن تكون أكبر من 0.', 'صحح الكمية في البند.'],
  },
  'ETA-013': {
    en: ['itemType is not GS1 or EGS', 'Only GS1 and EGS are accepted coding schemas in this version.', 'Set itemType to GS1 or EGS.'],
    ar: ['itemType ليس GS1 أو EGS', 'المقبول في هذا الإصدار GS1 أو EGS فقط.', 'اجعل itemType يساوي GS1 أو EGS.'],
  },
  'ETA-014': {
    en: ['Currency fields on the line do not match currencySold', 'amountSold and currencyExchangeRate are required when currencySold is not EGP, and must be absent when it is EGP.', 'Fix unitValue so it carries exactly the fields the currency needs.'],
    ar: ['حقول العملة في البند لا تطابق currencySold', 'amountSold وcurrencyExchangeRate مطلوبان عندما تكون العملة غير الجنيه، ويجب غيابهما مع الجنيه.', 'اضبط unitValue بحيث يحمل الحقول التي تتطلبها العملة فقط.'],
  },
  'ETA-015': {
    en: ['Line discount is out of range', 'The discount rate must be between 0 and 100, and the discount amount cannot exceed the line total.', 'Recompute the discount rate or amount.'],
    ar: ['خصم البند خارج النطاق', 'نسبة الخصم من 0 إلى 100، ومبلغ الخصم لا يتجاوز إجمالي البند.', 'أعد حساب نسبة أو مبلغ الخصم.'],
  },
  'ETA-016': {
    en: ['Tax types on a line are not unique or a rate is out of range', 'A tax type may appear only once per line, and the rate must be between 0 and 999.', 'Merge duplicate tax entries and check the rate.'],
    ar: ['أنواع الضريبة في البند مكررة أو النسبة خارج النطاق', 'كل نوع ضريبة يظهر مرة واحدة في البند، والنسبة من 0 إلى 999.', 'ادمج تكرار نوع الضريبة وتأكد من النسبة.'],
  },
  'ETA-017': {
    en: ['totalSalesAmount does not match the lines', 'totalSalesAmount is the sum of the salesTotal of every invoice line.', 'Recompute totalSalesAmount from the lines.'],
    ar: ['totalSalesAmount لا يطابق البنود', 'totalSalesAmount هو مجموع salesTotal لكل بند.', 'أعد حساب totalSalesAmount من البنود.'],
  },
  'ETA-018': {
    en: ['netAmount is not totalSalesAmount minus totalDiscountAmount', 'netAmount is the sales total after the discount total.', 'Recompute netAmount.'],
    ar: ['netAmount لا يساوي الإجمالي ناقص الخصم', 'netAmount هو إجمالي المبيعات بعد إجمالي الخصم.', 'أعد حساب netAmount.'],
  },
  'ETA-019': {
    en: ['totalAmount is not netAmount plus the tax totals', 'totalAmount is netAmount plus the sum of every taxTotals amount, to 5 decimals.', 'Recompute totalAmount.'],
    ar: ['totalAmount لا يساوي الصافي زائد الضرائب', 'totalAmount هو netAmount زائد مجموع مبالغ taxTotals، بخمس خانات عشرية.', 'أعد حساب totalAmount.'],
  },
  'ETA-020': {
    en: ['A tax total does not match the lines', 'Each taxTotals amount is the sum of that tax type across all invoice lines.', 'Recompute the tax totals from the lines.'],
    ar: ['إجمالي ضريبة لا يطابق البنود', 'كل مبلغ في taxTotals هو مجموع ذلك النوع في كل البنود.', 'أعد حساب إجماليات الضرائب من البنود.'],
  },
  'ETA-021': {
    en: ['No issuer signature', 'signatures must contain at least one entry of type I, the issuer signature; a service provider signature S is optional.', 'Sign the document and include the issuer signature.'],
    ar: ['لا يوجد توقيع للمُصدر', 'signatures يجب أن يحتوي توقيعاً واحداً على الأقل من النوع I، وتوقيع مزود الخدمة S اختياري.', 'وقّع المستند وأضف توقيع المُصدر.'],
  },
};

const obj = (v: unknown): Doc | undefined => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Doc) : undefined);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v : undefined);
const num = (v: unknown): number | undefined => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return undefined;
};
const round5 = (n: number) => Math.round(n * 1e5) / 1e5;
const same5 = (a: number, b: number) => Math.abs(round5(a) - round5(b)) < 1e-5;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function finding(code: string, path: string, value?: unknown): Finding {
  const r = RULES[code];
  return {
    code,
    severity: r.sev ?? 'error',
    path,
    value: value === undefined ? undefined : String(value),
    en: { title: r.en[0], meaning: r.en[1], fix: r.en[2] },
    ar: { title: r.ar[0], meaning: r.ar[1], fix: r.ar[2] },
  };
}

export interface Options {
  /** Treat this instant as "now" for the future-date check. Defaults to the current time. */
  now?: Date;
}

export function validateEta(input: unknown, opts: Options = {}): Result {
  const findings: Finding[] = [];
  const add = (code: string, path: string, value?: unknown) => findings.push(finding(code, path, value));

  const doc = obj(input);
  if (!doc) {
    add('ETA-ROOT', '');
    return { ok: false, errors: 1, warnings: 0, findings };
  }

  // Document type and version.
  const documentType = str(doc.documentType);
  if (documentType !== 'i') add('ETA-006', 'documentType', doc.documentType);
  const version = str(doc.documentTypeVersion);
  if (version !== '1.0') add('ETA-007', 'documentTypeVersion', doc.documentTypeVersion);

  // Issue date, not in the future.
  const issued = str(doc.dateTimeIssued);
  const isoOk = !!issued && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(issued);
  const issuedDate = isoOk ? new Date(issued!) : undefined;
  const now = opts.now ?? new Date();
  if (!isoOk || !issuedDate || Number.isNaN(issuedDate.getTime())) add('ETA-008', 'dateTimeIssued', doc.dateTimeIssued);
  else if (issuedDate.getTime() > now.getTime() + 60_000) add('ETA-008', 'dateTimeIssued', issued);

  if (!str(doc.taxpayerActivityCode)) add('ETA-009', 'taxpayerActivityCode', doc.taxpayerActivityCode);
  if (!str(doc.internalId)) add('ETA-010', 'internalId', doc.internalId);

  // Issuer.
  const issuer = obj(doc.issuer);
  const issuerAddress = issuer ? obj(issuer.address) : undefined;
  if (!issuer || !str(issuer.type) || !str(issuer.id) || !str(issuer.name) || !issuerAddress) {
    add('ETA-001', 'issuer');
  } else {
    const t = str(issuer.type);
    if (!t || !['B', 'P', 'F'].includes(t)) add('ETA-002', 'issuer.type', issuer.type);
    if (t === 'B' && !str(issuerAddress.branchId)) add('ETA-003', 'issuer.address.branchId');
    const country = str(issuerAddress.country);
    if (!country || country.length !== 2 || (t === 'B' && country.toUpperCase() !== 'EG')) {
      add('ETA-004', 'issuer.address.country', issuerAddress.country);
    }
  }

  // Receiver.
  const receiver = obj(doc.receiver);
  if (!receiver) add('ETA-005', 'receiver');
  else if (issuer && str(receiver.id) && str(issuer.id) && str(receiver.id) === str(issuer.id)) {
    add('ETA-005', 'receiver.id', receiver.id);
  }

  // Lines.
  const lines = arr(doc.invoiceLines).map((l) => obj(l));
  if (lines.length === 0) add('ETA-011', 'invoiceLines');
  const taxByType = new Map<string, number>();
  let salesSum = 0;

  lines.forEach((line, i) => {
    if (!line) return;
    const p = `invoiceLines[${i}]`;
    const qty = num(line.quantity);
    if (qty === undefined || qty <= 0) add('ETA-012', `${p}.quantity`, line.quantity);
    const itemType = str(line.itemType);
    if (!itemType || !['GS1', 'EGS'].includes(itemType)) add('ETA-013', `${p}.itemType`, line.itemType);

    const value = obj(line.unitValue);
    const currency = value ? (str(value.currencySold) ?? 'EGP') : 'EGP';
    if (value) {
      if (num(value.amountEGP) === undefined) add('ETA-014', `${p}.unitValue.amountEGP`, value.amountEGP);
      const hasSold = num(value.amountSold) !== undefined;
      const hasRate = num(value.currencyExchangeRate) !== undefined;
      if (currency !== 'EGP' && (!hasSold || !hasRate)) add('ETA-014', `${p}.unitValue`, currency);
      if (currency === 'EGP' && (hasSold || hasRate)) add('ETA-014', `${p}.unitValue`, currency);
    }

    const discount = obj(line.discount);
    if (discount) {
      const rate = num(discount.rate);
      const amount = num(discount.amount);
      const total = num(line.total);
      if (rate !== undefined && (rate < 0 || rate > 100)) add('ETA-015', `${p}.discount.rate`, rate);
      if (amount !== undefined && total !== undefined && amount > total + 1e-9) add('ETA-015', `${p}.discount.amount`, amount);
    }

    const seen = new Set<string>();
    for (const [j, item] of arr(line.taxableItems).entries()) {
      const tax = obj(item);
      if (!tax) continue;
      const type = str(tax.taxType);
      const rate = num(tax.rate);
      const amount = num(tax.amount) ?? 0;
      if (type) {
        if (seen.has(type)) add('ETA-016', `${p}.taxableItems[${j}].taxType`, type);
        seen.add(type);
        taxByType.set(type, (taxByType.get(type) ?? 0) + amount);
      }
      if (rate !== undefined && (rate < 0 || rate > 999)) add('ETA-016', `${p}.taxableItems[${j}].rate`, rate);
    }

    const lineSales = num(line.salesTotal);
    if (lineSales !== undefined) salesSum += lineSales;
  });

  // Totals.
  const totalSales = num(doc.totalSalesAmount);
  if (totalSales !== undefined && lines.length > 0 && !same5(totalSales, salesSum)) {
    add('ETA-017', 'totalSalesAmount', `${totalSales} vs ${round5(salesSum)}`);
  }
  const totalDiscount = num(doc.totalDiscountAmount) ?? 0;
  const net = num(doc.netAmount);
  if (net !== undefined && totalSales !== undefined && !same5(net, totalSales - totalDiscount)) {
    add('ETA-018', 'netAmount', `${net} vs ${round5(totalSales - totalDiscount)}`);
  }

  const declaredTotals = arr(doc.taxTotals).map((t) => obj(t)).filter((t): t is Doc => !!t);
  let taxSum = 0;
  for (const [i, t] of declaredTotals.entries()) {
    const type = str(t.taxType);
    const amount = num(t.amount);
    if (amount !== undefined) taxSum += amount;
    if (type && amount !== undefined && taxByType.has(type) && !same5(amount, taxByType.get(type)!)) {
      add('ETA-020', `taxTotals[${i}].amount`, `${amount} vs ${round5(taxByType.get(type)!)}`);
    }
  }
  const total = num(doc.totalAmount);
  if (total !== undefined && net !== undefined && !same5(total, net + taxSum)) {
    add('ETA-019', 'totalAmount', `${total} vs ${round5(net + taxSum)}`);
  }

  // Signature.
  const sigs = arr(doc.signatures).map((s) => obj(s)).filter((s): s is Doc => !!s);
  if (!sigs.some((s) => str(s.type) === 'I')) add('ETA-021', 'signatures');

  const errors = findings.filter((f) => f.severity === 'error').length;
  return {
    ok: errors === 0,
    errors,
    warnings: findings.length - errors,
    findings,
    documentType,
    documentTypeVersion: version,
    internalId: str(doc.internalId),
  };
}

export const etaRules = Object.keys(RULES).map((code) => ({ code, ...RULES[code] }));
