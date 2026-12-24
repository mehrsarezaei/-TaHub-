"""Check RTL layout at five viewport widths after classroom_smoke.py."""
from shutil import which
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:3000"
PAGES = {
    "/admin": "input[name=code]",
    "/": "main a[href='/admin']",
    "/settings": "input[value=fa]",
    "/professors": "main input[type=search]",
    "/professors/2": "main a[href='/professors']",
    "/my-courses": "main select",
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
            for field in page.locator("main label > :is(select, textarea, input:not([type=radio], [type=checkbox])):visible").all():
                assert field.evaluate("el => parseFloat(getComputedStyle(el).marginBlockStart) >= 8"), (path, width)
            if path == "/courses" and width in (320, 1280):
                term = page.locator("main select")
                expect(term.locator("option").nth(1)).to_be_attached()
                term.focus()
                assert term.evaluate("el => getComputedStyle(el).appearance === 'base-select'")
                term.press("Space")
                expect(page.locator("select:open")).to_have_count(1)
                term_box = term.bounding_box()
                first = term.locator("option").first.bounding_box()
                assert first and first["x"] >= 0 and first["x"] + first["width"] <= width
                assert first["y"] >= term_box["y"] + term_box["height"] or first["y"] < term_box["y"]
                page.keyboard.press("Escape")
                expect(page.locator("select:open")).to_have_count(0)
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
