# TAHub — UML Use Case (P0/P1)

[Draw.io](use-case-p0-p1.drawio) · [PNG](use-case-p0-p1.png)

![Use case](use-case-p0-p1.png)

## Mermaid

```mermaid
flowchart LR
    a0["👤 Visitor"]
    subgraph s0["TAHub — Visitor view"]
        u0_0(["Register student [M]"])
        u0_1(["Register professor [M]"])
        u0_2(["Sign in [M]"])
        u0_3(["View public offering metadata [M]"])
        u0_4(["Request account reactivation [S]"])
        d0_0(["Validate student details"])
        d0_1(["Validate invitation"])
        d0_2(["Auto-enroll from pending list"])
    end
    a0 --- u0_0
    a0 --- u0_1
    a0 --- u0_2
    a0 --- u0_3
    a0 --- u0_4
    u0_0 -. "«include»" .-> d0_0
    u0_1 -. "«include»" .-> d0_1
    d0_2 -. "«extend»" .-> u0_0
    a1["👤 Student"]
    subgraph s1["TAHub — Student view"]
        u1_0(["Sign in / out [M]"])
        u1_1(["View public offering metadata [M]"])
        u1_2(["Join course by code [M]"])
        u1_3(["Leave course [M]"])
        u1_4(["View my courses [M]"])
        u1_5(["Read course content [M]"])
        u1_6(["View professor directory [S]"])
        u1_7(["Dismiss site announcement [S]"])
        u1_8(["Change language [S]"])
        d1_0(["Validate join eligibility"])
    end
    a1 --- u1_0
    a1 --- u1_1
    a1 --- u1_2
    a1 --- u1_3
    a1 --- u1_4
    a1 --- u1_5
    a1 --- u1_6
    a1 --- u1_7
    a1 --- u1_8
    u1_2 -. "«include»" .-> d1_0
    a2["👤 Professor"]
    subgraph s2["TAHub — Professor view"]
        u2_0(["Sign in / out [M]"])
        u2_1(["View public offering metadata [M]"])
        u2_2(["View my courses [M]"])
        u2_3(["Create offering [M]"])
        u2_4(["Manage offering / join code [M]"])
        u2_5(["Manage class roster [M]"])
        u2_6(["Read course content [M]"])
        u2_7(["Manage announcements / resources [M]"])
        u2_8(["Edit office profile [S]"])
        u2_9(["Dismiss site announcement [S]"])
        u2_10(["Change language [S]"])
        d2_0(["Validate active term and uniqueness"])
        d2_1(["Generate join code"])
        d2_2(["Copy selected prior resources"])
    end
    a2 --- u2_0
    a2 --- u2_1
    a2 --- u2_2
    a2 --- u2_3
    a2 --- u2_4
    a2 --- u2_5
    a2 --- u2_6
    a2 --- u2_7
    a2 --- u2_8
    a2 --- u2_9
    a2 --- u2_10
    u2_3 -. "«include»" .-> d2_0
    u2_3 -. "«include»" .-> d2_1
    d2_2 -. "«extend»" .-> u2_3
    a3["👤 Admin"]
    subgraph s3["TAHub — Admin view"]
        u3_0(["Sign in / out [M]"])
        u3_1(["Manage terms / majors / catalog [M]"])
        u3_2(["Manage professor invitations [M]"])
        u3_3(["Manage accounts [S]"])
        u3_4(["Review reactivation request [S]"])
        u3_5(["Create offering [M]"])
        u3_6(["Manage offering / join code [M]"])
        u3_7(["Manage class roster [M]"])
        u3_8(["Read course content [M]"])
        u3_9(["Manage announcements / resources [M]"])
        u3_10(["Edit professor office profile [S]"])
        u3_11(["Manage site announcements [S]"])
        u3_12(["Change language [S]"])
        d3_0(["Validate active term and uniqueness"])
        d3_1(["Generate join code"])
        d3_2(["Release student number"])
    end
    a3 --- u3_0
    a3 --- u3_1
    a3 --- u3_2
    a3 --- u3_3
    a3 --- u3_4
    a3 --- u3_5
    a3 --- u3_6
    a3 --- u3_7
    a3 --- u3_8
    a3 --- u3_9
    a3 --- u3_10
    a3 --- u3_11
    a3 --- u3_12
    u3_5 -. "«include»" .-> d3_0
    u3_5 -. "«include»" .-> d3_1
    d3_2 -. "«extend»" .-> u3_3
```

<div dir="rtl">

‏چهار نما متعلق به یک سامانه‌اند. هدف‌های تکراری یکسان هستند. رابطه ⁦`include`⁩ از هدف اصلی به رفتار الزامی و رابطه ⁦`extend`⁩ از رفتار مشروط به هدف پایه است. عضویت خودکار فقط در صورت وجود ورودی معتبر لیست انتظار، کپی منابع فقط برای ارائه مجدد و آزادسازی شماره فقط برای حساب غیرفعال با تأیید ادمین اجرا می‌شوند. تمام عملیات خصوصی به نشست معتبر و مجوز مربوط نیاز دارند؛ ترم بایگانی‌شده فقط خواندنی است. روابط تعمیم یا وابستگی اضافه بدون معنای واقعی درج نشده‌اند. نماد بازیگر در ⁦Mermaid⁩ تقریبی است؛ فایل ⁦Draw.io⁩ مرجع ⁦UML⁩ است.

</div>
