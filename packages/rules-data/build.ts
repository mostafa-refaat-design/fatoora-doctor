// Builds rules.json: the 24 documented rules, joined from the executed SDK 3.4.8 extraction and curated.ts.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { curated } from './curated.ts';

const dir = new URL('.', import.meta.url).pathname;
const executed = JSON.parse(readFileSync(dir + 'sdk-3.4.8-executed.json', 'utf8')) as any[];
const sources = readdirSync(dir + 'sdk-3.4.8').filter((f) => f.endsWith('.xsl')).sort().map((f) => ({
  file: f, sha256: createHash('sha256').update(readFileSync(dir + 'sdk-3.4.8/' + f)).digest('hex'),
}));
const SITE = process.env.SITE_URL ?? 'https://mostafa-refaat-design.github.io/fatoora-doctor/';
const rules = curated.map((c) => {
  const e = executed.find((x) => x.id === c.id);
  if (!e) throw new Error('Not in SDK extraction: ' + c.id);
  return {
    id: c.id,
    severity: e.flag,
    category: e.category,
    officialText: e.text.replace(/^\[[^\]]+\]-?/, '').replace(/\.\.$/, '.'),
    failsWhen: e.failsWhen,
    assertTest: e.assertTest,
    gates: e.gates,
    context: e.context,
    sourceFile: e.file,
    specUrl: 'https://zatca.gov.sa/en/E-Invoicing/SystemsDevelopers/ComplianceEnablementToolbox/Pages/DownloadSDK.aspx',
    sample: `data/broken/${c.id.toLowerCase()}.xml`,
    en: { title: c.en.title, meaning: c.en.meaning, fix: c.en.fix, ...(c.en.executed ? { executed: c.en.executed } : {}) },
    ar: { title: c.ar.title, meaning: c.ar.meaning, fix: c.ar.fix, ...(c.ar.executed ? { executed: c.ar.executed } : {}) },
    before: c.before, after: c.after,
    keywords: { en: c.keywordsEn, ar: c.keywordsAr },
  };
});
const out = {
  specVersion: '3.4.8',
  generatedAt: new Date().toISOString().slice(0, 10),
  siteUrl: SITE,
  totalRulesInSdk: new Set(executed.map((x) => x.id)).size,
  sources,
  rules,
};
writeFileSync(dir + 'rules.json', JSON.stringify(out, null, 2) + '\n');
console.log(`rules.json: ${rules.length} documented rules of ${out.totalRulesInSdk} in the SDK`);
