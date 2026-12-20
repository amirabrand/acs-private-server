# راهنمای دیباگ کامل ACS (نسخه‌ی ابزارک‌گذاری‌شده)

سورس کامل [Apexpowa/ACS](https://github.com/Apexpowa/ACS) در مسیر `server/ACS/` داخل همین مخزن قرار گرفته (vendor شده) و **تمام دیباگ‌های موجود نسخه‌ی اصلی حفظ شده‌اند** و روی آن‌ها، لایه‌ی دیباگ کامل جدیدی اضافه شده است. هیچ لاگ یا پیام دیباگی از نسخه‌ی بالادست حذف نشده — فقط چیزهایی اضافه شده‌اند.

## چه چیزی اضافه شد؟

### ۱. ماژول مرکزی دیباگ — `server/ACS/Apexpowa Clash Server/Utilities/Debug.js`

یک ماژول سینگلتون که همه‌ی خروجی‌های جدید از این مسیر عبور می‌کنند:

| متد | تگ لاگ | کاربرد |
|---|---|---|
| `Debug.log()` | `[DBG]` | لاگ عمومی با timestamp و scope |
| `Debug.packet()` | `[PKT]` | جریان پکت ورودی/خروجی با اندازه و نسخه |
| `Debug.command()` | `[CMD]` | کامندهای داخل EndClientTurn |
| `Debug.db()` | `[DB ]` | عملیات دیتابیس (بازیکن، کلن، مچ‌میکینگ) |
| `Debug.crypto()` | `[CRP]` | بایت‌شمار RC4 (به‌صورت پیش‌فرض خاموش) |
| `Debug.error()` | `[ERR]` | خطاها همراه با stack کامل |
| `Debug.hexDump()` | `[HEX]` | دامپ hex + ASCII از payload پکت‌ها |

فرمت خروجی:
```
[12:34:56.789] [PKT] [192.168.1.10] IN  14102 (EndClientTurnMessage) | len=25 ver=1
[12:34:56.795] [CMD] [192.168.1.10] 504 (LogicBuyBuildingCommand)
[12:34:56.801] [DB ] [192.168.1.10] [players] loaded player lowID=1 name="Reza"
```

نکته: مثل `client.log()` قدیمی، اگر `StreamerMode` روشن باشد به‌جای IP کلاینت `[ACS]` چاپ می‌شود.

### ۲. گزینه‌های کانفیگ — `config.json` → `Server.DebugOptions`

| گزینه | پیش‌فرض | توضیح |
|---|---|---|
| `Timestamps` | `true` | ساعت هر خط دیباگ |
| `LogPacketFlow` | `true` | لاگ `[PKT]` ورودی/خروجی |
| `LogCommands` | `true` | لاگ `[CMD]` کامندها |
| `LogDatabase` | `true` | لاگ `[DB ]` دیتابیس |
| `LogCrypto` | `false` | لاگ `[CRP]` رمزنگاری — خیلی پرحرف است |
| `HexDumpIncoming` | `false` | دامپ hex پکت‌های رمزگشایی‌شده‌ی ورودی |
| `HexDumpOutgoing` | `false` | دامپ hex پکت‌های خروجی |
| `HexDumpBytes` | `64` | چند بایت اول هر دامپ نشان داده شود |
| `LogToFile` | `false` | نوشتن همزمان لاگ در فایل |
| `LogFile` | `logs/acs-debug.log` | مسیر فایل لاگ (نسبت به پوشه‌ی سرور) |

همه‌ی گزینه‌ها اختیاری‌اند؛ اگر بخش `DebugOptions` در کانفیگ نباشد، مقادیر پیش‌فرض استفاده می‌شود و کانفیگ‌های قدیمی می‌شکنند. کلید اصلی همچنان `Server.Debug` است (مثل قبل).

پریست پیشنهادی برای عیب‌یابی عمیق:
```json
"Debug": true,
"DebugOptions": {
    "HexDumpIncoming": true,
    "HexDumpOutgoing": true,
    "HexDumpBytes": 128,
    "LogCrypto": false,
    "LogToFile": true
}
```

### ۳. نقاط دیباگ‌گذاری‌شده (لایه به لایه)

| لایه | فایل | دیباگ اضافه‌شده |
|---|---|---|
| شبکه | `index.js` | شمارش کلاینت‌های متصل، محافظت از RC4 (خطای decrypt با شماره پکت لاگ می‌شود ولی سرور نمی‌میرد)، جزئیات پکت ناشناخته، خلاصه‌ی گزینه‌های دیباگ هنگام استارت |
| ارسال پکت | `ByteStream/index.js` | لاگ `[PKT] OUT` با اندازه برای هر پکت ارسالی + خطای encode با نام کلاس (خطا دوباره throw می‌شود، یعنی رفتار قبلی حفظ شده) |
| کارخانه‌ی پکت | `Protocol/MessageFactory.js` | تعداد نوع پکت‌های ثبت‌شده هنگام استارت |
| دیتابیس | `Database/mongoose.js` | اتصال موفق/ناموفق با host و نام دیتابیس، لود/ساخت هر بازیکن با lowID و نام، پیدا/ساخت کلن، نتیجه‌ی `getRandomPlayer` (مچ‌میکینگ)، ساخت/عضویت/ترک/اخراج کلن |
| ورود | `LoginMessage.js` | رد ورود به‌خاطر نسخه، ورود موفق با lowID و نام |
| ترن | `EndClientTurnMessage.js` | tick/checksum/تعداد کامند + هر کامند شناخته‌شده/ناشناخته |
| کامندها | همه‌ی ۲۶ کامند | خرید ساختمان/قهرمان/منبع/سپر/تله/دکور، آموزش یگان، جای‌گذاری سرباز/قهرمان، ارتقای ساختمان/قهرمان، جابجایی، فروش، حذف مانع، اسپل، مچ‌میکینگ، پایان نبرد و… |
| پیام‌های کلاینت | همه‌ی پیام‌های منطق‌دار | چت گلوبال و کلن، ساخت/عضویت/ترک کلن، تغییر نام، جستجو، ویزیت، پروفایل، AttackNpc، GoHome و… |
| پیام‌های سرور | `LoginFailed`، `ServerError`، `OutOfSync`، `OwnHomeData`، `EnemyHomeData`، `VisitedHomeData`، `NpcData` | دلیل و کد خطا، مقصد و مبدأ داده‌های خانه |
| منطق خانه | `Logic/ClientHome.js`، `Logic/ClientAvatar.js` | ساخت/لود دهکده، شیلد باقی‌مانده، encode آواتار |
| چت گلوبال | `Core/GlobalChatManager.js` | خلاصه‌ی پیام + تعداد گیرنده‌ها |
| پروکسی | `Apexpowa Clash Proxy/index.js` | اندازه‌ی هر پکت دوطرفه (`C->S` / `S->C`) + دامپ hex اختیاری با `ProxyDebugOptions` در کانفیگ پروکسی |
| override ها | `server/acs-overrides/` | همان دیباگ‌ها به `ClientHome.js` و `ClientAvatar.js` اضافه شد تا با اجرای `install-npc-campaign.sh` از بین نروند (اسکریپت نصب، فایل‌های override را روی نسخه‌ی اصلی کپی می‌کند) |

## چطور لاگ‌ها را ببینیم؟

```bash
# زنده روی سرور
journalctl -u acs -f

# فقط خطاهای دیتابیس یا مچ‌میکینگ
journalctl -u acs -f | grep -E "\[DB |\[ERR\]"

# با فایل لاگ (بعد از LogToFile: true)
tail -f "/root/ACS/Apexpowa Clash Server/logs/acs-debug.log"

# روی پروکسی (اگر اجرا می‌کنید)
journalctl -u acs-proxy -f
```

روی گوشی هم همچنان:
```bash
adb logcat -d -b crash
```

## سلاست رفتار

- هیچ رفتار بازی تغییر نکرده؛ فقط خروجی لاگ بیشتر شده است.
- دو محافظ جدید (`try/catch` روی decrypt و encode) خطا را لاگ می‌کنند و همان مسیر خطای قبلی را ادامه می‌دهند — یعنی اگر قبلاً کرش می‌کرد، الان پیام واضح در لاگ دارید.
- هر ۹۳ خط دیباگ نسخه‌ی اصلی Apexpowa/ACS عیناً حفظ شده‌اند (۹۰ خط عیناً و ۳ خط فقط بازفرمت‌شده با همان خروجی).

## ساختار مسیرهای مرتبط

```
server/
├── ACS/                          # سورس کامل بالادست (vendor شده، دیباگ‌گذاری‌شده)
│   ├── Apexpowa Clash Server/    # سرور اصلی — Utilities/Debug.js اینجاست
│   └── Apexpowa Clash Proxy/     # پروکسی دیباگ‌گذاری‌شده
├── acs-overrides/                # پچ‌های این مخزن (با دیباگ هماهنگ)
├── config-server.json            # قالب کانفیگ با Server.DebugOptions
└── setup-server.sh               # حالا از نسخه‌ی vendored نصب می‌کند (fall-back به کلون بالادست)
```
