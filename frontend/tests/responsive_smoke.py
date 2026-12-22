"""Check RTL layout at five viewport widths after classroom_smoke.py."""
from shutil import which
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:3000"
PAGES = {
    "/admin": "input[name=code]",
    "/dashboard": "main a[href='/admin']",
    "/courses": "input[type=search]",
    "/courses/2": "#members",
    "/courses/new": "input[name=professor_id]",
    "/login": "input[name=identifier]",
    "/register/student": "input",
    "/register/professor": "input",
}


def audit(browser):
    page = browser.new_page(reduced_motion="reduce")
    page.goto(BASE + "/login")
    page.locator("input[name=identifier]").fill("demo.admin")
    page.locator("input[name=password]").fill("DemoOnly123!")
    page.locator("button[type=submit]").click()
    page.wait_for_url("**/dashboard")
    for path, selector in PAGES.items():
        page.goto(BASE + path)
        expect(page.locator(selector).first).to_be_visible(timeout=20000)
        expect(page.locator("html")).to_have_attribute("dir", "rtl")
        page.evaluate("document.fonts.ready")
        for width in (320, 360, 390, 768, 1280):
            page.set_viewport_size({"width": width, "height": 840})
            page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
            overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert overflow <= 0, (path, width, overflow)
        if path == "/courses":
            search = page.locator(selector)
            search.fill("no-match-987654321")
            page.get_by_role("button", name="پاک کردن فیلترها").click()
            expect(search).to_have_value("")
        print("PASS", path)


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("chromium"))
        try:
            audit(browser)
        finally:
            browser.close()
