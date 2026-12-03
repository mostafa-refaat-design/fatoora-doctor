---
name: fatoora-check
description: Validate and fix a ZATCA (Saudi) phase-2 e-invoice XML. Use when an invoice was rejected, when a BR-KSA or BR-CO code appears, or before submitting UBL invoices. Runs locally, nothing is uploaded.
---

# Fatoora check

Use this when the user has a ZATCA invoice XML (standard, simplified, credit or debit note) or a rejection code such as `BR-KSA-40`.

## Steps
1. Run `scripts/validate.sh path/to/invoice.xml`. It prints each failed rule with the field and the fix. Exit code 1 means at least one error.
2. For a code the user pasted, run `scripts/validate.sh explain BR-KSA-40`.
3. Fix the XML with the smallest edit that satisfies the rule. Re-run until the exit code is 0.
4. For simplified invoices run `scripts/validate.sh qr invoice.xml`. For a folder of invoices in issue order run `scripts/validate.sh chain ./folder`.

## Rules for editing
- Never change an amount, a tax rate or a quantity to make a rule pass. Report the mismatch to the user and let them decide.
- Do not invent a VAT number, UUID source or QR value for a real invoice. Ask for the real values.
- A passing result is best-effort against SDK 3.4.8 rules. It is not a ZATCA approval. Say so when you report.
- This tool does not sign, onboard or submit. Do not claim it did.

## Notes
The rules run are the conditions the SDK executes, which sometimes differ from the published text (for example BR-KSA-33 reads the counter from cbc:UUID). Each `explain` output states the difference.
