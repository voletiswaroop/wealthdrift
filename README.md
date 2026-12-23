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

## Technology

- React 18, TypeScript, and Vite
- React Router for page navigation
- IndexedDB through `idb` for local persistence
- Recharts for financial visualizations
- `vite-plugin-pwa` / Workbox for the PWA manifest and service worker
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

## Phone OTP sign-in

Login uses the MSG91 OTP Widget with the existing custom phone and code screens. Create an OTP Login widget in MSG91, keep web reCAPTCHA enabled, restrict it to India, and copy its Widget ID and OTP Widget token into these Vercel environment variables (and `.env.local` for local development):

```env
VITE_MSG91_WIDGET_ID=
VITE_MSG91_TOKEN_AUTH=
```

The OTP Widget token is intended for its client integration; never put the account Authkey in a `VITE_` variable. Add the variables to the Vercel deployment environments and redeploy. MSG91 charges for OTP delivery; check its current rate card before enabling production traffic. Phone sign-in creates a local browser session and keeps financial data in IndexedDB on that device. It does not provide cloud account sync or server-side data access control.

## Current integration scope

This repository provides a local-first client experience. Cloud Notion synchronization, server-side backup, push notification delivery, and AI ingestion are not connected. Settings for those future integrations do not activate those services.
