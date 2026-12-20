<div dir="rtl">

# راهنمای اتصال فرانت‌اند به API — TAHub (P0/P1)

**۲۹ آذر ۱۴۰۵ — تحویل بک‌اند WT-011**: ۱۵ عملیات مسیر ارائه دوم و اصلاحات محدودسازی در main ادغام شده‌اند (8694027). اتصال واقعی فرانت در 216301c و اصلاح 429 در 7caf842 آماده شد؛ مسئول فرانت موفقیت محلی را تأیید کرد. شواهد جزئی پذیرش WT-012 هنوز باید ثبت شوند. مرجع دقیق: [قرارداد 0.4.1](api-contract-p0-p1.md) و [OpenAPI](openapi.yaml).

## راه‌اندازی و داده نمونه

با main به‌روز یا شاخه فرانت همگام‌شده می‌توانید در ریشه پروژه `docker compose up -d --build` را اجرا کنید. در صورت نیاز برای داده نمونه از `docker compose exec backend python manage.py seed_demo` و `seed_catalog` استفاده کنید. مسیر جایگزین اجرای دستی با محیط مجازی:

</div>

```powershell
docker compose up -d db
cd backend
.\.venvTAHUB\Scripts\python.exe manage.py migrate
.\.venvTAHUB\Scripts\python.exe manage.py seed_demo
.\.venvTAHUB\Scripts\python.exe manage.py seed_catalog
.\.venvTAHUB\Scripts\python.exe manage.py runserver
```

<div dir="rtl">

برای seed_demo رمز آزمایشی محلی وارد کنید؛ حساب‌های پیش‌فرض demo_professor1 / demo_professor2 و دانشجوهای 40300000001 / 40300000002 با تنظیمات پیش‌فرض. خروجی واقعی دستور ملاک است. seed_catalog سه درس CS101/CS102/CS103 و ترم جاری (در صورت نبود ترم، 4051) می‌سازد. دستورها فقط DEBUG و بدون بازنویسی حساب واقعی‌اند؛ کد/رمز/کوکی را در Git یا گزارش ثبت نکنید. ارائه و عضویت را در دمو واقعی بسازید.

## تنظیم و پیاده‌سازی فرانت

- در frontend/.env.local مقدار NEXT_PUBLIC_AUTH_MODE=api و NEXT_PUBLIC_DEMO_AUTH=0؛ npm run dev؛ مبدأ ثابت localhost:3000. پراکسی Next روی همان دستگاه به 127.0.0.1:8000 می‌رود.
- در حالت API واقعی، `frontend/src/lib/api/courses.ts` و `live-courses.tsx` داده‌های واقعی ترم، درس، ارائه و عضویت را دریافت می‌کنند. کلاینت نشست در `frontend/src/lib/auth/session.ts` و transport مشترک در `frontend/src/lib/api/client.ts` است. حالت preview و تمرین مستقل `npm run dev:mock` همچنان جدا در دسترس‌اند.
- course و term و offering شناسه عددی دارند. course.name و professor.full_name متن واقعی سرور است؛ نه کلید ترجمه mock. کد ترم چهاررقمی مثل 4051 و کد عضویت شش کاراکتر است. owner و joined بولی است. enrollment_open را از پاسخ واقعی بخوانید؛ مقدار ثابت true نگذارید.
- استاد در فرم ساخت، GET terms و courses را فراخوانی کند و id ترم جاری و درس را در POST offerings بفرستد. ادمین (در صورت استفاده) professor_id الزامی دارد؛ استاد آن را نمی‌فرستد. پاسخ 201 دارای id و join_code است.
- فهرست درس‌ها GET offerings؛ جزئیات عمومی GET offerings/{id}/public-info؛ عضویت POST offerings/{id}/join با join_code؛ فهرست شخصی GET my/offerings؛ فهرست اعضا GET offerings/{id}/members فقط استاد مالک/ادمین.
- برای دریافت دوباره کد مالک از my/offerings استفاده کنید. در پاسخ فهرست عمومی و public-info هرگز join_code نیست. پاسخ دانشجو در my/offerings نیز join_code و student_count ندارد. فهرست اعضا id عضویت و user_id کاربر دارد. هر صفحه ۲۰ رکورد؛ next/previous می‌تواند null باشد.
- error.code را به پیام en/fa نگاشت کنید؛ 409 DUPLICATE_OFFERING و ALREADY_JOINED متفاوت‌اند؛ 400 INVALID_JOIN_CODE و ENROLLMENT_CLOSED نیز متفاوت‌اند. نمونه کامل خطاها در قرارداد است.
- عضویت: HTTP 429 با code=RATE_LIMITED و field=null؛ حدود ۱۰ درخواست در دقیقه برای هر دانشجو در مجموع ارائه‌ها. پیام انتظار فارسی/انگلیسی نمایش داده شود؛ اگر Retry-After موجود است زمان انتظار را رعایت کنید و درخواست را خودکار تکرار نکنید. ساختار درخواست و دیگر پاسخ‌ها بدون تغییر است. فرانت در 7caf842 پیام محلی‌شده و توقف موقت دکمه را پیاده کرده است؛ در نبود هدر، انتظار ۶۰ ثانیه‌ای اعمال می‌شود.

## نشست و CSRF

Cookie با credentials: include؛ از Same Origin و پراکسی استفاده کنید. GET auth/csrf سپس X-CSRFToken برای POST؛ بعد ورود/ثبت‌نام توکن تازه بگیرید. 401 یعنی ورود مجدد، 403 ممکن است CSRF_FAILED یا FORBIDDEN/MEMBERSHIP_REMOVED باشد. تولیدی HTTPS و تنظیمات جدا لازم دارد.

## تست پذیرش واقعی

۱. ورود استاد، دریافت ترم و درس و ساخت ارائه (201). در نشست جدا، دانشجوی غیرعضو public-info را ببیند و کد خام را نبیند.
۲. در همان نشست دانشجو و در نشست استاد دیگر، GET members باید 403 باشد؛ استاد مالک 200. دانشجو حتی پس از عضویت مجاز به مشاهده فهرست اعضا نیست.
۳. دانشجو کد اشتباه 400، درست 201، تکراری 409؛ پس از refresh و ورود مجدد my/offerings همان id را داشته باشد. در PostgreSQL تنها یک Membership بررسی شود.
۴. logout و me=401؛ ورود/ثبت‌نام واقعی، نشست و CSRF را نیز ثبت کنید.
۵. روی حساب آزمایشی، با کد اشتباهِ دارای قالب معتبر، محدودیت 429 و توقف دکمه تا پایان Retry-After را بررسی کنید. درخواست خودکار ارسال نشود.
۶. تمرین Mock با npm run dev:mock جایگزین این تست نیست. بازبینی فیگما به بعد از ارائه موکول شده است. مدیریت کامل ترم/درس، تغییر کد، Class List و بقیه P1 خارج از نسخه دموی حاضر است و هنوز انجام نشده.

فایل schema-generated.yaml جدید ارسالی ۱۵ عملیات و پاسخ 429 عضویت را تأیید می‌کند. قرارداد 0.4.1 مجموعه مسیر/متد و وضعیت‌های HTTP را با آن تطبیق داده؛ schema مجدداً تولیدشده نوع boolean را برای owner در هر دو ساختار پاسخ تأیید می‌کند. اعتبارسنجی مستقل کامل استاندارد OpenAPI انجام نشده است.

</div>
