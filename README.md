# Wealth Drift

Wealthdrift is a mobile-first personal finance Progressive Web App for tracking income, expenses, category budgets, and upcoming loan or credit-card payments. The interface is designed for a phone-sized screen, with a compact home dashboard, a floating add-transaction action, and persistent bottom navigation.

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

## Current integration scope

This repository currently provides a local-first client experience. Login is a demo flow that accepts any six-digit code; it is not backed by SMS OTP delivery or a production authentication service. Cloud Notion synchronization, server-side backup, push notification delivery, and AI ingestion are not connected. Settings for those future integrations do not activate those services.
