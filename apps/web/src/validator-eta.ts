// Client-side Egypt ETA validator island. Everything runs in the page. No network calls.
import { validateEta, type Finding } from '../../../packages/eta/src/index.ts';

const root = document.getElementById('validator-eta') as HTMLElement | null;
if (root) {
  const lang = (root.dataset.lang as 'ar' | 'en') || 'en';
  const base = root.dataset.base || '/';
  const T = {
    en: { ok: 'No errors found', fail: 'Rejected', warn: 'warning', warns: 'warnings', err: 'error', errs: 'errors', field: 'Field', value: 'Value', fix: 'Fix', more: 'Full explanation', empty: 'Paste an ETA invoice JSON or choose a file.', checked: 'Checked against the ETA Invoice v1.0 document rules', sample: 'broken sample' },
    ar: { ok: 'لا توجد أخطاء', fail: 'مرفوضة', warn: 'تحذير', warns: 'تحذيرات', err: 'خطأ', errs: 'أخطاء', field: 'الحقل', value: 'القيمة', fix: 'الحل', more: 'الشرح الكامل', empty: 'الصق JSON الفاتورة أو اختر ملفاً.', checked: 'الفحص وفق قواعد مستند الفاتورة الإصدار 1.0 من الهيئة المصرية', sample: 'عينة بها خطأ' },
  }[lang];
  const ta = root.querySelector('textarea') as HTMLTextAreaElement;
  const out = root.querySelector('.results') as HTMLElement;
  const file = root.querySelector('input[type=file]') as HTMLInputElement;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const page = (f: Finding) => (lang === 'ar' ? `${base}masr/akhta/${f.code}/` : `${base}en/egypt/errors/${f.code}/`);

  const render = () => {
    const raw = ta.value.trim();
    if (!raw) { out.innerHTML = `<p class="muted">${T.empty}</p>`; return; }
    let doc: unknown;
    try { doc = JSON.parse(raw); } catch {
      out.innerHTML = `<div class="banner bad">${lang === 'ar' ? 'الملف ليس JSON صالحاً' : 'This is not valid JSON'}</div>`;
      return;
    }
    const r = validateEta(doc);
    const head = r.ok && !r.warnings
      ? `<div class="banner ok">✓ ${T.ok}</div>`
      : `<div class="banner ${r.ok ? 'warn' : 'bad'}">${r.ok ? '' : T.fail + ' · '}${plural(r.errors, T.err, T.errs)} · ${plural(r.warnings, T.warn, T.warns)}</div>`;
    const items = r.findings.map((f) => {
      const t = f[lang];
      return `<article class="finding ${f.severity}">
        <h3><span class="badge ${f.severity}">${f.severity === 'error' ? T.err : T.warn}</span> <code dir="ltr">${esc(f.code)}</code> ${esc(t.title)}</h3>
        ${f.path ? `<p class="meta"><b>${T.field}:</b> <code dir="ltr">${esc(f.path)}</code>${f.value !== undefined ? ` · <b>${T.value}:</b> <code dir="ltr">${esc(f.value)}</code>` : ''}</p>` : ''}
        <p>${esc(t.meaning)}</p>
        <p><b>${T.fix}:</b> ${esc(t.fix)}</p>
        <p><a href="${page(f)}">${T.more} →</a></p>
      </article>`;
    }).join('');
    out.innerHTML = head + items + `<p class="muted small">${T.checked}</p>`;
  };
  const sample = document.getElementById('preload-eta-sample');
  if (sample && sample.textContent) ta.value = sample.textContent.replace(/^\n/, '');
  root.querySelector('button.run')?.addEventListener('click', render);
  root.querySelector('button.clear')?.addEventListener('click', () => { ta.value = ''; render(); });
  file.addEventListener('change', async () => { const f = file.files?.[0]; if (f) { ta.value = await f.text(); render(); } });
  ta.addEventListener('dragover', (e) => e.preventDefault());
  ta.addEventListener('drop', async (e) => { e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f) { ta.value = await f.text(); render(); } });
  root.querySelectorAll<HTMLButtonElement>('button[data-eta-sample]').forEach((b) => b.addEventListener('click', async () => {
    const res = await fetch(`${base}samples/eta/${b.dataset.etaSample}.json`); ta.value = await res.text(); render();
  }));
  render();
}
