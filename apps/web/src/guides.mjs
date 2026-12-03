// Guides: long-form Arabic and English pages. Facts here are grounded in ZATCA's own
// published material (What is E-invoicing page; Detailed Guidelines v2, May 2023) and in
// the rule conditions this project re-extracted from SDK 3.4.8. No thresholds or dates are
// invented: where a number is set by a ZATCA resolution, the page says so and points to ZATCA.

const K = (id, label) => `<a href="__BASE____RULE_${id}__"><code dir="ltr">${id}</code></a>`;

export const guides = [
  {
    slug: 'marhalatan',
    ar: {
      title: 'المرحلتان: الإصدار والربط، وما معنى «خلاص» و«إبلاغ»',
      desc: 'ما الفرق بين المرحلة الأولى والثانية في الفاتورة الإلكترونية السعودية، ومتى تُخلَّص الفاتورة الضريبية ومتى تُبلَّغ الفاتورة المبسطة، وأثره على رفض فاتورتك.',
      body: `
<p class="lead">قبل أن تصلح خطأ في الفاتورة، اعرف أين رُفضت: في الخلاص أم في الإبلاغ؟ الفرق يحدد ما إذا كانت فاتورتك وصلت المشتري أصلاً.</p>
<h2>مرحلتان، لا مرحلة واحدة</h2>
<p>الفاتورة الإلكترونية في السعودية (فاتورة) طُبقت على مرحلتين، كما توضح هيئة الزكاة والضريبة والجمارك في صفحتها الرسمية:</p>
<ul>
<li><b>المرحلة الأولى، الإصدار:</b> سارية من 4 ديسمبر 2021 على كل المكلفين (باستثناء غير المقيمين) ومن يصدر الفواتير نيابة عنهم. المطلوب فيها إصدار الفاتورة من حل إلكتروني متوافق مع الحقول الإضافية، دون أي ربط بأنظمة الهيئة.</li>
<li><b>المرحلة الثانية، الربط والتكامل:</b> بدأت في 1 يناير 2023 وتُطبَّق على دفعات (موجات). هنا يجب أن يكون الحل التقني مربوطاً بأنظمة الهيئة، وأن تُصدر الفاتورة بالصيغة المطلوبة.</li>
</ul>
<p>الموجات وحدود الإيرادات وتواريخ الانضمام تحددها قرارات الهيئة وتتغير، فاعتمد على صفحة الهيئة لا على مقال قديم.</p>
<h2>الفاتورة الضريبية: خلاص قبل التسليم</h2>
<p>الفاتورة الضريبية (عادة بين منشأة ومنشأة، B2B) لا تُسلَّم للمشتري قبل أن تُخلَّصها الهيئة. ترسلها من حلك التقني إلى منصة فاتورة، تتحقق الهيئة منها، وتضع عليها الختم التشفيري، ثم تعيدها إليك لتشاركها مع المشتري. الخلاص عملية فورية (real-time).</p>
<p>معنى ذلك عملياً: فاتورة ضريبية مرفوضة في الخلاص <b>لم تصل المشتري بعد</b>. أصلح الخطأ وأعد الإرسال، ولا حاجة لإشعار أحد بالإلغاء.</p>
<h2>الفاتورة المبسطة: إصدار ثم إبلاغ خلال 24 ساعة</h2>
<p>الفاتورة المبسطة (عادة بين منشأة ومستهلك، B2C) لا تنطبق عليها عملية الخلاص. تصدرها من حلك التقني مختومة بختم الحل، وتسلمها للمستهلك، ثم تُبلّغها إلى منصة فاتورة <b>خلال 24 ساعة من إصدارها</b>.</p>
<p>معنى ذلك عملياً: فاتورة مبسطة رُفضت في الإبلاغ <b>هي بالفعل في يد المستهلك</b>. أنت لا تلغيها، بل تصلح سبب الرفض وتعيد الإبلاغ.</p>
<h2>وأين الـ QR من هذا؟</h2>
<p>رمز الـ QR يُنشئه حلك التقني ويُطبع على الفاتورة. وفي الفاتورة الضريبية القياسية تحدّثه منصة فاتورة أثناء الخلاص، لأن الختم التشفيري الرسمي يضاف هناك لا عندك.</p>
<h2>ما الذي يعنيه هذا للفاحص؟</h2>
<p>فاحص مثل هذا يتحقق من القواعد التي ينفذها SDK الهيئة على ملف XML: الحقول المطلوبة، صحة التواريخ والأرقام، الإجماليات، الهاش والـ QR. الفحص يفيدك قبل الإرسال، لكنه لا يقوم مقام الخلاص ولا الإبلاغ، ولا يمنح فاتورتك ختماً تشفيرياً.</p>
<p class="muted">المصادر: صفحة «What is E-invoicing» على موقع الهيئة، والدليل الإرشادي التفصيلي للفوترة الإلكترونية (النسخة الثانية، مايو 2023)، قسم Clearance and Reporting.</p>`,
    },
    en: {
      title: 'The two phases: generation and integration, clearance and reporting',
      desc: 'How the Saudi e-invoicing phases differ, when a tax invoice is cleared and when a simplified invoice is reported, and what that means for a rejected invoice.',
      body: `
<p class="lead">Before fixing an error, know where the invoice was rejected: at clearance or at reporting. That decides whether it ever reached the buyer.</p>
<h2>Two phases, not one</h2>
<p>ZATCA describes e-invoicing (Fatoora) in two phases:</p>
<ul>
<li><b>Phase one, generation:</b> enforced from 4 December 2021 for all VAT taxpayers (non-residents excluded) and anyone issuing invoices on their behalf. Invoices must come from a compliant electronic solution with the extra fields. There is no connection to ZATCA.</li>
<li><b>Phase two, integration:</b> from 1 January 2023, in waves. The solution must integrate with ZATCA's systems and invoices must be generated in the required format.</li>
</ul>
<p>Wave thresholds and joining dates are set by ZATCA resolutions and change over time. Check zatca.gov.sa rather than an old article.</p>
<h2>Tax invoice: cleared before you share it</h2>
<p>A tax invoice (usually business to business) cannot be given to the buyer before ZATCA clears it. Your solution sends it to the FATOORA platform, ZATCA validates it, applies the cryptographic stamp, and returns it for you to share. Clearance is real time.</p>
<p>In practice: a tax invoice rejected at clearance <b>has not reached the buyer</b>. Fix it and send it again.</p>
<h2>Simplified invoice: issue, then report within 24 hours</h2>
<p>Simplified invoices (usually business to consumer) are not cleared. Your solution stamps them, you hand them to the customer, and you report them to the FATOORA platform <b>within 24 hours of issuance</b>.</p>
<p>In practice: a simplified invoice rejected at reporting <b>is already with the customer</b>. You fix the cause and report it again.</p>
<h2>Where the QR fits</h2>
<p>The QR is generated by your solution and printed on the invoice. For standard tax invoices the FATOORA platform updates it during clearance, because the official cryptographic stamp is applied there, not in your solution.</p>
<h2>What a validator can and cannot do</h2>
<p>A validator like this one checks the rules ZATCA's SDK executes against the XML: required fields, valid dates and codes, totals, the hash and the QR. That helps before you send. It does not clear, does not report, and does not stamp anything.</p>
<p class="muted">Sources: ZATCA's "What is E-invoicing?" page and the Detailed Guidelines for E-Invoicing, version 2 (May 2023), section 6.4 Clearance and Reporting.</p>`,
    },
  },
  {
    slug: 'asbab-alrafd',
    ar: {
      title: 'أشهر أسباب رفض الفاتورة، وإزاي تصلحها',
      desc: 'أسباب رفض الفواتير الإلكترونية عند هيئة الزكاة مرتبة في مجموعات: بيانات الفاتورة، بيانات الطرفين، الإجماليات، والهاش والـ QR، مع رابط كل قاعدة وحلها.',
      body: `
<p class="lead">معظم حالات الرفض تتكرر في أربع مجموعات. ابدأ من المجموعة التي يخصك كودها، وافتح صفحة الكود لترى الشرط الذي ينفذه الـ SDK فعلياً.</p>
<h2>1. بيانات الفاتورة نفسها</h2>
<ul>
<li>${K('BR-KSA-03')} معرّف الفاتورة (UUID) مفقود أو غير صالح: 36 حرفاً بالصيغة القياسية، والإصدار 4.</li>
<li>${K('BR-KSA-04')} تاريخ الإصدار في المستقبل. التاريخ يُقارن بتاريخ اليوم، فلا ترسل فاتورة بتاريخ الغد.</li>
<li>${K('BR-KSA-05')} رمز نوع الفاتورة غير مقبول: القائمة المحددة فقط.</li>
<li>${K('BR-KSA-06')} رمز المعاملة (KSA-2) بترتيب أو طول خطأ: 7 أو 9 خانات حسب الحالة.</li>
</ul>
<h2>2. بيانات البائع والمشتري</h2>
<ul>
<li>${K('BR-KSA-08')} الرقم الضريبي للبائع: القاعدة تقرأ <code dir="ltr">PartyIdentification/cbc:ID</code> مع الخاصية <code dir="ltr">@schemeID</code>. كثير من الحلول تكتب الرقم في مكان آخر، فتمر الفاتورة عندك وتُرفض عند الهيئة.</li>
<li>${K('BR-KSA-09')} عنوان البائع غير مكتمل.</li>
<li>${K('BR-KSA-10')} عنوان المشتري غير مكتمل في الفاتورة الضريبية القياسية.</li>
<li>${K('BR-KSA-14')} رقم المشتري مفقود أو غير صحيح، وهذه القاعدة لا تُنفَّذ إلا إذا وُجد رقم للمشتري فعلاً.</li>
</ul>
<h2>3. الإجماليات</h2>
<p>الإجماليات أكثر ما يقع فيه الخطأ لأنها تُحسب، لا تُكتب فقط:</p>
<ul>
<li>${K('BR-CO-14')} مجموع الضريبة لا يساوي مجموع ضريبة البنود.</li>
<li>${K('BR-CO-15')} الإجمالي شامل الضريبة لا يساوي الإجمالي قبل الضريبة زائد الضريبة.</li>
<li>${K('BR-CO-16')} المبلغ المستحق لا يطابق الإجمالي شامل الضريبة بعد خصم الدفعة المقدمة وإضافة التقريب.</li>
<li>${K('BR-CO-10')} مجموع البنود قبل الضريبة لا يساوي مجموع مبالغ البنود.</li>
</ul>
<h2>4. الهاش والـ QR</h2>
<ul>
<li>${K('BR-KSA-26')} و${K('BR-KSA-27')} رمز الـ QR: وجوده وترميزه. القاعدة تتحقق من الوجود ونوع الترميز، لا من محتوى كل حقل.</li>
<li>${K('BR-KSA-33')} عدّاد الفاتورة (ICV) يُقرأ من حقل مختلف عن الذي يتوقعه كثير من المطورين. راجع صفحة القاعدة.</li>
</ul>
<h2>ليه الفاحص ساعات يقول حاجة غير النص المنشور؟</h2>
<p>لأن SDK الهيئة يُوزَّع بصيغة XSLT مجمّعة: الشرط الذي <b>يُنفَّذ</b> مكتوب في <code dir="ltr">xsl:if</code>، والنص المنشور مكتوب في الخاصية <code dir="ltr">test</code>. الاثنان يختلفان في تسع قواعد، منها ${K('BR-KSA-08')} و${K('BR-KSA-33')}. هذا الموقع يبني شرحه على الشرط المنفَّذ، ويذكر الفرق في كل صفحة تخصه.</p>
<p>ابدأ بالفحص: الصق الـ XML في <a href="__BASE__check/">الفاحص</a> وستحصل على الكود والسبب والحل، أو افتح <a href="__BASE__akhta/">قائمة الأكواد</a> كلها.</p>`,
    },
    en: {
      title: 'The most common rejection causes, and how to fix them',
      desc: 'ZATCA e-invoice rejections grouped into four families: invoice data, party data, totals, and the hash and QR, with a link to each rule and its fix.',
      body: `
<p class="lead">Most rejections fall into four groups. Find the group your code belongs to, then open the rule page to see the condition the SDK actually executes.</p>
<h2>1. The invoice itself</h2>
<ul>
<li>${K('BR-KSA-03')} Invoice UUID missing or invalid: 36 characters in the standard form, version 4.</li>
<li>${K('BR-KSA-04')} Issue date in the future. The date is compared with today, so never send tomorrow's invoice.</li>
<li>${K('BR-KSA-05')} Invoice type code not accepted: only the defined list.</li>
<li>${K('BR-KSA-06')} Transaction code (KSA-2) with the wrong structure or length: 7 or 9 characters depending on the case.</li>
</ul>
<h2>2. Seller and buyer data</h2>
<ul>
<li>${K('BR-KSA-08')} Seller VAT number: the rule reads <code dir="ltr">PartyIdentification/cbc:ID</code> with its <code dir="ltr">@schemeID</code>. Plenty of solutions write the number elsewhere, so the invoice passes locally and fails at ZATCA.</li>
<li>${K('BR-KSA-09')} Seller address incomplete.</li>
<li>${K('BR-KSA-10')} Buyer address incomplete on a standard tax invoice.</li>
<li>${K('BR-KSA-14')} Buyer ID missing or invalid, and this rule only runs when a buyer ID exists at all.</li>
</ul>
<h2>3. Totals</h2>
<p>Totals are the most common arithmetic failure because they are computed, not just copied:</p>
<ul>
<li>${K('BR-CO-14')} Tax total does not equal the sum of line tax amounts.</li>
<li>${K('BR-CO-15')} Total with VAT does not equal the total without VAT plus VAT.</li>
<li>${K('BR-CO-16')} Amount due does not match the total with VAT after the prepayment and rounding.</li>
<li>${K('BR-CO-10')} Line extension total does not equal the sum of the lines.</li>
</ul>
<h2>4. Hash and QR</h2>
<ul>
<li>${K('BR-KSA-26')} and ${K('BR-KSA-27')} The QR code: presence and encoding. The rule checks that it exists and how it is encoded, not the content of every field.</li>
<li>${K('BR-KSA-33')} The invoice counter (ICV) is read from a different field than most developers expect. See the rule page.</li>
</ul>
<h2>Why the validator sometimes disagrees with the published text</h2>
<p>ZATCA ships the SDK as compiled XSLT: the condition that <b>executes</b> lives in <code dir="ltr">xsl:if</code>, while the published text lives in the <code dir="ltr">test</code> attribute. The two disagree in nine rules, including ${K('BR-KSA-08')} and ${K('BR-KSA-33')}. This site explains the executed condition and notes the difference on the pages where it matters.</p>
<p>Start with the <a href="__BASE__en/check/">validator</a>, or browse <a href="__BASE__en/errors/">all codes</a>.</p>`,
    },
  },
  {
    slug: 'hash-wa-qr',
    ar: {
      title: 'الهاش والـ QR والـ ICV: إيه اللي بيتحسب من إيه',
      desc: 'شرح تجزئة الفاتورة (Invoice Hash) ورمز الـ QR وحقلي ICV وPIH: كيف تُحسب، وأين تخطئ الحلول، وما الذي لا يفعله هذا الفاحص.',
      body: `
<p class="lead">ثلاثة أشياء تُربك أغلب الفرق: الهاش، ومحتوى الـ QR، وسلسلة العدّاد. كلها قابلة للفحص قبل الإرسال.</p>
<h2>تجزئة الفاتورة (Invoice Hash)</h2>
<p>الهاش هو SHA-256 على الفاتورة بعد تحويلها إلى صيغة قانونية موحّدة (Canonicalization) وبعد استبعاد عناصر التوقيع نفسها. الناتج Base64 ويُكتب في الفاتورة ويُشار إليه داخل توقيع XAdES.</p>
<p>طريقة التحقق العملية: احسب الهاش من الملف وقارنه بالقيمة المكتوبة في <code dir="ltr">DigestValue</code> داخل التوقيع. في عينات الهيئة الرسمية يتطابق الاثنان؛ وهذا ما نستخدمه لاختبار هذا الفاحص على 19 عينة رسمية.</p>
<h2>رمز الـ QR</h2>
<p>محتوى الـ QR نص Base64 مكوّن من حقول بنمط TLV (نوع ثم طول ثم قيمة)، والحقول المتوقعة:</p>
<ul>
<li>1 اسم البائع، 2 الرقم الضريبي للبائع، 3 الطابع الزمني، 4 الإجمالي شامل الضريبة، 5 إجمالي الضريبة، 6 الهاش.</li>
<li>7 التوقيع، 8 المفتاح العام، 9 توقيع الشهادة (في الفاتورة المبسطة).</li>
</ul>
<p>الخطأ الشائع: كتابة الحقول بترتيب مختلف، أو طول بايت خطأ لحقل عربي (الطول بالبايت لا بالحرف)، أو ترك حقل إلزامي فارغاً. أداة <code dir="ltr">fatoora-check qr</code> تفك الـ QR إلى حقوله لترى أي حقل ناقص.</p>
<h2>ICV و PIH: السلسلة</h2>
<p>عدّاد الفاتورة (ICV) رقم يزيد واحداً مع كل فاتورة، والـ PIH هو هاش الفاتورة السابقة. بهما تصبح الفواتير سلسلة لا يمكن حذف فاتورة من وسطها دون أثر. الأخطاء الشائعة: تكرار نفس الـ ICV، أو البدء من الصفر بعد كل إعادة تشغيل للنظام، أو كتابة هاش فارغ للفاتورة الأولى بدل قيمة محددة صحيحة.</p>
<p>الأمر <code dir="ltr">fatoora-check chain ./invoices</code> يقرأ مجلداً كاملاً ويرتب الفواتير بالـ ICV ويتحقق أن كل PIH يساوي هاش الفاتورة السابقة، ويشير إلى أول فاتورة مكسورة في السلسلة.</p>
<h2>اللي الفاحص مش بيعمله</h2>
<p>هذه النسخة لا توقّع ولا تطلب شهادة (CSID) ولا ترسل إلى الهيئة. هي تتحقق فقط: تقرأ، تحسب، وتقول لك أين الخطأ. التوقيع والربط خطوة تالية في الطريق.</p>`,
    },
    en: {
      title: 'The hash, the QR and the ICV: what is computed from what',
      desc: 'Invoice hash, QR content and the ICV/PIH chain explained: how they are computed, where solutions get them wrong, and what this validator does not do.',
      body: `
<p class="lead">Three things trip up most teams: the hash, the QR content, and the counter chain. All three can be checked before you send.</p>
<h2>The invoice hash</h2>
<p>The hash is SHA-256 over the canonicalised invoice with the signature elements themselves removed. The result is Base64, written into the invoice, and referenced inside the XAdES signature.</p>
<p>The practical check: compute the hash from the file and compare it with the value written in the signature's <code dir="ltr">DigestValue</code>. On ZATCA's official samples the two match, which is how this validator is tested against all 19 official sample invoices.</p>
<h2>The QR code</h2>
<p>The QR content is Base64 over TLV fields (tag, length, value). The expected tags:</p>
<ul>
<li>1 seller name, 2 seller VAT number, 3 timestamp, 4 total with VAT, 5 VAT total, 6 hash.</li>
<li>7 signature, 8 public key, 9 certificate signature (on simplified invoices).</li>
</ul>
<p>Common mistakes: different field order, a byte length that is wrong for Arabic text (length is bytes, not characters), or an empty mandatory field. <code dir="ltr">fatoora-check qr</code> decodes the QR into its fields so you can see which one is missing.</p>
<h2>ICV and PIH: the chain</h2>
<p>The invoice counter value (ICV) increases by one with every invoice, and the PIH is the previous invoice's hash. Together they make the invoices a chain, so one cannot be removed from the middle unnoticed. The usual errors: a repeated ICV, restarting from zero after a redeploy, or an empty hash for the first invoice instead of a valid defined value.</p>
<p><code dir="ltr">fatoora-check chain ./invoices</code> reads a folder, orders the invoices by ICV, checks that every PIH equals the previous invoice's hash, and points at the first broken link.</p>
<h2>What this validator does not do</h2>
<p>This version does not sign, does not request a CSID, and does not send anything to ZATCA. It reads, computes and tells you where the mistake is. Signing and integration come later.</p>`,
    },
  },
];
