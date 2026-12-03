# Contributing

Add a rule in four steps:
1. Find it in `packages/rules-data/sdk-3.4.8-executed.json`. Read `failsWhen` and `gates`, not only the text.
2. Implement it in `packages/core/src/rules-ksa.ts` (or `rules-en16931.ts`). Say in a comment where the executed condition differs from the text.
3. Add English and Arabic text in `packages/rules-data/curated.ts`, then `npm run rules`.
4. Add a mutation in `scripts/gen-samples.ts`, run `npm run samples && npm test`. A broken sample must fail with only its own code.

Arabic text is written by hand. No machine translation. Do not copy text or data from other projects without checking their licence.
