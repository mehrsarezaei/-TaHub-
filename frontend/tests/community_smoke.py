"""Run against a fresh dev:mock server."""
from accounts_smoke import BASE, NUMBER, click, login, expect, sync_playwright, which


def run(browser):
    prof = browser.new_page()
    student = browser.new_page(viewport={"width": 360, "height": 800})
    admin = browser.new_page()
    for page, identifier in [(prof, "demo.prof"), (student, NUMBER), (admin, "demo.admin")]:
        login(page, identifier)
        page.wait_for_url("**/dashboard")
    prof.goto(BASE + "/professors")
    prof.locator("input[type=search]").fill("نمونه")
    prof.get_by_role("link", name="استاد نمونه").click()
    click(prof, "ویرایش اطلاعات دفتر")
    prof.locator("input[name=room]").fill("A42")
    click(prof, "ذخیره")
    expect(prof.get_by_text("A42")).to_be_visible()
    student.goto(prof.url)
    expect(student.get_by_text("A42")).to_be_visible()
    expect(student.get_by_role("button", name="ویرایش اطلاعات دفتر")).to_have_count(0)
    admin.goto(BASE + "/admin")
    click(admin, "اطلاعیه‌های سراسری")
    admin.locator("input[name=title]").fill("آزمون پیام")
    admin.locator("textarea[name=text]").fill("X" * 250)
    click(admin, "ایجاد اطلاعیه")
    expect(admin.locator("main aside")).to_be_visible()
    student.reload()
    expect(student.locator("main aside")).to_be_visible()
    assert student.evaluate("document.documentElement.scrollWidth <= innerWidth")
    click(student, "بستن اطلاعیه")
    expect(student.locator("main aside")).to_have_count(0)
    student.reload()
    expect(student.get_by_text("A42")).to_be_visible()
    expect(student.locator("main aside")).to_have_count(0)
    click(admin, "ویرایش اطلاعیه")
    admin.locator("input[name=redisplay]").check()
    click(admin, "ذخیره")
    expect(admin.locator("input[name=redisplay]")).to_have_count(0)
    student.reload()
    expect(student.locator("main aside")).to_be_visible()
    click(admin, "ویرایش اطلاعیه")
    admin.locator("input[name=active]").uncheck()
    click(admin, "ذخیره")
    expect(admin.locator("main aside")).to_have_count(0)
    print("Community smoke passed")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("chromium"))
        try:
            run(browser)
        finally:
            browser.close()
