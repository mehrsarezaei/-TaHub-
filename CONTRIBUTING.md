<div dir="rtl">

# ‏راهنمای مشارکت و ⁦Git Workflow — TAHub⁩

## ‏شاخه‌ها

- ‏⁦`main`⁩: آخرین نسخه یکپارچه و قابل اجرا.
- ‏⁦`feature/WT-xxx-short-name`⁩: یک ⁦`Work Task`⁩.
- ‏⁦`fix/WT-xxx-short-name`⁩: رفع یک باگ.
- ‏⁦`docs/WT-xxx-short-name`⁩: تغییر مستندات.

‏شاخه‌های قابلیت طبق تصمیم فعلی محلی می‌مانند و ⁦`Push`⁩ نمی‌شوند. هر نفر روی بخش خودش کار می‌کند و برای تغییرات مشترک ابتدا با تیم هماهنگ می‌کند.

## ‏چرخه کار

```bash
git switch main
git pull --ff-only origin main
git switch -c feature/WT-007-user-model
# implement + test
git add .
git commit -m "feat(accounts): add custom user model"
git switch main
git pull --ff-only origin main
git merge --no-ff feature/WT-007-user-model
# run tests again
git push origin main
```

‏اگر ⁦`main`⁩ در زمان کار تغییر کرده باشد، پیش از ⁦`merge`⁩ باید تغییرات جدید دریافت و تعارض‌ها حل شوند. چون شاخه‌ها ⁦`Push`⁩ نمی‌شوند، ⁦`Pull Request`⁩ واقعی در ⁦`GitHub`⁩ ایجاد نمی‌شود؛ ⁦`Code Review`⁩ به‌صورت محلی/⁦`Pair Review`⁩ انجام می‌شود. این محدودیت آگاهانه است و اگر بعداً ⁦`review`⁩ از راه دور لازم شد، سیاست ⁦`Push Branch`⁩ بازبینی می‌شود.

## ‏الگوی پیام کامیت

- `feat(scope): ...`
- `fix(scope): ...`
- `test(scope): ...`
- `docs(scope): ...`
- `refactor(scope): ...`
- `chore(scope): ...`

## ‏قوانین شاخهٔ ⁦main⁩

- ‏⁦`Commit`⁩ کاری مستقیم روی ⁦`main`⁩ انجام نشود.
- ‏ادغام ⁦`Feature Branch`⁩ با ⁦`--no-ff`⁩ انجام شود تا ⁦`Merge Commit`⁩ در تاریخچه دیده شود.
- ‏تست مرتبط قبل و بعد از ادغام اجرا شود.
- ‏فایل ⁦`.env`⁩، رمزها، توکن‌ها و داده واقعی کاربران ⁦`Commit`⁩ نشوند.
- ‏برای نسخه ارائه از ⁦`Tag`⁩ مانند ⁦`presentation-2`⁩ استفاده شود: ⁦`git tag presentation-2`⁩ و سپس ⁦`git push origin presentation-2`⁩.

</div>
