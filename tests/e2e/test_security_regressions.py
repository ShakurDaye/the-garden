"""Regression tests for the cleanup sprint's security findings (docs/technical-debt.md)."""
from conftest import login


def forge(page, act, arg):
    """Trigger a click handler directly, as a tampered page or script could."""
    page.evaluate(
        """([act, arg]) => { const b = document.createElement('button'); b.dataset.act = act; b.dataset.arg = arg;
        document.body.appendChild(b); b.click(); b.remove(); }""",
        [act, arg],
    )
    page.wait_for_timeout(150)


def stored(page, expr):
    return page.evaluate(f"(() => {{ const S = JSON.parse(localStorage.getItem('garden-local-v2')); return {expr}; }})()")


def test_personal_data_is_private_per_account(page, errors):
    """C-1: one account must never see another's Prayer Closet or Saved Seeds on the same browser."""
    login(page, "hannah")
    page.evaluate("location.hash='prayer'")
    page.wait_for_timeout(200)
    page.fill("#pc-title", "Hannah private prayer")
    page.fill("#pc-body", "Only Hannah should ever read this.")
    page.get_by_role("button", name="Save privately").click()
    page.evaluate("location.hash='feed'")
    page.wait_for_timeout(200)
    page.locator('.seed:has-text("His mercies are new") .act.save').first.click()
    login(page, "newleaf")
    page.evaluate("location.hash='prayer'")
    page.wait_for_timeout(200)
    assert page.locator(".entry", has_text="Hannah private prayer").count() == 0
    page.evaluate("location.hash='saved'")
    page.wait_for_timeout(200)
    assert page.locator(".seed").count() == 0, "Saved Seeds are private"
    login(page, "hannah")
    page.evaluate("location.hash='prayer'")
    page.wait_for_timeout(200)
    assert page.locator(".entry", has_text="Hannah private prayer").count() == 1, "still there for Hannah"
    assert not errors, errors


def test_forged_actions_are_refused(page, errors):
    """C-2, H-1, H-2: actions refuse without ownership or permission, even when called directly."""
    login(page, "newleaf")
    forge(page, "doDel", "s1")  # a Seed by another member
    assert stored(page, "S.seeds.some(s => s.id === 's1')"), "C-2: cannot delete another member's Seed"
    forge(page, "mod", "q2|ban|confirmed")
    assert stored(page, "S.modStatuses.stormcloud") == "Warned", "H-1: members cannot ban"
    forge(page, "appealDecide", "a-none|Upheld for user")

    login(page, "calebmod")
    forge(page, "mod", "q2|ban|confirmed")
    assert stored(page, "S.modStatuses.stormcloud") == "Warned", "moderators cannot ban"
    forge(page, "mod", "q2|restrict")
    assert stored(page, "S.modStatuses.stormcloud") == "Posting Restricted", "moderators can restrict"

    # H-2: a restricted member cannot share by calling the action directly
    login(page, "hannah")
    page.evaluate(
        """() => { const k = 'garden-local-v2'; const s = JSON.parse(localStorage.getItem(k));
        s.userData.hannah.accountStatus = 'Posting Restricted'; localStorage.setItem(k, JSON.stringify(s)); }"""
    )
    page.reload()
    page.wait_for_timeout(400)
    shares_before = stored(page, "S.seeds.filter(s => s.share).length")
    forge(page, "doShare", "s3")
    assert stored(page, "S.seeds.filter(s => s.share).length") == shares_before
    assert not errors, errors


def test_only_owner_changes_disciplinary_rules(page, errors):
    login(page, "calebmod")
    page.evaluate("location.hash='moderation'")
    page.wait_for_timeout(200)
    assert page.locator("#dr0").is_disabled()
    login(page, "gardenowner")
    page.evaluate("location.hash='moderation'")
    page.wait_for_timeout(200)
    page.select_option("#dr0", "7-day suspension")
    assert "rule_changed" in page.locator("#main").inner_text()
    assert not errors, errors
