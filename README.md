# Wealth Drift

Wealthdrift is a mobile-first personal finance Progressive Web App for tracking income, expenses, category budgets, and upcoming loan or credit-card payments.

## Project features

- **Home dashboard:** Monthly net cash flow and category ring chart, urgent dues, exceeded-budget alerts, and Monthly/Recent transaction tabs.
- **Urgent dues and budget alerts:** Swipeable carousels with previous/next controls and a two-dot position indicator. Budget alerts appear when spending reaches or exceeds the category limit.
- **Transactions:** Add, edit, and delete transactions; search and filter by type or category; open an edit form by selecting a transaction row. The Recent tab shows the latest 20 transactions.
- **Categories:** Browse categories and create or edit their names, icons, colors, and transaction types. Selecting a category in the home Monthly tab opens the transaction ledger filtered to that category and selected month.
- **Budgets:** Set category limits and see current spend, utilization, and over-budget status.
- **Loans and cards:** View liability balances, credit utilization, and upcoming payment dates. Marking a due as paid clears its displayed balance and advances its due date locally.
- **Reports:** Compare income and expenses over six or twelve months and review top merchants.
- **PWA shell:** Vite precaches the app shell for offline launches. Financial records are stored locally in IndexedDB.

## QA review

See [QA test cases and manual review results](QA_TEST_CASES.md) for page-by-page coverage, observed results, and outstanding edge cases.

## Technology

- React 18, TypeScript, and Vite
- React Router for page navigation
- IndexedDB through `idb` for local persistence
- Recharts for financial visualizations
- `vite-plugin-pwa` / Workbox for the PWA manifest and service worker
- Playwright for repeatable Chromium end-to-end smoke and regression tests
- Lucide React icons

## Run locally

```bash
pnpm install
pnpm dev
```

## Production build

```bash
pnpm build
```

## Browser tests

Install the Chromium browser once, then run the isolated end-to-end suite:

```bash
pnpm install
pnpm test:e2e:install
pnpm test:e2e
```

The suite starts its own Vite server on port `4174` and runs against a fresh browser context per test. Use `pnpm test:e2e:headed` to watch the tests in a visible browser.

## Email sign-in

Login uses Firebase passwordless email links, so sign-in does not send paid SMS or WhatsApp messages. In Firebase Console, enable **Email/Password** and **Email link (passwordless sign-in)** under Authentication providers. Add the production Vercel hostname to Firebase Authentication's authorized domains, then copy the Firebase web app settings into these Vercel environment variables (and `.env.local` for local development):

```env
WD_FIREBASE_API_KEY=
WD_FIREBASE_AUTH_DOMAIN=
WD_FIREBASE_PROJECT_ID=
WD_FIREBASE_APP_ID=
WD_REQUIRE_AUTH=true
```

Add the variables to Vercel's deployment environments and redeploy. Firebase lists most Authentication options as no-cost on the Spark plan; free-plan limits apply. The emailed link is one-time and must be opened with the same email address. Authentication is skipped automatically during local Vite development. Deployed builds require sign-in by default and protect every app route. Set `WD_REQUIRE_AUTH=false` in the deployment build environment and redeploy to disable the route guard. Signing in does not sync the ledger: financial data remains in local IndexedDB on that device.

## Current integration scope

This repository provides a local-first client experience with Firebase email-link sign-in. Cloud Notion synchronization, server-side backup, push notification delivery, and AI ingestion are not connected. Settings for those future integrations do not activate those services.
