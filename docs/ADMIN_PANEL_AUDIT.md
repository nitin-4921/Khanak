# Khanak Admin Panel Architecture & Codebase Audit

**Date:** 2026-10-04  
**Project:** Khanak — The Sound of Money (Personal Financial Intelligence Platform)  
**Author:** AI Studio Engineering  

---

## 1. Executive Summary

This audit assesses the existing architecture of the Khanak application to plan and integrate a dedicated, secure, and role-protected **Admin Panel** without disrupting or redesigning the existing user-facing frontend.

---

## 2. Existing System Architecture

| Dimension | Existing Implementation |
|---|---|
| **Frontend Framework** | React 19 SPA built with Vite 6 & TypeScript |
| **Styling & Design System** | Tailwind CSS v4 (`@import "tailwindcss";`), Lucide-React icons, custom tactile Bento grid system |
| **Backend Framework** | Node.js Express server (`server.ts`, `server/routes.ts`, `server/db.ts`, `server/gemini.ts`) serving `/api/*` and mounting Vite middleware |
| **Database & Persistence** | Dual-tier architecture: Google Cloud Firestore (Primary cloud persistence with user subcollections) + In-memory/local storage cache (`server/db.ts` and `userService.ts`) |
| **Authentication** | Firebase Authentication (Google Sign-In, Cloud Email/Password, and local SHA-256 fallback session) |
| **AI Copilot** | Google Gemini (`@google/genai` with `gemini-2.5-flash`) providing financial copilot Q&A |
| **Routing** | Single-page stateful routing with browser URL sync and SPA fallback in Express |

---

## 3. Existing User-Facing Models & Schema

1. **User Profile (`UserProfileData`)**:
   - `userId`, `name`, `email`, `photoURL`, `gender`, `totalBalance`, `monthlyIncome`, `monthlyExpenses`, `monthlySavings`, `streakDays`, `points`, `currency`, `createdAt`, `role` (to be formalized as `USER` | `ADMIN`).
2. **Transaction (`Transaction`)**:
   - `id`, `merchant`, `category`, `method`, `amount` (+ income / - expense), `date`, `time`, `icon`, `colorClass`.
3. **Budget Envelope (`BudgetCategory`)**:
   - `id`, `name`, `spent`, `limit`, `percentage`, `color`, `icon`.
4. **Goal / Sinking Fund (`Goal`)**:
   - `id`, `title`, `category`, `currentAmount`, `targetAmount`, `currency`, `targetDate`, `monthlyAllocation`, `percentage`, `isOnTrack`, `icon`.
5. **Wishlist (`WishlistItem`)**:
   - `id`, `title`, `price`, `isAffordable`, `category`, `image`.
6. **Milestones & Rewards (`MilestoneItem`)**:
   - Badges, points, unlockable statuses, streak rewards.
7. **Health Score (`FinancialHealth`)**:
   - Deterministic 7-component score (0-100): Savings Ratio, Budget Adherence, Emergency Fund, Goal Progress, Expense Stability, Debt Ratio, Investment Readiness.

---

## 4. Existing API Endpoints (`/api/*`)

- `GET /api/health` - Service health status
- `GET /api/overview` - Aggregated financial metrics, health score, recent items
- `GET /api/transactions` - Filtered transaction list
- `POST /api/transactions` - Record new transaction
- `GET /api/budgets` - Budget categories list
- `PUT /api/budgets/:id` - Update budget envelope limit
- `GET /api/goals` - User goals
- `POST /api/goals` - Create goal
- `PUT /api/goals/:id/deposit` - Allocate savings to goal
- `GET /api/wishlist` - Wishlist items
- `POST /api/wishlist` - Add wishlist item
- `POST /api/simulate` - Purchase runway simulation
- `POST /api/ai/ask` - Copilot intelligence via Gemini

---

## 5. Existing Admin Functionality Analysis

- **Current Status:** No separate admin panel or admin endpoints currently exist.
- **Role System:** Users default to platform participants; no role validation was previously enforced on endpoints.
- **Missing Admin Components:**
  - Administrative authentication & session validation.
  - Role-based authorization guard on both frontend (`/admin/*`) and backend (`/api/admin/*`).
  - High-level platform KPIs dashboard.
  - User directory & detail views.
  - Cross-platform transaction monitoring.
  - Financial, Goal, Reward, AI usage, and Financial Health analytics.
  - Category configuration manager.
  - System health diagnostics.
  - Tamper-evident Audit Logging for administrative actions.

---

## 6. Recommended Admin Panel Implementation Plan

1. **Backend Admin Routing & Authorization Middleware (`server/adminRoutes.ts`)**:
   - Implement `adminAuthMiddleware` verifying admin bearer token or authorized session header (`x-admin-key` or verified admin credentials).
   - Reject any unauthorized or standard non-admin user request with `403 Forbidden`.
   - Expose endpoints:
     - `POST /api/admin/login`
     - `GET /api/admin/dashboard`
     - `GET /api/admin/users` & `GET /api/admin/users/:id`
     - `PUT /api/admin/users/:id/status`
     - `GET /api/admin/transactions`
     - `GET /api/admin/analytics/financial`
     - `GET /api/admin/goals`
     - `GET /api/admin/rewards` & `POST /api/admin/rewards`
     - `GET /api/admin/ai/analytics`
     - `GET /api/admin/financial-health`
     - `GET /api/admin/categories` & `POST /api/admin/categories` & `PUT /api/admin/categories/:id`
     - `GET /api/admin/system`
     - `GET /api/admin/audit-logs`
2. **Admin Data Store & Audit Log Store (`server/adminDb.ts`)**:
   - Aggregated platform user analytics, category metrics, and persistent audit logs.
3. **Frontend Admin Routing & Navigation**:
   - Route path check: when `window.location.pathname.startsWith('/admin')` or when navigated to Admin mode, render the Admin Portal.
   - Dedicated Admin Login Screen (`/admin/login`) with role validation.
   - Professional, data-dense sidebar with existing Khanak brand styling (emerald/dark graphite slate accents).
4. **All 11 Dedicated Admin Screens**:
   - Dashboard, Users & User Detail, Transactions Monitor, Financial Analytics, Goals Analytics, Rewards Manager, AI Usage Analytics, Financial Health Analytics, Category Manager, System Overview, Audit Logs.
5. **Security & Privacy Safeguards**:
   - Strict zero-password exposure, deterministic aggregation, empty/loading/error states.
