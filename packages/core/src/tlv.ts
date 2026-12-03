// ZATCA QR code: TLV (tag, length, value) then base64.
import { fromBase64, toBase64, utf8 } from './sha256.ts';

export const QR_TAGS: Record<number, string> = {
  1: 'Seller name', 2: 'Seller VAT number', 3: 'Timestamp', 4: 'Invoice total (with VAT)', 5: 'VAT total',
  6: 'Invoice hash', 7: 'ECDSA signature', 8: 'ECDSA public key', 9: 'Certificate signature (simplified invoices)',
};

export function encodeTlv(fields: Record<number, string | Uint8Array>): string {
  const parts: number[] = [];
  for (const [tag, v] of Object.entries(fields)) {
    const bytes = typeof v === 'string' ? utf8(v) : v;
    if (bytes.length > 255) throw new Error(`TLV tag ${tag} longer than 255 bytes`);
    parts.push(Number(tag), bytes.length, ...bytes);
  }
  return toBase64(Uint8Array.from(parts));
}

export interface TlvField { tag: number; name: string; length: number; text: string }
export interface TlvResult { ok: boolean; fields: TlvField[]; problems: string[] }

export function decodeTlv(b64: string): TlvResult {
  const problems: string[] = [];
  let bytes: Uint8Array;
  try { bytes = fromBase64(b64); } catch { return { ok: false, fields: [], problems: ['Not valid base64'] }; }
  const fields: TlvField[] = [];
  let i = 0;
  while (i < bytes.length) {
    const tag = bytes[i], len = bytes[i + 1];
    if (len === undefined || i + 2 + len > bytes.length) { problems.push(`Tag ${tag} runs past the end of the data`); break; }
    const slice = bytes.slice(i + 2, i + 2 + len);
    const text = tag >= 6 ? Array.from(slice, (x) => x.toString(16).padStart(2, '0')).join('') : new TextDecoder().decode(slice);
    fields.push({ tag, name: QR_TAGS[tag] ?? `Tag ${tag}`, length: len, text });
    i += 2 + len;
  }
  for (let t = 1; t <= 5; t++) if (!fields.some((f) => f.tag === t)) problems.push(`Missing tag ${t} (${QR_TAGS[t]})`);
  if (b64.length > 1000) problems.push('QR text is longer than 1000 characters');
  return { ok: problems.length === 0, fields, problems };
}
