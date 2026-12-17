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

### ‏فرانت‌اند

‏اسکلت اولیه فرانت‌اند از مخزن قبلی به پوشه ⁦`frontend/`⁩ منتقل شده است. فناوری‌های فعلی شامل ⁦`Next.js`⁩، ⁦`React`⁩، ⁦`TypeScript`⁩، ⁦`Tailwind CSS`⁩ و ⁦`shadcn/ui`⁩ هستند. صفحه ورود، داشبورد اولیه، منوی کناری و نوار بالا با داده‌های آزمایشی موجودند. این نسخه هنوز به API بک‌اند متصل نیست و تطبیق کامل با نیازمندی‌های جدید، RTL و زیرساخت ترجمه در ادامه ⁦`WT-005`⁩ انجام می‌شود.

‏اجرای محلی و صفحات اولیه توسط مسئول فرانت‌اند بررسی شده‌اند؛ در تاریخ 2026-12-17 طبق خروجی اجرای محلی مسئول فرانت‌اند، ⁦`npm run lint`⁩ و ⁦`npm run build`⁩ موفق بوده‌اند؛ کامپایل، TypeScript و تولید صفحات استاتیک نیز بدون خطا انجام شده‌اند. این انتقال به معنی تکمیل ⁦`WT-005`⁩ نیست.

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
```

‏فایل‌های محیطی، اطلاعات محرمانه، ⁦`node_modules`⁩ و خروجی ⁦`.next`⁩ نباید در Git ثبت شوند. دستورهای نصب و اجرای بک‌اند و سرویس AI پس از ایجاد کد و تأیید محیط اجرا اضافه می‌شوند.

## ‏تغییرات نسخه مستندات

‏به ⁦[CHANGELOG.md](CHANGELOG.md)⁩ مراجعه کنید.

## ‏قوانین مشارکت

‏به ⁦[CONTRIBUTING.md](CONTRIBUTING.md)⁩ مراجعه کنید.

</div>
