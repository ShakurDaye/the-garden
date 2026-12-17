"""Shared Playwright fixtures: a local static server and a fresh browser page per test."""
import json
import os
import socket
import subprocess
import time
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SHOTS = ROOT / "screenshots"
STORAGE_KEY = "garden-local-v2"
FIXTURE_INVITES = [f"fixture-invite-{i}" for i in range(1, 11)]


def _free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture(scope="session")
def base_url():
    if os.environ.get("GARDEN_URL"):
        yield os.environ["GARDEN_URL"].rstrip("/") + "/"
        return
    port = _free_port()
    srv = subprocess.Popen(["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=ROOT,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    yield f"http://127.0.0.1:{port}/"
    srv.terminate()


@pytest.fixture(scope="session")
def browser():
    SHOTS.mkdir(exist_ok=True)
    with sync_playwright() as p:
        kwargs = {}
        if os.environ.get("CHROME_PATH"):
            kwargs = {"executable_path": os.environ["CHROME_PATH"], "args": ["--no-sandbox"]}
        b = p.chromium.launch(**kwargs)
        yield b
        b.close()


@pytest.fixture(scope="session")
def fixture_state():
    """The fictional test world (tests/fixtures), as JSON. Loaded only into test browsers."""
    out = subprocess.run(["node", "tests/fixtures/e2e-state.mjs"], cwd=ROOT, capture_output=True, text=True, check=True)
    return out.stdout


@pytest.fixture
def errors():
    return []


def _page(browser, base_url, errors, fixture_state=None, **ctx):
    context = browser.new_context(**ctx)
    if fixture_state:
        # Seed the test browser's storage before the app loads, unless a test already saved state.
        context.add_init_script(
            f"if (!localStorage.getItem({json.dumps(STORAGE_KEY)})) "
            f"localStorage.setItem({json.dumps(STORAGE_KEY)}, {json.dumps(fixture_state)});"
        )
    page = context.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    # Fonts are optional; block them so tests do not depend on the network.
    page.route("**/fonts.googleapis.com/**", lambda r: r.abort())
    page.route("**/fonts.gstatic.com/**", lambda r: r.abort())
    page.goto(base_url)
    page.wait_for_timeout(400)
    return page


@pytest.fixture
def page(browser, base_url, errors, fixture_state):
    p = _page(browser, base_url, errors, fixture_state, viewport={"width": 1400, "height": 900})
    yield p
    p.context.close()


@pytest.fixture
def clean_page(browser, base_url, errors):
    """A browser with no stored data: the application exactly as a new deployment starts."""
    p = _page(browser, base_url, errors, None, viewport={"width": 1400, "height": 900})
    yield p
    p.context.close()


@pytest.fixture
def make_page(browser, base_url, errors, fixture_state):
    pages = []

    def factory(clean=False, **ctx):
        p = _page(browser, base_url, errors, None if clean else fixture_state, **ctx)
        pages.append(p)
        return p

    yield factory
    for p in pages:
        p.context.close()


def login(page, username, password="Garden123!"):
    """Sign in through the real login form. Test accounts come from tests/fixtures."""
    if page.locator(".lnav [data-act=logout]").count():
        page.locator(".lnav [data-act=logout]").first.click()
    page.get_by_role("button", name="Log in").first.click()
    page.fill("#li-id", username)
    page.fill("#li-pw", password)
    page.get_by_role("button", name="Log in", exact=True).last.click()
    page.wait_for_timeout(1100)


def nav(page, label):
    page.locator(".lnav a", has_text=label).first.click()
    page.wait_for_timeout(150)


def help_menu(page, option=None):
    """Open the Help & Support menu in the sidebar; optionally choose an option by its label."""
    page.locator(".lnav .help-btn").click()
    page.wait_for_timeout(100)
    if option:
        page.locator(".lnav .help-menu [role=menuitem]", has_text=option).click()
        page.wait_for_timeout(150)
