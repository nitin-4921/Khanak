# 💰 Khanak – The Sound of Money

**Khanak** is a modern personal finance management platform designed to help users take control of their money, track expenses, manage savings goals, and make smarter financial decisions.

Built with a powerful full-stack architecture, Khanak combines real-time financial analytics, intelligent transaction management, AI-powered financial assistance, and interactive financial planning tools into a unified dashboard.

---

## ✨ Key Features

### 1. Personal Finance Workspace

- **Overview Dashboard:** Real-time financial insights, including total balance, income, expenses, savings rate, and financial health score.
- **Transaction Management:** Add, edit, delete, and categorize income and expense transactions.
- **Bank Statement Import:** Upload CSV and PDF bank statements with automatic parsing and transaction extraction.
- **Smart CSV Mapping:** Automatically detect CSV columns or manually map columns to the required transaction fields.
- **Duplicate Detection:** Identify duplicate transactions using fingerprinting techniques.
- **Transaction Validation:** Preview, validate, and confirm transactions before importing them.

### 2. Budget Management

- Create category-based spending envelopes.
- Set customizable monthly budget limits.
- Monitor spending against allocated budgets.
- Track remaining balances and budget utilization.

### 3. Goals & Sinking Funds

- Create personalized savings goals.
- Set target amounts and track progress.
- Make deposits towards individual goals.
- Monitor savings progress through visual indicators.

### 4. Wishlist Management

- Maintain a wishlist of planned purchases.
- Track potential expenses before making purchases.
- Send wishlist items directly to the Purchase Solvency Simulator.

### 5. Purchase Solvency Simulator

- Evaluate whether a planned purchase is financially affordable.
- Analyze the impact of purchases on current cash flow.
- Simulate purchases across optional delay horizons.
- Make informed spending decisions before committing money.

### 6. Forecast & Financial Milestones

- View projected cash flow.
- Track financial discipline streaks.
- Monitor savings consistency.
- Unlock and track financial milestones.

### 7. AI Financial Copilot

Powered by Google's Gemini API, the AI Financial Copilot provides context-aware financial assistance.

- Ask questions about personal spending habits.
- Get insights based on your financial records.
- Understand income and expense patterns.
- Receive personalized budgeting and savings suggestions.

**API Endpoint:** `POST /api/ai/ask`

### 8. Multi-Currency Support

Supports multiple display currencies:

- INR – Indian Rupee
- USD – US Dollar
- EUR – Euro

### 9. Admin Portal

A role-protected administration dashboard featuring:

- Platform Dashboard & Analytics
- User Management
- Audit Logs
- Transaction Monitoring
- Category Management
- Financial Health Monitoring
- Sinking Fund Goal Analytics
- Rewards Management
- AI System Monitoring

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 6 |
| Styling | Tailwind CSS v4 |
| UI & Animations | Lucide React, Motion |
| Backend | Node.js, Express 4 |
| Development | tsx, esbuild |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| AI Integration | Google Gemini API, `@google/genai` |
| File Upload | Multer |
| PDF Parsing | pdf-parse |
| Data Processing | Custom CSV Parser |

---

## 📁 Project Structure

```text
Khanak/
│
├── server.ts
│
├── server/
│   ├── routes.ts
│   ├── statementParser.ts
│   ├── db.ts
│   ├── gemini.ts
│   ├── adminRoutes.ts
│   └── adminDb.ts
│
├── src/
│   ├── App.tsx
│   ├── api/
│   │   └── client.ts
│   │
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   └── AdminAuthContext.tsx
│   │
│   ├── firebase/
│   │   ├── config.ts
│   │   └── userService.ts
│   │
│   ├── components/
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   ├── Modals.tsx
│   │   └── ImportStatementModal.tsx
│   │
│   ├── screens/
│   │   ├── Overview
│   │   ├── Transactions
│   │   ├── Budgets
│   │   ├── Goals
│   │   ├── Wishlist
│   │   ├── Forecast
│   │   ├── Simulator
│   │   ├── Copilot
│   │   ├── Milestones
│   │   ├── Settings
│   │   └── admin/
│   │
│   ├── utils/
│   └── types.ts
│
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── package.json
├── vite.config.ts
└── README.md
```

---

## 🚀 Getting Started

Follow these steps to run Khanak locally.

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) (v20 or higher recommended)
- npm or Bun
- A Firebase project with Cloud Firestore enabled
- A Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/nitin-4921/Khanak
```

Navigate to the project directory:

```bash
cd Khanak
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory using `.env.example` as a reference.

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
PORT=3000
```

**Important:** Never expose your Gemini API key or other server-side secrets in frontend code.

### 4. Configure Firebase

1. Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable Firebase Authentication.
3. Configure Google Sign-In and Email/Password authentication.
4. Enable Cloud Firestore.
5. Configure the Firebase client settings in `firebase-applet-config.json`.
6. Apply the required Firestore security rules from `firestore.rules`.

### 5. Run the Development Server

```bash
npm run dev
```

Open your browser and navigate to:

```text
http://localhost:3000
```

---

## 📦 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server using tsx and Vite middleware. |
| `npm run build` | Builds the frontend and bundles the Express server. |
| `npm start` | Starts the production server. |
| `npm run lint` | Runs TypeScript type checking. |
| `npm run preview` | Previews the production frontend build. |
| `npm run clean` | Removes generated build artifacts. |

### Production Build

Build the application:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

The production frontend is generated inside the `dist/` directory, and the backend is bundled as `dist/server.cjs`.

---

## 🔌 API Documentation

Khanak uses REST APIs powered by Express.js.

### Base URL

```text
http://localhost:3000/api
```

### Financial & Transaction APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check server health |
| GET | `/api/overview` | Fetch financial overview and metrics |
| GET | `/api/transactions` | Retrieve transactions |
| POST | `/api/transactions` | Create a transaction |
| PATCH | `/api/transactions/:id` | Update a transaction |
| DELETE | `/api/transactions/:id` | Delete a transaction |

### Statement Import APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/transactions/import/parse` | Upload and parse CSV/PDF statements |
| POST | `/api/transactions/import/remap-csv` | Re-parse CSV with custom column mapping |
| POST | `/api/transactions/import/confirm` | Confirm and store validated transactions |
| GET | `/api/transactions/import/batches` | Retrieve import batch summaries |

### Budget & Goal APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/budgets` | Fetch budgets |
| PUT | `/api/budgets/:id` | Update budget limits |
| GET | `/api/goals` | Fetch savings goals |
| POST | `/api/goals` | Create a savings goal |
| PUT | `/api/goals/:id/deposit` | Add a deposit to a goal |

### Wishlist & Simulation APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/wishlist` | Fetch wishlist items |
| POST | `/api/wishlist` | Add a wishlist item |
| POST | `/api/simulate` | Run purchase solvency simulation |

### AI Copilot API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/ask` | Get AI-powered financial assistance |

### Admin APIs

The `/api/admin` namespace provides endpoints for:

- Platform analytics and dashboard metrics
- User management
- Transaction monitoring
- Category management
- Financial health analytics
- Savings goal analytics
- Audit logs
- Rewards management
- AI system monitoring

---

## 🔐 Authentication & Database Architecture

Khanak uses Firebase Authentication and Cloud Firestore for authentication and data persistence.

### Authentication Methods

- Google Sign-In
- Email and Password Authentication
- Local Account Fallback
- Guest Session Support

Local browser persistence through `localStorage` is used when Firebase Email/Anonymous authentication providers are unavailable.

### Firestore Data Structure

User data is organized using a user-specific document structure:

```text
users/
  └── {userId}/
      ├── transactions/
      ├── budgets/
      ├── goals/
      └── wishlist/
```

The application uses a named Firestore database configured in its Firebase initialization.

### Data Security

- User data is scoped to individual authenticated accounts.
- Firestore security rules restrict access to the corresponding user's records.
- Backend requests use the `x-user-id` header for per-user ledger scoping.
- Admin functionality is protected through role-based authorization.

---

## 🛡️ Security Considerations

Security is an important part of Khanak's architecture.

- Keep `GEMINI_API_KEY` and server secrets in environment variables.
- Never commit `.env` files containing live credentials.
- Never expose sensitive API keys in frontend code.
- Configure Firestore rules to prevent unauthorized access.
- Validate and sanitize uploaded statement data.
- Enforce the 10 MB file upload limit.
- Verify user identity on the backend rather than trusting client-provided user IDs.
- Protect admin routes with server-side role verification.

---

## 🌱 Future Enhancements

Potential improvements to expand the Khanak ecosystem:

- Automated recurring transaction detection.
- Advanced financial analytics and spending insights.
- Bank account integration through supported financial APIs.
- Smart subscription tracking.
- Enhanced AI-driven financial recommendations.
- Custom financial reports and PDF exports.
- Advanced fraud and unusual-spending detection.

---

## 🤝 Contributing

Contributions, suggestions, and feature improvements are welcome!

1. Fork the repository.
2. Create a new feature branch.
3. Commit your changes.
4. Push the branch to your fork.
5. Open a Pull Request.

---

## 📄 License

This project is currently not associated with a specified open-source license. All rights are reserved by the project owner unless a license is added.

---

<p align="center">
  <strong>Khanak – The Sound of Money 💰</strong>
  <br />
  Take control of your money. Build better financial habits. Secure your future.
</p>
