# موقع Naqa Labs

موقع **naqalabs.com**: صفحات الشركة، وصفحة CutFlow، وسياسة الخصوصية وشروط الاستخدام التي يطلبها Google Play. بالعربية (الأساس) والإنجليزية، بلا إعلانات ولا كوكيز ولا أدوات تتبّع.

لغة التصميم موثّقة في [DESIGN.md](DESIGN.md).

---

## بنية المشروع

```
src/
  pages/ar/*.html     نصوص الصفحات العربية
  pages/en/*.html     نصوص الصفحات الإنجليزية
  pages/404.html      صفحة «غير موجودة» (باللغتين)
  layout.html         القالب المشترك: الشريط العلوي والسفلي، نافذة الخيارات، التذييل
  strings.json        نصوص القالب باللغتين
  icons.svg           الأيقونات
  assets/             الخط، الصور، CSS، JavaScript
build.py              يبني الموقع من src إلى docs
docs/                 الموقع الجاهز الذي ينشره GitHub Pages (لا تعدّله يدوياً)
```

## تعديل نص أو صفحة

1. عدّل الملف في `src/pages/ar/` ومقابله في `src/pages/en/`.
2. ابنِ الموقع:

```bash
python3 build.py
```

3. ارفع التغيير (commit و push). يتحدّث الموقع خلال دقيقة أو دقيقتين.

يتحقق `build.py` في كل مرة من الروابط والأيقونات، ويتوقف برسالة واضحة إن وجد رابطاً مكسوراً.

## معاينة على جهازك

```bash
python3 build.py --preview /tmp/naqa-preview
```

```bash
python3 -m http.server 8000 -d /tmp/naqa-preview
```

ثم افتح `http://localhost:8000` في المتصفح.

---

## النشر على naqalabs.com

### 1. تفعيل GitHub Pages

في صفحة المستودع على GitHub:
**Settings → Pages → Build and deployment**

- **Source:** Deploy from a branch
- **Branch:** `main` ومجلد `/docs`
- **Custom domain:** `naqalabs.com` (موجود مسبقاً في ملف `docs/CNAME`)

### 2. سجلات DNS في Porkbun

في Porkbun: **Domain Management → naqalabs.com → DNS**.

احذف أولاً أي سجل يشير إلى `pixie.porkbun.com` (صفحة الانتظار الافتراضية)، ثم أضف:

| النوع | الاسم (Host) | القيمة |
|---|---|---|
| A | (فارغ) | `185.199.108.153` |
| A | (فارغ) | `185.199.109.153` |
| A | (فارغ) | `185.199.110.153` |
| A | (فارغ) | `185.199.111.153` |
| AAAA | (فارغ) | `2606:50c0:8000::153` |
| AAAA | (فارغ) | `2606:50c0:8001::153` |
| AAAA | (فارغ) | `2606:50c0:8002::153` |
| AAAA | (فارغ) | `2606:50c0:8003::153` |
| CNAME | `www` | `its-abdoo.github.io` |

**لا تحذف** سجلات البريد (MX) إن فعّلت تحويل البريد في Porkbun.

### 3. HTTPS

بعد أن يتعرّف GitHub على النطاق (من دقائق إلى ساعات)، فعّل **Enforce HTTPS** في نفس صفحة Pages.

### 4. توثيق النطاق (حماية)

في **GitHub → Settings (حسابك) → Pages → Add a domain**: أضف `naqalabs.com`، وسيعطيك GitHub سجل `TXT` تضيفه في Porkbun. هذا يمنع أي شخص آخر من ربط نطاقك بموقعه.

---

## قبل الإطلاق

- [ ] تحويل البريد في Porkbun: `support@naqalabs.com` و`hello@naqalabs.com` إلى بريدك الشخصي (Email Forwarding، مجاني).
- [ ] إرسال رسالة تجريبية إلى كل عنوان والتأكد من وصولها.
- [ ] فتح كل الصفحات على الهاتف بعد تفعيل HTTPS.
- [ ] اختيار الدول التي يُباع فيها التطبيق في Play Console. بعض الأسواق، كالاتحاد الأوروبي، تمنح المشتري حقوقاً لا تلغيها شروط الاستخدام، منها تحديثات ضرورية للمحتوى الرقمي لفترة معقولة.
- [ ] بيانات الجهة المطوّرة التي تطلبها Google (الاسم والعنوان)، وتظهر في صفحة التطبيق.
- [ ] إضافة القانون الواجب التطبيق إلى الشروط حين تحدد بلد التسجيل، ثم مراجعة الشروط من محامٍ قبل الإطلاق التجاري.

## روابط Google Play Console

| الحقل في Play Console | الرابط |
|---|---|
| موقع المطوّر (Website) | `https://naqalabs.com/` |
| سياسة الخصوصية (Privacy policy) | `https://naqalabs.com/cutflow/privacy/` |
| بريد الدعم (Email) | `support@naqalabs.com` |
| شروط الاستخدام (اختياري) | `https://naqalabs.com/cutflow/terms/` |
| النسخة الإنجليزية من السياسة | `https://naqalabs.com/en/cutflow/privacy/` |

**ملاحظة:** شروط الاستخدام نموذج عام مكتوب بلغة واضحة. يُستحسن أن يراجعها محامٍ قبل الإطلاق التجاري.

---

## الترخيص

- الخط **Readex Pro**: رخصة SIL Open Font License 1.1 (`src/assets/fonts/OFL.txt`).
- الأيقونات مبنية على **Lucide**: رخصة ISC (`src/assets/LICENSES.txt`).
- النصوص والتصميم وأيقونة CutFlow: © Naqa Labs. جميع الحقوق محفوظة.
