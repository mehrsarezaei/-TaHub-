"""Use dev:mock after classroom_smoke.py creates offering 2."""
from secrets import randbelow
from accounts_smoke import BASE, login, click, expect, sync_playwright, which


def register(page, **fields):
    for name, value in fields.items():
        page.locator(f"input[name={name}]:visible").fill(value)
    for name in ("password", "confirmPassword"):
        page.locator(f"input[name={name}]:visible").fill("DemoOnly123!")
    page.locator("button[type=submit]:visible").click()


def run(browser):
    student = browser.new_page(viewport={"width": 360, "height": 800})
    student.goto(BASE + "/login?course=2&extra=ignored")
    signup = student.locator('a[href="/register/student?course=2"]:visible')
    signup.click()
    student.locator('a[href="/login?course=2"]:visible').click()
    signup.click()
    student.locator("select[name=majorId]").select_option(index=1)
    number = f"403{randbelow(10**8):08d}"
    persian = number.translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹"))
    register(student, fullName="دانشجوی آزمایشی", studentNumber=persian)
    student.wait_for_url(BASE + "/courses/2")
    expect(student.locator('main a[href="/login?course=2"]:visible')).to_have_count(0)
    click(student, "خروج")
    student.wait_for_url("**/login")
    student.goto(BASE + "/login?course=9007199254740992")
    expect(student.locator('a[href="/register/student"]')).to_be_visible()
    login(student, number)
    student.wait_for_url("**/dashboard")
    print("PASS student sign-up, course return, Persian digits and sign-in")

    admin = browser.new_page()
    login(admin, "demo.admin")
    admin.wait_for_url("**/dashboard")
    admin.goto(BASE + "/admin")
    click(admin, "دعوت استاد")
    click(admin, "ساخت کد دعوت")
    code = admin.locator("main aside code").inner_text()
    click(admin, "بستن")
    expect(admin.locator("main")).not_to_contain_text(code)
    for attempt in range(2):
        prof = browser.new_page()
        prof.goto(BASE + "/register/professor")
        register(prof, inviteCode=code, fullName="استاد آزمایشی", username=f"prof.{number}.{attempt}")
        if attempt == 0:
            prof.wait_for_url("**/dashboard")
            expect(prof.locator('a[href="/courses/new"]').first).to_be_visible()
        else:
            expect(prof.get_by_text("کد دعوت معتبر نیست.")).to_be_visible()
    print("PASS admin invitation, professor session and rejection of reused code")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        try:
            run(browser)
        finally:
            browser.close()
