"""No guest access, a clean login page, Owner-only Brand Assets and faith journey preservation."""
from conftest import STORAGE_KEY, login

DEMO_NAMES = ["Ezra Stone", "Lena Ortiz", "Joy Martin", "Caleb Ward", "Hannah Brooks", "Noah Lee", "Garden123"]
MEMBER_PAGES = ["home", "feed", "explore", "circles", "profile", "prayer", "notifications", "study", "settings", "saved"]


def go(page, view):
    page.evaluate(f"location.hash={view!r}")
    page.wait_for_timeout(250)


def test_landing_and_login_have_no_demo_content(page, errors):
    body = page.locator("body").inner_text()
    assert "Brand assets" not in body and "Interactive preview" not in body and "simulated" not in body.lower()
    assert page.get_by_role("link", name="Community Guidelines").count() == 1
    assert page.locator(".lp-top .hlogo svg").count() >= 1, "logo stays"
    go(page, "login")
    body = page.locator("body").inner_text()
    assert not [n for n in DEMO_NAMES if n in body]
    assert page.locator("[data-act=demoLogin]").count() == 0
    assert page.locator("h1", has_text="Welcome Back").count() == 1
    assert "Continue growing in your walk with Christ." in body
    for label in ["Remember me", "Forgot password?", "Create an account"]:
        assert label in body, label
    assert page.get_by_role("button", name="Log In", exact=True).count() == 1
    assert "preview" not in body.lower() and "Set up the Owner" not in body
    assert not errors, errors


def test_no_guest_access_anywhere(page, errors):
    for card in range(2):
        page.locator(".jcard").nth(card).click()
        page.wait_for_timeout(150)
        options = page.locator(".mbox .opt")
        assert options.count() == 2
        assert "Create My Account" in options.nth(0).inner_text()
        assert "Log In" in options.nth(1).inner_text()
        assert "guest" not in page.locator(".mbox").inner_text().lower()
        page.keyboard.press("Escape")
    # Direct URLs to member pages go to Log in, even if someone sets the old guest flag by hand
    page.evaluate("window.__V_guest_attempt = true")
    for view in MEMBER_PAGES:
        go(page, view)
        assert page.locator("h1", has_text="Welcome Back").count() == 1, view
        assert page.locator(".lnav").count() == 0, view
    # After logging in, they land on the page they asked for
    go(page, "prayer")
    page.fill("#li-id", "hannah")
    page.fill("#li-pw", "Garden123!")
    page.get_by_role("button", name="Log In", exact=True).click()
    page.wait_for_timeout(1100)
    assert page.evaluate("location.hash") == "#prayer"
    assert not errors, errors


def test_brand_assets_are_owner_only(page, errors):
    go(page, "brand")
    assert page.locator("h1", has_text="Welcome Back").count() == 1, "signed-out visitors are sent to Log in"
    for user in ["hannah", "joyadmin", "devlena"]:
        login(page, user)
        assert page.locator(".lnav a", has_text="Brand Assets").count() == 0, user
        go(page, "brand")
        assert page.locator(".brandgrid").count() == 0, user
        assert "do not have access" in page.locator("main").inner_text(), user
    login(page, "gardenowner")
    assert page.locator(".lnav a", has_text="Brand Assets").count() == 1
    go(page, "brand")
    assert page.locator(".brandgrid").count() >= 1
    assert not errors, errors


def test_faith_journey_is_kept(page, errors):
    # New user: the chosen card carries into registration
    page.locator(".jcard").first.click()
    page.locator(".mbox .opt", has_text="Create My Account").click()
    page.wait_for_timeout(200)
    assert page.locator("[name=rg-j][value=new]").is_checked()
    # Existing user: picking the other card does not change their saved journey
    page.evaluate("location.hash='landing'")
    page.wait_for_timeout(200)
    page.locator(".jcard").first.click()  # New Believer
    page.locator(".mbox .opt", has_text="Log In").click()
    page.wait_for_timeout(200)
    page.fill("#li-id", "hannah")  # a Disciple of Christ
    page.fill("#li-pw", "Garden123!")
    page.get_by_role("button", name="Log In", exact=True).click()
    page.wait_for_timeout(1100)
    journey = page.evaluate(f"JSON.parse(localStorage.getItem('{STORAGE_KEY}')).accounts.hannah.journey")
    assert journey == "disciple"
    assert page.locator("h2", has_text="Today’s devotional").count() == 1, "Disciple dashboard"
    assert not errors, errors


def test_supabase_mode_loads_and_fails_safely(clean_page, errors):
    """With ?backend=supabase the real client loads. The test browser cannot reach Supabase, so
    registration must show an error with a retry, never a form that pretends to work."""
    page = clean_page
    # Block Supabase: tests never touch the real beta database, and this makes it unreachable everywhere.
    page.route("**/*.supabase.co/**", lambda route: route.abort())
    page.goto(page.url.split("#")[0].split("?")[0] + "?backend=supabase#register")
    page.wait_for_timeout(2500)
    assert page.evaluate("typeof window.supabase?.createClient") == "function", "library loaded"
    assert page.locator("#rg-first").count() == 0, "no form without the database"
    assert page.locator(".result.no", has_text="can’t be reached").count() == 1
    assert page.get_by_role("button", name="Try again").count() == 1
    page.evaluate("location.hash='login'")
    page.wait_for_timeout(300)
    assert page.locator("label[for=li-id]").inner_text() == "Email address"
    page.evaluate("location.hash='owner-setup'")
    page.wait_for_timeout(300)
    assert "assigned in the database" in page.locator("body").inner_text()
    page.evaluate("location.hash='feed'")
    page.wait_for_timeout(300)
    assert page.locator("h1", has_text="Welcome Back").count() == 1, "no session means no member pages"
    # The only errors allowed are the blocked network requests to Supabase.
    assert all("supabase" in e.lower() or "failed to fetch" in e.lower() or "err_" in e.lower() for e in errors), errors
    errors.clear()
