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
- [Work Tasks](docs/planning/work-tasks-p0-p1.md)
- [Open Decisions](docs/planning/open-decisions.md)
- [Test Plan](docs/testing/test-plan-p0-p1.md)

## ‏نمودارها

‏[فهرست نمودارها با سه فرمت ⁦draw.io⁩، ⁦PNG⁩ و ⁦Mermaid⁩](docs/design/diagrams/README.md)

## ‏وضعیت توسعه

‏این مخزن، نسخه جدید است و کد پروژه قبلی صرفاً مرجع بررسی و استفاده مجدد از بخش‌های مناسب خواهد بود. این بسته فعلاً شامل مستندات است؛ دستورهای نصب، اجرا، تست، استقرار و لینک دمو پس از ایجاد کد و تأیید محیط اجرا اضافه می‌شوند. هیچ اطلاعات محرمانه‌ای را ⁦`commit`⁩ نکنید.

## ‏تغییرات نسخه مستندات

‏به ⁦[CHANGELOG.md](CHANGELOG.md)⁩ مراجعه کنید.

## ‏قوانین مشارکت

‏به ⁦[CONTRIBUTING.md](CONTRIBUTING.md)⁩ مراجعه کنید.

</div>
## راه‌اندازی بک‌اند (Backend Setup)

### پیش‌نیازها

- Python 3.13
- Docker Desktop
- Docker Compose
- Git

### ۱. دریافت پروژه

```bash
git clone <repository-url>
cd TAHub
```

### ۲. تنظیم متغیرهای محیطی

فایل `.env.example` را کپی کرده و نام نسخه کپی‌شده را به `.env` تغییر دهید.

مقادیر محرمانه و تنظیمات محلی را در فایل `.env` وارد کنید.

فایل `.env` نباید در Git ثبت شود.

### ۳. اجرای PostgreSQL

برای اجرای دیتابیس:

```bash
docker compose up -d db
```

بررسی وضعیت:

```bash
docker compose ps
```

### ۴. اجرای بک‌اند به‌صورت محلی

وارد پوشه backend شوید:

```bash
cd backend
```

فعال‌سازی محیط مجازی در Windows PowerShell:

```powershell
.\.venvTAHUB\Scripts\Activate.ps1
```

نصب وابستگی‌ها:

```bash
python -m pip install -e ".[dev]"
```

بررسی پروژه:

```bash
python manage.py check
```

اجرای سرور:

```bash
python manage.py runserver
```

آدرس توسعه:

`http://127.0.0.1:8000/`

### ۵. اجرای کامل بک‌اند با Docker

از ریشه پروژه اجرا کنید:

```bash
docker compose up -d --build
```

بررسی سرویس‌ها:

```bash
docker compose ps
```

مشاهده لاگ بک‌اند:

```bash
docker compose logs -f backend
```

بررسی تنظیمات Django:

```bash
docker compose exec backend python manage.py check
```

### ۶. توقف سرویس‌ها

```bash
docker compose down
```

این دستور کانتینرها را متوقف می‌کند، اما Volume دیتابیس را حفظ می‌کند.

از دستور `docker compose down -v` با احتیاط استفاده کنید؛ زیرا Volume دیتابیس را نیز حذف می‌کند.

### نکته توسعه

در حال حاضر Dockerfile برای محیط توسعه تنظیم شده است و از Django Development Server استفاده می‌کند. برای محیط Production باید تنظیمات اجرای جداگانه تعریف شود.