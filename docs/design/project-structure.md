<div dir="rtl">

# ‏ساختار پیشنهادی مخزن و ماژول‌ها — ⁦TAHub⁩

‏**اصل طراحی:** ماژول برای هر حوزه کاری می‌سازیم، نه برای هر مدل دیتابیس. فایل‌ها فقط وقتی ایجاد می‌شوند که مسئولیت واقعی داشته باشند.

```text
TAHub/
├── backend/
│   ├── config/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── asgi.py
│   │   └── wsgi.py
│   ├── apps/
│   │   ├── accounts/
│   │   ├── academics/
│   │   ├── courses/
│   │   └── announcements/
│   ├── common/
│   ├── manage.py
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   │   └── ui/
│   │   ├── features/
│   │   ├── lib/
│   │   ├── hooks/
│   │   └── types/
│   └── messages/
│       ├── fa.json
│       └── en.json
├── ai-service/
├── docs/
├── compose.yml
├── .env.example
├── .gitignore
├── CONTRIBUTING.md
└── README.md
```

## ‏مسئولیت ماژول‌ها

| ‏اپ ⁦`Django`⁩ | ‏مدل‌ها/مسئولیت‌های اصلی |
|---|---|
| `accounts` | `User`، `InviteCode`، `StudentNumberSettings`، `ProfessorProfile` |
| `academics` | `Major`، `Term`، `Course` |
| `courses` | `CourseOffering`، `Membership`، `ClassListEntry`، `Resource` |
| `announcements` | `SiteAnnouncement`، `AnnouncementDismissal`، `CourseAnnouncement` |

‏ماژول‌های ⁦`assignments`⁩، ⁦`teaching_assistants`⁩، ⁦`reviews`⁩ و ⁦`ai_integration`⁩ در فازهای بعد اضافه می‌شوند.

## ‏وضعیت پیاده‌سازی و ساختار پیشنهادی داخلی یک اپ

در شاخه محلی WT-011، academics شامل Major/Term/Course و courses شامل CourseOffering/Membership و serialize.py، service.py، views.py، urls.py، tests.py و migrations است. common/session_api.py رفتار مشترک نشست، CSRF و خطا را فراهم می‌کند؛ دستورهای management/commands/seed_demo.py در accounts و seed_catalog.py در academics داده نمونه را تولید می‌کنند. announcements و مدل‌های بعدی هنوز آینده‌اند.

```text
accounts/
├── migrations/
├── tests.py
├── models.py
├── managers.py
├── backends.py
├── serialize.py
├── service.py
├── throttles.py
├── views.py
├── urls.py
├── admin.py
└── apps.py
```

‏فایل‌های ⁦`permissions.py`⁩ و ⁦`service.py`⁩ فقط وقتی اضافه می‌شوند که منطق دسترسی یا منطق کسب‌وکار به‌اندازه‌ای باشد که جدا کردنش خوانایی را بهتر کند. برای هر مدل پوشه جدا یا فایل تکراری نمی‌سازیم. برای ⁦`CRUD`⁩ ساده، ⁦`View`⁩ و ⁦`Serializer`⁩ معمولی کافی است.

## ‏توضیح موقع کدنویسی

‏هنگام شروع هر ماژول، قبل از نوشتن کد توضیح داده می‌شود:
- ‏هر فایل چه مسئولیتی دارد.
- ‏درخواست از ⁦`URL`⁩ تا ⁦`View`⁩ و ⁦`Serializer`⁩ و ⁦`ORM`⁩ چطور حرکت می‌کند.
- ‏چرا یک منطق در ⁦`View`⁩ مانده یا به ⁦`Service`⁩ منتقل شده است.
- ‏تست همان قابلیت کجا قرار می‌گیرد.

</div>
