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

‏در WT-007 طبق گزارش توسعه محلی، اپ‌های accounts و academics شامل مدل‌ها، migrationها و فایل تنظیم اپ هستند؛ UserManager در accounts/managers.py و تست‌های فعلی در accounts/tests.py قرار دارند. ساختار زیر هدف توسعه است، نه فهرست فایل‌های موجود؛ serializers، views و urls برای API واقعی در WT-008 تکمیل می‌شوند. پوشه tests فقط در صورت نیاز به تفکیک تست‌ها ایجاد می‌شود.

```text
accounts/
├── migrations/
├── tests/
│   ├── test_registration.py
│   └── test_authentication.py
├── models.py
├── serializers.py
├── views.py
├── urls.py
├── admin.py
└── apps.py
```

‏فایل‌های ⁦`permissions.py`⁩ و ⁦`services.py`⁩ فقط وقتی اضافه می‌شوند که منطق دسترسی یا منطق کسب‌وکار به‌اندازه‌ای باشد که جدا کردنش خوانایی را بهتر کند. برای هر مدل پوشه جدا یا فایل تکراری نمی‌سازیم. برای ⁦`CRUD`⁩ ساده، ⁦`View`⁩ و ⁦`Serializer`⁩ معمولی کافی است.

## ‏توضیح موقع کدنویسی

‏هنگام شروع هر ماژول، قبل از نوشتن کد توضیح داده می‌شود:
- ‏هر فایل چه مسئولیتی دارد.
- ‏درخواست از ⁦`URL`⁩ تا ⁦`View`⁩ و ⁦`Serializer`⁩ و ⁦`ORM`⁩ چطور حرکت می‌کند.
- ‏چرا یک منطق در ⁦`View`⁩ مانده یا به ⁦`Service`⁩ منتقل شده است.
- ‏تست همان قابلیت کجا قرار می‌گیرد.

</div>
