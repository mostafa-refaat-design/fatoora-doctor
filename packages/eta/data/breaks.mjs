// One minimal break per ETA rule: each mutation must trip exactly its own rule and nothing else.
// Used by the site build (one downloadable sample per rule) and by tests/eta.test.ts.
// `before` and `after` are the short JSON fragments shown on the rule page.

const clone = (d) => JSON.parse(JSON.stringify(d));
const line = (d, i = 0) => d.invoiceLines[i];

export const ETA_BREAKS = {
  'ETA-ROOT': {
    before: '[ { "issuer": … } ]',
    after: '{ "issuer": { … }, "invoiceLines": [ … ] }',
    mutate: () => [{ issuer: {} }],
  },
  'ETA-001': {
    before: '"issuer": { "type": "B", "id": "10201020102" }',
    after: '"issuer": { "type": "B", "id": "10201020102", "name": "شركة النيل للتوريدات" }',
    mutate: (d) => { const x = clone(d); delete x.issuer.name; return x; },
  },
  'ETA-002': {
    before: '"type": "X"',
    after: '"type": "B"',
    mutate: (d) => { const x = clone(d); x.issuer.type = 'X'; return x; },
  },
  'ETA-003': {
    before: '"address": { "country": "EG", … }',
    after: '"address": { "branchId": "1234", "country": "EG", … }',
    mutate: (d) => { const x = clone(d); delete x.issuer.address.branchId; return x; },
  },
  'ETA-004': {
    before: '"country": "SA"',
    after: '"country": "EG"',
    mutate: (d) => { const x = clone(d); x.issuer.address.country = 'SA'; return x; },
  },
  'ETA-005': {
    before: '"receiver": { "id": "10201020102" }',
    after: '"receiver": { "id": "20401020103" }',
    mutate: (d) => { const x = clone(d); x.receiver.id = x.issuer.id; return x; },
  },
  'ETA-006': {
    before: '"documentType": "c"',
    after: '"documentType": "i"',
    mutate: (d) => { const x = clone(d); x.documentType = 'c'; return x; },
  },
  'ETA-007': {
    before: '"documentTypeVersion": "0.9"',
    after: '"documentTypeVersion": "1.0"',
    mutate: (d) => { const x = clone(d); x.documentTypeVersion = '0.9'; return x; },
  },
  'ETA-008': {
    before: '"dateTimeIssued": "2030-01-01T00:00:00Z"',
    after: '"dateTimeIssued": "2026-12-01T09:15:00Z"',
    mutate: (d) => { const x = clone(d); x.dateTimeIssued = '2030-01-01T00:00:00Z'; return x; },
  },
  'ETA-009': {
    before: '{ "internalId": "INV-2026-0001", … }',
    after: '{ "taxpayerActivityCode": "46201", "internalId": "INV-2026-0001", … }',
    mutate: (d) => { const x = clone(d); delete x.taxpayerActivityCode; return x; },
  },
  'ETA-010': {
    before: '{ "taxpayerActivityCode": "46201" }',
    after: '{ "taxpayerActivityCode": "46201", "internalId": "INV-2026-0001" }',
    mutate: (d) => { const x = clone(d); delete x.internalId; return x; },
  },
  'ETA-011': {
    before: '"invoiceLines": []',
    after: '"invoiceLines": [ { "description": "ورق طباعة A4", … } ]',
    mutate: (d) => { const x = clone(d); x.invoiceLines = []; return x; },
  },
  'ETA-012': {
    before: '"quantity": 0',
    after: '"quantity": 2',
    mutate: (d) => { const x = clone(d); line(x).quantity = 0; return x; },
  },
  'ETA-013': {
    before: '"itemType": "XX"',
    after: '"itemType": "GS1"',
    mutate: (d) => { const x = clone(d); line(x).itemType = 'XX'; return x; },
  },
  'ETA-014': {
    before: '"unitValue": { "currencySold": "EGP" }',
    after: '"unitValue": { "currencySold": "EGP", "amountEGP": 100 }',
    mutate: (d) => { const x = clone(d); delete line(x).unitValue.amountEGP; return x; },
  },
  'ETA-015': {
    before: '"discount": { "rate": 150, "amount": 5 }',
    after: '"discount": { "rate": 10, "amount": 5 }',
    mutate: (d) => { const x = clone(d); line(x).discount = { rate: 150, amount: 5 }; return x; },
  },
  'ETA-016': {
    before: '"taxableItems": [ { "taxType": "T1", "rate": 14 }, { "taxType": "T1", "rate": 14 } ]',
    after: '"taxableItems": [ { "taxType": "T1", "rate": 14 } ]',
    mutate: (d) => { const x = clone(d); line(x).taxableItems.push({ taxType: 'T1', amount: 0, rate: 14 }); return x; },
  },
  'ETA-017': {
    before: '"totalSalesAmount": 300',
    after: '"totalSalesAmount": 250',
    mutate: (d) => { const x = clone(d); x.totalSalesAmount = 300; x.netAmount = 300; x.totalAmount = 335; return x; },
  },
  'ETA-018': {
    before: '"netAmount": 240',
    after: '"netAmount": 250',
    mutate: (d) => { const x = clone(d); x.netAmount = 240; x.totalAmount = 275; return x; },
  },
  'ETA-019': {
    before: '"totalAmount": 999',
    after: '"totalAmount": 285',
    mutate: (d) => { const x = clone(d); x.totalAmount = 999; return x; },
  },
  'ETA-020': {
    before: '"taxTotals": [ { "taxType": "T1", "amount": 40 } ]',
    after: '"taxTotals": [ { "taxType": "T1", "amount": 35 } ]',
    mutate: (d) => { const x = clone(d); x.taxTotals[0].amount = 40; x.totalAmount = 290; return x; },
  },
  'ETA-021': {
    before: '"signatures": []',
    after: '"signatures": [ { "type": "I", "value": "…" } ]',
    mutate: (d) => { const x = clone(d); x.signatures = []; return x; },
  },
};
