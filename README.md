# Terminal

The Desk, with prices refreshed by GitHub Actions.

- `portfolios.json` — the position lists (edit this to change them)
- `scripts/refresh.mjs` — fetches prices and writes `site/wl.js`
- `site/` — the page; the workflow publishes it to the `gh-pages` branch
- `scripts/scan.mjs` and `.github/workflows/scan.yml` — the daily Core-Satellite scan (the scan script itself is stored encrypted)
- `state/` — what the scan carries from one day to the next
