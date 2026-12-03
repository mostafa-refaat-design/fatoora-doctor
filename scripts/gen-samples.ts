// Generates data/valid (passing invoices), data/broken (one file per documented rule) and data/chain.
// All data is invented test data: the VAT numbers are the public ZATCA sandbox style numbers.
import { writeFileSync, mkdirSync } from 'node:fs';
import { encodeTlv, parseXml, invoiceHash } from '../packages/core/src/index.ts';

const root = new URL('..', import.meta.url).pathname;
const SEED = 'NWZlY2ViNjZmZmM4NmYzOGQ5NTI3ODZjNmQ2OTZjNzljMmRiYzIzOWRkNGU5MWI0NjcyOWQ3M2EyN2ZiNTdlOQ==';

export type Kind = 'standard' | 'simplified';
export type Doc = '388' | '381' | '383';
export function make(kind: Kind, doc: Doc, o: { n?: number; pih?: string; uuid?: string; id?: string } = {}): string {
  const n = o.n ?? 23;
  const std = kind === 'standard';
  const name = std ? '0100000' : '0200000';
  const id = o.id ?? `${std ? 'STD' : 'SIM'}-${doc}-${String(n).padStart(5, '0')}`;
  const uuid = o.uuid ?? `8e6000cf-1a98-4174-b3e7-b5d5954bc1${String(n % 100).padStart(2, '0')}`;
  const qr = encodeTlv({ 1: 'Maximum Speed Tech Supply LTD', 2: '399999999900003', 3: '2026-12-01T10:15:00Z', 4: '230.00', 5: '30.00' });
  const note = doc === '388' ? '' : '\n        <cbc:InstructionNote>Returned goods</cbc:InstructionNote>';
  const billing = doc === '388' ? '' : `
    <cac:BillingReference>
        <cac:InvoiceDocumentReference>
            <cbc:ID>Invoice Number: ${std ? 'STD' : 'SIM'}-388-00001; Invoice Issue Date: 2026-11-20</cbc:ID>
        </cac:InvoiceDocumentReference>
    </cac:BillingReference>`;
  const qrBlock = std ? '' : `
    <cac:AdditionalDocumentReference>
        <cbc:ID>QR</cbc:ID>
        <cac:Attachment>
            <cbc:EmbeddedDocumentBinaryObject mimeCode="text/plain">${qr}</cbc:EmbeddedDocumentBinaryObject>
        </cac:Attachment>
    </cac:AdditionalDocumentReference>`;
  const buyer = std ? `
        <cac:Party>
            <cac:PartyIdentification>
                <cbc:ID schemeID="CRN">1010010001</cbc:ID>
            </cac:PartyIdentification>
            <cac:PostalAddress>
                <cbc:StreetName>Olaya Street</cbc:StreetName>
                <cbc:BuildingNumber>5678</cbc:BuildingNumber>
                <cbc:CitySubdivisionName>Al-Olaya</cbc:CitySubdivisionName>
                <cbc:CityName>Riyadh</cbc:CityName>
                <cbc:PostalZone>12214</cbc:PostalZone>
                <cac:Country><cbc:IdentificationCode>SA</cbc:IdentificationCode></cac:Country>
            </cac:PostalAddress>
            <cac:PartyTaxScheme>
                <cbc:CompanyID>399999999800003</cbc:CompanyID>
                <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
            </cac:PartyTaxScheme>
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>Buyer Trading Co.</cbc:RegistrationName>
            </cac:PartyLegalEntity>
        </cac:Party>` : `
        <cac:Party>
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>Walk-in customer</cbc:RegistrationName>
            </cac:PartyLegalEntity>
        </cac:Party>`;
  const delivery = std ? `
    <cac:Delivery>
        <cbc:ActualDeliveryDate>2026-12-01</cbc:ActualDeliveryDate>
    </cac:Delivery>` : '';
  const lineTax = std
    ? `
        <cac:TaxTotal>
            <cbc:TaxAmount currencyID="SAR">30.00</cbc:TaxAmount>
            <cbc:RoundingAmount currencyID="SAR">230.00</cbc:RoundingAmount>
        </cac:TaxTotal>` : `
        <cac:TaxTotal>
            <cbc:TaxAmount currencyID="SAR">30.00</cbc:TaxAmount>
            <cbc:RoundingAmount currencyID="SAR">230.00</cbc:RoundingAmount>
        </cac:TaxTotal>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2">
    <cbc:ProfileID>reporting:1.0</cbc:ProfileID>
    <cbc:ID>${id}</cbc:ID>
    <cbc:UUID>${uuid}</cbc:UUID>
    <cbc:IssueDate>2026-12-01</cbc:IssueDate>
    <cbc:IssueTime>10:15:00</cbc:IssueTime>
    <cbc:InvoiceTypeCode name="${name}">${doc}</cbc:InvoiceTypeCode>
    <cbc:DocumentCurrencyCode>SAR</cbc:DocumentCurrencyCode>
    <cbc:TaxCurrencyCode>SAR</cbc:TaxCurrencyCode>${billing}
    <cac:AdditionalDocumentReference>
        <cbc:ID>ICV</cbc:ID>
        <cbc:UUID>${n}</cbc:UUID>
    </cac:AdditionalDocumentReference>
    <cac:AdditionalDocumentReference>
        <cbc:ID>PIH</cbc:ID>
        <cac:Attachment>
            <cbc:EmbeddedDocumentBinaryObject mimeCode="text/plain">${o.pih ?? SEED}</cbc:EmbeddedDocumentBinaryObject>
        </cac:Attachment>
    </cac:AdditionalDocumentReference>${qrBlock}
    <cac:AccountingSupplierParty>
        <cac:Party>
            <cac:PartyIdentification>
                <cbc:ID schemeID="CRN">1010010000</cbc:ID>
            </cac:PartyIdentification>
            <cac:PostalAddress>
                <cbc:StreetName>Prince Sultan</cbc:StreetName>
                <cbc:BuildingNumber>1234</cbc:BuildingNumber>
                <cbc:CitySubdivisionName>Al-Murabba</cbc:CitySubdivisionName>
                <cbc:CityName>Riyadh</cbc:CityName>
                <cbc:PostalZone>12222</cbc:PostalZone>
                <cac:Country><cbc:IdentificationCode>SA</cbc:IdentificationCode></cac:Country>
            </cac:PostalAddress>
            <cac:PartyTaxScheme>
                <cbc:CompanyID>399999999900003</cbc:CompanyID>
                <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
            </cac:PartyTaxScheme>
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>Maximum Speed Tech Supply LTD</cbc:RegistrationName>
            </cac:PartyLegalEntity>
        </cac:Party>
    </cac:AccountingSupplierParty>
    <cac:AccountingCustomerParty>${buyer}
    </cac:AccountingCustomerParty>${delivery}
    <cac:PaymentMeans>
        <cbc:PaymentMeansCode>10</cbc:PaymentMeansCode>${note}
    </cac:PaymentMeans>
    <cac:TaxTotal>
        <cbc:TaxAmount currencyID="SAR">30.00</cbc:TaxAmount>
    </cac:TaxTotal>
    <cac:TaxTotal>
        <cbc:TaxAmount currencyID="SAR">30.00</cbc:TaxAmount>
        <cac:TaxSubtotal>
            <cbc:TaxableAmount currencyID="SAR">200.00</cbc:TaxableAmount>
            <cbc:TaxAmount currencyID="SAR">30.00</cbc:TaxAmount>
            <cac:TaxCategory>
                <cbc:ID>S</cbc:ID>
                <cbc:Percent>15.00</cbc:Percent>
                <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
            </cac:TaxCategory>
        </cac:TaxSubtotal>
    </cac:TaxTotal>
    <cac:LegalMonetaryTotal>
        <cbc:LineExtensionAmount currencyID="SAR">200.00</cbc:LineExtensionAmount>
        <cbc:TaxExclusiveAmount currencyID="SAR">200.00</cbc:TaxExclusiveAmount>
        <cbc:TaxInclusiveAmount currencyID="SAR">230.00</cbc:TaxInclusiveAmount>
        <cbc:AllowanceTotalAmount currencyID="SAR">0.00</cbc:AllowanceTotalAmount>
        <cbc:PrepaidAmount currencyID="SAR">0.00</cbc:PrepaidAmount>
        <cbc:PayableAmount currencyID="SAR">230.00</cbc:PayableAmount>
    </cac:LegalMonetaryTotal>
    <cac:InvoiceLine>
        <cbc:ID>1</cbc:ID>
        <cbc:InvoicedQuantity unitCode="PCE">2.000000</cbc:InvoicedQuantity>
        <cbc:LineExtensionAmount currencyID="SAR">200.00</cbc:LineExtensionAmount>${lineTax}
        <cac:Item>
            <cbc:Name>Keyboard</cbc:Name>
            <cac:ClassifiedTaxCategory>
                <cbc:ID>S</cbc:ID>
                <cbc:Percent>15.00</cbc:Percent>
                <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
            </cac:ClassifiedTaxCategory>
        </cac:Item>
        <cac:Price>
            <cbc:PriceAmount currencyID="SAR">100.00</cbc:PriceAmount>
        </cac:Price>
    </cac:InvoiceLine>
</Invoice>
`;
}

type Mut = { base: [Kind, Doc]; apply: (x: string) => string };
const cut = (re: RegExp) => (x: string) => { if (!re.test(x)) throw new Error('mutation did not match ' + re); return x.replace(re, ''); };
const sub = (a: string | RegExp, b: string) => (x: string) => { const y = x.replace(a, b); if (y === x) throw new Error('mutation did not match ' + a); return y; };
export const mutations: Record<string, Mut> = {
  'BR-KSA-03': { base: ['simplified', '388'], apply: cut(/\n    <cbc:UUID>[^<]*<\/cbc:UUID>/) },
  'BR-KSA-04': { base: ['simplified', '388'], apply: sub('<cbc:IssueDate>2026-12-01', '<cbc:IssueDate>2099-01-01') },
  'BR-KSA-05': { base: ['simplified', '388'], apply: sub('">388</cbc:InvoiceTypeCode>', '">999</cbc:InvoiceTypeCode>') },
  'BR-KSA-06': { base: ['standard', '388'], apply: sub('name="0100000"', 'name="0300000"') },
  'BR-KSA-08': { base: ['simplified', '388'], apply: cut(/\n            <cac:PartyIdentification>\n                <cbc:ID schemeID="CRN">1010010000<\/cbc:ID>\n            <\/cac:PartyIdentification>/) },
  'BR-KSA-09': { base: ['simplified', '388'], apply: cut(/\n                <cbc:CitySubdivisionName>Al-Murabba<\/cbc:CitySubdivisionName>/) },
  'BR-KSA-10': { base: ['standard', '388'], apply: cut(/\n                <cbc:StreetName>Olaya Street<\/cbc:StreetName>/) },
  'BR-KSA-14': { base: ['standard', '388'], apply: sub('<cbc:ID schemeID="CRN">1010010001', '<cbc:ID schemeID="ABC">1010010001') },
  'BR-KSA-15': { base: ['standard', '388'], apply: cut(/\n    <cac:Delivery>\n        <cbc:ActualDeliveryDate>[^<]*<\/cbc:ActualDeliveryDate>\n    <\/cac:Delivery>/) },
  'BR-KSA-17': { base: ['standard', '381'], apply: cut(/\n        <cbc:InstructionNote>[^<]*<\/cbc:InstructionNote>/) },
  'BR-KSA-26': { base: ['simplified', '388'], apply: sub(`mimeCode="text/plain">${SEED}`, `mimeCode="text/xml">${SEED}`) },
  'BR-KSA-27': { base: ['simplified', '388'], apply: cut(/\n    <cac:AdditionalDocumentReference>\n        <cbc:ID>QR<\/cbc:ID>[\s\S]*?<\/cac:AdditionalDocumentReference>/) },
  'BR-KSA-33': { base: ['simplified', '388'], apply: sub('<cbc:ID>ICV</cbc:ID>\n        <cbc:UUID>23</cbc:UUID>', '<cbc:ID>ICV</cbc:ID>\n        <cbc:UUID></cbc:UUID>') },
  'BR-KSA-34': { base: ['simplified', '388'], apply: sub('<cbc:UUID>23</cbc:UUID>', '<cbc:UUID>INV-23</cbc:UUID>') },
  'BR-KSA-37': { base: ['simplified', '388'], apply: sub('<cbc:BuildingNumber>1234', '<cbc:BuildingNumber>12') },
  'BR-KSA-39': { base: ['simplified', '388'], apply: cut(/\n                <cbc:CompanyID>399999999900003<\/cbc:CompanyID>/) },
  'BR-KSA-40': { base: ['simplified', '388'], apply: sub('<cbc:CompanyID>399999999900003', '<cbc:CompanyID>299999999900002') },
  'BR-KSA-42': { base: ['standard', '388'], apply: cut(/\n            <cac:PartyLegalEntity>\n                <cbc:RegistrationName>Buyer Trading Co.<\/cbc:RegistrationName>\n            <\/cac:PartyLegalEntity>/) },
  'BR-KSA-52': { base: ['standard', '388'], apply: cut(/\n        <cac:TaxTotal>\n            <cbc:TaxAmount currencyID="SAR">30.00<\/cbc:TaxAmount>\n            <cbc:RoundingAmount[^\n]*\n        <\/cac:TaxTotal>/) },
  'BR-KSA-70': { base: ['simplified', '388'], apply: sub('<cbc:IssueTime>10:15:00', '<cbc:IssueTime>25:61:00') },
  'BR-CO-10': { base: ['simplified', '388'], apply: sub('<cac:LegalMonetaryTotal>\n        <cbc:LineExtensionAmount currencyID="SAR">200.00', '<cac:LegalMonetaryTotal>\n        <cbc:LineExtensionAmount currencyID="SAR">190.00') },
  'BR-CO-14': { base: ['simplified', '388'], apply: sub('<cbc:TaxAmount currencyID="SAR">30.00</cbc:TaxAmount>\n        <cac:TaxSubtotal>', '<cbc:TaxAmount currencyID="SAR">20.00</cbc:TaxAmount>\n        <cac:TaxSubtotal>') },
  'BR-CO-15': { base: ['simplified', '388'], apply: (x) => sub('<cbc:TaxInclusiveAmount currencyID="SAR">230.00', '<cbc:TaxInclusiveAmount currencyID="SAR">225.00')(sub('<cbc:PayableAmount currencyID="SAR">230.00', '<cbc:PayableAmount currencyID="SAR">225.00')(x)) },
  'BR-CO-16': { base: ['simplified', '388'], apply: sub('<cbc:PayableAmount currencyID="SAR">230.00', '<cbc:PayableAmount currencyID="SAR">200.00') },
};

if (process.argv[1] && process.argv[1].endsWith('gen-samples.ts')) {
  mkdirSync(root + 'data/valid', { recursive: true });
  mkdirSync(root + 'data/broken', { recursive: true });
  mkdirSync(root + 'data/chain', { recursive: true });
  for (const kind of ['simplified', 'standard'] as Kind[])
    for (const doc of ['388', '381', '383'] as Doc[])
      writeFileSync(`${root}data/valid/${kind}-${doc === '388' ? 'invoice' : doc === '381' ? 'credit-note' : 'debit-note'}.xml`, make(kind, doc));
  for (const [id, m] of Object.entries(mutations)) writeFileSync(`${root}data/broken/${id.toLowerCase()}.xml`, m.apply(make(m.base[0], m.base[1])));
  // a correct 3-invoice chain: each PIH is the hash of the previous invoice
  let pih = SEED;
  for (let i = 1; i <= 3; i++) {
    const xml = make('simplified', '388', { n: i, pih, uuid: `1b6000cf-1a98-4174-b3e7-b5d5954bc10${i}`, id: `SIM-CHAIN-0000${i}` });
    writeFileSync(`${root}data/chain/invoice-${i}.xml`, xml);
    pih = invoiceHash(parseXml(xml)).base64;
  }
  console.log('samples written');
}
