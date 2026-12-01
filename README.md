# Expenses Tracker

A standalone, offline-first, mobile-installable personal expense tracker (PWA) that stores all financial records privately on your device using IndexedDB—with no backend server, no external database, and no account required.

## Key Features

- **100% On-Device Storage**: Expenses, custom categories, monthly/category budgets, and preferences are stored locally in IndexedDB (with persistent storage request and automatic fallback).
- **Works Completely Offline**: Pre-cached service worker (`public/sw.js`) and local database allow full usage without an internet connection.
- **Installable Mobile App (PWA)**: Install directly onto Android (Chrome/Edge) and iOS (Safari **Share → Add to Home Screen**), including an **Add Expense** home-screen shortcut.
- **Daily & Monthly Dashboard**: Current-month spend, month-over-month comparison, daily/weekly/yearly totals, highest categories, and recent transactions.
- **Budgets & Warnings**: Overall monthly budget and per-category limits with automatic warnings at 80% and 100%.
- **Insights & Search**: Daily spend chart, 12-month yearly comparison chart, category share donut, payment method breakdown, and date-grouped search/filters.
- **JSON & CSV Backup / Restore**: Export full validated JSON backups or CSV spreadsheets, and import JSON or CSV files with Merge or Replace options.

## Production Build & Sharing

This repository builds a standalone, prerendered production bundle with zero backend dependencies:

```sh
npm install
npm run build
```

The production static app is emitted to `.output/public/` (including `index.html`, `manifest.webmanifest`, `sw.js`, `icons/`, and bundled `assets/`). You can deploy `.output/public/` directly to any static host or CDN (Cloudflare Pages, Netlify, Vercel, GitHub Pages, or Lovable Publish) and share the public HTTPS URL so anyone can open and install it on their smartphone.

## Development & Tests

```sh
npm test
npm run lint
npm run build
```
