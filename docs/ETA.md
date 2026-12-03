# Egypt ETA module: grounding and plan

Status: research only, nothing implemented yet. Everything below is read from the official ETA SDK docs on 3 Dec 2026; the raw page is saved at `docs/eta/invoice-v1.0-source.md`.

## What the documents are

ETA's e-invoicing solution is JSON/XML documents with a defined type and version, not UBL. `GET /api/v1.0/documenttypes` returns the published types and versions; the version must be pinned rather than guessed.

Document types: Invoice (`i`), Credit Note (`c`), Debit Note (`d`), plus Receipt and Return Receipt for the e-receipt solution. This module starts with Invoice v1.0, then the two notes.

## Invoice v1.0, top level (from the official page)

| Element | Type | Rule worth validating |
| --- | --- | --- |
| issuer | Issuer | required |
| receiver | Receiver | required, and receiver must not equal issuer |
| documentType | String | must be `i` for an invoice |
| documentTypeVersion | String | must be `1.0` for this version |
| dateTimeIssued | Date | cannot be in the future; UTC |
| taxpayerActivityCode | String | must be a valid activity code |
| internalId | String | defined by the submitter |
| invoiceLines | Invoice Line[] | at least one line |
| totalSalesAmount | Decimal | sum of line `salesTotal` |
| totalDiscountAmount | Decimal | sum of line discounts |
| netAmount | Decimal | totalSalesAmount - totalDiscountAmount |
| taxTotals | Tax Total[] | per tax type, unique per type |
| extraDiscountAmount | Decimal | document-level discount |
| totalItemsDiscountAmount | Decimal | sum of line item discounts |
| totalAmount | Decimal | netAmount + sum of taxTotals amounts, 5 decimals |
| signatures | Signature[] | at least one Issuer signature |
| serviceDeliveryDate | Date | optional |

Optional blocks: `payment` (bankName, bankAddress, bankAccountNo, bankAccountIBAN, swiftCode, terms), `delivery` (approach, packaging, dateValidity, exportPort, countryOfOrigin, grossWeight, netWeight, terms), `purchaseOrder*`, `salesOrder*`, `proformaInvoiceNumber` (max 50).

## Party structures

Issuer: `type` (B business, P person, F foreigner; P and F reserved), `id` (registration number), `name`, `address`.
Issuer address: `branchId` (mandatory when type is B), `country` (ISO-3166-2, must be `EG` for internal business issuers), `governate`, `regionCity`, `street`, `buildingNumber`, plus optional postalCode, floor, room, landmark, additionalInformation.
Receiver: `type`, `id` (registration number for business, national ID for residents, foreign VAT ID for foreign buyers; optional if a person buyer and the invoice is under the threshold), `name`, `address`; name and address are optional under the same threshold condition.

## Invoice line

`description`, `itemType` (`GS1` or `EGS` only), `itemCode`, `unitType`, `quantity` (> 0), `unitValue` (Value), `salesTotal`, `total`, `netTotal`, `itemsDiscount`, optional `valueDifference`, `totalTaxableFees`, `discount` (rate 0-100, amount <= total), `taxableItems[]` (taxType unique per line, rate 0-999), optional `internalCode`.

Value: `currencySold` (ISO 4217), `amountEGP` (max 5 decimals), `amountSold` (mandatory when currencySold is not EGP, must be absent otherwise), `currencyExchangeRate` (mandatory when currencySold is not EGP).

Tax Total: `taxType` (unique), `amount` (sum of that tax across all lines, 5 decimals).
Signature: `type` (`I` issuer, `S` service provider), `value` (Base64 CAdES-BES).

## What v1 of this module should validate

1. Document shell: required top-level fields, `documentType` and `documentTypeVersion` match the selected type, at least one invoice line, at least one issuer signature.
2. Dates: `dateTimeIssued` parses and is not in the future.
3. Parties: issuer type in B/P/F, `branchId` present when issuer type is B, country codes are two-letter ISO and `EG` for internal business issuers, receiver differs from issuer, receiver id/name/address present unless the person-buyer exception applies.
4. Lines: quantity > 0, itemType in GS1/EGS, discount rate 0-100 and amount <= total, tax types unique within a line, rates 0-999, `amountSold`/`currencyExchangeRate` consistency with `currencySold`.
5. Arithmetic, to 5 decimals: `salesTotal` = quantity * unitValue.amountEGP, `netAmount` = totalSalesAmount - totalDiscountAmount, `totalAmount` = netAmount + sum of taxTotals, each taxTotals amount equals the sum of that taxType across lines.

Signing, OAuth and submission stay out, exactly like ZATCA v1: validation only.

## Next steps

1. Curate the rule list (target: the 15 most common rejections) with Arabic and English text, before/after snippets, and a link to the official sentence each rule comes from.
2. Build `packages/eta` on the same shape as `packages/core`: pure functions, browser-safe, no network.
3. Samples: one valid invoice, one broken sample per rule.
4. Web: `/masr/` and `/en/egypt/` pages in the same layout, plus rule pages, once the engine passes its samples.
5. Never state a threshold, rate or deadline that is not read from an ETA page at build time; the person-buyer threshold in particular is defined by ETA and can change.
