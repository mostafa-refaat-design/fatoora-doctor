// Tiny path helpers over XEl, matching XPath child/descendant steps by namespace URI.
import { type XEl } from './xml.ts';

export const NS = {
  cbc: 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2',
  cac: 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2',
  ext: 'urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2',
  inv: 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2',
  cn: 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2',
} as const;

const elems = (e: XEl): XEl[] => e.nodes.filter((n): n is XEl => typeof n !== 'string');
const step = (s: string): { ns: string; local: string } => {
  const [p, l] = s.includes(':') ? s.split(':') : ['cbc', s];
  return { ns: NS[p as keyof typeof NS], local: l };
};

/** Child path, e.g. kids(party, 'cac:PostalAddress/cbc:StreetName'). */
export function kids(from: XEl | XEl[], path: string): XEl[] {
  let cur = Array.isArray(from) ? from : [from];
  for (const s of path.split('/')) {
    const { ns, local } = step(s);
    cur = cur.flatMap((e) => elems(e).filter((c) => c.ns === ns && c.local === local));
  }
  return cur;
}
/** All descendants with this step (the // axis), e.g. deep(root, 'cac:InvoiceLine'). */
export function deep(root: XEl, s: string): XEl[] {
  const { ns, local } = step(s);
  const res: XEl[] = [];
  const walk = (e: XEl) => { for (const c of elems(e)) { if (c.ns === ns && c.local === local) res.push(c); walk(c); } };
  walk(root);
  return res;
}
export const text = (e: XEl): string => e.nodes.map((n) => (typeof n === 'string' ? n : text(n))).join('');
export const norm = (s: string): string => s.replace(/\s+/g, ' ').trim();
export const matches = (e: XEl, v: string): boolean => norm(text(e)) === v;
/** string(first node) or undefined when the node set is empty */
export const val = (els: XEl[]): string | undefined => (els.length ? text(els[0]) : undefined);
/** XPath general comparison `(nodes) != ''` */
export const someNonEmpty = (els: XEl[]): boolean => els.some((e) => text(e) !== '');
export const attr = (e: XEl, name: string): string | undefined => e.attrs[name];

export function pathOf(e: XEl): string {
  const parts: string[] = [];
  for (let x: XEl | undefined = e; x; x = x.parent) parts.unshift(x.name);
  return '/' + parts.join('/');
}
