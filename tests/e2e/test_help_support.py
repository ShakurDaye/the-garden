"""Navigation cleanup, Help & Support menu and layout (acceptance criteria for v0.4.0)."""
from conftest import help_menu, login, nav
from test_issue_flags import set_flag


def nav_texts(page):
    return page.locator(".lnav nav").inner_text()


def test_layout_and_navigation(page, errors):
    login(page, "hannah")
    nav(page, "Garden Feed")
    # Right-hand sidebar is gone and the main column uses the space
    assert page.locator(".rrail").count() == 0
    main = page.locator("#main").bounding_box()
    assert main["width"] >= 780, main
    shell = page.locator(".shell").bounding_box()
    side = page.locator(".lnav").bounding_box()
    assert abs((shell["width"] - (side["x"] + side["width"] + 24 + main["width"])) - side["x"]) < 4, "content centred, no empty column"
    # Standalone items replaced by one Help & Support button, below Settings
    text = nav_texts(page)
    assert "Report an Issue" not in text and "My Reported Issues" not in text
    btn = page.locator(".lnav .help-btn")
    assert btn.is_visible() and btn.get_attribute("title") == "Help & Support"
    order = page.evaluate("""() => { const all=[...document.querySelectorAll('.lnav nav > *')];
        const s=all.findIndex(e=>e.textContent.includes('Settings')); const h=all.findIndex(e=>e.classList.contains('help-wrap'));
        return [s,h]; }""")
    assert order[1] == order[0] + 1, order
    page.screenshot(path="screenshots/layout_two_column.png")

    # Opens, lists both options, closes on outside click
    help_menu(page)
    assert btn.get_attribute("aria-expanded") == "true"
    items = page.locator(".lnav .help-menu [role=menuitem]")
    assert items.all_inner_texts() == ["Report an Issue", "My Reported Issues"]
    page.screenshot(path="screenshots/help_menu.png")
    page.locator("#main").click(position={"x": 400, "y": 300})
    assert page.locator(".help-menu").count() == 0

    # Each option opens the existing page
    help_menu(page, "Report an Issue")
    assert page.locator("#ri-title").count() == 1 and page.locator(".help-menu").count() == 0, "menu closes after choosing"
    help_menu(page, "My Reported Issues")
    assert page.locator(".issue-card").count() == 2
    assert "Owner, Administrators and Developers" in page.locator(".mi .lock").inner_text()
    assert not errors, errors


def test_keyboard_and_accessibility(page, errors):
    login(page, "hannah")
    btn = page.locator(".lnav .help-btn")
    btn.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(100)
    focused = lambda: page.evaluate("document.activeElement.textContent.trim()")
    assert focused() == "Report an Issue"
    page.keyboard.press("ArrowDown")
    assert focused() == "My Reported Issues"
    page.keyboard.press("ArrowDown")
    assert focused() == "Report an Issue", "wraps around"
    page.keyboard.press("End")
    assert focused() == "My Reported Issues"
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)
    assert page.locator(".help-menu").count() == 0
    assert page.evaluate("document.activeElement.id") == "help-btn-side", "focus returns to the button"
    page.keyboard.press("Enter")
    page.wait_for_timeout(100)
    page.keyboard.press("Enter")  # choose the focused first option
    page.wait_for_timeout(200)
    assert page.locator("#ri-title").count() == 1
    assert page.locator("[role=menu][aria-label='Help & Support']").count() == 0
    assert not errors, errors


def test_flag_combinations(page, errors):
    login(page, "gardenowner")
    set_flag(page, "help_support_button", False, "Hide entry point")
    login(page, "hannah")
    assert page.locator(".help-btn").count() == 0, "button hidden"
    # Underlying pages still work by their own links
    page.evaluate("location.hash='report-issue'")
    page.wait_for_timeout(250)
    assert page.locator("#ri-title").count() == 1
    page.evaluate("location.hash='my-issues'")
    page.wait_for_timeout(250)
    assert page.locator(".issue-card").count() == 2, "previous issues preserved"
    # Staff Issue Management unaffected; members still blocked from it
    page.evaluate("location.hash='admin-issues'")
    page.wait_for_timeout(250)
    assert "Not available to your account" in page.locator("#main").inner_text()
    login(page, "joyadmin")
    nav(page, "Issue Management")
    assert page.locator("table.issues tbody tr").count() == 4

    login(page, "gardenowner")
    set_flag(page, "help_support_button", True, "Restore entry point")
    set_flag(page, "website_issue_reporting", False, "Reporting paused")
    login(page, "hannah")
    help_menu(page)
    assert page.locator(".help-menu [role=menuitem]").all_inner_texts() == ["My Reported Issues"]

    login(page, "gardenowner")
    set_flag(page, "my_reported_issues", False, "History paused")
    login(page, "hannah")
    assert page.locator(".help-btn").count() == 0, "never an empty menu"
    page.evaluate("location.hash='my-issues'")
    page.wait_for_timeout(250)
    assert "Feature unavailable" in page.locator("#main").inner_text()

    login(page, "gardenowner")
    set_flag(page, "website_issue_reporting", True, "Reporting back")
    login(page, "hannah")
    help_menu(page)
    assert page.locator(".help-menu [role=menuitem]").all_inner_texts() == ["Report an Issue"]

    login(page, "gardenowner")
    nav(page, "Audit Logs")
    page.get_by_role("tab", name="Feature flags").click()
    assert page.locator("#main").inner_text().count("help_support_button") >= 2
    assert not errors, errors


def test_empty_state_mobile_and_dark(make_page, errors):
    m = make_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, color_scheme="dark")
    # A brand-new member has no reports: centred empty state
    m.get_by_role("button", name="Log in").first.click()
    m.get_by_role("link", name="Create an account").click()
    m.fill("#rg-invite", "fixture-invite-2")
    m.fill("#rg-first", "Ivy")
    m.fill("#rg-last", "Test")
    m.fill("#rg-user", "ivy_test")
    m.fill("#rg-email", "ivy@example.com")
    m.fill("#rg-pw", "Garden123!")
    m.fill("#rg-pw2", "Garden123!")
    m.locator("[name=rg-j][value=new]").check()
    m.check("#rg-tos")
    m.check("#rg-cg")
    m.get_by_role("button", name="Create Account").click()
    m.wait_for_timeout(1200)
    assert m.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # Mobile: Help & Support lives in the menu drawer
    m.locator(".mtop [data-act=drawer]").click()
    m.locator(".drawer .help-btn").click()
    m.wait_for_timeout(100)
    assert m.locator(".drawer .help-menu [role=menuitem]").count() == 2
    m.screenshot(path="screenshots/help_menu_mobile_dark.png")
    m.locator(".drawer .help-menu [role=menuitem]", has_text="My Reported Issues").click()
    m.wait_for_timeout(200)
    assert m.locator(".drawer").count() == 0
    empty = m.locator(".empty-state")
    assert "No reported issues" in empty.inner_text() and "You haven't reported any website issues yet." in empty.inner_text()
    assert empty.get_by_role("button", name="Report an Issue").count() == 1
    m.screenshot(path="screenshots/my_issues_empty_mobile_dark.png")
    assert m.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors


def test_tablet_collapsed_sidebar(make_page, errors):
    t = make_page(viewport={"width": 900, "height": 800})
    login(t, "hannah")
    t.locator(".lnav .help-btn").click()
    t.wait_for_timeout(150)
    menu = t.locator(".lnav .help-menu").bounding_box()
    nav_box = t.locator(".lnav").bounding_box()
    assert menu["x"] >= nav_box["x"] + nav_box["width"], "menu opens beside the icon sidebar"
    assert menu["y"] + menu["height"] <= 800
    assert t.evaluate("document.querySelector('.lnav').scrollLeft") == 0, "sidebar not scrolled sideways"
    t.keyboard.press("Escape")
    assert t.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
