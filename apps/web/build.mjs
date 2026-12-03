// Static site generator: Arabic (default) and English pages, one page per documented rule.
import { build } from 'esbuild';
import { guides } from './src/guides.mjs';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, rmSync } from 'node:fs';

const here = new URL('.', import.meta.url).pathname;
const repo = here + '../../';
const out = here + 'dist/';
const BASE = process.env.BASE ?? '/fatoora-doctor/';
const ORIGIN = process.env.ORIGIN ?? 'https://mostafa-refaat-design.github.io';
const REPO = 'https://github.com/mostafa-refaat-design/fatoora-doctor';
const data = JSON.parse(readFileSync(repo + 'packages/rules-data/rules.json', 'utf8'));
const rules = data.rules;
rmSync(out, { recursive: true, force: true });
mkdirSync(out + 'assets', { recursive: true });
await build({ entryPoints: [here + 'src/validator.ts'], outfile: out + 'assets/validator.js', bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'none' });
copyFileSync(here + 'src/style.css', out + 'assets/style.css');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const w = (p, html) => { mkdirSync(out + p.replace(/[^/]*$/, ''), { recursive: true }); writeFileSync(out + p, html); };
const urls = [];

const L = {
  ar: {
    dir: 'rtl', name: 'فاتورة دكتور', other: 'English', tagline: 'افهم سبب رفض فاتورتك الإلكترونية',
    home: 'الرئيسية', check: 'افحص فاتورة', errors: 'كل الأكواد', guide: 'شرح', guides: 'الشروح', github: 'GitHub',
    privacy: 'الفحص يتم بالكامل داخل المتصفح. الملف لا يُرفع ولا يخرج من جهازك.',
    disclaimer: 'غير تابع لهيئة الزكاة والضريبة والجمارك، وليس حلاً معتمداً. الفحص بأفضل جهد وفق قواعد الـ SDK المنشورة (الإصدار ' + data.specVersion + ') ولا يضمن قبول الهيئة للفاتورة.',
    run: 'افحص', clear: 'مسح', file: 'أو اختر ملف XML', samples: 'جرّب عينة', official: 'النص الرسمي من الهيئة (بالإنجليزية)', meaning: 'ما معنى الخطأ', fix: 'كيف تصلحه', before: 'قبل', after: 'بعد', note: 'ملاحظة: ما ينفذه الـ SDK فعلياً', cond: 'الشرط الذي ينفذه الـ SDK (تفشل القاعدة عندما يكون صحيحاً)', sample: 'نزّل عينة تعيد هذا الخطأ', try: 'جرّب العينة هنا', err: 'خطأ يرفض الفاتورة', warn: 'تحذير تُقبل معه الفاتورة', try2: 'الفحص جاهز بالعينة المكسورة، عدّل الـ XML وأعد الفحص:',
    ttl: (r) => `${r.id}: ${r.ar.title}، الحل خطوة بخطوة`,
  },
  en: {
    dir: 'ltr', name: 'Fatoora Doctor', other: 'العربية', tagline: 'Find out why your ZATCA e-invoice was rejected',
    home: 'Home', check: 'Validate', errors: 'All codes', guide: 'Guides', guides: 'Guides', github: 'Source on GitHub',
    privacy: 'Runs entirely in your browser. Your file is never uploaded.',
    disclaimer: 'Not affiliated with ZATCA and not a certified solution. Best-effort check against the published SDK rules (version ' + data.specVersion + '). It does not guarantee ZATCA will accept an invoice.',
    run: 'Validate', clear: 'Clear', file: 'or choose an XML file', samples: 'Try a sample', official: 'Official text from ZATCA', meaning: 'What it means', fix: 'How to fix it', before: 'Before', after: 'After', note: 'What the SDK actually executes', cond: 'Condition the SDK executes (the rule fails when this is true)', sample: 'Download a sample that reproduces it', try: 'Try the sample here', err: 'Error, the invoice is rejected', warn: 'Warning, the invoice is still accepted', try2: 'The validator is loaded with the broken sample. Edit the XML and run it again:',
    ttl: (r) => `${r.id}: ${r.en.title}. How to fix it`,
  },
};
const P = { ar: (p = '') => BASE + p, en: (p = '') => BASE + 'en/' + p };
const loc = { ar: { home: '', check: 'check/', list: 'akhta/', guideIndex: 'dalil/', guide: (s) => `dalil/${s}/`, rule: (id) => `akhta/${id}/` }, en: { home: 'en/', check: 'en/check/', list: 'en/errors/', guideIndex: 'en/guides/', guide: (s) => `en/guides/${s}/`, rule: (id) => `en/errors/${id}/` } };

function layout(lang, { title, desc, path, altPath, body, jsonld = [] }) {
  const t = L[lang], o = lang === 'ar' ? 'en' : 'ar';
  const canon = ORIGIN + BASE + path;
  urls.push({ path, altPath });
  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<link rel="alternate" hreflang="${lang}" href="${canon}"><link rel="alternate" hreflang="${o}" href="${ORIGIN + BASE + altPath}"><link rel="alternate" hreflang="x-default" href="${ORIGIN + BASE + (lang === 'ar' ? path : altPath)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">
<link rel="stylesheet" href="${BASE}assets/style.css">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head><body>
<header><a class="brand" href="${BASE}${loc[lang].home}">🩺 ${t.name}</a>
<nav><a href="${BASE}${loc[lang].check}">${t.check}</a><a href="${BASE}${loc[lang].list}">${t.errors}</a><a href="${BASE}${loc[lang].guideIndex}">${t.guide}</a><a href="${REPO}">${t.github}</a><a href="${BASE}${altPath}" hreflang="${o}">${t.other}</a></nav></header>
<main>${body}</main>
<footer><p>${t.disclaimer}</p><p>MIT · <a href="${REPO}">GitHub</a></p></footer>
</body></html>`;
}

const island = (lang, preload) => `<div id="validator" data-lang="${lang}" data-base="${BASE}">
<p class="privacy">🔒 ${L[lang].privacy}</p>
<textarea spellcheck="false" placeholder="&lt;Invoice xmlns=&quot;urn:oasis:names:specification:ubl:schema:xsd:Invoice-2&quot; ...&gt;"></textarea>
<div class="row"><button class="run">${L[lang].run}</button><button class="ghost clear">${L[lang].clear}</button><label class="btn ghost">${L[lang].file}<input type="file" accept=".xml,text/xml" hidden></label>
<span class="muted">${L[lang].samples}:</span><button class="ghost" data-sample="simplified-invoice">simplified</button><button class="ghost" data-sample="standard-invoice">standard</button></div>
<div class="results" aria-live="polite"></div></div>
${preload ? `<script type="text/plain" id="preload-sample">\n${preload.replace(/<\/script/gi, "<\\/script")}</script>` : ''}
<script src="${BASE}assets/validator.js" defer></script>`;

const table = (lang) => `<table><tbody>${rules.map((r) => `<tr><td><a href="${BASE}${loc[lang].rule(r.id)}"><code>${r.id}</code></a></td><td>${esc(r[lang].title)}</td><td class="muted">${r.severity === 'error' ? L[lang].err : L[lang].warn}</td></tr>`).join('')}</tbody></table>`;

for (const lang of ['ar', 'en']) {
  const t = L[lang], isAr = lang === 'ar';
  // home
  w(lang === 'ar' ? 'index.html' : 'en/index.html', layout(lang, {
    title: `${t.name}: ${t.tagline}`, desc: isAr ? 'الصق XML الفاتورة واعرف أي قاعدة من قواعد هيئة الزكاة كسرتها وكيف تصلحها. مجاني، بالعربي والإنجليزي، بدون رفع ملفات.' : 'Paste an invoice XML and get the exact ZATCA rule that failed, why, and the fix. Free, Arabic and English, no upload.',
    path: loc[lang].home, altPath: loc[lang === 'ar' ? 'en' : 'ar'].home,
    body: `<h1>${t.tagline}</h1><p class="lead">${isAr ? 'الصق الـ XML هنا واعرف بالظبط أي قاعدة كسرتها وإزاي تصلحها، بالعربي والإنجليزي، من غير تسجيل.' : 'Paste the XML. Get the rule, what it means and the fix, in Arabic and English. No signup.'}</p>${island(lang)}
<h2>${isAr ? 'الأكواد الموثقة' : 'Documented rules'}</h2>${table(lang)}
<h2>${isAr ? 'شروح' : 'Guides'}</h2>${isAr ? '<ul><li><a href="' + BASE + 'dalil/marhalatan/">المرحلتان: الإصدار والربط، والخلاص والإبلاغ</a></li><li><a href="' + BASE + 'dalil/asbab-alrafd/">أشهر أسباب الرفض وإزاي تصلحها</a></li><li><a href="' + BASE + 'dalil/hash-wa-qr/">الهاش والـ QR والـ ICV</a></li></ul>' : '<ul><li><a href="' + BASE + 'en/guides/marhalatan/">The two phases: clearance and reporting</a></li><li><a href="' + BASE + 'en/guides/asbab-alrafd/">The most common rejection causes</a></li><li><a href="' + BASE + 'en/guides/hash-wa-qr/">The hash, the QR and the ICV</a></li></ul>'}
<h2>${isAr ? 'سطر الأوامر' : 'Command line'}</h2><pre><code>npx fatoora-check invoice.xml
npx fatoora-check invoice.xml --json
npx fatoora-check qr invoice.xml
npx fatoora-check chain ./invoices</code></pre>
<p class="muted">${isAr ? 'القواعد مستخرجة من الشروط التي ينفذها SDK الإصدار ' + data.specVersion + ' فعلياً، وليس من النص المنشور فقط.' : 'Rules are re-extracted from the conditions SDK ' + data.specVersion + ' actually executes, not only from the published text.'}</p>`,
    jsonld: [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: t.name, applicationCategory: 'DeveloperApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, inLanguage: lang }],
  }));
  // check
  w(lang === 'ar' ? 'check/index.html' : 'en/check/index.html', layout(lang, {
    title: isAr ? 'فاحص فواتير ZATCA مجاني | ' + t.name : 'Free ZATCA invoice validator | ' + t.name, desc: t.privacy,
    path: loc[lang].check, altPath: loc[lang === 'ar' ? 'en' : 'ar'].check, body: `<h1>${t.check}</h1>${island(lang)}`,
  }));
  // list
  w(lang === 'ar' ? 'akhta/index.html' : 'en/errors/index.html', layout(lang, {
    title: (isAr ? 'أكواد أخطاء ZATCA وحلولها | ' : 'ZATCA error codes and fixes | ') + t.name, desc: isAr ? 'شرح أكواد رفض الفواتير الإلكترونية BR-KSA وحلولها.' : 'Plain-language explanations and fixes for ZATCA BR-KSA rejection codes.',
    path: loc[lang].list, altPath: loc[lang === 'ar' ? 'en' : 'ar'].list, body: `<h1>${t.errors}</h1>${table(lang)}`,
  }));
  // guides
  const gBody = (g) => g[lang].body.replaceAll('__BASE__', BASE).replace(/__RULE_([A-Z0-9-]+)__/g, (_m, id) => loc[lang].rule(id));
  const gList = (inner) => `<ul class="cards">${guides.map((g) => `<li><a href="${BASE}${loc[lang].guide(g.slug)}">${esc(g[lang].title)}</a><p class="muted">${esc(g[lang].desc)}</p></li>`).join('')}</ul>`;
  w(lang === 'ar' ? 'dalil/index.html' : 'en/guides/index.html', layout(lang, {
    title: (isAr ? 'شروح الفاتورة الإلكترونية | ' : 'E-invoicing guides | ') + t.name,
    desc: isAr ? 'شروح عملية للفاتورة الإلكترونية السعودية: المراحل والخلاص والإبلاغ، أسباب الرفض، والهاش والـ QR.' : 'Practical guides to Saudi e-invoicing: phases, clearance and reporting, rejection causes, the hash and the QR.',
    path: loc[lang].guideIndex, altPath: loc[lang === 'ar' ? 'en' : 'ar'].guideIndex,
    body: `<h1>${t.guides}</h1><p class="lead">${isAr ? 'ثلاثة شروح تشرح ما يحيط بالقواعد: المراحل، أسباب الرفض، والهاش والـ QR.' : 'Three guides to the ground around the rules: the phases, the rejection causes, the hash and the QR.'}</p>${gList()}`,
  }));
  for (const g of guides) {
    w(loc[lang].guide(g.slug) + 'index.html', layout(lang, {
      title: `${g[lang].title} | ${t.name}`, desc: g[lang].desc,
      path: loc[lang].guide(g.slug), altPath: loc[lang === 'ar' ? 'en' : 'ar'].guide(g.slug),
      body: `<p class="muted"><a href="${BASE}${loc[lang].guideIndex}">← ${t.guides}</a></p><h1>${esc(g[lang].title)}</h1>${gBody(g)}`,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: g[lang].title, description: g[lang].desc, inLanguage: lang, isPartOf: { '@type': 'WebSite', name: t.name } }],
    }));
  }
  // rule pages
  for (const r of rules) {
    const sample = readFileSync(repo + r.sample, 'utf8');
    const x = r[lang];
    const steps = [x.meaning, x.fix];
    w(loc[lang].rule(r.id) + 'index.html', layout(lang, {
      title: t.ttl(r), desc: `${x.title}. ${x.fix}`.slice(0, 300), path: loc[lang].rule(r.id), altPath: loc[lang === 'ar' ? 'en' : 'ar'].rule(r.id),
      body: `<p class="muted"><a href="${BASE}${loc[lang].list}">← ${t.errors}</a></p>
<h1><code dir="ltr">${r.id}</code> ${esc(x.title)}</h1>
<p><span class="badge ${r.severity}">${r.severity === 'error' ? t.err : t.warn}</span></p>
<h2>${t.meaning}</h2><p>${esc(x.meaning)}</p>
<h2>${t.fix}</h2><p>${esc(x.fix)}</p>
<div class="cols"><div><h3>${t.before}</h3><pre><code>${esc(r.before)}</code></pre></div><div><h3>${t.after}</h3><pre><code>${esc(r.after)}</code></pre></div></div>
${x.executed ? `<h2>${t.note}</h2><div class="card">${esc(x.executed)}</div>` : ''}
<h2>${t.official}</h2><blockquote dir="ltr" style="margin:0"><p>${esc(r.officialText)}</p></blockquote>
<h2>${t.cond}</h2><pre><code>${esc(r.failsWhen)}</code></pre>
<h2>${t.try}</h2><p class="muted">${t.try2}</p>${island(lang, sample)}
<p><a class="btn ghost" href="${BASE}samples/${r.id.toLowerCase()}.xml" download>${t.sample}</a></p>`,
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'HowTo', name: t.ttl(r), inLanguage: lang, step: steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })) },
        { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: [{ '@type': 'Question', name: isAr ? `ما معنى ${r.id}؟` : `What does ${r.id} mean?`, acceptedAnswer: { '@type': 'Answer', text: x.meaning } }, { '@type': 'Question', name: isAr ? `كيف أصلح ${r.id}؟` : `How do I fix ${r.id}?`, acceptedAnswer: { '@type': 'Answer', text: x.fix } }] },
      ],
    }));
  }
}
// samples
mkdirSync(out + 'samples', { recursive: true });
for (const f of readdirSync(repo + 'data/broken')) copyFileSync(repo + 'data/broken/' + f, out + 'samples/' + f);
for (const f of readdirSync(repo + 'data/valid')) copyFileSync(repo + 'data/valid/' + f, out + 'samples/' + f);
copyFileSync(repo + 'packages/rules-data/rules.json', out + 'rules.json');
// sitemap per locale
const sm = (list) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${list.map((u) => `<url><loc>${ORIGIN}${BASE}${u.path}</loc><xhtml:link rel="alternate" hreflang="${u.path.startsWith('en/') ? 'ar' : 'en'}" href="${ORIGIN}${BASE}${u.altPath}"/></url>`).join('\n')}\n</urlset>\n`;
writeFileSync(out + 'sitemap-ar.xml', sm(urls.filter((u) => !u.path.startsWith('en/'))));
writeFileSync(out + 'sitemap-en.xml', sm(urls.filter((u) => u.path.startsWith('en/'))));
writeFileSync(out + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${ORIGIN}${BASE}sitemap-ar.xml</loc></sitemap><sitemap><loc>${ORIGIN}${BASE}sitemap-en.xml</loc></sitemap></sitemapindex>\n`);
writeFileSync(out + 'robots.txt', `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}${BASE}sitemap.xml\n`);
writeFileSync(out + 'llms.txt', `# Fatoora Doctor\n> Free, client-side ZATCA e-invoice validator with Arabic and English explanations. Rules re-extracted from ZATCA SDK ${data.specVersion}.\n\n- Rule set (JSON): ${ORIGIN}${BASE}rules.json\n- Validator: ${ORIGIN}${BASE}en/check/\n- Rule pages: ${ORIGIN}${BASE}en/errors/\n- Source: ${REPO}\n\nNot affiliated with ZATCA. Best-effort validation, not a certification.\n`);
writeFileSync(out + '404.html', `<!doctype html><meta charset="utf-8"><title>404</title><p>Not found. <a href="${BASE}">${BASE}</a></p>`);
writeFileSync(out + '.nojekyll', '');
console.log('site built:', urls.length, 'pages');
