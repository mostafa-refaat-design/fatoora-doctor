# فاتورة دكتور · Fatoora Doctor

فاتورتك الإلكترونية اترفضت ومش فاهم ليه؟ الصق الـ XML واعرف بالظبط أنهي قاعدة من قواعد هيئة الزكاة كسرتها وإزاي تصلحها، بالعربي والإنجليزي. من غير تسجيل ومن غير ما الملف يطلع من جهازك.

- 🔎 **الفاحص المجاني:** https://mostafa-refaat-design.github.io/fatoora-doctor/check/
- 📖 **شرح كل كود:** https://mostafa-refaat-design.github.io/fatoora-doctor/akhta/
- ⌨️ **سطر أوامر:** `npx fatoora-check invoice.xml` (بعد النشر على npm، حالياً شغّله من المصدر)
- 🤖 **سكيل للأيجنت** (Claude Code وCursor وغيرهم): `packages/skill`

> الإصدار الحالي للفحص فقط. التوقيع والتسجيل (CSID) والإرسال غير موجودين في هذا الإصدار.
> غير تابع لهيئة الزكاة والضريبة والجمارك، وليس حلاً معتمداً.

---

# Fatoora Doctor

Your ZATCA e-invoice was rejected and the response is a code with no explanation. Paste the XML: get the exact rule, what it means, and the fix, in Arabic and English. Runs in your browser. Nothing is uploaded.

**Free validator:** https://mostafa-refaat-design.github.io/fatoora-doctor/en/check/ · **Error pages:** https://mostafa-refaat-design.github.io/fatoora-doctor/en/errors/

## Status: v0.1, validation only
Signing, CSID onboarding and submission are **not** in this version. What is in it:

| | |
|---|---|
| Rules in the engine | 24: 20 BR-KSA rules that stop invoices in practice and 4 EN 16931 arithmetic rules |
| Rules in SDK 3.4.8 | 245, all extracted with their executed conditions in `packages/rules-data/sdk-3.4.8-executed.json`. More are coming. |
| Web validator | static, client-side, Arabic and English, one page per rule |
| CLI | `check`, `--json`, `qr`, `chain`, `explain`, `rules` |
| Agent skill | `packages/skill/SKILL.md` |

### Why the rules are re-extracted
The text ZATCA publishes and the condition the SDK executes sometimes differ. This project reads what the SDK 3.4.8 executes. Examples found:
- `BR-KSA-33`: the invoice counter goes in `cbc:UUID` of the ICV reference, not `cbc:ID`.
- `BR-KSA-17`: runs once per `cac:PaymentMeans`, so a credit note with no PaymentMeans passes.
- `BR-KSA-09`: `cbc:PlotIdentification` is in the published text but is not checked.
- `BR-KSA-05`: also accepts `386`. `BR-KSA-06`: accepts 9 characters, not only 7.
- `BR-KSA-10`: checks every standard invoice, not only buyers outside Saudi Arabia.
Each rule page shows the executed condition and these notes. See `NOTICE.md` for provenance.

## CLI
```bash
npm install && npm run build:cli
node packages/cli/dist/fatoora.js invoice.xml            # human output, exit 1 on error
node packages/cli/dist/fatoora.js invoice.xml --json     # for CI
node packages/cli/dist/fatoora.js qr invoice.xml         # decode QR and compare with the invoice
node packages/cli/dist/fatoora.js chain ./invoices       # PIH chain and ICV order
node packages/cli/dist/fatoora.js explain BR-KSA-40 --lang ar
```

## Develop
```bash
npm install
npm test                 # valid samples pass, each broken sample fails with exactly its code
npm run build            # cli + site (apps/web/dist)
npm run extract && npm run rules   # needs the SDK XSL files in packages/rules-data/sdk-3.4.8/
```
Layout: `packages/core` (engine, browser-safe), `packages/rules-data`, `packages/cli`, `packages/skill`, `apps/web`, `data/`.

## Not covered yet
Signature (XAdES) checks, cryptographic stamp rules, the other ~220 SDK rules, Egypt ETA. Contributions welcome: see `docs/CONTRIBUTING.md`.

MIT. Not affiliated with ZATCA. Best-effort validation, not a certification.
