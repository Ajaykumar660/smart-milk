# Testing Documentation

## 1. Automated Verification

Run the automated TypeScript compiler check, Vitest test suite (with `fake-indexeddb`), and production Vite build:

```bash
npm test
npm run build
```

### Automated Test Coverage (`src/__tests__/milkApp.test.ts`)
- Daily cost calculation (`quantity × pricePerLitre`) and pending balance calculation
- Add & edit customer with automatic daily cost updates
- Mark Present & Mark Absent with `₹0` charge on absent days
- Duplicate attendance prevention for the same customer and date
- Automatic `Monthly_Summaries` updates on attendance and payment changes
- Partial payments and verification that unpaid delivery amounts are never counted as received income
- Persistence across simulated app restart (closing and reopening IndexedDB)
- JSON Backup export & restore across all database stores
- 5-sheet Excel workbook generation (`Customer Details`, `Daily Attendance`, `Payment History`, `Monthly Reports`, `Pending Payments`)
- Bilingual (English & Telugu) AI Assistant queries against live database records and offline knowledge base

## 2. Manual End-to-End Test Checklist

| # | Test Case | Steps | Expected Result |
|---|-----------|-------|-----------------|
| 1 | Add customer | Open Customers → Add → Enter Name, 10-digit Mobile, Qty `1.5`, Price `60` | Customer saved; Daily Cost shows `₹90.00` |
| 2 | Edit customer | Tap Edit on customer → Change Price to `64` → Save | Daily Cost updates to `₹96.00` |
| 3 | Mark Present | Open Attendance → Check Present checkbox | Saved automatically; Today's Amount & Total Due update |
| 4 | Mark Absent | Click Absent on a customer | Charged `₹0.00`; Absent count increments |
| 5 | Calculate daily cost | Check Attendance row & Customer Profile | Matches `Quantity × Price Per Litre` |
| 6 | Calculate monthly amount | Mark multiple days Present → Check Reports / Customer Profile | Equals sum of present-day delivery costs |
| 7 | Record partial payment | Payments → Record Payment → Enter partial amount | Remaining pending balance = `Total Delivery - Total Paid` |
| 8 | Calculate pending balance | Check Dashboard & Payments Pending tab | Only received payments reduce pending; unpaid bills not counted as income |
| 9 | Export Excel | Excel Export → Select Month (and optional Date Range) → Export | `.xlsx` downloads with all 5 sheets populated |
| 10 | Restart application | Close browser tab / reopen PWA | All customers, deliveries, payments, and settings remain |
| 11 | Enable airplane mode | Turn off Wi-Fi/Mobile Data or DevTools Offline mode | App loads from Service Worker; attendance, payments, DB view, Excel export all work |
| 12 | Verify saved records | Open Database menu → Switch all 5 tables → Sort/Filter/View/Edit | All records match actual local DB counts |
| 13 | Test AI database questions | Ask *"How much milk was delivered today?"* and *"ఈ రోజు ఎంత పాలు పోసాము?"* | Returns live figures from DB in the matching language |
| 14 | Test Android APK | Build `android/` in Android Studio → Install on phone → Test offline | SQLite adapter stores all data offline across restarts |
| 15 | Test Laptop PWA | Run `npm run build && npm run preview` → Install PWA in Chrome/Edge | Runs standalone offline with IndexedDB |
