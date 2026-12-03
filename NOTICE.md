# Notices and provenance

**Not affiliated with ZATCA.** Fatoora Doctor is an independent project. It is a best-effort checker against
the published rules, not a certified solution. Passing it does not mean ZATCA will accept an invoice.

## Where the rules come from
- Rule ids, severities, official message texts and executed conditions in `packages/rules-data/sdk-3.4.8-executed.json`
  were extracted by `packages/rules-data/extract.py` from the compiled schematron (`20210819_ZATCA_E-invoice_Validation_Rules.xsl`
  and `CEN-EN16931-UBL.xsl`) of ZATCA E-invoicing SDK 3.4.8. The official texts belong to ZATCA and are reproduced for reference.
- The SDK files are not committed here. Their SHA-256 hashes are in `packages/rules-data/rules.json` (`sources`).
  The copies used for this extraction were read from a public third-party mirror of the SDK folder
  (OmarAbdelwahhab30/Zatca-Full-Package, `zatca-einvoicing-sdk-Java-238-R3.4.8`), because ZATCA's own download is behind a login prompt.
  Compare the hashes with your own copy of the official SDK before relying on them.
- English and Arabic explanations are written for this project. **No data was copied from `matheel-app/zatca-rules`.**
  (Its repository says explanations are CC BY 4.0 and the official texts remain ZATCA's. We did not use its files.)
- Sample invoices in `data/` are invented test data. The seller VAT number `399999999900003` is the format ZATCA uses in its sandbox.

## Verified against
All 19 official sample invoices shipped in the SDK's `Data/Samples` give 0 findings, and the invoice hash this tool computes
equals the digest in each sample's XAdES signature. Run `node scripts/check-sdk-samples.ts <folder>` to repeat it.
The broken samples in `data/broken` are checked against this engine, not against the Java SDK.
