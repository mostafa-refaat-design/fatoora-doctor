import { type XEl } from './xml.ts';

export type Severity = 'error' | 'warning';
export interface Finding {
  code: string;
  severity: Severity;
  field?: string;
  value?: string;
  official: string;
  en: { title: string; meaning: string; fix: string };
  ar: { title: string; meaning: string; fix: string };
  specUrl: string;
  pageEn: string;
  pageAr: string;
  sample?: string;
}
export interface Hit { field?: string; value?: string }
export interface Ctx {
  root: XEl;
  today: string; // YYYY-MM-DD
  typeCode?: string;
  subtype?: string; // first two digits of InvoiceTypeCode/@name
  isCreditOrDebit: boolean;
}
export interface Rule {
  id: string;
  tier: 'structural' | 'arithmetic' | 'ksa';
  severity: Severity;
  check(c: Ctx): Hit[];
}
export interface ValidateOptions { today?: string }
export interface Report {
  ok: boolean;
  errors: number;
  warnings: number;
  findings: Finding[];
  invoice?: { typeCode?: string; transactionCode?: string; kind?: 'standard' | 'simplified'; uuid?: string; id?: string };
  specVersion: string;
}
