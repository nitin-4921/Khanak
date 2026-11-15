# Real User Data & Transaction Import Architecture Audit

**Project:** Khanak – The Sound of Money  
**Date:** October 2026  
**Auditor:** Senior Engineering Lead  

---

## 1. Executive Summary

This audit catalogs all instances of hardcoded, dummy, or seed financial data in the Khanak platform. It establishes the architectural plan for transitioning new and existing user accounts to real, user-specific financial records and introduces a robust, multi-format (CSV & PDF) transaction extraction, duplicate detection, and import pipeline.

---

## 2. Inventory of Hardcoded & Dummy Financial Data

### A. Client-Side User Ledger Initialization (`src/firebase/userService.ts`)
* **Lines 63–92 (Firestore Provisioning):**
  - Sets fake baseline values: `totalBalance: 50764`, `monthlyIncome: 30000`, `monthlyExpenses: 18450`, `monthlySavings: 11550`.
  - Automatically loops through and uploads `INITIAL_TRANSACTIONS` (Swiggy, Amazon, Netflix, Uber, Blinkit, Salary), `INITIAL_BUDGETS`, `INITIAL_GOALS`, and `INITIAL_WISHLIST` to newly registered users' Firestore subcollections.
* **Lines 116–147 (Local Fallback Provisioning):**
  - Automatically injects the same fake balance and copies `INITIAL_TRANSACTIONS` into localStorage key `khanak_txs_${userId}`.
* **Lines 215–355 (Subscription Fallbacks):**
  - If a user has an empty collection or no transactions, subscriptions fall back to emitting `INITIAL_TRANSACTIONS`, `INITIAL_BUDGETS`, etc.
* **Lines 440–625 (Mutation Fallbacks):**
  - CRUD operations fallback to clone `INITIAL_` arrays if local storage has empty items.

### B. Application Core State (`src/App.tsx`)
* **Lines 47–50:**
  - Initial React states initialize with `useState<Transaction[]>(INITIAL_TRANSACTIONS)`, `INITIAL_GOALS`, `INITIAL_BUDGETS`, `INITIAL_WISHLIST`.
* **Lines 114–160 (State Hydration Logic):**
  - Condition `if (items && items.length > 0)` prevents resetting state to empty when the user has 0 records, effectively trapping the user with dummy data.

### C. Backend In-Memory Database (`server/db.ts`)
* **Lines 46–164 (`KhanakUserDatabase` Constructor):**
  - Hardcoded array of 5 sample transactions (Swiggy, Amazon, Salary Credit ₹30,000, Netflix, Uber).
  - Hardcoded `totalBalance = 50764`, `monthlyIncome = 30000`, `monthlyExpenses = 18450`, `monthlySavings = 11550`.
  - Hardcoded health score: 84 ('Healthy') with static breakdown metrics.
  - Hardcoded growth percentages: `balanceGrowth: 12.4%`, `incomeGrowth: 8.1%`, etc.

### D. Overview & Analytics Screen (`src/screens/OverviewScreen.tsx`)
* **Lines 106–112:**
  - Fallbacks: `reduce(...) || 30000`, `reduce(...) || 18450`, `50764 + ...`.
* **Lines 117–142 (Spending Analytics Pie/Donut):**
  - Base `catMap` prepopulated with arbitrary baseline spending (Food & Dining: ₹4800, Shopping: ₹3700, Travel: ₹2600, Entertainment: ₹1850, Utilities: ₹3300, Others: ₹2200).
* **Lines 167–247 (Forecast Visuals):**
  - SVG graph coordinates and amounts hardcoded for MacBook Pro (₹140k), Goa Trip (₹45k), and iPhone 16 (₹70k).

### E. Transactions Screen (`src/screens/TransactionsScreen.tsx`)
* Lacks CSV/PDF upload handling.
* Empty state is generic search failure rather than an onboarding action prompting transaction upload or manual addition.

---

## 3. Real Data Model & Zero-State Principles

1. **New User Initialization:**
   - Newly registered users begin with a clean slate: `totalBalance: 0`, `monthlyIncome: 0`, `monthlyExpenses: 0`, `monthlySavings: 0`.
   - No automatic seeding of transactions, budgets, or goals into production user accounts.
2. **Dynamic Metrics Calculation:**
   - Financial metrics (income, outflow, net savings, savings rate, category breakdowns) must be computed directly from the user's authentic saved records.
   - If records are insufficient:
     - Render clear, high-affinity empty states ("Welcome to Khanak!", "Your financial journey starts here. Import your transactions to see your financial overview.").
     - Financial Health Score and AI spending insights are deferred until minimum transaction threshold (e.g. >= 1 transaction) is reached.
3. **Demo Data Separation:**
   - Demo data is preserved purely as explicit sample fixtures for optional "Explore Demo Mode" or sandbox preview, never intermingled with real user records.

---

## 4. Multi-Format Transaction Import Pipeline Architecture

```
[ User File Upload: .csv / .pdf ]
                 │
                 ▼
     [ Frontend File Validator ]
     - Size limit (10MB)
     - MIME / Extension check (.csv, .pdf)
                 │
                 ▼
     [ API: POST /api/transactions/import/parse ]
     (Authenticated User Context: x-user-id / token)
     ┌───────────┴───────────┐
     │                       │
     ▼                       ▼
 [ CSV Parser ]         [ PDF Statement Extractor ]
 - RFC 4180 parsing     - Text layer table detection
 - Auto-detect columns  - Multi-line narration handling
 - Fallback manual map  - Debit/Credit/Balance detection
 - Normalize formats    - Gemini vision OCR fallback for scans
     │                       │
     └───────────┬───────────┘
                 ▼
   [ Normalization & Auto-Categorization ]
   - Standard ISO dates & clean merchants
   - Category assignment engine (14 primary categories)
   - Transfer & refund classification
                 │
                 ▼
   [ Duplicate Detection & Fingerprinting ]
   - Hash(userId + date + amount + normalized_narration + ref)
   - Compare against user's existing transaction history
                 │
                 ▼
   [ Frontend Review & Preview Interface ]
   - Interactive review grid
   - Edit date, merchant, amount, category, type (income/expense)
   - Toggle transaction inclusion
   - Column mapping modal (for atypical CSV structures)
   - Duplicate warning badges with skip/include toggles
                 │
                 ▼
     [ API: POST /api/transactions/import/confirm ]
     - Atomically save confirmed records to user's database
     - Update user's financial totals & profile
     - Return detailed import summary (imported, skipped, duplicates)
```

---

## 5. Security & Privacy Guarantees

* **Owner Scoping:** All transactions, uploads, and batch imports are strictly scoped to the authenticated `userId`.
* **Zero Cross-User Leakage:** In-memory databases and Firestore rules verify ownership (`request.auth.uid == userId` or `x-user-id` session parity).
* **Sensitive Data Protection:** Bank statements and raw uploads are processed in ephemeral memory/temp buffers, with immediate garbage cleanup. No account credentials or PINs are ever requested or logged.
* **Deterministic Parsing Priority:** Deterministic regex and tabular rules run first; external AI is only utilized as a resilient fallback for unparsed tabular structures or scanned OCR.
