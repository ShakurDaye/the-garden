"""Automated accessibility checks (axe-core, WCAG 2 A/AA and best practices) in light and dark mode."""
from pathlib import Path

import pytest

from conftest import login

AXE = (Path(__file__).resolve().parents[2] / "node_modules/axe-core/axe.min.js").read_text()
PAGES = ["home", "feed", "explore", "prayer", "settings", "report-issue", "my-issues",
         "admin-issues", "admin-issue--grd-0001", "feature-management", "audit-logs", "moderation", "owner"]


def violations(page):
    # Let notices finish fading so their colors are measured at rest.
    page.wait_for_function("!document.querySelector('#toast.show')", timeout=6000)
    page.wait_for_timeout(300)
    if not page.evaluate("!!window.axe"):
        page.add_script_tag(content=AXE)
    return page.evaluate(
        """async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] }))
            .violations.map(v => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ')}`)"""
    )


@pytest.mark.parametrize("scheme", ["light", "dark"])
def test_no_accessibility_violations(make_page, errors, scheme):
    page = make_page(viewport={"width": 1300, "height": 900}, color_scheme=scheme)
    found = {"landing": violations(page)}
    page.evaluate("location.hash='login'")
    page.wait_for_timeout(300)
    found["login"] = violations(page)
    login(page, "gardenowner")
    for view in PAGES:
        page.evaluate(f"location.hash='{view}'")
        page.wait_for_timeout(300)
        found[view] = violations(page)
    page.locator(".lnav .help-btn").click()
    page.wait_for_timeout(150)
    found["help menu"] = violations(page)
    failed = {k: v for k, v in found.items() if v}
    assert not failed, failed
    assert not errors, errors


@pytest.mark.parametrize("scheme", ["light", "dark"])
def test_empty_site_has_no_accessibility_violations(make_page, errors, scheme):
    """The clean, empty app: sign-in, invitation-only registration, Owner setup and empty states."""
    page = make_page(clean=True, viewport={"width": 1300, "height": 900}, color_scheme=scheme)
    found = {}
    for view in ["landing", "login", "register", "owner-setup"]:
        page.evaluate(f"location.hash='{view}'")
        page.wait_for_timeout(300)
        found[view] = violations(page)
    failed = {k: v for k, v in found.items() if v}
    assert not failed, failed
    assert not errors, errors
