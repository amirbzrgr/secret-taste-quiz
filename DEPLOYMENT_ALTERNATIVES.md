# مسیرهای جایگزین انتشار DiMi Land

آدرس اصلی Netlify حفظ می‌شود. این سه مسیر فقط برای پشتیبان/مهاجرت آماده شده‌اند و تا وقتی اعتبارنامه‌هایشان در GitHub Actions ثبت نشده، هیچ انتشار خودکاری روی آن‌ها انجام نمی‌شود.

## انتخاب مسیر

1. **Vercel** — برای انتشار استاتیک از پوشهٔ `public`.
2. **Surge.sh** — مسیر بسیار سادهٔ انتشار استاتیک.
3. **Cloudflare Pages** — CDN جهانی و پشتیبانی از فایل `public/_headers` برای هدرهای امنیتی.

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
