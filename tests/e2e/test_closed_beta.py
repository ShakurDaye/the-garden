"""Closed beta acceptance: the app starts empty, the Owner is set up once, testers join only by
invitation, and everything shown comes from real records. Uses a browser with no stored data."""
from conftest import STORAGE_KEY

PASSWORD = "Seedling2026"
FICTIONAL = ["graceinbloom", "Grace Okafor", "gardenowner", "Ezra Stone", "Morning Prayer Circle", "Garden123", "hannah"]


def stored(page, expr):
    return page.evaluate(f"(() => {{ const S = JSON.parse(localStorage.getItem('{STORAGE_KEY}')) || {{}}; return {expr}; }})()")


def fill_account(page, first, user, email, journey):
    page.fill("#rg-first", first)
    page.fill("#rg-last", "Tester")
    page.fill("#rg-user", user)
    page.fill("#rg-email", email)
    page.fill("#rg-pw", PASSWORD)
    page.fill("#rg-pw2", PASSWORD)
    page.locator(f"[name=rg-j][value={journey}]").check()


def go(page, view):
    page.evaluate(f"location.hash={view!r}")
    page.wait_for_timeout(250)


def metric(page, key):
    return page.locator(f"[data-metric={key}] b").inner_text()


def logout(page):
    page.locator(".lnav [data-act=logout]").first.click()
    page.wait_for_timeout(200)


def test_clean_start_to_first_tester(clean_page, errors):
    page = clean_page
    # 1. A brand-new site: nothing fictional anywhere
    for view in ["landing", "login"]:
        go(page, view)
        body = page.locator("body").inner_text()
        assert not [n for n in FICTIONAL if n in body], view
    assert page.locator("[data-act=demoLogin]").count() == 0, "no demo sign-in buttons"
    # Owner setup is reached only by its direct address, never linked from public pages
    assert page.get_by_role("link", name="Set up the Owner account").count() == 0

    # 2. Registration is invitation-only
    go(page, "register")
    assert page.locator("#rg-invite").count() == 1
    fill_account(page, "Uninvited", "uninvited", "u@example.com", "new")
    page.check("#rg-tos")
    page.check("#rg-cg")
    page.get_by_role("button", name="Create Account").click()
    page.wait_for_timeout(200)
    assert "invitation" in page.locator(".err[data-for=rg-invite]").inner_text()
    assert stored(page, "Object.keys(S.accounts || {}).length") == 0

    # 3. One-time Owner setup, then zeros in the Owner Control Center
    go(page, "owner-setup")
    fill_account(page, "Faith", "founder", "founder@example.com", "disciple")
    page.get_by_role("button", name="Create the Owner account").click()
    page.wait_for_timeout(400)
    assert page.locator("h1", has_text="Owner Control Center").count() == 1
    assert metric(page, "users_total") == "1"
    for key in ["seeds_published", "amens", "replies", "reposts", "issues_total", "mod_pending", "banned"]:
        assert metric(page, key) == "0", key
    go(page, "owner-setup")
    assert "already been set up" in page.locator("body").inner_text()

    # 4. Empty states as the Owner
    go(page, "admin-issues")
    assert page.locator(".empty-state h2", has_text="No website issues reported.").count() == 1
    go(page, "moderation")
    assert page.locator(".empty-state h2", has_text="No pending reports.").count() == 1

    # 5. Invite a tester
    go(page, "owner")
    page.fill("#inv-email", "tester@example.com")
    page.get_by_role("button", name="Create invitation").click()
    page.wait_for_timeout(300)
    link = page.locator("[data-invitation] input").first.input_value()
    assert "#register--" in link
    code = link.split("#register--")[1]
    assert len(code) >= 24
    logout(page)

    # 6. The tester registers through the link and sees the beta notice
    page.goto(link)
    page.wait_for_timeout(500)
    assert page.locator("#rg-invite").input_value().upper() == code.upper()
    fill_account(page, "Tess", "tess", "tester@example.com", "new")
    page.check("#rg-tos")
    page.check("#rg-cg")
    page.get_by_role("button", name="Create Account").click()
    page.wait_for_timeout(1000)
    assert page.locator(".beta-notice", has_text="Welcome to The Garden Closed Beta").count() == 1
    assert stored(page, "S.accounts.tess.role") == "member"
    page.get_by_role("button", name="Dismiss the closed beta notice").click()
    page.reload()
    page.wait_for_timeout(500)
    assert page.locator(".beta-notice").count() == 0, "dismissal is remembered"

    # 7. Empty states and the first Seed
    expected = {
        "notifications": "You're all caught up.",
        "saved": "No saved Seeds yet.",
        "circles": "No Fellowship Circles yet.",
        "prayer": "Your Prayer Closet.",
        "my-issues": "No reported issues.",
    }
    for view, heading in expected.items():
        go(page, view)
        assert page.locator(".empty-state h2", has_text=heading).count() >= 1, view
    go(page, "explore")
    assert page.locator(".circle", has_text="@founder").count() == 1, "People lists real accounts only"
    go(page, "profile")
    page.get_by_role("tab", name="Connections").click()
    page.wait_for_timeout(150)
    assert page.locator(".empty-state h2", has_text="Start growing your community.").count() == 1
    go(page, "feed")
    empty = page.locator(".empty-state", has_text="Welcome to The Garden")
    assert "Every garden begins with a seed." in empty.inner_text()
    empty.get_by_role("button", name="Plant a Seed").click()
    page.wait_for_timeout(200)
    page.fill("#c2-text", "Grateful to be one of the first here. Grace and peace to you all.")
    page.select_option("#c2-cat", "Encouragement")
    page.locator("#c2-btn").click()
    page.wait_for_timeout(1500)
    page.reload()
    page.wait_for_timeout(500)
    go(page, "feed")
    assert page.locator(".seed", has_text="Grateful to be one of the first here").count() == 1, "Seed persists"
    assert page.locator(".seed .act.amen").first.inner_text().strip() in ("", "0"), "no artificial Amens"

    # 8. A real issue report gets the first tracking number
    go(page, "report-issue")
    page.fill("#ri-title", "Feed takes a while to load")
    page.select_option("#ri-category", "Something is broken")
    page.select_option("#ri-area", "Garden Feed")
    page.locator("[name=ri-severity][value=Low]").check()
    page.fill("#ri-description", "The Garden Feed shows a loading state for a few seconds.")
    page.get_by_role("button", name="Submit report").click()
    page.wait_for_timeout(1500)
    assert stored(page, "S.issues.map(i => i.id)") == ["GRD-0001"]
    logout(page)

    # 9. The invitation cannot be reused
    page.goto(link)
    page.wait_for_timeout(500)
    fill_account(page, "Again", "again", "again@example.com", "new")
    page.check("#rg-tos")
    page.check("#rg-cg")
    page.get_by_role("button", name="Create Account").click()
    page.wait_for_timeout(200)
    assert "already been used" in page.locator(".err[data-for=rg-invite]").inner_text()

    # 10. The Owner sees the real numbers and the real report
    go(page, "login")
    page.fill("#li-id", "founder")
    page.fill("#li-pw", PASSWORD)
    page.get_by_role("button", name="Log In", exact=True).last.click()
    page.wait_for_timeout(1000)
    go(page, "owner")
    assert metric(page, "users_total") == "2"
    assert metric(page, "seeds_published") == "1"
    assert metric(page, "issues_total") == "1"
    assert page.locator("tr", has_text="@tess").count() == 1, "tester listed"
    go(page, "admin-issues")
    assert page.locator("text=GRD-0001").count() >= 1

    # 11. Nothing fictional comes back after a full reload
    page.reload()
    page.wait_for_timeout(500)
    assert sorted(stored(page, "Object.keys(S.accounts)")) == ["founder", "tess"]
    assert not errors, errors
