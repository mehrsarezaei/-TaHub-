"""Use a fresh local dev:mock instance. Restart it afterwards to reset the demo."""
from shutil import which
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:3000"
NUMBER = "40312345678"
expect.set_options(timeout=25000)


def click(scope, label):
    scope.get_by_role("button", name=label, exact=True).click()


def login(page, identifier):
    page.goto(BASE + "/login")
    page.locator("input[name=identifier]").fill(identifier)
    page.locator("input[name=password]").fill("DemoOnly123!")
    page.locator("button[type=submit]").click()


def run(browser):
    admin = browser.new_page(viewport={"width": 390, "height": 844})
    student = browser.new_page()
    login(student, NUMBER)
    student.wait_for_url("**/dashboard")
    login(admin, "demo.admin")
    admin.wait_for_url("**/dashboard")
    admin.goto(BASE + "/admin")
    click(admin, "حساب‌ها")
    admin.locator("input[type=search]").fill("۴۰۳۱۲۳۴۵۶۷۸")
    row = admin.locator("main li").filter(has_text=NUMBER)
    click(row, "غیرفعال‌سازی")
    click(row, "تأیید نهایی")
    expect(row.get_by_text("غیرفعال", exact=True)).to_be_visible()
    student.reload()
    student.wait_for_url("**/login")
    login(student, NUMBER)
    click(student, "درخواست فعال‌سازی")
    expect(student.get_by_text("درخواست برای بررسی مدیر", exact=False)).to_be_visible()
    admin.locator("main select").select_option("pending")
    click(row, "تأیید درخواست")
    click(row, "تأیید نهایی")
    expect(admin.get_by_text("تغییرات حساب ثبت شد.")).to_be_visible()
    login(student, NUMBER)
    student.wait_for_url("**/dashboard")
    admin.locator("main select").select_option("active")
    click(row, "غیرفعال‌سازی")
    click(row, "تأیید نهایی")
    expect(admin.get_by_text("تغییرات حساب ثبت شد.")).to_be_visible()
    admin.locator("main select").select_option("inactive")
    click(row, "آزادسازی شماره")
    field = row.locator("input")
    field.fill("123")
    expect(row.get_by_role("button", name="تأیید نهایی")).to_be_disabled()
    field.fill("۴۰۳۱۲۳۴۵۶۷۸")
    click(row, "تأیید نهایی")
    expect(row.get_by_text("شماره آزاد شده", exact=True)).to_be_visible()
    expect(row.get_by_role("button")).to_have_count(0)
    assert admin.evaluate("document.documentElement.scrollWidth <= innerWidth")
    print("PASS deactivation, session invalidation, approval and typed release")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("chromium"))
        try:
            run(browser)
        finally:
            browser.close()
