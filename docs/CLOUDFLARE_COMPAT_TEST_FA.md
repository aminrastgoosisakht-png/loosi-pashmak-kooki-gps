# آزمون سازگاری Cloudflare برای DENASIL

این شاخه صرفاً برای آزمون فنی است؛ هیچ استقرار عمومی یا فرمان deploy در آن اجرا نمی‌شود.

## هدف و پیکربندی

- برنامه اصلی: Next.js 15.5.29، React 19 و Prisma 6.
- مبدل: `@opennextjs/cloudflare` نسخه 1.20.19.
- پیکربندی Worker در `wrangler.jsonc` و OpenNext در `open-next.config.ts`.
- شاخه مستقل: `denasil/cloudflare-compat-test`.

## نتیجه ساخت

اجرای Cloudflare با شناسه `46835173202` روی commit `2c723e27fe56e4b37fb0b1ebaf783dbeeba64bb2` در تاریخ ۱۴۰۵/۰۹/۱۱ موفق شد:
- نصب وابستگی‌ها و تولید Prisma Client موفق بود.
- ساخت Next.js موفق بود.
- OpenNext فایل `.open-next/worker.js` و پوشه assets را تولید کرد.
- Worker با Wrangler به‌صورت محلی اجرا شد و پاسخ صفحات عمومی و مسیرهای ورود/redirect پنل‌ها بررسی شد.\n- این نتیجه موفقیت ساخت و smoke test محلی را ثابت می‌کند؛ هنوز استقرار عمومی یا اتصال واقعی دیتابیس Prisma به Cloudflare را ثابت نمی‌کند.

## آزمون‌های محلی Worker و API

در commit جدید، workflow گسترش داده شد تا پس از ساخت:
1. Worker با `wrangler dev --local` روی runner اجرا شود.
2. صفحه اصلی با پاسخ HTTP موفق بررسی شود.
3. صفحه ورود مدیر با پاسخ HTTP موفق بررسی شود.

این آزمون محلی است و به حساب Cloudflare، دامنه، دیتابیس واقعی، کارت بانکی یا secret عملیاتی نیاز ندارد. نتیجه آن پس از اجرای workflow ثبت خواهد شد.

## مانع دیتابیس و محدودیت عملیاتی

کد فعلی در `lib/prisma.ts` از `new PrismaClient()` پیش‌فرض استفاده می‌کند. هنوز adapter مناسب محیط Workers، اتصال PostgreSQL از طریق Hyperdrive، یا متغیرهای محیطی عملیاتی تنظیم نشده‌اند. بنابراین حتی اگر صفحات عمومی در Worker محلی پاسخ دهند، این موضوع به معنی آماده بودن ورود، APIها، پنل‌ها یا عملیات پایگاه داده نیست.

برای اتصال PostgreSQL باید سازگاری Prisma و adapter مناسب با نسخه‌های فعلی، نحوه دریافت binding در runtime و اتصال امن آزمایش شود. تا پیش از آن، هیچ استقرار عملیاتی مجاز نیست.

## کنترل کیفیت و آزمون API\n\nروی commit `2c723e27fe56e4b37fb0b1ebaf783dbeeba64bb2` اجرای کنترل کیفیت با شناسه `46835173333` موفق شد. علاوه بر Prisma، PostgreSQL، TypeScript و build، برنامه Next.js پس از build روی runner اجرا شد و آزمون HTTP واقعی درخواست و رزرو نیز موفق شد: ثبت inquiry و booking، رد ماژول غیرفعال، اعتبارسنجی شماره تماس، رد content-type اشتباه و بررسی honeypot. این آزمون از PostgreSQL آزمایشی GitHub Actions استفاده می‌کند و معادل دیتابیس production نیست.\n\n## کنترل کیفیت عمومی

اجرای قبلی کنترل کیفیت با شناسه `46744126722` روی commit قدیمی‌تر شکست خورد؛ خطا این بود که فایل `open-next.config.ts` ماژول `@opennextjs/cloudflare` را پیدا نمی‌کرد. در commitهای بعدی، این بسته به وابستگی‌های توسعه شاخه اضافه شده است؛ اجرای تازه کنترل کیفیت لازم است تا وضعیت فعلی را تأیید کند.

## ایمنی و هزینه

- هیچ deploy انجام نمی‌شود.
- هیچ حساب یا پایگاه داده‌ای ایجاد نشده است.
- هیچ کارت بانکی، اشتراک یا سرویس پولی فعال نشده است.
- هیچ رمز یا secret واقعی در مخزن قرار نمی‌گیرد.
- این شاخه فقط برای آزمون سازگاری است و مبنای انتشار تجاری نیست.

## منابع رسمی

- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare Next.js guide: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- OpenNext Cloudflare: https://opennext.js.org/cloudflare
