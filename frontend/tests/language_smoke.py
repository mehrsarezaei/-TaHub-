"""Run with a fresh local dev:mock server. Restores the demo account to Persian."""
from shutil import which
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:3000"
expect.set_options(timeout=20000)


def run(browser):
    errors = []

    def page_for(identifier):
        page = browser.new_page(viewport={"width": 360, "height": 800})
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if "MISSING_MESSAGE" in msg.text else None)
        page.goto(BASE + "/login")
        page.locator("input[name=identifier]").fill(identifier)
        page.locator("input[name=password]").fill("DemoOnly123!")
        page.locator("button[type=submit]").click()
        page.wait_for_url("**/dashboard")
        expect(page.locator('nav a[href="/settings"]:visible')).to_be_visible()
        return page

    def check(page, locale):
        expect(page.locator("html")).to_have_attribute("lang", locale)
        expect(page.locator("html")).to_have_attribute("dir", "rtl" if locale == "fa" else "ltr")

    def switch(page, locale):
        page.locator('nav a[href="/settings"]:visible').click()
        page.locator(f'input[value="{locale}"]').check()
        with page.expect_navigation():
            page.locator("main button").click()
        expect(page.locator(f'input[value="{locale}"]')).to_be_checked()
        check(page, locale)

    admin = page_for("demo.admin")
    check(admin, "fa")
    switch(admin, "en")
    expect(admin.get_by_role("heading", name="Settings")).to_be_visible()
    for path, selector in [("/admin", "input[name=code]"), ("/courses/new", "input[name=professor_id]"),
                           ("/courses", "input[type=search]"), ("/settings", "input[value=en]")]:
        admin.goto(BASE + path)
        expect(admin.locator(selector)).to_be_visible()
        check(admin, "en")
        for width in (320, 390, 1280):
            admin.set_viewport_size({"width": width, "height": 840})
            assert admin.evaluate("document.documentElement.scrollWidth <= innerWidth"), (path, width)
    admin.get_by_role("button", name="Log out").click()
    admin.wait_for_url("**/login")
    expect(admin.get_by_text("Welcome back")).to_be_visible()
    admin.close()
    other = page_for("demo.prof")
    check(other, "fa")
    other.close()
    returning = page_for("demo.admin")
    check(returning, "en")
    switch(returning, "fa")
    expect(returning.get_by_role("heading", name="تنظیمات")).to_be_visible()
    assert not errors, errors
    print("PASS language, direction, account isolation, new session and responsive layout")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("chromium"))
        try:
            run(browser)
        finally:
            browser.close()
