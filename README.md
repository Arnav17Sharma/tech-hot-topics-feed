# Tech Hot Topics Feed

Daily tech briefing feed, published with GitHub Pages at
https://arnav17sharma.github.io/tech-hot-topics-feed/

![Tech Hot Topics Feed landing page](assets/landing.png)

## Structure

The site is a lightweight template plus day-wise content. No edition
content is hardcoded into the page.

- `index.html` — the shell/template: header, search and filters, section
  frames, and the edition detail view. It contains no per-edition content.
- `assets/feed.css` — the cream neo-brutalist theme.
- `assets/feed.js` — renders the latest edition and archive cards from the
  manifest, handles search/filtering, and loads an edition fragment when a
  card is opened (`#/edition/YYYY-MM-DD`).
- `editions/index.json` — the manifest: one entry per edition, newest
  first, with date, kicker, headline, summary, top 3 stories, tags, and
  filter categories.
- `editions/YYYY-MM-DD.html` — that day's full edition (Heat Index, all
  stories, GitHub Trending, Make it productive, Sources), loaded on demand.

## Adding an edition

1. Add `editions/YYYY-MM-DD.html` with the day's full edition fragment.
2. Prepend a matching entry to `editions/index.json`.
3. Commit both files. GitHub Pages republishes automatically.

The homepage loads the shell, stylesheet, script, and manifest only
(about 150 KB before compression); a full edition loads only when opened.

## Subscriptions

The sticky Subscribe button (top-right, stays on scroll) posts to a small
Google Apps Script backend owned by this project — source in
`subscribe-backend/Code.gs`, deployed as a web app on the
arnavsharma.muse@gmail.com Google account. Signups (email, preferred
delivery time, timezone) are stored in a Google Sheet on that account,
never in this repo. A scheduled job reads the list with a shared secret
and emails each subscriber the daily edition at their chosen local time.
