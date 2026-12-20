<div dir="rtl">

# TAHub — New Version

‏نسخه بازطراحی‌شده ⁦`TAHub`⁩ با ⁦`Django`⁩، ⁦`Django REST Framework`⁩، ⁦`PostgreSQL`⁩ و ⁦`Next.js`⁩.

## ‏ساختار مخزن

- ‏⁦`backend/`⁩ — ⁦`Django API`⁩ و ماژول‌های دامنه‌ای
- ‏⁦`frontend/`⁩ — ⁦`Next.js`⁩، ⁦`React`⁩ و ⁦`shadcn/ui`⁩
- ‏⁦`ai-service/`⁩ — سرویس ⁦`AI`⁩ قبلی، پس از بررسی سازگاری
- ‏⁦`docs/`⁩ — نیازمندی‌ها، طراحی، ⁦`API`⁩، ⁦`ADR`⁩، برنامه‌ریزی و تست

## ‏اسناد اصلی

- ‏[فهرست کامل مستندات](docs/README.md)
- [Architecture Decision Records](docs/adr.md)

- [MVP](docs/requirements/mvp.md)
- [Business Rules](docs/requirements/business-rules.md)
- [Functional Requirements](docs/requirements/functional-requirements-p0-p1.md)
- [User Stories](docs/requirements/user-stories-p0-p1.md)
- [Access Matrix](docs/requirements/access-matrix.md)
- [ERD Notes](docs/requirements/erd-p0-p1.md)
- [Architecture](docs/design/architecture.md)
- [Project Structure](docs/design/project-structure.md)
- [Technology Stack](docs/design/technology-stack.md)
- [API Contract](docs/api/api-contract-p0-p1.md)
- [Frontend API Integration](docs/api/frontend-integration.md)
- [Documentation Reconciliation](docs/planning/documentation-sync-2026-12-17.md)
- [Work Tasks](docs/planning/work-tasks-p0-p1.md)
- [Open Decisions](docs/planning/open-decisions.md)
- [Test Plan](docs/testing/test-plan-p0-p1.md)

## ‏نمودارها

‏[فهرست نمودارها با سه فرمت ⁦draw.io⁩، ⁦PNG⁩ و ⁦Mermaid⁩](docs/design/diagrams/README.md)

## ‏وضعیت توسعه

‏زیرساخت Django، DRF، PostgreSQL و Docker Compose و هفت عملیات WT-008 در main ثبت شده‌اند. بک‌اند WT-010/011 با چهار مدل جدید، هشت عملیات دیگر و داده نمونه قابل تکرار در main ادغام شده است (9c82555). مسئول بک‌اند تکمیل تست‌های هم‌زمانی و محدودسازی عضویت را گزارش کرده؛ ادغام اصلاحات جدید و پذیرش مرورگری هنوز باز است.

### ‏فرانت‌اند

‏اسکلت اولیه فرانت‌اند از مخزن قبلی به پوشه ⁦`frontend/`⁩ منتقل شده است. فناوری‌های فعلی شامل ⁦`Next.js`⁩، ⁦`React`⁩، ⁦`TypeScript`⁩، ⁦`Tailwind CSS`⁩ و ⁦`shadcn/ui`⁩ هستند. صفحه ورود، داشبورد اولیه، منوی کناری و نوار بالا با داده‌های آزمایشی موجودند. UI و زیرساخت ترجمه در main موجودند؛ اتصال واقعی در شاخه WT-011 آماده شده و مسئول فرانت موفقیت محلی آن را تأیید کرده است.

‏**به‌روزرسانی WT-005.03 (۱۷ دسامبر ۲۰۲۶):** در شاخه ⁦`feature/WT-005-rtl-foundation`⁩ تنظیمات پایه فارسی و RTL شامل ⁦`lang=fa`⁩، ⁦`dir=rtl`⁩، حالت RTL برای ⁦`shadcn/ui`⁩ و حاشیه جهت‌پذیر سایدبار آماده شده است. راهنمای اختصاصی در ⁦[`frontend/README.md`](frontend/README.md)⁩ بازنویسی شده است. زیرساخت ترجمه با next-intl و فایل‌های فارسی و انگلیسی آماده شده است؛ فارسی فعلاً زبان ثابت است و تغییر زبان در زمان اجرا، فونت فارسی نهایی باقی مانده‌اند. در WT-005.04 نمونه تنظیم آدرس API و کلاینت مشترک JSON آماده شده‌اند؛ اتصال واقعی هنوز انجام نشده است. راهنمای تنظیم محیط در frontend/README.md آمده است. تست‌های Lint و Build طبق گزارش مسئول فرانت روی d8d73fa و a821f50 موفق بوده‌اند. تست مستقل کلاینت با fetch آزمایشی روی ff7cc80 موفق بود (۹ از ۹ شامل تست والد)؛ Lint و Build نهایی نیز موفق بودند. این تغییرات در شاخه WT-005 آماده و سپس در main ادغام شدند و QA بصری و اتصال واقعی همچنان جدا هستند.

‏اجرای محلی و صفحات اولیه توسط مسئول فرانت‌اند بررسی شده‌اند؛ در تاریخ 2026-12-17 طبق خروجی اجرای محلی مسئول فرانت‌اند، ⁦`npm run lint`⁩ و ⁦`npm run build`⁩ موفق بوده‌اند؛ کامپایل، TypeScript و تولید صفحات استاتیک نیز بدون خطا انجام شده‌اند. زیرساخت WT-005 در main ادغام شده است؛ اتصال واقعی و تطبیق بصری کامل در مراحل بعد انجام می‌شوند.

‏**به‌روزرسانی ۲۸ آذر ۱۴۰۵:** رابط ورود و ثبت‌نام WT-009 در main با کامیت `a3e32b8` ادغام شده است. شاخه `feature/WT-011-course-pages` در زمان بررسی روی `c894f80`، در زمان آن بررسی هفت کامیت جلوتر از main و هنوز ادغام‌نشده بود. کلاینت احراز هویت، نشست و انتخاب رشته در آن شاخه برای اتصال آزمایشی آماده‌اند؛ صفحات درس و عضویت از داده نمونه و سرور Mock استفاده می‌کنند. موفقیت Mock به معنای اتصال به Django یا PostgreSQL نیست. قرارداد واقعی همچنان مبنای توسعه است؛ مجوز انتشار فونت یکان و تست اتصال واقعی باقی‌اند.

‏**به‌روزرسانی ۲۹ آذر ۱۴۰۵:** main روی `9a58ea9` شامل WT-007 و WT-008 است. WT-011 فرانت همچنان ۷ کامیت اختصاصی و ۱۲ کامیت عقب‌ماندگی از main دارد. مهرسا باید پس از همگام‌سازی، در حالت API واقعی و با بک‌اند محلی روی پورت 8000 تست کند؛ [راهنمای اتصال](docs/api/frontend-integration.md). تست دستی فهرست چهار رشته گزارش شد؛ اتصال رابط گرافیکی هنوز بررسی نشده است.

‏**به‌روزرسانی WT-010/011 — ۲۹ آذر ۱۴۰۵:** مسیر بک‌اند ارائه دوم (ترم/درس، ساخت ارائه، عضویت و فهرست اعضا) آماده تحویل است. بازبینی بیشتر Figma طبق تصمیم تیم تا بعد از ارائه به تعویق افتاد؛ فرانت 7caf842 اتصال واقعی درس‌ها و مدیریت محدودیت عضویت را آماده کرده است؛ موفقیت محلی طبق گزارش FE و ثبت جزئیات پذیرش در WT-012 باقی است. محدودسازی عضویت: ۱۰ درخواست در دقیقه برای هر دانشجو در مجموع ارائه‌ها، با پاسخ 429/RATE_LIMITED؛ سقف محلی تقریبی است. برای اتصال، [راهنمای فرانت](docs/api/frontend-integration.md) را ببینید.

### ‏اجرای محلی فرانت‌اند

‏پیش‌نیاز: ⁦`Node.js`⁩ سازگار با نسخه ⁦`Next.js`⁩ پروژه و ⁦`npm`⁩. از ریشه مخزن اجرا کنید:

```bash
cd frontend
npm ci
npm run dev
```

‏آدرس‌های محلی: [صفحه اصلی](http://localhost:3000)، [ورود](http://localhost:3000/login) و [داشبورد](http://localhost:3000/dashboard).

‏برای بررسی سلامت، در پوشه ⁦`frontend/`⁩ اجرا کنید:

```bash
npm run lint
npm run build
npm run test:api
```

‏فایل‌های محیطی، اطلاعات محرمانه، ⁦`node_modules`⁩ و خروجی ⁦`.next`⁩ نباید در Git ثبت شوند. دستورهای نصب و اجرای بک‌اند در بخش بعد آمده‌اند؛ راهنمای سرویس AI پس از بررسی سازگاری اضافه می‌شود.

## راه‌اندازی بک‌اند (Backend Setup)

### پیش‌نیازها

- Python 3.13 (برای اجرای محلی)
- Git و Docker Desktop با Docker Compose
- VS Code (پیشنهادی)

### ۱. تنظیم محیط

از ریشه مخزن، فایل `.env.example` را به `.env` کپی کنید. رمز واقعی دیتابیس و کلید محرمانه Django را فقط در `.env` قرار دهید. برای توسعه، `DEBUG=True` و `ALLOWED_HOSTS=localhost,127.0.0.1` مناسب است. فایل `.env` نباید وارد Git شود.

اگر پورت 5432 روی میزبان اشغال است، فقط `POSTGRES_PORT` را در `.env` (مثلاً به 5435) تغییر دهید. پورت داخلی کانتینر 5432 باقی می‌ماند.

### ۲. اجرای محلی در ویندوز (PowerShell)

از ریشه مخزن (اگر `.env` از قبل وجود دارد، دستور اول را رد کنید):

</div>

```powershell
Copy-Item .env.example .env
cd backend
py -3.13 -m venv .venvTAHUB
.\.venvTAHUB\Scripts\python.exe -m pip install -e ".[dev]"
.\.venvTAHUB\Scripts\python.exe -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

<div dir="rtl">

دستور کپی را فقط وقتی اجرا کنید که `.env` وجود ندارد. کلید تولیدشده را در `SECRET_KEY` فایل `.env` ریشه قرار دهید و رمز دیتابیس را تنظیم کنید. در VS Code مفسر `backend/.venvTAHUB/Scripts/python.exe` را انتخاب کنید.

</div>

```powershell
cd ..
docker compose up -d db
docker compose ps
cd backend
.\.venvTAHUB\Scripts\python.exe -m pip check
.\.venvTAHUB\Scripts\python.exe manage.py check
.\.venvTAHUB\Scripts\python.exe manage.py shell -c "from django.db import connection; connection.ensure_connection(); print('Database connected successfully')"
.\.venvTAHUB\Scripts\python.exe manage.py migrate
.\.venvTAHUB\Scripts\python.exe manage.py runserver
```

<div dir="rtl">

آدرس توسعه: [http://127.0.0.1:8000/](http://127.0.0.1:8000/). برای توقف سرور محلی از `Ctrl+C` استفاده کنید.

### ۳. اجرای کامل با Docker Compose

ابتدا سرور محلی را متوقف کنید تا پورت 8000 آزاد باشد. از ریشه مخزن و پس از تنظیم `.env` اجرا کنید:

</div>

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose exec backend python manage.py check
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py shell -c "from django.db import connection; connection.ensure_connection(); print('Database connected successfully')"
```

<div dir="rtl">

در Docker، بک‌اند با نام سرویس `db` و پورت داخلی 5432 به دیتابیس متصل می‌شود. برای مشاهده لاگ و توقف سرویس‌ها:

</div>

```powershell
docker compose logs --tail=50 backend
docker compose down
```

<div dir="rtl">

دستور `down` داده‌های Volume را حفظ می‌کند؛ از `down -v` برای توقف معمول استفاده نکنید، زیرا Volume و داده‌های دیتابیس را حذف می‌کند.

### ۴. مستندات API و Swagger

در محیط توسعه (`DEBUG=True`)، پس از اجرای بک‌اند، مسیرهای مستندات عبارت‌اند از:

| مسیر | کاربرد |
|---|---|
| `/api/contract/` | Swagger قرارداد توافق‌شده |
| `/api/contract/schema/` | فایل OpenAPI قرارداد |
| `/api/docs/` | Swagger تولیدی DRF-Spectacular |
| `/api/schema/` | Schema تولیدشده از کد Django |

در Docker از `http://127.0.0.1:8000` استفاده کنید. برای اجرای محلی هم‌زمان با کانتینر بک‌اند یا در صورت اشغال پورت 8000، از پوشه `backend` اجرا کنید:

</div>

```powershell
.\.venvTAHUB\Scripts\python.exe manage.py runserver 8001
```

<div dir="rtl">

در این حالت آدرس پایه محلی `http://127.0.0.1:8001` است. برای اعتبارسنجی قرارداد، از پوشه `backend` و پس از نصب وابستگی‌های توسعه اجرا کنید:

</div>

```powershell
.\.venvTAHUB\Scripts\python.exe -m openapi_spec_validator ../docs/api/openapi.yaml
```

<div dir="rtl">

Contract Swagger نسخه 0.4.1 قرارداد، شامل ۱۵ عملیات P0 و مسیر اصلی P1 دمو است. Live Swagger مسیرهای واقعی Django را می‌نمایاند. نسخه schema تولیدشده توسط BE بررسی شد؛ نوع owner در هر دو ساختار پاسخ boolean است؛ پاسخ 429 عضویت هم در schema جدید تأیید شده است. سایر امکانات P1 در Markdown پیش‌نویس باقی‌اند.

### ۵. وضعیت فعلی و محدودیت‌ها

- پس از دریافت کد WT-007 که `AUTH_USER_MODEL` و migration اولیه کاربر را دارد، دستورهای `migrate` بالا را اجرا کنید. اگر هنوز روی نسخه قبل از WT-007 هستید، ابتدا کد آن را دریافت کنید؛ اگر دیتابیس قدیمی دارای migration کاربر پیش‌فرض است، پیش از هر تغییر از داده پشتیبان بگیرید و وضعیت migration را بررسی کنید. داده را خودسرانه حذف نکنید.
- بررسی تنظیمات و اتصال دیتابیس، تست زیرساخت است و به معنای تکمیل تست‌های احراز هویت یا قابلیت‌های محصول نیست.
- Dockerfile فعلی برای توسعه و با Django `runserver` است؛ پیکربندی Production و HTTPS بعداً انجام می‌شود.
- قرارداد 0.4.1: هفت عملیات قبلی و هشت عملیات مسیر درس؛ کد ترم چهار رقم با رقم آغازین ۲ تا ۹. اتصال واقعی فرانت آماده و تست پذیرش نهایی باقی است.
- فرانت RTL، `next-intl` و UI ثبت‌نام/ورود در main هستند؛ محافظت Route و مدیریت نشست در شاخه WT-011 آماده‌اند؛ ورود واقعی طبق گزارش FE موفق و ثبت شواهد کامل WT-012 باقی است.
- پس از migration از پوشه backend، دستور test -v 2 را با مفسر محیط مجازی اجرا کنید (۱۰۵ تست پایه موفق؛ پس از افزودن ۲ تست هم‌زمانی و ۳ تست محدودسازی، مجموع مورد انتظار ۱۱۰ تست است؛ BE موفقیت مرحله را گزارش کرده ولی لاگ تعداد نهایی و اجرای مستقل در دسترس نیست). برای داده دمو فقط در توسعه از seed_demo و seed_catalog استفاده کنید. رمزها/کدها را commit نکنید. امکانات دیگر P1 و Production باقی‌اند.

## ‏تغییرات نسخه مستندات

‏به ⁦[CHANGELOG.md](CHANGELOG.md)⁩ مراجعه کنید.

## ‏قوانین مشارکت

‏به ⁦[CONTRIBUTING.md](CONTRIBUTING.md)⁩ مراجعه کنید.

</div>
