# Wealthdrift

A responsive, local-first personal finance dashboard built with React, TypeScript, Vite, IndexedDB, and Recharts.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Transaction and budget data stay in the browser. The PWA shell is precached for offline launches. Backend-dependent services (OTP, Notion sync, push delivery, and AI ingestion) need serverless API routes and provider credentials before they can be enabled.
