# ربات گزارش اشتباه

روی Telegram Serverless اجرا می‌شود ([مستندات](https://core.telegram.org/bots/serverless)). دکمه‌ی «گزارش اشتباه» سایت، ربات را با درس، جلسه و بخش باز می‌کند؛ ربات پیام را بدون نام فرستنده ذخیره می‌کند.

کلید ربات هیچ‌وقت در این مخزن نمی‌آید. دستورها `TGCLOUD_TOKEN` را از محیط می‌خوانند:

- انتشار: `npm install && npx tgcloud push && npx tgcloud migrate`
- گزارش‌های باز: `npx tgcloud run tasks/owner "{ action: 'list' }"` (صفحه‌ی بعد: `after: <آخرین id>`)
- بستن گزارش: `npx tgcloud run tasks/owner "{ action: 'done', ids: [1, 2] }"`
- آزمایش محلی: `npm test`

صاحب ربات در تلگرام `/reports` و `/done <شماره>` را هم دارد.
