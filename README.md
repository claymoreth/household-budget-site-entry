# Ledger House — Household Budget

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/claymoreth/household-budget-site-entry/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/claymoreth/household-budget-site-entry/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A calm, clear household budget site for the fictional Marlow household
(Maya, teacher; Jordan, electrician), covering June–November 2026.

## Run it

```sh
node serve.ts            # serves app/ on http://localhost:8080
node serve.ts --port 8905
```

Open http://localhost:8080 in a browser. No build step, no network
requests, no external fonts or libraries — plain HTML, CSS and ES modules.

## Features

- **Dashboard** — monthly income, spending, balance and savings rate,
  spending-by-category bar chart, recent transactions, budget watch and
  savings-goal progress. Month switcher (Jun–Nov 2026).
- **Transactions** — full list with month / category / type filters, text
  search, date and amount sorting, plus add, edit and delete.
- **Budgets** — per-category monthly budgets with progress bars, over/under
  amounts and inline editing.
- **Savings Goals** — three starter goals (Emergency Fund, Family Holiday,
  New Washing Machine) with progress, contributions and add-a-goal.
- **Reports** — 6-month income-vs-spending chart, a donut breakdown of the
  current month, a month-by-month table and plain-language insights.

All figures are computed from one deterministic, seeded transaction dataset
(`app/data.js`), so totals, charts and tables always agree. Data persists in
`localStorage`; the footer button "Reset demo data" restores the originals.

## Files

- `app/index.html` — shell, header, navigation, footer
- `app/style.css` — warm-paper / deep-green / soft-gold design, system fonts only
- `app/data.js` — seeded transaction generator, budgets, goals
- `app/store.js` — state, localStorage, computed totals
- `app/format.js` — money and date formatting
- `app/charts.js` — hand-drawn SVG bar and donut charts
- `app/views.js` — the five views
- `app/main.js` — hash router and event handling
