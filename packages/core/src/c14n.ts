// Inclusive Canonical XML (C14N 1.1 for documents without xml:* inheritance), plus the ZATCA invoice hash.
import { type XEl } from './xml.ts';
import { sha256, utf8, toBase64 } from './sha256.ts';
import { NS, matches } from './query.ts';

const escText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r/g, '&#xD;');
const escAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/\t/g, '&#x9;').replace(/\n/g, '&#xA;').replace(/\r/g, '&#xD;');

function inScope(el: XEl): Record<string, string> {
  const chain: XEl[] = [];
  for (let e: XEl | undefined = el; e; e = e.parent) chain.unshift(e);
  const scope: Record<string, string> = {};
  for (const e of chain) for (const [p, u] of Object.entries(e.nsDecl)) scope[p] = u;
  return scope;
}

export function canonicalize(root: XEl, skip: (el: XEl) => boolean = () => false): string {
  const out: string[] = [];
  const walk = (el: XEl, rendered: Record<string, string>) => {
    const scope = inScope(el);
    const decls: [string, string][] = [];
    const nowRendered = { ...rendered };
    for (const [p, u] of Object.entries(scope)) {
      if (p === '' && u === '' && !('' in rendered)) continue;
      if (rendered[p] !== u) { decls.push([p, u]); nowRendered[p] = u; }
    }
    decls.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    const attrs = Object.entries(el.attrs).map(([k, v]) => {
      const pre = k.includes(':') ? k.split(':')[0] : '';
      const uri = pre ? scope[pre] ?? '' : '';
      return { k, v, uri, local: k.includes(':') ? k.split(':')[1] : k };
    });
    attrs.sort((a, b) => (a.uri === b.uri ? (a.local < b.local ? -1 : a.local > b.local ? 1 : 0) : a.uri < b.uri ? -1 : 1));
    out.push('<' + el.name);
    for (const [p, u] of decls) out.push(p === '' ? ` xmlns="${escAttr(u)}"` : ` xmlns:${p}="${escAttr(u)}"`);
    for (const a of attrs) out.push(` ${a.k}="${escAttr(a.v)}"`);
    out.push('>');
    for (const nd of el.nodes) {
      if (typeof nd === 'string') out.push(escText(nd));
      else if (!skip(nd)) walk(nd, nowRendered);
    }
    out.push('</' + el.name + '>');
  };
  walk(root, {});
  return out.join('');
}

/** ZATCA invoice hash: drop UBLExtensions, the QR reference and cac:Signature, C14N, SHA-256. */
export function invoiceHash(root: XEl): { base64: string; hex: string } {
  const canon = canonicalize(root, (el) =>
    (el.ns === NS.ext && el.local === 'UBLExtensions') ||
    (el.ns === NS.cac && el.local === 'Signature') ||
    (el.ns === NS.cac && el.local === 'AdditionalDocumentReference' && el.nodes.some((c) => typeof c !== 'string' && c.ns === NS.cbc && c.local === 'ID' && matches(c, 'QR'))));
  const h = sha256(utf8(canon));
  return { base64: toBase64(h), hex: Array.from(h, (x) => x.toString(16).padStart(2, '0')).join('') };
}
