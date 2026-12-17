"""Issue reporting + feature flag acceptance tests (spec §17 and the §23 demonstration)."""
from conftest import help_menu, login, nav


def set_flag(page, key, on, reason="Acceptance test change", issue=None):
    """Owner/authorized admin changes a flag through the Feature Management UI."""
    nav(page, "Feature Management")
    box = page.locator(f"[data-flagtoggle={key}]")
    if box.is_checked() == on:
        return
    box.click()
    page.fill("#fc-reason", reason)
    if issue:
        page.select_option("#fc-issue", issue)
    page.locator(".mbox button[type=submit]").click()
    page.wait_for_timeout(150)
    assert page.locator(f"[data-flagtoggle={key}]").is_checked() == on


def api_submit(page):
    return page.evaluate("""() => { try { gardenPreviewApi.submitIssue({title:'Direct API attempt here',category:'Other',area:'Somewhere else',severity:'Low',description:'Submitted without using the form at all.'}); return 'accepted'; } catch (e) { return e.code; } }""")


def fill_report(page, title="Prayer Closet search finds nothing"):
    page.fill("#ri-title", title)
    page.select_option("#ri-category", "Something is broken")
    page.select_option("#ri-area", "Prayer Closet")
    page.locator("[name=ri-severity][value=Medium]").check()
    page.fill("#ri-description", "Searching for a word that is definitely in an entry shows no results.")


def test_demo_walkthrough(page, errors):
    # 1-4. Owner disables Website Issue Reporting with a reason linked to an issue
    login(page, "gardenowner")
    nav(page, "Feature Management")
    page.locator("[data-flagtoggle=website_issue_reporting]").click()
    page.locator(".mbox button[type=submit]").click()
    assert page.locator(".err[data-for=fc-reason]").inner_text() != "", "reason is required"
    page.fill("#fc-reason", "Pausing reports during a storage migration")
    page.select_option("#fc-issue", "GRD-0001")
    page.locator(".mbox button[type=submit]").click()
    page.wait_for_timeout(150)
    assert not page.locator("[data-flagtoggle=website_issue_reporting]").is_checked()
    # Dependent flags report the dependency
    assert "Requires Website Issue Reporting" in page.locator("#flag-issue_attachments").inner_text()

    # 5-6. Member: Report an Issue unavailable everywhere
    login(page, "hannah")
    help_menu(page)
    assert page.locator(".lnav .help-menu", has_text="Report an Issue").count() == 0, "option hidden"
    assert page.locator(".lnav .help-menu", has_text="My Reported Issues").count() == 1
    page.keyboard.press("Escape")
    page.evaluate("location.hash='report-issue'")
    page.wait_for_timeout(250)
    body = page.locator("#main").inner_text()
    assert "Feature unavailable" in body and "security vulnerability" in body.lower() and "support@thegarden.example" in body
    assert api_submit(page) == "feature_unavailable", "direct submission must be rejected"
    # My Reported Issues is independent and still shows earlier reports
    help_menu(page, "My Reported Issues")
    assert page.locator(".issue-card", has_text="GRD-0001").count() == 1

    # 7-8. Owner and administrator still reach existing issues, attachments and QA records
    login(page, "joyadmin")
    nav(page, "Issue Management")
    assert page.locator("table.issues tbody tr").count() == 4
    page.evaluate("location.hash='admin-issue--grd-0001'")
    page.wait_for_timeout(250)
    assert "saved-seeds-amen.png" in page.locator("#main").inner_text()
    page.evaluate("location.hash='admin-issue--grd-0003'")
    page.wait_for_timeout(250)
    assert "Link opens the guidelines" in page.locator("#main").inner_text(), "QA record preserved"

    # 9-10. Owner re-enables; member sees the button and the form again
    login(page, "gardenowner")
    set_flag(page, "website_issue_reporting", True, "Migration finished")
    login(page, "hannah")
    help_menu(page, "Report an Issue")
    page.get_by_role("button", name="Submit report").click()
    page.wait_for_timeout(900)
    assert page.locator(".err[data-for=ri-title]").inner_text() != ""
    assert page.locator(".err[data-for=ri-severity]").inner_text() != ""
    assert page.locator("#ri-files").count() == 1, "attachment uploader visible"
    fill_report(page)
    page.get_by_role("button", name="Submit report").click()
    page.wait_for_timeout(1000)
    assert page.locator(".trackid").inner_text() == "GRD-0005"
    page.screenshot(path="screenshots/issue_submitted.png")

    # 11-12. Attachments off independently: text-only reports still work
    login(page, "gardenowner")
    set_flag(page, "issue_attachments", False, "Upload bug under investigation", issue="GRD-0004")
    login(page, "hannah")
    help_menu(page, "Report an Issue")
    assert page.locator("#ri-files").count() == 0
    fill_report(page, "Second report without any files")
    page.get_by_role("button", name="Submit report").click()
    page.wait_for_timeout(1000)
    assert page.locator(".trackid").inner_text() == "GRD-0006"

    # 13. Audit history shows the flag changes with linked issue IDs
    login(page, "gardenowner")
    nav(page, "Audit Logs")
    page.get_by_role("tab", name="Feature flags").click()
    text = page.locator("#main").inner_text()
    assert text.count("feature_flag.updated") >= 3 and "GRD-0001" in text and "GRD-0004" in text
    nav(page, "Feature Management")
    page.locator("#flag-issue_attachments summary").click()
    page.locator("#flag-issue_attachments [data-act=fmRollback]").first.click()
    page.fill("#fr-reason", "Upload bug fixed")
    page.locator(".mbox button[type=submit]").click()
    page.wait_for_timeout(150)
    assert page.locator("[data-flagtoggle=issue_attachments]").is_checked(), "rollback restored attachments"
    page.screenshot(path="screenshots/feature_management.png", full_page=True)
    assert not errors, errors


def test_access_control(page, errors):
    login(page, "calebmod")
    assert page.locator(".lnav a", has_text="Issue Management").count() == 0
    page.evaluate("location.hash='admin-issues'")
    page.wait_for_timeout(250)
    assert "Not available to your account" in page.locator("#main").inner_text(), "moderators cannot open Issue Management"

    login(page, "hannah")
    page.evaluate("location.hash='admin-issue--grd-0002'")
    page.wait_for_timeout(250)
    assert "Not available to your account" in page.locator("#main").inner_text()
    page.evaluate("location.hash='my-issue--grd-0002'")
    page.wait_for_timeout(250)
    assert "only view issues you reported" in page.locator("#main").inner_text(), "members cannot read others' reports"
    page.evaluate("location.hash='feature-management'")
    page.wait_for_timeout(250)
    assert "Not available to your account" in page.locator("#main").inner_text()

    # Feature Management: Owner and Developers only. Administrators cannot see it.
    login(page, "joyadmin")
    assert page.locator(".lnav a", has_text="Feature Management").count() == 0
    page.evaluate("location.hash='feature-management'")
    page.wait_for_timeout(250)
    assert "Not available to your account" in page.locator("#main").inner_text()
    # Developers change non-production flags; Production needs the Owner's authorization
    login(page, "devlena")
    nav(page, "Feature Management")
    assert page.locator("[data-flagtoggle=issue_kanban_board]").is_disabled(), "production locked for developers"
    page.select_option("#fm-env", "staging")
    assert not page.locator("[data-flagtoggle=issue_kanban_board]").is_disabled(), "staging editable"
    login(page, "gardenowner")
    nav(page, "Feature Management")
    page.locator("[data-change=fmGrant][data-user=devlena]").check()
    login(page, "devlena")
    nav(page, "Feature Management")
    page.select_option("#fm-env", "production")
    assert not page.locator("[data-flagtoggle=issue_kanban_board]").is_disabled(), "authorized for production"
    assert not errors, errors


def test_dashboard_flags_and_owner_access(page, errors):
    login(page, "gardenowner")
    set_flag(page, "issue_management", False, "Dashboard maintenance")
    login(page, "joyadmin")
    assert page.locator(".lnav a", has_text="Issue Management").count() == 0
    page.evaluate("location.hash='admin-issues'")
    page.wait_for_timeout(250)
    assert "Feature unavailable" in page.locator("#main").inner_text()
    login(page, "gardenowner")
    nav(page, "Issue Management")
    assert "essential Owner access" in page.locator("#main").inner_text()
    set_flag(page, "issue_management", True, "Maintenance done")

    # Kanban off: backlog table stays
    set_flag(page, "issue_kanban_board", False, "Board layout bug")
    nav(page, "Issue Management")
    assert page.get_by_role("tab", name="Kanban board").count() == 0
    assert page.locator("table.issues").count() == 1

    # QA interface off: a defect still cannot be closed without a passing QA result
    set_flag(page, "issue_qa_verification", False, "QA tool upgrade")
    page.evaluate("location.hash='admin-issue--grd-0001'")
    page.wait_for_timeout(250)
    page.select_option("#id-status", "Closed")
    page.wait_for_timeout(200)
    assert page.locator("#id-status").input_value() == "Ready for QA"
    set_flag(page, "issue_qa_verification", True, "QA tool back")
    page.evaluate("location.hash='admin-issue--grd-0001'")
    page.wait_for_timeout(250)
    page.select_option("#qa-result", "Pass")
    page.fill("#qa-notes", "Count updates immediately on Saved Seeds")
    page.get_by_role("button", name="Record QA result").click()
    page.wait_for_timeout(150)
    assert page.locator("#id-status").input_value() == "Resolved"
    page.select_option("#id-status", "Closed")
    page.wait_for_timeout(150)
    assert page.locator("#id-status").input_value() == "Closed"
    assert not errors, errors


def test_environments_persistence_and_logging(page, errors):
    login(page, "gardenowner")
    nav(page, "Feature Management")
    page.select_option("#fm-env", "staging")
    page.locator("[data-flagtoggle=website_issue_reporting]").click()
    page.fill("#fc-reason", "Staging only test")
    page.locator(".mbox button[type=submit]").click()
    page.wait_for_timeout(150)
    page.select_option("#fm-env", "production")
    assert page.locator("[data-flagtoggle=website_issue_reporting]").is_checked(), "production unaffected by staging"

    # Persistence: reload keeps changes
    set_flag(page, "issue_notifications", False, "Quiet period")
    page.reload()
    page.wait_for_timeout(500)
    nav(page, "Feature Management")
    assert not page.locator("[data-flagtoggle=issue_notifications]").is_checked()

    # Logging is independent of Issue Reporting
    set_flag(page, "website_issue_reporting", False, "Logging independence check")
    nav(page, "Audit Logs")
    page.get_by_role("tab", name="Application errors").click()
    page.get_by_role("button", name="Record a test error").click()
    page.wait_for_timeout(300)
    page.get_by_role("tab", name="Application errors").click()
    assert "Test error from Audit Logs" in page.locator("#main").inner_text()
    errors.clear()  # the test error above is intentional
