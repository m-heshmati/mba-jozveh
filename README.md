# جزوه‌های MBA (ترم ۱)

سایت: https://m-heshmati.github.io/mba-jozveh/

- `src/<course>/` متن جزوه‌ی هر جلسه، ابزارهای تعاملی و تصویرها
- `tools/build.py` ساخت صفحه‌ها (لینک زمان‌ها به ویدیو، لینک مفهوم‌ها، واژه‌نامه، مرور امتحان، حذف اسم هم‌کلاسی‌ها)
- `docs_static/assets/video.js` پخش ویدیوی کلاس از روی کامپیوتر خواننده (چیزی آپلود نمی‌شود)

ساخت: `pip install mkdocs-material && python3 tools/build.py decision --clean && for c in theory marketing strategic; do python3 tools/build.py $c; done && mkdocs gh-deploy --force`

فایل کتاب درسی (PDF)، متن خام کلاس‌ها و ویدیوها در این مخزن نیستند.
