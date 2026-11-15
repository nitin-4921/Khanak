import React, { useState, useEffect } from 'react';
import { TabType, Transaction } from '../types';

// ==========================================
// 1. QUICK TRANSACTION MODAL (Add / Send / Request)
// ==========================================
interface TransactionModalProps {
  isOpen: boolean;
  type: 'add' | 'send' | 'request' | 'expense' | 'income';
  onClose: () => void;
  onAddTransaction: (tx: Transaction) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  type,
  onClose,
  onAddTransaction,
}) => {
  const [mode, setMode] = useState<'expense' | 'income'>('expense');
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [method, setMethod] = useState('UPI');
  const [date, setDate] = useState('Today');

  useEffect(() => {
    if (isOpen) {
      const isExpense = type === 'send' || type === 'expense';
      setMode(isExpense ? 'expense' : 'income');
      setCategory(isExpense ? 'Food' : 'Salary');
      setAmount('');
      setMerchant('');
      setDate('Today');
    }
  }, [isOpen, type]);

  if (!isOpen) return null;

  const handleModeChange = (newMode: 'expense' | 'income') => {
    setMode(newMode);
    if (newMode === 'expense') {
      setCategory('Food');
    } else {
      setCategory('Salary');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return;

    const isExpense = mode === 'expense';
    const newTx: Transaction = {
      id: 'tx-' + Date.now(),
      merchant: merchant.trim() || (isExpense ? 'General Expense' : 'Direct Inflow'),
      category,
      method,
      amount: isExpense ? -numAmount : numAmount,
      date: date.trim() || 'Today',
      time: 'Just now',
      icon: isExpense ? 'arrow_outward' : 'payments',
    };

    onAddTransaction(newTx);
    setMerchant('');
    setAmount('');
    onClose();
  };

  const expenseCategories = [
    'Food',
    'Shopping',
    'Bills & Utilities',
    'Travel',
    'Entertainment',
    'Software',
    'Health',
    'Education',
    'Other Expense',
  ];

  const incomeCategories = [
    'Salary',
    'Freelance',
    'Investments',
    'Business',
    'Gift',
    'Refund',
    'Other Income',
  ];

  const currentCategories = mode === 'expense' ? expenseCategories : incomeCategories;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl p-6 shadow-2xl border border-slate-200/80 max-w-md w-full relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg font-bold transition-colors ${
                mode === 'expense'
                  ? 'bg-rose-50 text-rose-600 border border-rose-100'
                  : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
              }`}
            >
              {mode === 'expense' ? '−' : '+'}
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {mode === 'expense' ? 'Deduct Money / Record Expense' : 'Add Money / Record Income'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {mode === 'expense'
                  ? 'Subtracts funds from your balance and tracks monthly outflow'
                  : 'Adds funds into your balance and tracks monthly inflow'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 p-1 bg-slate-100/90 rounded-xl mb-4 text-xs font-semibold">
          <button
            type="button"
            onClick={() => handleModeChange('expense')}
            className={`py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'expense'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="text-sm font-bold">−</span>
            <span>Deduct Money (Expense)</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('income')}
            className={`py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'income'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="text-sm font-bold">+</span>
            <span>Add Money (Income)</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {/* Amount Field */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Amount ({mode === 'expense' ? 'Will be deducted' : 'Will be added'})
            </label>
            <div className="relative">
              <span
                className={`absolute left-3.5 top-2.5 font-mono text-lg font-bold ${
                  mode === 'expense' ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {mode === 'expense' ? '− ₹' : '+ ₹'}
              </span>
              <input
                type="number"
                step="any"
                required
                min="0.01"
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className={`w-full pl-12 pr-3 py-2 rounded-xl bg-slate-50 border text-slate-900 font-mono font-bold text-lg focus:bg-white focus:outline-none transition-colors ${
                  mode === 'expense'
                    ? 'border-slate-200 focus:border-rose-500 focus:ring-1 focus:ring-rose-200'
                    : 'border-slate-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200'
                }`}
              />
            </div>
            <p className="text-[11px] mt-1 text-slate-500">
              {mode === 'expense'
                ? '⚠️ This will subtract from your total balance and update monthly expenses.'
                : '✅ This will increase your total balance and update monthly income.'}
            </p>
          </div>

          {/* Payee / Merchant / Source */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              {mode === 'expense' ? 'Payee / Merchant / Store' : 'Source / Payer / Employer'}
            </label>
            <input
              type="text"
              required
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder={
                mode === 'expense'
                  ? 'e.g. Swiggy, Amazon, Electricity Bill, Uber'
                  : 'e.g. Salary, Consulting Client, Dividend, Gift'
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Category */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-400"
              >
                {currentCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Payment Channel */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Payment Channel
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-400"
              >
                <option value="UPI">UPI Instant</option>
                <option value="Card">Debit / Credit Card</option>
                <option value="Net Banking">Net Banking</option>
                <option value="Cash">Cash</option>
                <option value="Bank Wire">Bank Wire</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Date & Note
            </label>
            <input
              type="text"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              placeholder="e.g. Today, Yesterday, 14 Sept"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-slate-400"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 mt-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-sm transition-all cursor-pointer ${
                mode === 'expense'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {mode === 'expense'
                ? `− Deduct ${amount ? '₹' + amount : 'Expense'}`
                : `+ Add ${amount ? '₹' + amount : 'Income'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==========================================
// 2. COMMAND SPOTLIGHT MODAL (⌘K)
// ==========================================
interface CommandSpotlightProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: TabType) => void;
  transactions: Transaction[];
}

export const CommandSpotlight: React.FC<CommandSpotlightProps> = ({
  isOpen,
  onClose,
  onNavigate,
  transactions,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else {
          // Open handled externally
        }
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const quickNav = [
    { label: 'Overview Dashboard', tab: 'overview' as TabType, icon: 'grid_view' },
    { label: 'Transactions Ledger & Audit', tab: 'transactions' as TabType, icon: 'receipt_long' },
    { label: 'Budget Envelopes & Limits', tab: 'budgets' as TabType, icon: 'pie_chart' },
    { label: 'Financial Sinking Goals', tab: 'goals' as TabType, icon: 'target' },
    { label: 'Wishlist & Item Queue', tab: 'wishlist' as TabType, icon: 'favorite' },
    { label: 'Purchase Stress-Test Simulator', tab: 'simulator' as TabType, icon: 'tune' },
    { label: 'Forecast & Projections', tab: 'forecast' as TabType, icon: 'trending_up' },
    { label: 'Financial Copilot & AI Advisory', tab: 'copilot' as TabType, icon: 'psychology' },
    { label: 'Discipline Milestones & Sprints', tab: 'milestones' as TabType, icon: 'flag' },
    { label: 'Points & Rewards Catalog', tab: 'rewards' as TabType, icon: 'redeem' },
    { label: 'Financial Health Score', tab: 'health' as TabType, icon: 'health_and_safety' },
    { label: 'Settings & Security Vault', tab: 'settings' as TabType, icon: 'settings' },
  ];

  const filteredNav = quickNav.filter((n) =>
    n.label.toLowerCase().includes(query.toLowerCase())
  );

  const filteredTx = transactions.filter(
    (t) =>
      t.merchant.toLowerCase().includes(query.toLowerCase()) ||
      t.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant/30 max-w-xl w-full overflow-hidden">
        {/* Search header */}
        <div className="flex items-center px-4 py-3 border-b border-outline-variant/20 bg-surface">
          <span className="material-symbols-outlined text-outline text-[22px] mr-3">search</span>
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search screens, transactions, simulations..."
            className="w-full bg-transparent border-none outline-none font-body-md text-on-surface placeholder:text-outline"
          />
          <button
            onClick={onClose}
            className="px-2 py-0.5 rounded bg-surface-container text-xs font-mono text-outline uppercase"
          >
            Esc
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto p-2 flex flex-col gap-1">
          <div className="px-3 py-1 font-label-sm text-outline uppercase text-[10px] tracking-wider">
            Navigation
          </div>
          {filteredNav.map((n) => (
            <button
              key={n.tab}
              onClick={() => {
                onNavigate(n.tab);
                onClose();
              }}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-container text-left text-on-surface transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-primary text-[20px]">{n.icon}</span>
              <span className="font-label-md text-sm">{n.label}</span>
              <span className="ml-auto text-xs text-outline font-mono">Jump</span>
            </button>
          ))}

          {filteredTx.length > 0 && (
            <>
              <div className="px-3 py-1 mt-2 font-label-sm text-outline uppercase text-[10px] tracking-wider">
                Matching Transactions
              </div>
              {filteredTx.slice(0, 4).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface-container text-on-surface text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-outline text-[18px]">
                      {tx.icon}
                    </span>
                    <span className="font-semibold">{tx.merchant}</span>
                    <span className="text-xs text-outline">({tx.category})</span>
                  </div>
                  <span
                    className={`font-mono font-semibold ${
                      tx.amount > 0 ? 'text-tertiary' : 'text-on-surface'
                    }`}
                  >
                    {tx.amount > 0 ? `+₹${Math.round(tx.amount).toLocaleString()}` : `-₹${Math.round(Math.abs(tx.amount)).toLocaleString()}`}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 3. HEALTH INDEX BREAKDOWN MODAL
// ==========================================
interface HealthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HealthModal: React.FC<HealthModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-surface-container-lowest rounded-2xl p-space-xl shadow-2xl border border-outline-variant/30 max-w-lg w-full relative">
        <div className="flex items-center justify-between mb-space-md">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-on-tertiary-container/20 flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined text-[20px]">health_metrics</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                Financial Health Index: 84 / 100
              </h3>
              <span className="font-label-sm text-tertiary font-semibold uppercase">Grade A+ • Top 5% Quartile</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-outline hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">
          Your diagnostic score is dynamically evaluated across liquidity resilience, debt solvency, budget variance, and goal funding consistency.
        </p>

        <div className="flex flex-col gap-space-sm">
          {[
            { metric: 'Savings Ratio', score: 85, desc: '32.6% of income saved monthly' },
            { metric: 'Budget Adherence', score: 82, desc: '14 days without envelope overruns' },
            { metric: 'Emergency Buffer', score: 75, desc: '6.2 months mandatory living cost reserve' },
            { metric: 'Goal Progress Velocity', score: 88, desc: 'Swiss trip & MacBook on optimal pace' },
            { metric: 'Debt Solvency', score: 90, desc: 'Zero high-interest revolving credit debt' },
          ].map((item) => (
            <div key={item.metric} className="p-space-sm rounded-xl bg-surface-container-low flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-on-surface font-semibold">{item.metric}</span>
                <span className="font-mono-num text-sm text-primary font-bold">{item.score} / 100</span>
              </div>
              <div className="w-full bg-surface-container rounded-full h-1.5 overflow-hidden">
                <div className="bg-primary-container h-full rounded-full" style={{ width: `${item.score}%` }} />
              </div>
              <span className="text-[11px] text-outline">{item.desc}</span>
            </div>
          ))}
        </div>

        <div className="mt-space-lg flex justify-end">
          <button
            onClick={onClose}
            className="px-space-lg py-2 rounded-full bg-primary-container text-on-primary font-label-md font-semibold text-sm hover:bg-primary transition-all"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 4. VAULT SECURITY MODAL
// ==========================================
interface VaultModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VaultModal: React.FC<VaultModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-surface-container-lowest rounded-2xl p-space-xl shadow-2xl border border-outline-variant/30 max-w-md w-full relative">
        <div className="flex items-center justify-between mb-space-md">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-tertiary-container/15 text-tertiary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">verified_user</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                Vault Security & Architecture
              </h3>
              <span className="font-label-sm text-tertiary font-bold uppercase text-[11px]">
                Hardware-backed 256-bit AES
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-outline hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-space-sm text-sm text-on-surface-variant leading-relaxed">
          <p>
            Khanak operates with zero plain-text storage of financial tokens. All Open Banking feeds, SIP parameters, and confidential reserve targets are isolated in localized cryptographic enclaves.
          </p>
          <div className="p-space-sm rounded-xl bg-surface-container-low flex flex-col gap-2 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-outline">Algorithm:</span>
              <span className="text-on-surface font-semibold">AES-GCM-256</span>
            </div>
            <div className="flex justify-between">
              <span className="text-outline">Key Rotation:</span>
              <span className="text-on-surface font-semibold">Automated (30 Days)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-outline">Network Protocol:</span>
              <span className="text-on-surface font-semibold">mTLS v1.3 with Certificate Pinning</span>
            </div>
            <div className="flex justify-between">
              <span className="text-outline">Audit Stamp:</span>
              <span className="text-tertiary font-semibold">SOC-2 Type II Verified</span>
            </div>
          </div>
        </div>

        <div className="mt-space-lg flex justify-end">
          <button
            onClick={onClose}
            className="px-space-lg py-2 rounded-full bg-primary-container text-on-primary font-label-md font-semibold text-sm hover:bg-primary transition-all"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 5. UPGRADE TO PRO MODAL
// ==========================================
interface ProModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProModal: React.FC<ProModalProps> = ({ isOpen, onClose }) => {
  const [upgraded, setUpgraded] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-surface-container-lowest rounded-2xl p-space-xl shadow-2xl border border-outline-variant/30 max-w-lg w-full relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between mb-space-md">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[24px]">auto_awesome</span>
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
              Khanak Pro Intelligence
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-outline hover:bg-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {upgraded ? (
          <div className="py-8 text-center flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-tertiary-container/20 text-tertiary flex items-center justify-center">
              <span className="material-symbols-outlined text-[32px]">check_circle</span>
            </div>
            <h4 className="font-headline-sm text-on-surface font-bold">
              Khanak Pro Intelligence Activated!
            </h4>
            <p className="font-body-sm text-on-surface-variant max-w-xs">
              Automated sweeps, tax harvesting, and Monte Carlo algorithms are now live in your sandbox.
            </p>
            <button
              onClick={onClose}
              className="mt-4 px-space-lg py-2 rounded-full bg-primary-container text-on-primary font-label-md font-semibold text-sm"
            >
              Continue to Dashboard
            </button>
          </div>
        ) : (
          <>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md leading-relaxed">
              Unlock algorithmic purchase stress-testing, automated tax-saving SIP sweeps, zero-manual arbitrage, and predictive cashflow forecasting.
            </p>

            <div className="flex flex-col gap-space-xs mb-space-lg">
              {[
                'Dynamic automated sweeps between high-yield vaults and index funds',
                'Advanced 10,000-run Monte Carlo stress tests for high-value items',
                'Tax-loss harvesting and capital gains optimization alerts',
                'Direct API bridge for Zerodha, Groww, Stripe, and global bank feeds',
              ].map((feature) => (
                <div key={feature} className="flex items-start gap-2 text-sm text-on-surface">
                  <span className="material-symbols-outlined text-primary text-[18px] mt-0.5">
                    verified
                  </span>
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            <div className="p-space-md rounded-xl bg-surface-container flex items-center justify-between mb-space-lg">
              <div>
                <span className="font-label-sm text-outline uppercase text-[11px] font-bold block">
                  PRO ANNUAL PASS
                </span>
                <span className="font-stat-lg text-headline-md text-on-surface font-bold">
                  $9.99 <span className="text-sm font-normal text-outline">/ month (billed yearly)</span>
                </span>
              </div>
              <span className="px-2 py-1 rounded-full bg-on-tertiary-container/30 text-tertiary font-label-sm font-bold text-xs">
                Save 28%
              </span>
            </div>

            <div className="flex items-center justify-end gap-space-sm">
              <button
                type="button"
                onClick={onClose}
                className="px-space-md py-2 rounded-full font-label-md text-label-md text-on-surface-variant hover:bg-surface-container"
              >
                Maybe Later
              </button>
              <button
                type="button"
                onClick={() => setUpgraded(true)}
                className="px-space-xl py-2.5 rounded-full bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-lg transition-transform active:scale-95 flex items-center gap-2"
              >
                <span>Upgrade to Pro</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ==========================================
// 6. NOTIFICATIONS DRAWER
// ==========================================
interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: TabType) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  onSelectTab,
}) => {
  if (!isOpen) return null;

  const alerts = [
    {
      id: 'n-1',
      title: 'Dining Out Envelope Warning',
      time: '15m ago',
      desc: 'Food & Dining is at +30% drift (₹650/₹500). Consider activating dining suppression simulation.',
      icon: 'restaurant',
      iconColor: 'text-error bg-error-container/40',
      action: () => {
        onSelectTab('copilot');
        onClose();
      },
      actionText: 'Simulate with Copilot',
    },
    {
      id: 'n-2',
      title: 'Milestone 03: Day 5 Completed',
      time: '2h ago',
      desc: '7-Day Budget Adherence sprint is at 71.4%. 48 hours left to unlock Automated Tax Harvesting.',
      icon: 'flag',
      iconColor: 'text-primary bg-primary-container/10',
      action: () => {
        onSelectTab('milestones');
        onClose();
      },
      actionText: 'View Milestone Roadmap',
    },
    {
      id: 'n-3',
      title: 'Bank Feed Reconciled',
      time: 'Yesterday',
      desc: 'All 6 open banking accounts synced with hardware encrypted AES vault.',
      icon: 'sync',
      iconColor: 'text-tertiary bg-tertiary-container/15',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs animate-in fade-in" onClick={onClose}>
      <div
        className="w-full max-w-sm h-full bg-surface-container-lowest border-l border-outline-variant/30 p-space-lg flex flex-col justify-between shadow-2xl animate-in slide-in-from-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="flex items-center justify-between pb-space-md border-b border-outline-variant/20 mb-space-md">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">notifications</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                Notifications & Alerts
              </h3>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-outline hover:bg-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          <div className="flex flex-col gap-space-sm">
            {alerts.map((item) => (
              <div
                key={item.id}
                className="p-space-md rounded-xl bg-surface-container-low/80 hover:bg-surface-container transition-colors flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${item.iconColor}`}>
                    <span className="material-symbols-outlined text-[16px]">{item.icon}</span>
                  </div>
                  <span className="font-label-md text-on-surface font-bold text-sm flex-1 truncate">
                    {item.title}
                  </span>
                  <span className="text-[10px] text-outline font-mono">{item.time}</span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant text-[12px] leading-relaxed">
                  {item.desc}
                </p>
                {item.action && (
                  <button
                    onClick={item.action}
                    className="self-start text-xs font-semibold text-primary hover:underline mt-1 flex items-center gap-1"
                  >
                    <span>{item.actionText}</span>
                    <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="pt-space-md border-t border-outline-variant/20 flex items-center justify-between text-xs text-outline">
          <span>All notifications up to date</span>
          <button className="text-primary font-semibold hover:underline" onClick={onClose}>
            Mark all read
          </button>
        </div>
      </div>
    </div>
  );
};
