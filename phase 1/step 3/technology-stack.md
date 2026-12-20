<div dir="rtl">

# ‏فناوری‌های منتخب و دلیل انتخاب آن‌ها — ⁦TAHub⁩

‏**نسخه:** ⁦1.2⁩ · **وضعیت:** مبنای توافق تیم · **تاریخ:** ۲۵ آذر ۱۴۰۵

| ‏لایه | ‏انتخاب | ‏وضعیت / دلیل |
|---|---|---|
| `Backend Language` | `Python` | ‏انتخاب تیم؛ با سرویس ⁦`AI`⁩ موجود هم‌زبان است. |
| `Backend Framework` | `Django` | ‏مناسب مدیریت حساب، ⁦`ORM`⁩، پنل ادمین و توسعه سریع. |
| `REST API` | `Django REST Framework` | ‏⁦`Serializer`⁩، ⁦`Permission`⁩ و رابط‌های ⁦API⁩ استاندارد. |
| `Authentication` | `Django Authentication` + `Session` | ‏استفاده از سازوکار آماده؛ عدم ساخت سیستم رمز/نشست از صفر. |
| `Database` | `PostgreSQL` | ‏روابط، ⁦`constraint`⁩، ⁦`transaction`⁩ و سازگاری با ⁦`Django`⁩. |
| `Frontend` | `React` + `Next.js` | ‏انتخاب تیم برای رابط و ⁦`routing`⁩. |
| `Language` | `TypeScript` | ‏پیشنهاد برای کاهش خطاهای نوع داده در فرانت. |
| `UI` | `shadcn/ui` | ‏انتخاب تیم برای کامپوننت‌های قابل سفارشی‌سازی. |
| `CSS` | `Tailwind CSS` | ‏همراه رایج ⁦`shadcn/ui`⁩؛ انتخاب پیشنهادی. |
| `i18n` | `next-intl` 4.17.4 | ‏توسط FE در WT-005 انتخاب شد؛ فرهنگ‌های فارسی و انگلیسی وجود دارند، تغییر زبان در زمان اجرا هنوز باقی است. |
| `API Schema` | `OpenAPI` | Contract First؛ Swagger UI برای نمایش قرارداد قبل از پیاده‌سازی و تست دستی بعد از آن؛ drf-spectacular برای تولید schema از کد. |
| `Backend Tests` | `pytest` + `pytest-django` | ‏تست واحد و ⁦`API`⁩. |
| `Frontend/E2E Tests` | `Playwright` | ‏پیشنهاد برای مسیرهای اصلی؛ اولویت بعد از تست ⁦`API`⁩. |
| `AI` | ‏⁦`FastAPI`⁩ + ⁦`Python`⁩، ⁦`Gemini`⁩، ⁦`SQLite`⁩ داخلی برای ⁦`RAG`⁩ | ‏سرویس موجود پروژه قبلی؛ ابتدا تست ⁦`runtime`⁩ و اتصال داخلی، بازنویسی فقط در صورت نیاز. |
| `Local Environment` | `Docker Compose` | ‏اجرای یکسان ⁦`PostgreSQL`⁩ و سرویس‌ها برای سه نفر. |
| `Version Control` | `Git` + `GitHub` | ‏⁦`Feature Branch`⁩ محلی، ⁦`Merge Commit`⁩ و ⁦`Tag`⁩ ارائه. |
| `CI` | `GitHub Actions` | ‏اجرای ⁦`lint/test`⁩ روی نسخه ادغام‌شده، در صورت آماده بودن. |
| `Cache` | ‏فعلاً ندارد | ‏نیاز فعلی اثبات نشده است. |
| `Background Jobs` | ‏فعلاً ندارد | ‏⁦`Celery/Redis`⁩ فقط در صورت نیاز واقعی فازهای آینده. |
| `File Storage` | ‏⁦`Local`⁩ در توسعه؛ ⁦`provider`⁩ نهایی بعداً | ‏فایل خصوصی باید از ⁦`endpoint`⁩ دارای ⁦`permission`⁩ عبور کند. |

## ‏مواردی که فعلاً انتخاب نمی‌کنیم

‏⁦`Redis`⁩، ⁦`Celery`⁩، ⁦`Kubernetes`⁩، ⁦`Microservices`⁩، ⁦`GraphQL`⁩، ⁦`JWT`⁩، سیستم اختصاصی احراز هویت و زیرساخت مانیتورینگ سازمانی در نسخه دانشگاهی لازم نیستند.

</div>
