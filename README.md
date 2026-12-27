# ایجنت کامنت اینستاگرام SmartLife

هر ۵ دقیقه با GitHub Actions اجرا می‌شود، کامنت‌های پیج `@smartlifetoolsdev` را می‌خواند و:

- به کامنت تازه پاسخ عمومی کوتاه می‌دهد؛
- اگر کامنت نام صنف بود، لینک صفحه (`https://smartlife-tools.pages.dev/`) را در دایرکت می‌فرستد؛
- کامنت منفی/تبلیغاتی را بی‌پاسخ می‌گذارد؛
- کامنتی که یک بار پاسخ گرفته دوباره جواب نمی‌گیرد (این را از پاسخ‌های خود اینستاگرام می‌فهمد).

این ایجنت روی سرورهای گیت‌هاب اجرا می‌شود و به خاموش/روشن شدن سرور ما ربطی ندارد.

## فایل‌ها

- `comment-agent.mjs` — منطق ایجنت (Node 20، فقط `fetch`)
- `.github/workflows/comment-agent.yml` — اجرا هر ۵ دقیقه + اجرای دستی
- `.github/workflows/keepalive.yml` — ماهی یک بار مخزن را فعال نگه می‌دارد (گیت‌هاب گردش‌کار زمان‌بندی‌شده را بعد از ۶۰ روز بی‌فعالیتی خاموش می‌کند)

## رازها (Settings → Secrets and variables → Actions)

| نام | مقدار |
|---|---|
| `SOCIALAPI_API_KEY` | کلید SocialAPI |
| `SOCIALAPI_ACCOUNT_ID` | شناسهٔ اکانت اینستاگرام در SocialAPI |

## تنظیم متن‌ها

متن پاسخ‌ها و واژه‌های صنف در بالای `comment-agent.mjs` است (`PUBLIC_REPLY`، `PUBLIC_REPLY_DEFAULT`، `DM_TEXT`، `INDUSTRY_HINTS`، `NEGATIVE`).

## اجرای دستی

Actions → smartlife-comment-agent → Run workflow. با `send=0` فقط بررسی می‌کند و چیزی نمی‌فرستد.

## اجرای محلی (اختیاری)

```bash
SOCIALAPI_API_KEY=... SOCIALAPI_ACCOUNT_ID=... SEND=0 node comment-agent.mjs
```
