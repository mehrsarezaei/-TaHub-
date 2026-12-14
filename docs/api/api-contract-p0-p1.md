<div dir="rtl">

# ‏قرارداد ⁦API⁩ فازهای صفر و یک — ⁦TAHub⁩

‏**نسخه:** ⁦0.2⁩ · **وضعیت:** پیش‌نویس برای هماهنگی فرانت و بک · **تاریخ:** ۲۲ آذر ۱۴۰۵

‏این قرارداد قبل از پیاده‌سازی هر ⁦`endpoint`⁩ با تیم مرور می‌شود. مسیرها نسخه‌دارند و نام نهایی مسیرهای ⁦API⁩ در اولین پیاده‌سازی تثبیت می‌شود.

## ‏۱. قرارداد عمومی

- Base path: `/api/v1/`
- `Format`: `JSON`، `UTF-8.`
- ‏⁦`Authentication`⁩: ⁦`Django Session Authentication`⁩ با ⁦`Cookie`⁩ امن و ⁦`CSRF`⁩ برای درخواست‌های تغییردهنده.
- ‏خطای عمومی: ⁦`{ "code": "ERROR_CODE", "message": "...", "field": null }`⁩.
- ‏کدهای وضعیت: ⁦`200`⁩ خواندن/ویرایش موفق، ⁦`201`⁩ ایجاد، ⁦`204`⁩ حذف/خروج بدون ⁦`body`⁩، ⁦`400`⁩ ورودی نامعتبر، ⁦`401`⁩ بدون نشست، ⁦`403`⁩ دسترسی ممنوع، ⁦`404`⁩ پیدا نشد، ⁦`409`⁩ تعارض یکتایی/وضعیت.
- ‏تاریخ/زمان در ⁦`API`⁩ به ⁦`ISO-8601`⁩ و ⁦`UTC`⁩ برگردانده می‌شود. تبدیل به تقویم شمسی و منطقه تهران در ⁦`UI`⁩ انجام می‌شود.
- ‏متن ⁦`message`⁩ می‌تواند فارسی باشد؛ فرانت برای ترجمه پایدار باید از ⁦`code`⁩ استفاده کند.

## ‏۲. حساب و احراز هویت (⁦P0⁩)

| `Method` | `Path` | `Auth` | `Input` | `Success` | ‏خطاهای مهم |
|---|---|---|---|---|---|
| `POST` | `/auth/students/` | ‏عمومی | `full_name`, `student_number`, `major_id`, `password`, `password_confirm` | 201 `user summary` | 400 `invalid number/major/password`، 409 `duplicate` |
| `POST` | `/auth/professors/` | ‏عمومی | `invite_code`, `full_name`, `username`, `password`, `password_confirm` | 201 `user summary` | 400 `invalid/expired/used invite`، 409 `username` |
| `POST` | `/auth/login/` | ‏عمومی | `identifier`, `password` | 200 `user summary` + `session cookie` | 400 `invalid credentials`، 403 `inactive` |
| `POST` | `/auth/logout/` | ‏نشست | — | 204 | 401 |
| `GET` | `/auth/me/` | ‏نشست | — | 200 `id`, `full_name`, `role`, `preferred_language` | 401 |
| `GET` | `/auth/csrf/` | ‏عمومی | — | 200/`CSRF cookie` | — |

‏ورودی ⁦`login`⁩ از یک فیلد ⁦`identifier`⁩ استفاده می‌کند؛ بک‌اند بر اساس نوع حساب شماره دانشجویی یا ⁦`username`⁩ را پیدا می‌کند. پیام خطای ورود برای شناسه و رمز یکسان است.

## ‏۳. تنظیمات و مدیریت پایه (⁦P0⁩)

| `Method` | `Path` | `Auth/Role` | `Input` | `Success` | ‏خطاهای مهم |
|---|---|---|---|---|---|
| `GET` | `/majors/` | ‏عمومی | `query`, `page` | ‏فهرست رشته‌ها برای فرم ثبت‌نام | — |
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

## ‏۴. کد دعوت استاد (⁦P0⁩)

| `Method` | `Path` | `Auth/Role` | `Input` | `Success` | ‏خطاهای مهم |
|---|---|---|---|---|---|
| `GET` | `/admin/invite-codes/` | `Admin` | `status`, `page` | ‏فهرست کدها | 403 |
| `POST` | `/admin/invite-codes/` | Admin | for_name? | 201 code + expires_at | 403 |
| `POST` | `/admin/invite-codes/{id}/revoke/` | Admin | — | 200 status | 403, 409 |

‏کد خام فقط در پاسخ ایجاد و در رابط ادمین قابل نمایش است؛ بعد از آن فقط ادمین به مدیریت رکورد دسترسی دارد. کد برای استاد موردنظر خارج از سامانه ارسال می‌شود.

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

## ‏۸. مواردی که پیش از کدنویسی باید با فرانت تثبیت شوند

- ‏نام دقیق فیلدهای ⁦`JSON`⁩ و ⁦`pagination`⁩.
- ‏آیا ⁦`GET`⁩ رشته‌ها برای صفحه ثبت‌نام عمومی است یا فقط بعد از ورود.
- ‏⁦`UX`⁩ ورود خودکار پس از ثبت‌نام.
- ‏⁦`CORS`⁩/دامنه فرانت و بک و تنظیمات ⁦`Cookie/CSRF`⁩ در محیط استقرار.
- ‏⁦`schema`⁩ نهایی ⁦`OpenAPI`⁩ بعد از تثبیت سریالایزرها تولید می‌شود.

</div>
