# fatoora-check

فاحص فواتير ZATCA من سطر الأوامر. يقول لك أي قاعدة كسرتها فاتورتك، وليه، وإزاي تصلحها، بالعربي والإنجليزي. يعمل محلياً، لا يرفع أي ملف.

Free ZATCA (Saudi e-invoicing) validator for the command line. Every failed rule with its meaning and fix, in Arabic and English. Runs locally; nothing is uploaded.

```
npx fatoora-check invoice.xml
npx fatoora-check invoice.xml --json
npx fatoora-check qr invoice.xml
npx fatoora-check chain ./invoices
npx fatoora-check explain BR-KSA-40
npx fatoora-check rules
```

Options: `--lang en|ar|both` (default `en`), `--today YYYY-MM-DD` (for tests), `--json`. Exit code is 1 when any error-severity rule fails, so it drops into CI as-is.

Rules are re-extracted from the conditions ZATCA SDK 3.4.8 actually executes (the `xsl:if` guard), not only from the published text; where the two disagree the CLI says so. 24 rules have full Arabic and English explanations today.

Not affiliated with ZATCA and not a certified solution. Validation only: no signing, no CSID onboarding, no submission.

- Site: https://mostafa-refaat-design.github.io/fatoora-doctor/
- Rule pages: https://mostafa-refaat-design.github.io/fatoora-doctor/akhta/
- Source: https://github.com/mostafa-refaat-design/fatoora-doctor
