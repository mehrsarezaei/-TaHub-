<div dir="rtl">

# ‏نمودار روابط موجودیت‌ها (فازهای صفر و یک) — ⁦TAHub⁩

[Editable draw.io](erd-p0-p1.drawio) · [PNG](erd-p0-p1.png)

![نمای ثابت نمودار](erd-p0-p1.png)

## ‏نمای ⁦Mermaid⁩

```mermaid
erDiagram
    USER {
        int id PK
        string role ": student/professor/admin"
        string full_name
        string student_number UK "UK?"
        string released_student_number "?"
        string username UK "case-insensitive; nullable"
        int major_id FK "FK?"
        string email UK "UK? (nullable)"
        string preferred_language "= fa"
        boolean is_active
        string password "(Django hash)"
    }
    MAJOR {
        int id PK
        string name UK "UK"
    }
    STUDENT_NUMBER_SETTINGS {
        int id PK "(singleton)"
        int digits ": 4..20, default 11"
        int min_year ": default 397"
        int max_year ": default 410"
    }
    INVITE_CODE {
        int id PK
        string code_hash UK "non-recoverable"
        string code_suffix "last 4 chars"
        string for_name "? (admin note)"
        int created_by FK "FK → USER"
        int used_by FK,UK "OneToOne? → USER"
        datetime expires_at
        datetime used_at "?"
        datetime revoked_at "?"
    }
    PROFESSOR_PROFILE {
        int user_id PK,FK "→ USER"
        string building "?"
        string room "?"
        string availability "?"
        string email "?"
        string phone "?"
        string telegram "?"
        string website "?"
        string note "?"
        datetime updated_at
    }
    SITE_ANNOUNCEMENT {
        int id PK
        int created_by FK "FK → USER"
        string title
        string body
        boolean is_active
        datetime created_at
    }
    TERM {
        int id PK
        string code UK "UK"
        boolean is_active
    }
    COURSE {
        int id PK
        string code UK "UK"
        string name
    }
    COURSE_OFFERING {
        int id PK
        int course_id FK "FK → COURSE"
        int term_id FK "FK → TERM"
        int professor_id FK "FK → USER"
        string join_code UK "UK?"
        string telegram_link "?"
        boolean is_cancelled
        datetime created_at
    }
    ANNOUNCEMENT_DISMISSAL {
        int user_id PK,FK "→ USER"
        int announcement_id PK,FK "→ SITE_ANNOUNCEMENT"
        datetime dismissed_at
    }
    MEMBERSHIP {
        int id PK
        int offering_id FK "FK"
        int user_id FK "FK"
        string status ": active/dropped/removed"
        string enrollment_source
        datetime joined_at
        datetime status_changed_at
    }
    CLASS_LIST_ENTRY {
        int id PK
        int offering_id FK "FK"
        string student_number
        datetime created_at
    }
    COURSE_ANNOUNCEMENT {
        int id PK
        int offering_id FK "FK"
        int author_id FK "FK → USER"
        string title
        string body
        datetime created_at
        datetime updated_at
    }
    RESOURCE {
        int id PK
        int offering_id FK "FK"
        int created_by FK "FK → USER"
        int source_resource_id FK "FK? → RESOURCE"
        string title
        string url
        string description "?"
        string category "?"
        datetime created_at
        datetime updated_at
    }
    MAJOR |o--o{ USER : "has students"
    USER ||--o{ INVITE_CODE : "creates"
    USER ||--o| PROFESSOR_PROFILE : "has"
    USER ||--o{ SITE_ANNOUNCEMENT : "posts"
    USER ||--o{ ANNOUNCEMENT_DISMISSAL : "has"
    SITE_ANNOUNCEMENT ||--o{ ANNOUNCEMENT_DISMISSAL : "has"
    COURSE ||--o{ COURSE_OFFERING : "has"
    TERM ||--o{ COURSE_OFFERING : "has"
    USER ||--o{ COURSE_OFFERING : "professor"
    COURSE_OFFERING ||--o{ MEMBERSHIP : "has"
    USER ||--o{ MEMBERSHIP : "has"
    COURSE_OFFERING ||--o{ CLASS_LIST_ENTRY : "has"
    COURSE_OFFERING ||--o{ COURSE_ANNOUNCEMENT : "has"
    USER ||--o{ COURSE_ANNOUNCEMENT : "author"
    COURSE_OFFERING ||--o{ RESOURCE : "has"
    USER ||--o{ RESOURCE : "creator"
    RESOURCE |o--o{ RESOURCE : "source"
    USER |o--o| INVITE_CODE : "used_by"
```

‏قیود ترکیبی و توضیحات کامل: ⁦[ERD notes](../../requirements/erd-p0-p1.md)⁩.

‏در تصویر ثابت، ⁦`(ref)`⁩ به معنی تکرار نمای یک موجودیت برای خوانایی است، نه جدول جدید. نشانه‌های ابتدا و انتهای رابطه، کاردینالیتی را نشان می‌دهند.

</div>
