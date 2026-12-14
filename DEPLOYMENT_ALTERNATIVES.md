# مسیرهای جایگزین انتشار DiMi Land

آدرس اصلی Netlify حفظ می‌شود. این سه مسیر فقط برای پشتیبان/مهاجرت آماده شده‌اند و تا وقتی اعتبارنامه‌هایشان در GitHub Actions ثبت نشده، هیچ انتشار خودکاری روی آن‌ها انجام نمی‌شود.

## انتخاب مسیر

1. **Cloudflare Pages (اولویت اول)** — رایگان، اتصال مستقیم GitHub و deploy خودکار با هر push؛ محدودیت Free شامل ۵۰۰ build در ماه، ۲۰٬۰۰۰ فایل و ۲۵ MiB برای هر فایل است.
2. **Surge.sh (اولویت دوم)** — پلن Free با دامنه و HTTPS رایگان، بدون هزینهٔ ترافیک یا overage؛ انتشار از GitHub Actions با توکن.
3. **Render Static Sites (اولویت سوم)** — میزبانی استاتیک رایگان، اتصال مستقیم GitHub و deploy خودکار؛ ۵ GB ترافیک ماهانهٔ شامل‌شده دارد و پس از سقف، در صورت نداشتن روش پرداخت سرویس متوقف می‌شود. برای تضمین عدم هزینه، روش پرداخت اضافه نکن.
4. **Vercel Hobby (گزینهٔ مشروط)** — رایگان فقط برای پروژهٔ شخصی و غیرتجاری؛ اگر شرایط استفادهٔ شخصی/غیرتجاری برقرار نباشد از آن استفاده نکن.

## راه‌اندازی Vercel

1. در Vercel یک پروژهٔ جدید بساز و مخزن GitHub را متصل نکن؛ انتشار از workflow انجام می‌شود.
2. از تنظیمات پروژه مقدارهای Org ID و Project ID را بردار.
3. در GitHub → Settings → Secrets and variables → Actions این Secretها را بساز:
   - `VERCEL_TOKEN`
   - `VERCEL_ORG_ID`
   - `VERCEL_PROJECT_ID`
4. در Actions، workflow با نام **Deploy DiMi Land to an alternative host** را اجرا و provider را `vercel` انتخاب کن.

## راه‌اندازی Surge.sh

1. حساب Surge بساز و یک نام دامنهٔ رایگان مثل `dimi-land-backup.surge.sh` انتخاب کن.
2. توکن Surge را به‌صورت محلی ایجاد کن؛ آن را در چت یا کد قرار نده.
3. این Secretها را در GitHub ثبت کن:
   - `SURGE_TOKEN`
   - `SURGE_DOMAIN` (دامنهٔ کامل)
4. همان workflow را با provider برابر `surge` اجرا کن.

## راه‌اندازی Cloudflare Pages

1. در Cloudflare یک پروژهٔ Pages با نام دلخواه بساز (یا اجازه بده workflow آن را ایجاد کند).
2. API Token با مجوز Pages:Edit و Account ID را از داشبورد بردار.
3. این Secretها را در GitHub ثبت کن:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CLOUDFLARE_PAGES_PROJECT`
4. workflow را با provider برابر `cloudflare-pages` اجرا کن.

## نکات امنیتی و عملیاتی

- هیچ توکن یا Secret در مخزن یا فایل‌های عمومی قرار نمی‌گیرد.
- فایل‌های Vercel و Cloudflare هدرهای امنیتی و CSP را تنظیم می‌کنند.
- Surge برای هدرهای امنیتی سفارشی محدودتر است؛ برای استفادهٔ بلندمدت، Vercel یا Cloudflare Pages ترجیح دارد.
- هر مهاجرت نهایی نیازمند تست Auth، Supabase، فایل‌ها، لینک بازیابی و Realtime روی دامنهٔ جدید است.
- دامنهٔ Netlify و آدرس فعلی تا زمان تأیید کامل تغییر نمی‌کند.


## راه‌اندازی Render (گزینهٔ چهارم)

**روش ترجیحی و ساده‌تر:** در Render از New → Static Site استفاده کن، GitHub را متصل کن، مخزن `amirbzrgr/secret-taste-quiz` و شاخهٔ `main` را انتخاب کن، Publish Directory را `public` بگذار و Build Command را خالی بگذار. Auto-Deploy را روشن کن تا هر push به main خودکار منتشر شود.

**روش جایگزین از GitHub Actions:** در تنظیمات Render برای Static Site یک Deploy Hook بساز و URL آن را در GitHub → Settings → Secrets and variables → Actions با نام `RENDER_DEPLOY_HOOK_URL` ذخیره کن. سپس workflow را با provider برابر `render` اجرا کن.

Render شامل ۵ GB ترافیک خروجی ماهانه و سهمیهٔ زمان pipeline است؛ در صورت عبور از سقف، اگر روش پرداخت اضافه نشده باشد سرویس به‌جای دریافت هزینه متوقف می‌شود. برای شرط «بدون پرداخت»، روش پرداخت به Render اضافه نکن و مصرف را زیر سقف نگه دار.

## اولویت اتصال مستقیم

- **Cloudflare Pages و Render:** اتصال مستقیم GitHub و انتشار خودکار با push؛ کمترین نیاز به دخالت دستی پس از اتصال اولیه.
- **Netlify:** همان مسیر موجود، با build hook فعلی.
- **Surge و Vercel:** انتشار از GitHub Actions و Secretهای محدودشده.
- اتصال حساب Cloudflare/Render به ChatGPT از طریق ابزار مستقیم در دسترس این پروژه تأیید نشده؛ بنابراین اتصال GitHub و workflow امن، مسیر عملی فعلی است.
