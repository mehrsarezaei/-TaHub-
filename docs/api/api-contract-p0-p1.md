<div dir="rtl">

# ‏قرارداد ⁦API⁩ فازهای صفر و یک — ⁦TAHub⁩

‏**نسخه:** ⁦0.3.2⁩ · **وضعیت:** هفت عملیات P0 پیاده‌سازی در main؛ سایر مسیرها پیش‌نویس · **تاریخ:** ۲۹ آذر ۱۴۰۵

‏این قرارداد قبل از پیاده‌سازی هر ⁦`endpoint`⁩ با تیم مرور می‌شود. مسیرها نسخه‌دارند و نام نهایی مسیرهای ⁦API⁩ در اولین پیاده‌سازی تثبیت می‌شود.

**یادداشت اجرای فرانت:** [راهنمای اتصال مرورگر، کوکی و CSRF](frontend-integration.md)؛ OpenAPI شامل هفت عملیات احراز هویت/رشته‌هاست؛ نسخه 0.3.2 فقط پاسخ محدودسازی ثبت‌نام استاد را به توافق 0.3.1 اضافه می‌کند.

## ‏۱. قرارداد عمومی

- Base path: `/api/v1/`
- `Format`: `JSON`، `UTF-8.`
- ‏⁦`Authentication`⁩: ⁦`Django Session Authentication`⁩ با ⁦`Cookie`⁩ امن و ⁦`CSRF`⁩ برای درخواست‌های تغییردهنده.
- ‏خطای عمومی: ⁦`{ "code": "ERROR_CODE", "message": "...", "field": null }`⁩.
- ‏کدهای وضعیت: ⁦`200`⁩ خواندن/ویرایش موفق، ⁦`201`⁩ ایجاد، ⁦`204`⁩ حذف/خروج بدون ⁦`body`⁩، ⁦`400`⁩ ورودی نامعتبر، ⁦`401`⁩ بدون نشست، ⁦`403`⁩ دسترسی ممنوع، ⁦`404`⁩ پیدا نشد، ⁦`409`⁩ تعارض یکتایی/وضعیت.
- ‏تاریخ/زمان در ⁦`API`⁩ به ⁦`ISO-8601`⁩ و ⁦`UTC`⁩ برگردانده می‌شود. تبدیل به تقویم شمسی و منطقه تهران در ⁦`UI`⁩ انجام می‌شود.
- ‏متن ⁦`message`⁩ می‌تواند فارسی باشد؛ فرانت برای ترجمه پایدار باید از ⁦`code`⁩ استفاده کند.

## ۲. حساب و احراز هویت (P0) — قرارداد توافق‌شده

| Method | Path | Auth | Input | Success | خطاهای مهم |
|---|---|---|---|---|---|
| `POST` | `/auth/students/` | عمومی + CSRF | `full_name`, `student_number`, `major_id`, `password`, `password_confirm` | 201 UserSummary + session cookie | 400, 403, 409 |
| `POST` | `/auth/professors/` | عمومی + CSRF | `invite_code`, `full_name`, `username`, `password`, `password_confirm` | 201 UserSummary + session cookie | 400, 403, 409, 429 |
| `POST` | `/auth/login/` | عمومی + CSRF | `identifier`, `password` | 200 UserSummary + session cookie | 400, 403 |
| `POST` | `/auth/logout/` | نشست + CSRF | بدون body | 204 بدون body | 401, 403 |
| `GET` | `/auth/me/` | نشست | — | 200 UserSummary | 401 |
| `GET` | `/auth/csrf/` | عمومی | — | 200 `{ "csrf_token": "..." }` + CSRF cookie | — |

### ۲.۱. ورودی و اعتبارسنجی

- دانشجو: شماره دانشجویی رشته‌ای از ارقام ASCII، طول تنظیم‌پذیر ۴ تا ۲۰ (پیش‌فرض ۱۱)، سه رقم نخست در بازه تنظیم‌پذیر (پیش‌فرض ۳۹۷ تا ۴۱۰)؛ رشته معتبر و شماره یکتا. نقش را سرور تعیین می‌کند.
- استاد: کد دعوت ۱۰ کاراکتر، یک‌بار مصرف، ۱۴ روزه و قابل لغو؛ ساخت حساب و مصرف کد اتمیک. نام کاربری استاد و ادمین ۳ تا ۵۰ کاراکتر از حروف انگلیسی، ارقام، نقطه و آندرلاین، نه تماماً عددی؛ یکتایی بدون حساسیت به بزرگی حروف. این قاعده نهایی AC-02 تا AC-04 است و جایگزین قاعده قبلی نام کاربری شده است.
- نام کامل غیرخالی، حداکثر ۱۰۰ کاراکتر؛ رمز ۸ تا ۶۴ کاراکتر و اعتبارسنجی امنیتی Django؛ تأیید رمز برابر رمز. قواعد اختیاری F-36 تا F-38 بدون تأیید جداگانه وارد محدوده نمی‌شوند.
- ورود: `identifier` شماره دانشجویی یا نام کاربری؛ شناسه ناموجود و رمز اشتباه یک خطای مشترک دارند. حساب غیرفعال فقط پس از احراز صحت رمز با خطای اختصاصی پاسخ داده می‌شود؛ نشست قبلی نیز نباید اجازه دسترسی بدهد.
- ثبت‌نام موفق دانشجو و استاد نشست ایجاد می‌کند؛ فرانت به داشبورد نقش مربوط هدایت می‌کند. بررسی Class List منتظر در زمان پیاده‌سازی قابلیت P1، مطابق قواعد عضویت، افزوده می‌شود.

نمونه ثبت‌نام دانشجو:

```json
{"full_name":"علی احمدی","student_number":"40312345678","major_id":1,"password":"ExamplePassword123","password_confirm":"ExamplePassword123"}
```

نمونه ثبت‌نام استاد:

```json
{"invite_code":"AB12CD34EF","full_name":"رضا محمدی","username":"reza.mohammadi","password":"ExamplePassword123","password_confirm":"ExamplePassword123"}
```

نمونه ورود:

```json
{"identifier":"40312345678","password":"ExamplePassword123"}
```

### ۲.۲. UserSummary مشترک (AC-09)

تمام فیلدهای زیر همیشه وجود دارند؛ برای استاد و ادمین `student_number` و `major` برابر null و برای دانشجو `username` برابر null است. زبان پیش‌فرض فارسی (`fa`)؛ نقش یکی از student، professor، admin است.

```json
{"id":1,"full_name":"علی احمدی","role":"student","student_number":"40312345678","username":null,"major":{"id":1,"name":"مهندسی کامپیوتر"},"preferred_language":"fa"}
```

### ۲.۳. خطاها

| عملیات | HTTP | code | field |
|---|---|---|---|
| ثبت‌نام/ورود | 400 | REQUIRED_FIELD | فیلد مربوط |
| ثبت‌نام | 400 | INVALID_FULL_NAME | full_name |
| دانشجو | 400 | INVALID_STUDENT_NUMBER | student_number |
| دانشجو | 400 | INVALID_MAJOR | major_id |
| دانشجو | 409 | STUDENT_NUMBER_ALREADY_EXISTS | student_number |
| استاد | 400 | INVALID_INVITE_CODE | invite_code |
| استاد | 400 | INVALID_USERNAME | username |
| استاد | 409 | USERNAME_ALREADY_EXISTS | username |
| استاد | 429 | RATE_LIMITED | null |
| ثبت‌نام | 400 | INVALID_PASSWORD | password |
| ثبت‌نام | 400 | PASSWORD_MISMATCH | password_confirm |
| ورود | 400 | INVALID_CREDENTIALS | null |
| ورود | 403 | ACCOUNT_INACTIVE | null |
| me / logout | 401 | NOT_AUTHENTICATED | null |
| درخواست تغییردهنده | 403 | CSRF_FAILED | null |
| ورودی نامعتبر دیگر | 400 | INVALID_INPUT | فیلد یا null |

برای کد دعوت نامعتبر، منقضی، مصرف‌شده یا لغوشده پیام و کد عمومی یکسان است (تصمیم نهایی تیم؛ پیام «کد دعوت معتبر نیست.»). وضعیت واقعی فقط در مدیریت ادمین قابل مشاهده است. INVALID_FULL_NAME و INVALID_INPUT برای اعتبارسنجی ورودی استفاده می‌شوند. خطاهای 401 و CSRF باید صریحاً در DRF/Django تنظیم و تست شوند. فرانت بر اساس code پیام ترجمه‌شده نمایش می‌دهد.

### ۲.۴. نشست و CSRF

- نشست ۱۴ روزه، cookie نشست HttpOnly؛ در Production HTTPS و Secure، SameSite=Lax. خروج نشست را باطل می‌کند. پاسخ‌های هویتی و توکن CSRF نباید cache شوند.
- ابتدا GET /auth/csrf/؛ مرورگر cookie را نگه می‌دارد و فرانت مقدار csrf_token را در X-CSRFToken برای تمام درخواست‌های تغییردهنده، حتی ورود و ثبت‌نام عمومی، ارسال می‌کند.
- پس از ورود یا ثبت‌نام موفق، Django توکن CSRF را نوسازی می‌کند؛ فرانت دوباره GET /auth/csrf/ را فراخوانی می‌کند. پس از خروج نیز قبل از عملیات تغییردهنده بعدی توکن تازه دریافت شود.
- Production به صورت Same Origin؛ مسیر /api/ به Django و بقیه به Next.js هدایت می‌شود. توسعه محلی با proxy فرانت پیشنهاد می‌شود؛ در صورت استفاده از origin متفاوت باید تنظیمات CORS/CSRF و انتقال cookie/header صریحاً انجام شود.

## ‏۳. تنظیمات و مدیریت پایه (⁦P0⁩)

| `Method` | `Path` | `Auth/Role` | `Input` | `Success` | ‏خطاهای مهم |
|---|---|---|---|---|---|
| `GET` | `/majors/` | ‏عمومی | `query`, `page` | ‏فهرست صفحه‌بندی‌شده رشته‌ها برای فرم ثبت‌نام | 400, 404 |
| `POST` | `/admin/majors/` | Admin | name | 201 major | 403, 409 |
| `PATCH` | `/admin/majors/{id}/` | Admin | name | 200 major | 403, 404, 409 |
| `GET` | `/terms/` | ‏واردشده | — | ‏فهرست ترم‌ها | 401 |
| `POST` | `/admin/terms/` | Admin | code, start_as_current | 201 term | 403, 409 |
| `POST` | `/admin/terms/{id}/activate/` | Admin | — | 200 term | 403, 404, 409 |
| `GET` | `/courses/` | ‏واردشده | `query`, `page` | ‏فهرست درس مرجع | 401 |
| `POST` | `/admin/courses/` | Admin | code, name | 201 course | 403, 409 |
| `PATCH` | `/admin/courses/{id}/` | Admin | code/name | 200 course | 403, 404, 409 |
| `GET` | `/admin/student-number-settings/` | Admin | — | digits, min_year, max_year | 403 |
| `PATCH` | `/admin/student-number-settings/` | Admin | digits, min_year, max_year | 200 settings | 400 invalid range |

### ۳.۱. قرارداد فهرست رشته‌ها (توافق‌شده)

`GET /api/v1/majors/?query=کامپیوتر&page=1` عمومی است. query اختیاری؛ جستجو در کل مجموعه مجاز سمت بک‌اند پیش از مرتب‌سازی و صفحه‌بندی. اندازه صفحه ۲۰؛ page از ۱ شروع می‌شود. ترتیب پایدار: نام سپس id. صفحه ناموجود 404 (`NOT_FOUND`)، ورودی query/page نامعتبر 400 (`INVALID_INPUT`).

```json
{"count":2,"next":null,"previous":null,"results":[{"id":1,"name":"مهندسی کامپیوتر"},{"id":2,"name":"علوم کامپیوتر"}]}
```

next و previous آدرس صفحه یا null هستند. سایر فهرست‌ها نیز در زمان تثبیت قرارداد خود با رعایت دسترسی‌ها و جستجو/فیلتر/مرتب‌سازی سمت سرور پیش از صفحه‌بندی طراحی می‌شوند.

## ‏۴. کد دعوت استاد (⁦P0⁩)

| `Method` | `Path` | `Auth/Role` | `Input` | `Success` | ‏خطاهای مهم |
|---|---|---|---|---|---|
| `GET` | `/admin/invite-codes/` | `Admin` | `status`, `page` | ‏فهرست کدها | 403 |
| `POST` | `/admin/invite-codes/` | Admin | for_name? | 201 code + expires_at | 403 |
| `POST` | `/admin/invite-codes/{id}/revoke/` | Admin | — | 200 status | 403, 409 |

کد دعوت فقط به‌صورت هش غیرقابل‌بازیابی در دیتابیس ذخیره می‌شود. مقدار کامل فقط یک بار در پاسخ ایجاد به ادمین نمایش داده می‌شود و برای ارسال خارج از سامانه قابل کپی است. در فهرست ادمین فقط شناسه، کد ماسک‌شده (`masked_code`، چهار کاراکتر آخر)، نام یادآوری، انقضا و وضعیت قابل مشاهده است؛ نه کد خام و نه هش. ادمین می‌تواند کد فعال را لغو کند؛ در صورت گم شدن کد، آن را لغو و کد جدید بسازد. ساخت/مصرف اتمیک و محدودسازی تلاش‌های ثبت‌نام ضروری است؛ الگوریتم هش کلیددار و جزئیات محدودسازی در مرحله پیاده‌سازی مشخص می‌شوند. هیچ مقدار خام یا هش در لاگ ثبت نمی‌شود. قرارداد کامل API مدیریت کد دعوت در WT-013 تثبیت می‌شود. در WT-008 از هش کلیددار SHA-256 با کلید Django و محدودیت ۲۰ درخواست در دقیقه بر اساس IP مستقیم اتصال استفاده شده؛ پاسخ 429 با code=RATE_LIMITED و Retry-After (در صورت وجود) برمی‌گردد. این محدودسازی محلی برای استقرار چندپردازشی نیازمند Cache مشترک و پیکربندی معتبر IP پشت proxy است. با تغییر کلید Django کدهای صادرشده قبلی باید دوباره صادر شوند.

## ‏۵. ارائه، عضویت و محتوای درس (⁦P1⁩)

| `Method` | `Path` | `Auth/Role` | `Input` | `Success` | ‏خطاهای مهم |
|---|---|---|---|---|---|
| `GET` | `/offerings/` | ‏واردشده | `term`, `mine`, `page` | ‏فهرست ارائه‌های مجاز | 401 |
| `GET` | `/offerings/{id}/public-info/` | ‏عمومی | — | `course`, `professor`, `term`, `enrollment_open` | 404 |
| `POST` | `/offerings/` | Professor/Admin | course_id, term_id (current) | 201 offering | 403, 400, 409 |
| `PATCH` | `/offerings/{id}/` | `Owner Professor/Admin` | ‏فیلدهای مجاز | 200 `offering` | 403, 404, 409 |
| `POST` | `/offerings/{id}/cancel/` | Owner Professor/Admin | — | 200 offering | 403, 404 |
| `POST` | `/offerings/{id}/restore/` | `Owner Professor/Admin` | — | ‏⁦200⁩ ⁦`offering`⁩ + ⁦`Join Code`⁩ تازه | 403, 404, 409 |
| `POST` | `/offerings/{id}/join-code/rotate/` | `Owner Professor/Admin` | — | ‏⁦200⁩ ⁦`Join Code`⁩ تازه | 403, 404 |
| `DELETE` | `/offerings/{id}/join-code/` | `Owner Professor/Admin` | — | ‏⁦204⁩؛ ثبت‌نام با کد بسته می‌شود | 403, 404 |
| `GET` | `/offerings/repeatable/` | `Professor` | — | ‏درس‌های قبلیِ قابل ارائه مجدد + آخرین ⁦`Offering`⁩ | 401 |
| `POST` | `/offerings/repeat/` | ‏⁦`Professor`⁩ صاحب ارائه مبنا | `source_offering_id`, `resource_ids`[] | ‏⁦201⁩ ارائه جدید + منابع کپی‌شده | 400 `invalid source/resource`، 403، 409 |
| `POST` | `/offerings/{id}/join/` | `Student` | `join_code` | 201 `membership` | 400 `invalid/closed`، 403 `removed`، 409 `already active` |
| `POST` | `/offerings/{id}/leave/` | ‏⁦`Student`⁩ عضو همان ارائه | — | ‏⁦200⁩ ⁦`membership`⁩ با ⁦`status`⁩=⁦`dropped`⁩ | 403, 404, 409 |
| `GET` | `/offerings/{id}/members/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`view_students`⁩ | `status`, `page` | ‏فهرست اعضا + ⁦`enrollment_source`⁩ | 403, 404 |
| `GET` | `/offerings/{id}/telegram-link/` | ‏عضو فعال/استاد صاحب ارائه/⁦`TA`⁩ تخصیص‌یافته/⁦`Admin`⁩ | — | ‏⁦`telegram_link`⁩ یا ⁦`null`⁩ | 403, 404 |
| `GET` | `/offerings/{id}/class-list/pending/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`manage_students`⁩ | `page` | ‏ورودی‌های منتظر ثبت‌نام | 403, 404 |
| `POST` | `/offerings/{id}/class-list/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`manage_students`⁩ | ‏⁦`student_numbers`⁩[] (حداکثر ۵۰۰) | ‏نتیجه پنج‌دسته‌ای پردازش | 400 `invalid input`, 403 |
| `POST` | `/memberships/{id}/remove/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`manage_students`⁩ | — | ‏⁦200⁩ ⁦`membership`⁩ با ⁦`status`⁩=⁦`removed`⁩ | 403, 404, 409 |
| `POST` | `/memberships/{id}/restore/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`manage_students`⁩ | — | ‏⁦200⁩ ⁦`membership`⁩ با ⁦`status`⁩=⁦`active`⁩ | 403, 404, 409 |
| `GET` | `/my/offerings/` | `Student/Professor` | `term` | ‏درس‌های کاربر | 401 |

دانشجو ابتدا ارائه موردنظر را از فهرست ارائه‌های قابل مشاهده پیدا می‌کند و سپس فقط از صفحه همان ارائه کد ورود را ارسال می‌کند. فرم ورود کد در داشبورد وجود ندارد و endpoint عضویت مستقیم با کد تنها تعریف نمی‌شود. مسیر موجود `POST /offerings/{id}/join/` حفظ می‌شود. جستجوی نام/کد درس در فهرست ارائه‌ها در قرارداد قابلیت عضویت تکمیل خواهد شد.

‏⁦`public-info`⁩ فقط ⁦`metadata`⁩ را برمی‌گرداند؛ مقدار ⁦`Join Code`⁩ و محتوای درس را برنمی‌گرداند. فیلد ورود کد در فرانت فقط در صورت ⁦`enrollment_open=true`⁩ نمایش داده می‌شود.

‏قواعد تکمیلی این عملیات:
- ‏⁦`DELETE /join-code/`⁩ فقط ثبت‌نام با کد را می‌بندد؛ عضویت از ⁦`Class List`⁩ همچنان مجاز است.
- ‏⁦`POST /restore/`⁩ ارائه لغوشده را فقط در ترم جاری و با ⁦`Join Code`⁩ تازه بازمی‌گرداند؛ ارائه ترم بایگانی‌شده همچنان فقط‌خواندنی است.
- ‏⁦`POST /offerings/repeat/`⁩ باید ساخت ارائه و کپی منابع انتخاب‌شده را در یک ⁦`transaction`⁩ انجام دهد؛ همه ⁦`resource_ids`⁩ باید متعلق به ⁦`source_offering_id`⁩ باشند. منابع اصلی تغییر یا حذف نمی‌شوند.
- ‏⁦`POST /leave/`⁩ فقط عضویت فعال خود دانشجو را به ⁦`dropped`⁩ تغییر می‌دهد. ⁦`POST /memberships/{id}/restore/`⁩ برای بازگردانی ⁦`removed`⁩ توسط استاد/ادمین/⁦`TA`⁩ دارای ⁦`manage_students`⁩ است؛ ⁦`dropped`⁩ از مسیر ⁦`Join Code`⁩ دوباره فعال می‌شود.
- ‏⁦`class-list/`⁩ باید نتیجه را در پنج گروه «ثبت‌نام شد»، «قبلاً عضو بود»، «منتظر ثبت‌نام»، «ردشده» و «نامعتبر» برگرداند. ایجاد ⁦`Membership`⁩ و حذف ورودی ⁦`pending`⁩ باید اتمیک باشد.

## ‏۶. اطلاعیه و منابع (⁦P1⁩)

| `Method` | `Path` | `Auth/Role` | `Input` | `Success` | ‏خطاهای مهم |
|---|---|---|---|---|---|
| `GET` | `/offerings/{id}/announcements/` | ‏عضو فعال/استاد/⁦`TA`⁩ مجاز/⁦`Admin`⁩ | `page` | ‏فهرست اطلاعیه‌ها | 403 |
| `POST` | `/offerings/{id}/announcements/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`post_announcements`⁩ | `title`, `body` | 201 `announcement` | 400, 403 |
| `PATCH` | `/announcements/{id}/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ صاحب اطلاعیه/دارای ⁦`manage_announcements`⁩ | `title/body` | 200 `announcement` | 403, 404 |
| `DELETE` | `/announcements/{id}/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ صاحب اطلاعیه/دارای ⁦`manage_announcements`⁩ | — | 204 | 403, 404 |
| `GET` | `/offerings/{id}/resources/` | ‏عضو فعال/استاد/⁦`TA`⁩ مجاز/⁦`Admin`⁩ | `category` | ‏فهرست منابع | 403 |
| `POST` | `/offerings/{id}/resources/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`manage_resources`⁩ | `title`, `url`, `description`?, `category`? | 201 `resource` | 400, 403 |
| `PATCH` | `/resources/{id}/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`manage_resources`⁩ | `fields` | 200 `resource` | 403, 404 |
| `DELETE` | `/resources/{id}/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`manage_resources`⁩ | — | 204 | 403, 404 |
| `PATCH` | `/offerings/{id}/telegram-link/` | ‏⁦`Owner Professor/Admin`⁩ یا ⁦`TA`⁩ دارای ⁦`edit_telegram`⁩ | `telegram_link` | 200 `offering` | 400, 403, 404 |

## ‏۷. پاسخ‌های نمونه

### ‏عضویت موفق

```json
{
  "id": 42,
  "offering_id": 12,
  "status": "active",
  "enrollment_source": "join_code",
  "joined_at": "2026-12-13T12:00:00Z"
}
```

### ‏کد نامعتبر

```json
{
  "code": "INVALID_JOIN_CODE",
  "message": "کد ورود معتبر نیست.",
  "field": "join_code"
}
```

### ‏کاربر بدون دسترسی

```json
{
  "code": "PERMISSION_DENIED",
  "message": "به این بخش دسترسی ندارید.",
  "field": null
}
```

## ۸. ثبت تصمیم‌ها و وضعیت قرارداد

AC-01 تا AC-11 طبق اعلام مسئول بک‌اند با فرانت توافق شده‌اند: ورود خودکار، قواعد نام کاربری، نام کامل ۱۰۰، نشست ۱۴ روزه، صفحه‌بندی ۲۰، رشته‌ها عمومی، UserSummary مشترک، Same Origin و رمز ۸ تا ۶۴ با اعتبارسنجی Django.

فایل `openapi.yaml` فعلاً فقط هفت عملیات احراز هویت و رشته‌ها را پوشش می‌دهد. Swagger پیش از پیاده‌سازی برای مشاهده قرارداد و پس از پیاده‌سازی برای تست دستی استفاده می‌شود. schema تولیدشده از DRF-Spectacular جداگانه با قرارداد مقایسه خواهد شد. سایر بخش‌های P0/P1 بدون تغییر در وضعیت پیش‌نویس باقی می‌مانند.

تصمیم‌های بازبینی فیگما نیز ثبت شدند: Pagination بیست‌تایی، نمایش یک‌باره کد دعوت و ذخیره هش، فهرست مدیریت ماسک‌شده و عضویت فقط از صفحه ارائه. سایر قراردادهای P0/P1 پیش از پیاده‌سازی همان قابلیت تکمیل می‌شوند؛ مدیریت حساب‌ها، جزئیات ارائه و فهرست قابل جستجو، حذف مجاز رشته/درس، اساتید و اطلاعات دفتر و اطلاعیه سراسری از موارد نیازمند تکمیل هستند. قابلیت‌های Should به Must ارتقا نیافته‌اند. هیچ API واقعی یا migration در این مرحله ایجاد نشده است.

</div>
