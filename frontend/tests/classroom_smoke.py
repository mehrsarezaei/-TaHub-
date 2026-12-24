"""Run against a fresh npm run dev:mock only. See frontend/README.md."""
from shutil import which

from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:3000"
expect.set_options(timeout=20000)


def click(page, label):
    page.get_by_role("button", name=label, exact=True).click()


def run(browser):
    errors = []

    def session(identifier=None, width=1200):
        page = browser.new_page(viewport={"width": width, "height": 840})
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        if identifier:
            page.goto(BASE + "/login")
            page.locator("input[name=identifier]").fill(identifier)
            page.locator("input[name=password]").fill("DemoOnly123!")
            page.locator("button[type=submit]").click()
            page.wait_for_url("**/dashboard")
        return page

    owner = session("demo.prof")
    owner.goto(BASE + "/courses/new")
    owner.locator("select").first.select_option(index=1)
    click(owner, "ساخت ارائه")
    owner.locator('a[href="/courses/1"]').click()
    code_field = owner.locator("bdi.select-all")
    previous = code_field.inner_text()
    click(owner, "ساخت کد تازه")
    owner.locator("dialog[open] [data-confirm]").click()
    expect(code_field).not_to_have_text(previous)
    code = code_field.inner_text()

    guest = session()
    guest.goto(BASE + "/courses/1")
    entry = guest.locator('input[maxlength="6"]')
    expect(entry).to_be_visible()
    assert code not in guest.locator("body").inner_text()
    entry.fill(code)
    guest.locator("form button").click()
    expect(guest.locator('a[href="/login?course=1"]')).to_be_visible()
    guest.close()

    student = session("40312345678", 390)
    student.goto(BASE + "/courses/1")
    student.locator('input[maxlength="6"]').fill(code)
    student.locator("form button").click()
    expect(student.get_by_text("ترک درس")).to_be_visible()
    owner.locator('a[href="#members"]').click()
    expect(owner.locator("#members")).to_be_focused()
    owner.locator('textarea[aria-describedby="roster-help"]').fill(
        "۴۰۳۱۲۳۴۵۶۷۸،۴۰۳۱۱۱۱۱۱۱۱ abc"
    )
    click(owner, "پردازش لیست")
    for label in ["قبلاً عضو بود · 1", "منتظر ثبت‌نام · 1", "نامعتبر · 1"]:
        expect(owner.get_by_text(label).first).to_be_visible()
    click(owner, "حذف از کلاس")
    owner.locator("dialog[open] [data-confirm]").click()
    expect(owner.get_by_text("حذف‌شده", exact=True)).to_be_visible()
    student.reload()
    expect(student.locator('input[maxlength="6"]')).to_be_visible()
    expect(student.locator("article")).to_have_count(0)
    click(owner, "بازگردانی")
    owner.locator("dialog[open] [data-confirm]").click()
    expect(owner.get_by_text("فعال", exact=True)).to_be_visible()
    print("PASS guest, enrollment, roster, removal and restoration")

    post = owner.locator("form:has(textarea[name=body])")
    post.locator("input[name=title]").fill("جلسه اول")
    post.locator("textarea").fill("زمان کلاس")
    click(post, "ذخیره")
    click(owner, "ویرایش")
    post.locator("textarea").fill("جلسه جبرانی")
    click(post, "ذخیره")
    expect(owner.locator("article")).to_contain_text("جلسه جبرانی")
    group = owner.locator("form:has(input[name=telegram_link])")
    group.locator("input").fill("https://t.me/class")
    click(group, "ذخیره")
    expect(owner.locator('a[href="https://t.me/class"]')).to_be_visible()
    form = owner.locator("form:has(input[name=url])")
    for key in ["a", "b"]:
        form.locator("input[name=title]").fill(key)
        form.locator("input[name=url]").fill("https://example.org/" + key)
        form.locator("input[name=category]").fill("تمرین")
        click(form, "ذخیره")
        expect(owner.locator(f'a[href="https://example.org/{key}"]')).to_be_visible()
    student.reload()
    expect(student.get_by_text("جلسه جبرانی")).to_be_visible()
    expect(student.locator('a[href="https://example.org/a"]')).to_be_visible()
    expect(student.locator('a[href="https://t.me/class"]')).to_be_visible()
    expect(student.locator("input[name=title]")).to_have_count(0)
    assert student.evaluate("document.documentElement.scrollWidth <= innerWidth")
    click(owner.locator("article").filter(has_text="جلسه جبرانی"), "حذف")
    owner.locator("dialog[open] [data-confirm]").click()
    expect(owner.get_by_text("جلسه جبرانی")).to_have_count(0)
    print("PASS member content and mobile layout")

    admin = session("demo.admin", 390)
    admin.locator('nav a[href="/admin"]:visible').click()
    admin.locator('a[href="#main-content"]').focus()
    admin.keyboard.press("Enter")
    expect(admin.locator("#main-content")).to_be_focused()
    click(admin, "دعوت استاد")
    click(admin, "ساخت کد دعوت")
    invitation = admin.locator("aside code")
    expect(invitation).to_be_visible()
    admin.evaluate("Object.defineProperty(navigator, 'clipboard', {value: {writeText: async text => {window.testCopy = text}}})")
    click(admin, "کپی کد")
    expect(admin.get_by_text("کد کپی شد.")).to_be_visible()
    raw = invitation.inner_text()
    assert admin.evaluate("window.testCopy") == raw
    click(admin, "بستن")
    expect(admin.locator("body")).not_to_contain_text(raw)
    admin.evaluate("delete window.testCopy")
    click(admin, "ترم‌ها")
    admin.locator("input[name=code]").fill("4052")
    admin.locator("input[name=current]").check()
    admin.locator("form button").first.click()
    admin.locator("dialog[open] [data-confirm]").click()
    expect(admin.get_by_text("4052", exact=True)).to_be_visible()
    owner.goto(BASE + "/courses/new")
    owner.locator("select").nth(1).select_option(index=1)
    owner.locator("input[name=resource]").last.check()
    click(owner, "ارائه دوباره درس")
    owner.locator('a[href="/courses/2"]').click()
    expect(owner.locator('a[href="https://example.org/a"]')).to_be_visible()
    expect(owner.locator('a[href="https://example.org/b"]')).to_have_count(0)
    expect(owner.locator('a[href="https://t.me/class"]')).to_have_count(0)
    click(owner, "لغو ارائه")
    owner.locator("dialog[open] [data-confirm]").click()
    expect(owner.get_by_text("ارائه لغو شده است")).to_be_visible()
    click(owner, "بازگردانی")
    owner.locator("dialog[open] [data-confirm]").click()
    expect(code_field).to_be_visible()
    click(admin, "درس‌ها")
    admin.locator("input[name=code]").fill("CS202")
    admin.locator("input[name=name]").fill("سیستم عامل")
    click(admin, "افزودن")
    expect(admin.get_by_text("CS202", exact=True)).to_be_visible()
    admin.goto(BASE + "/dashboard")
    expect(admin.locator('main a[href="/admin"]')).to_be_visible()
    admin.locator('main a[href="/courses/new"]').click()
    admin.locator("select").select_option(value="2")
    professor = admin.locator("input[name=professor_id]")
    professor.fill("۱")
    click(admin, "ساخت ارائه")
    expect(admin.get_by_text("شناسهٔ یک استاد معتبر را وارد کنید.")).to_be_visible()
    professor.fill("۲")
    click(admin, "ساخت ارائه")
    expect(admin.locator('a[href="/courses/3"]')).to_be_visible()
    owner.goto(BASE + "/my-courses")
    expect(owner.locator('a[href="/courses/3"]')).to_be_visible()
    print("PASS admin delegation and professor ownership")
    assert not errors, errors
    print("PASS term activation, selective copy, cancellation and restoration")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("chromium"))
        try:
            run(browser)
        finally:
            browser.close()
