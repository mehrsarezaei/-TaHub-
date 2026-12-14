<div dir="rtl">

# ‏معماری سیستم (نسخهٔ هدف) — ⁦TAHub⁩

[Editable draw.io](system-architecture.drawio) · [PNG](system-architecture.png)

![نمای ثابت نمودار](system-architecture.png)

## ‏نمای ⁦Mermaid⁩

```mermaid
flowchart LR
    browser["مرورگر کاربر<br/>دانشجو / استاد / ادمین"]
    frontend["Next.js Frontend<br/>React + TypeScript<br/>shadcn/ui · i18n · RTL/LTR"]
    backend["Django REST API<br/>Session Authentication · DRF<br/>Modular Monolith"]
    database[("PostgreSQL<br/>داده‌های پایدار")]
    subgraph existing_ai["Existing AI service — unchanged"]
    ai["Python / FastAPI · RAG"]
    ai_sqlite["Internal storage: existing SQLite file + PDF cache<br/>Not a separate deployed DB server"]
    end
    storage[("File Storage<br/>PDF / جزوه خصوصی<br/>در فازهای فایل")]
    modules["ماژول‌های درون Django<br/>accounts · academics · courses<br/>announcements · assignments<br/>TA · reviews · ai_integration"]
    browser -->|"HTTPS"| frontend
    frontend <-->|"JSON API + Session Cookie / CSRF"| backend
    modules <-->|"Django ORM / SQL"| database
    modules <-.->|"Internal HTTP API (future)"| ai
    modules <-.->|"Private file access (future)"| storage
    backend <-->|"درون همان برنامه Django"| modules
    ai <-->|"Chunks + embeddings + job/cache data"| ai_sqlite
```

‏دیتابیس اصلی برنامه ⁦`PostgreSQL`⁩ است. فایل ⁦`SQLite`⁩ داخلی سرویس موجود صرفاً برای نمایش وضعیت فعلی آمده است؛ تصمیم درباره انتقال یا ادغام ذخیره‌سازی هوش مصنوعی به آینده موکول شده و هیچ تغییری در سرویس اعمال نشده است.

</div>
