# The Garden

**Plant Seeds. Grow Together.**
*Rooted in Christ. Growing Together in Faith.*

> "I planted, Apollos watered, but God gave the growth." — 1 Corinthians 3:6 (ESV)

The Garden is a Christian social media and discipleship platform. This repository holds the **interactive preview** (Phases 1–2): a single-page front end that runs entirely in the browser.

## Live preview

Hosted free on GitHub Pages: `https://<your-username>.github.io/the-garden/`

Demo sign-in (simulated):

| Username | Password | Journey |
|---|---|---|
| `hannah` | `Garden123!` | Disciple of Christ |
| `newleaf` | `Garden123!` | New Believer |

You can also create your own account. It is stored only in your browser.

## What's in the preview

- Scripture-first landing page with New Believer and Disciple of Christ journey cards
- Login and registration with field validation; returning users skip journey selection
- New Believer and Disciple of Christ dashboards
- Garden Feed with filters, the Plant a Seed composer (500 characters, categories, Scripture references, images, preview, edit and delete)
- Custom icons: praying hands (Amen), cloud (Replies), seed (Share a Seed), bookmark (Saved Seeds)
- Profiles, follow, mute, block, report, notifications
- Prayer Closet (private), Fellowship Circles, Bible Study, Devotionals, Settings
- Moderator dashboard demonstration
- Light and dark mode; desktop, tablet and mobile layouts

## Simulated in this preview

Nothing here is a production system:

- **Authentication** is simulated. Accounts live in the browser's `localStorage`, and passwords use a non-secure demo hash.
- **Moderation** is a keyword demonstration, not a safety system.
- **Data** (Seeds, users, groups, notifications) is fictional sample content stored locally. Nothing is posted publicly or shared between visitors.

Don't use real passwords on the preview.

## Scripture

Scripture uses the **King James Version** (public domain). The foundational verse is quoted from the ESV. A licensed modern translation is to be chosen before launch.

## Project structure

```
index.html            The whole app: HTML, CSS and JavaScript in one file
tests/test_garden.py  End-to-end browser tests (Playwright)
.nojekyll             Tells GitHub Pages to serve files as-is
```

Branding, terminology (Seeds, Amen, Garden Feed…), the color palette and the character limit all live in the `CONFIG` object at the top of the script.

## Run locally

Open `index.html` in a browser. There's no build step.

## Tests

```bash
pip install playwright
python -m playwright install chromium
python tests/test_garden.py
```

The suite checks 53 flows: landing, registration, login, journey routing, Seeds (create, edit, delete, character limit), Amen/Share/Save toggles, replies, follow/block/report, moderation outcomes, Prayer Closet privacy, journey changes preserving data, restriction enforcement, dark mode, and mobile/tablet layouts with no horizontal scrolling. Screenshots are written to `screenshots/`.

## Roadmap

1. ~~Interactive foundation~~
2. ~~Social media preview~~
3. Functional backend: Next.js, TypeScript, Supabase, PostgreSQL, secure auth, persistence
4. Community protection: AI-assisted moderation, reporting, moderator review, appeals
5. Spiritual growth: expanded journeys, devotionals, studies, Fellowship Circles
