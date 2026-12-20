<div dir="rtl">

# ‏نمودار فعالیت عضویت دانشجو در ارائه با کد — ⁦TAHub⁩

[Editable draw.io](activity-join-course.drawio) · [PNG](activity-join-course.png)

![نمای ثابت نمودار](activity-join-course.png)

## ‏نمای ⁦Mermaid⁩

```mermaid
flowchart TD
    start(["شروع"])
    auth{"دانشجو وارد حساب فعال شده است؟"}
    login["هدایت به ورود / رد درخواست"]
    select["انتخاب ارائه و مشاهده نام درس، استاد و ترم"]
    open{"ارائه جاری و ثبت‌نام با کد باز است؟"}
    closed["نمایش «ثبت‌نام بسته است»"]
    input["وارد کردن Join Code"]
    valid{"کد معتبر است؟"}
    invalid["نمایش خطای کد نامعتبر"]
    status{"وضعیت عضویت قبلی چیست؟"}
    active["نمایش «قبلاً عضو هستید»"]
    removed["نمایش «برای بازگشت با استاد تماس بگیرید»"]
    save["ایجاد یا بازگردانی عضویت<br/>ثبت join_code فقط برای عضویت جدید"]
    end(["پایان"])
    start --> auth
    auth -->|"خیر"| login
    auth -->|"بله"| select
    select --> open
    open -->|"خیر"| closed
    open -->|"بله"| input
    input --> valid
    valid -->|"خیر"| invalid
    valid -->|"بله"| status
    status -->|"active"| active
    status -->|"removed"| removed
    status -->|"بدون عضویت یا dropped"| save
    save --> end
    active --> end
    removed --> end
    closed --> end
    login --> end
    invalid -->|"اصلاح و تلاش مجدد"| input
```

‏نمای ⁦`Mermaid`⁩ جریان فعالیت را نشان می‌دهد؛ فایل ⁦`draw.io`⁩ مرجع نمادگذاری ⁦`UML`⁩ است.

</div>
