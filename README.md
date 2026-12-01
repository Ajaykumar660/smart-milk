# Smart Milk Business Management & AI Assistant

An **offline-first**, zero-cost **Milk Delivery Business Management Application** built with React, TypeScript, Tailwind CSS, IndexedDB (Web/Desktop PWA), SQLite (Android Capacitor), Recharts, SheetJS (XLSX), and a bilingual Telugu + English AI Assistant.

## Key Highlights

- **100% Free & Offline-First**: Zero paid APIs, zero mandatory cloud servers, and zero internet required for daily operations.
- **Cross-Platform**:
  - **Laptop / Desktop**: Installable Progressive Web App (PWA) backed by **IndexedDB**.
  - **Android Mobile**: Installable APK via **Capacitor** backed by **SQLite** (`@capacitor-community/sqlite`).
  - **Manual Backup & Restore**: Export/Import JSON backups and CSV/Excel files to transfer data between devices (Android and Desktop store data independently offline).
- **Bilingual Support**: Simple English + Telugu labels and a bilingual AI Assistant.

## Modules Implemented

1. **Main Dashboard (`src/pages/Dashboard.tsx`)**:
   - KPI Cards: Total Customers, Today's Present, Today's Absent, Today's Milk Delivered, Today's Income, Monthly Income, Payments Received, Pending Payments.
   - Charts (Recharts): Daily Delivery Chart, Monthly Income Chart, Customer Payment Chart.
   - Quick Actions to all 8 core workflows.
2. **Customer Management (`src/pages/CustomerList.tsx`, `src/pages/CustomerProfile.tsx`)**:
   - Add, edit, activate/deactivate, delete (with cascade cleanup), search, and view full delivery & payment history per customer.
3. **Daily Milk Attendance (`src/pages/DailyAttendance.tsx`)**:
   - Present checkbox & Present/Absent quick toggles, bulk Mark All Present/Absent, edit previous dates & custom day quantities, live `Today's Amount` and `Total Due`, and duplicate prevention per `(customerId, date)`.
4. **Automatic Money Calculations (`src/utils/calculations.ts`, `src/services/reportService.ts`)**:
   - `Daily Cost = Milk Quantity × Price Per Litre`
   - `Monthly Delivery Amount = Sum of present-day delivery costs`
   - `Pending Balance = Total Delivery Charges - Total Payments Received`
   - Automatically syncs `Monthly_Summaries` without ever counting unpaid deliveries as received income.
5. **Payment Management (`src/pages/Payments.tsx`)**:
   - Record full or partial payments (`Cash`, `UPI`, `Bank Transfer`, `Other`), view Pending Dues vs Payment History.
6. **Database Management (`src/pages/DatabaseView.tsx`)**:
   - Live inspector for `Customers`, `Daily_Deliveries`, `Payments`, `Monthly_Summaries`, and `App_Settings` with Search, Sort, Filter, View, Edit, Delete, and Record Counts.
7. **Excel & CSV Export/Import (`src/pages/ExcelExport.tsx`, `src/services/exportService.ts`)**:
   - 5-sheet `.xlsx` workbook (`Customer Details`, `Daily Attendance`, `Payment History`, `Monthly Reports`, `Pending Payments`) with Month and Date Range filters, plus CSV exports and `.xlsx/.csv` customer import.
8. **AI Assistant (`src/pages/AIAssistant.tsx`, `src/services/aiService.ts`)**:
   - Answers real milk business database queries offline (today's milk, absent customers, pending payments, monthly totals, customer lookups) in **Telugu** and **English**.
   - Built-in offline knowledge base for profit, percentage, savings, small business, daily accounts, farming, government schemes, and computer basics.
   - Optional **Ollama** local LLM integration (`http://localhost:11434`) or optional online API (OpenAI / Gemini / custom) when internet is available.

## Folder Structure

```text
milk-business-app/
├── android/                  # Capacitor Android Studio project
├── public/
│   ├── icons/                # 192x192 & 512x512 PWA PNG icons
│   ├── manifest.json         # PWA manifest
│   └── sw.js                 # Offline Service Worker
├── src/
│   ├── __tests__/            # Automated Vitest suite
│   ├── components/           # Layout, Common, Customer, Payment UI components
│   ├── db/                   # Unified DAL (adapter.ts, indexedDbAdapter.ts, sqliteAdapter.ts, database.ts, queries.ts, schema.ts)
│   ├── pages/                # All 10 application pages
│   ├── services/             # Business logic (customer, attendance, payment, report, export, backup, ai)
│   ├── types/                # TypeScript interfaces
│   └── utils/                # Calculations, formatters, validators, constants
├── capacitor.config.ts
├── INSTALLATION.md
├── TESTING.md
└── package.json
```

## Quick Start

```bash
npm install
npm run dev      # Start development server
npm test         # Run automated tests
npm run build    # Build production PWA bundle in dist/
```

See [INSTALLATION.md](./INSTALLATION.md) for Laptop PWA installation, Android APK building, and Ollama setup, and [TESTING.md](./TESTING.md) for the complete verification guide.
