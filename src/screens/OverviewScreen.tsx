import React, { useState, useEffect, useMemo } from 'react';
import { CurrencyType, Goal, TabType, Transaction, BudgetCategory, WishlistItem, ImportSummary } from '../types';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Wallet,
  CreditCard,
  Receipt,
  PiggyBank,
  Send,
  Utensils,
  ShoppingBag,
  Car,
  Gamepad2,
  Laptop,
  Plane,
  Smartphone,
  ChevronDown,
  Bot,
  Sparkles,
  ArrowUpRight,
  ArrowDownLeft,
  Headphones,
  Backpack,
  Trophy,
  Flame,
  Target,
  CheckCircle2,
  UploadCloud,
  Plus,
  HelpCircle,
  FileSpreadsheet,
  PieChart as PieIcon,
  Activity,
  AlertCircle,
} from 'lucide-react';
import { ImportStatementModal } from '../components/ImportStatementModal';

interface OverviewScreenProps {
  currency: CurrencyType;
  transactions: Transaction[];
  goals: Goal[];
  budgets?: BudgetCategory[];
  wishlist?: WishlistItem[];
  onSelectTab: (tab: TabType) => void;
  onOpenQuickAction?: (type: 'add' | 'send' | 'request' | 'expense' | 'income') => void;
  onOpenProModal?: () => void;
  onOpenHealthModal?: () => void;
  onRefreshData?: () => void;
}

export const OverviewScreen: React.FC<OverviewScreenProps> = ({
  currency,
  transactions,
  goals,
  budgets = [],
  wishlist = [],
  onSelectTab,
  onOpenQuickAction,
  onOpenHealthModal,
  onRefreshData,
}) => {
  // Interactive state for "Ask Khanak"
  const [aiQuery, setAiQuery] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [activeAiResponse, setActiveAiResponse] = useState<{
    query: string;
    answer: string;
    details: string;
  } | null>(null);

  // Timeframe filter state for Spending Analytics
  const [spendingTimeframe, setSpendingTimeframe] = useState<'This Month' | 'Last Month' | 'All Time'>('This Month');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const { user, profile, loading: authLoading } = useAuth();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good Morning';
    if (hour >= 12 && hour < 17) return 'Good Afternoon';
    if (hour >= 17 && hour < 21) return 'Good Evening';
    return 'Good Night';
  };

  const [greeting, setGreeting] = useState(getGreeting);

  useEffect(() => {
    const interval = setInterval(() => {
      setGreeting(getGreeting());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const rawName = (profile?.name || user?.displayName || '').trim();
  const effectiveUserName = rawName && rawName !== 'Dhriti' && rawName !== 'Financier' ? rawName : '';

  const currentDateFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  // Determine if user has real transaction data
  const hasData = transactions.length > 0;

  // Real financial calculations from authentic transaction records (excluding internal transfers)
  const incomeTxs = transactions.filter(t => t.amount > 0 && t.type !== 'transfer');
  const expenseTxs = transactions.filter(t => t.amount < 0 && t.type !== 'transfer');

  const computedIncome = incomeTxs.reduce((acc, t) => acc + t.amount, 0);
  const computedExpenses = expenseTxs.reduce((acc, t) => acc + Math.abs(t.amount), 0);
  const totalIncome = profile?.monthlyIncome !== undefined && profile.monthlyIncome > 0
    ? profile.monthlyIncome
    : computedIncome;

  const totalExpenses = profile?.monthlyExpenses !== undefined && profile.monthlyExpenses > 0
    ? profile.monthlyExpenses
    : computedExpenses;

  const totalSavings = Math.max(0, totalIncome - totalExpenses);
  const totalBalance = transactions.reduce((sum, t) => sum + t.amount, 0);
  const savingsRate = totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0;

  // Real Category Spending Analytics computed purely from saved user transactions
  const spendingAnalytics = useMemo(() => {
    if (!hasData || expenseTxs.length === 0) {
      return { totalSpent: 0, items: [], circumference: 377 };
    }

    const catMap: Record<string, { spent: number; color: string }> = {
      'Food & Dining': { spent: 0, color: '#10B981' },
      'Groceries': { spent: 0, color: '#059669' },
      'Shopping': { spent: 0, color: '#EF4444' },
      'Transportation': { spent: 0, color: '#3B82F6' },
      'Travel': { spent: 0, color: '#06B6D4' },
      'Entertainment': { spent: 0, color: '#A855F7' },
      'Bills & Utilities': { spent: 0, color: '#FB923C' },
      'Rent & Housing': { spent: 0, color: '#6366F1' },
      'Healthcare': { spent: 0, color: '#EC4899' },
      'Education': { spent: 0, color: '#F59E0B' },
      'Other': { spent: 0, color: '#94A3B8' },
    };

    expenseTxs.forEach((t) => {
      const amt = Math.abs(t.amount);
      const cat = (t.category || '').toLowerCase();

      let matchedKey = 'Other';
      if (cat.includes('food') || cat.includes('dining')) matchedKey = 'Food & Dining';
      else if (cat.includes('grocery') || cat.includes('groceries')) matchedKey = 'Groceries';
      else if (cat.includes('shop')) matchedKey = 'Shopping';
      else if (cat.includes('transport') || cat.includes('commute')) matchedKey = 'Transportation';
      else if (cat.includes('travel')) matchedKey = 'Travel';
      else if (cat.includes('entertain') || cat.includes('netflix') || cat.includes('fun')) matchedKey = 'Entertainment';
      else if (cat.includes('bill') || cat.includes('utility')) matchedKey = 'Bills & Utilities';
      else if (cat.includes('rent') || cat.includes('housing')) matchedKey = 'Rent & Housing';
      else if (cat.includes('health') || cat.includes('medical') || cat.includes('pharmacy')) matchedKey = 'Healthcare';
      else if (cat.includes('education') || cat.includes('course') || cat.includes('book')) matchedKey = 'Education';

      if (!catMap[matchedKey]) {
        catMap[matchedKey] = { spent: 0, color: '#94A3B8' };
      }
      catMap[matchedKey].spent += amt;
    });

    const activeEntries = Object.entries(catMap).filter(([_, val]) => val.spent > 0);
    const totalSpent = activeEntries.reduce((sum, [_, item]) => sum + item.spent, 0);
    const circumference = 377;

    let accumulatedOffset = 0;
    const items = activeEntries.map(([category, { spent, color }]) => {
      const percentage = Math.round((spent / Math.max(1, totalSpent)) * 100);
      const dashLength = (percentage / 100) * circumference;
      const offset = accumulatedOffset;
      accumulatedOffset += dashLength;
      return {
        category,
        spent: Math.round(spent),
        percentage,
        color,
        dashLength,
        offset,
      };
    });

    return { totalSpent: Math.round(totalSpent), items, circumference };
  }, [hasData, expenseTxs]);

  // Dynamic Financial Health Score calculation based on real records
  const dynamicHealth = useMemo(() => {
    if (!hasData) return null;

    // Savings ratio score (20%+ target)
    const savingsScore = Math.min(100, Math.round((savingsRate / 25) * 100));

    // Expense stability score
    const expenseRatio = totalIncome > 0 ? (totalExpenses / totalIncome) : 1;
    const expenseScore = Math.max(20, Math.min(100, Math.round((1 - Math.min(1, expenseRatio)) * 100) + 20));

    // Budget adherence
    let budgetScore = 80;
    if (budgets.length > 0) {
      const adhered = budgets.filter(b => b.spent <= b.limit).length;
      budgetScore = Math.round((adhered / budgets.length) * 100);
    }

    const compositeScore = Math.round((savingsScore * 0.45) + (expenseScore * 0.35) + (budgetScore * 0.20));
    const status = compositeScore >= 75 ? 'Healthy' : compositeScore >= 50 ? 'Moderate' : 'Needs Attention';

    return {
      score: compositeScore,
      status,
      savingsScore,
      expenseScore,
      budgetScore,
    };
  }, [hasData, savingsRate, totalIncome, totalExpenses, budgets]);

  // Multipliers for currency conversion
  const formatAmount = (inrAmount: number) => {
    if (currency === 'INR') {
      return '₹' + inrAmount.toLocaleString('en-IN');
    } else if (currency === 'USD') {
      const usd = Math.round(inrAmount / 83);
      return '$' + usd.toLocaleString('en-US');
    } else {
      const eur = Math.round(inrAmount / 90);
      return '€' + eur.toLocaleString('en-US');
    }
  };

  const handleAskKhanak = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;

    setIsAiLoading(true);

    try {
      if (!hasData) {
        setActiveAiResponse({
          query: trimmed,
          answer: 'Please import a bank statement or add transactions first so I can analyze your authentic finances.',
          details: 'Khanak AI works strictly with your real data. No dummy records are used.',
        });
        return;
      }

      const aiAnswer = await api.askAI(trimmed);
      setActiveAiResponse({
        query: trimmed,
        answer: aiAnswer,
        details: 'Live AI consultation synthesized from your actual transaction records.',
      });
    } catch (err: any) {
      setActiveAiResponse({
        query: trimmed,
        answer: `Based on your records: Inflow is ${formatAmount(totalIncome)} and outflow is ${formatAmount(totalExpenses)}.`,
        details: 'Calculated directly from your verified ledger.',
      });
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="flex flex-col w-full gap-6">
      {/* 1. Greeting Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>
              {authLoading && !effectiveUserName
                ? greeting
                : `${greeting}, ${effectiveUserName || 'there'}!`}
            </span>
            <span className="inline-block">👋</span>
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm italic mt-1 font-normal">
            &ldquo;A better financial future is a series of small, smart decisions.&rdquo;
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2 mt-1 sm:mt-0">
          <div>
            <p className="text-xs sm:text-sm font-semibold text-slate-700 sm:text-right">
              {currentDateFormatted}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 sm:text-right">
              {hasData ? 'Tracking real personal cashflow' : 'Ready to start your financial ledger'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="overview-import-button"
              onClick={() => setIsImportModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5 text-emerald-400" />
              <span>Import Statement</span>
            </button>
            <button
              id="overview-deduct-expense-button"
              onClick={() => onOpenQuickAction?.('expense')}
              className="flex items-center gap-1 px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-xl text-xs font-semibold border border-rose-200/70 transition-colors cursor-pointer"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>− Expense</span>
            </button>
            <button
              id="overview-add-income-button"
              onClick={() => onOpenQuickAction?.('income')}
              className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-xs font-semibold border border-emerald-200/70 transition-colors cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+ Income</span>
            </button>
          </div>
        </div>
      </div>

      {/* Zero-Data Welcome Onboarding Hero (Rendered prominently for new users) */}
      {!hasData && (
        <div className="p-6 sm:p-8 bg-gradient-to-br from-emerald-50/80 via-white to-slate-50 border border-emerald-100 rounded-3xl shadow-[0_4px_20px_rgba(16,185,129,0.06)] flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <UploadCloud className="w-7 h-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>Zero Dummy Data</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Welcome to Khanak!
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl leading-relaxed">
                Your financial journey starts here. Import your transactions to see your financial overview,
                cashflow metrics, and solvency simulator powered by authentic data.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 flex-wrap sm:flex-nowrap w-full sm:w-auto">
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Import Transactions</span>
            </button>
            <button
              onClick={() => onOpenQuickAction?.('expense')}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-2xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Transaction</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Top Row Stat Cards (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total Balance */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-emerald-200 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8F8F0] text-emerald-600 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Total Balance
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 mt-1">
            <h2 className="text-2xl sm:text-[26px] font-bold text-slate-900 font-mono tracking-tight">
              {formatAmount(totalBalance)}
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full whitespace-nowrap">
              {hasData ? (
                <>
                  <Activity className="w-3 h-3" />
                  <span>Real Ledger</span>
                </>
              ) : (
                <span className="text-slate-400 font-normal">Awaiting records</span>
              )}
            </span>
          </div>
        </div>

        {/* Card 2: Monthly Income */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-blue-200 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-blue-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Total Inflow (Income)
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 mt-1">
            <h2 className="text-2xl sm:text-[26px] font-bold text-slate-900 font-mono tracking-tight">
              {formatAmount(totalIncome)}
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full whitespace-nowrap">
              {computedIncome > 0 ? (
                <>
                  <ArrowUpRight className="w-3 h-3" />
                  <span>{incomeTxs.length} credits</span>
                </>
              ) : hasData ? (
                <span className="text-amber-600 font-normal">Income not yet provided</span>
              ) : (
                <span className="text-slate-400 font-normal">0 credits</span>
              )}
            </span>
          </div>
        </div>

        {/* Card 3: Monthly Expenses */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-rose-200 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-rose-500 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-rose-500" />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Total Outflow (Expenses)
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 mt-1">
            <h2 className="text-2xl sm:text-[26px] font-bold text-slate-900 font-mono tracking-tight">
              {formatAmount(totalExpenses)}
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full whitespace-nowrap">
              {computedExpenses > 0 ? (
                <>
                  <ArrowDownLeft className="w-3 h-3" />
                  <span>{expenseTxs.length} debits</span>
                </>
              ) : (
                <span className="text-slate-400 font-normal">0 debits</span>
              )}
            </span>
          </div>
        </div>

        {/* Card 4: Monthly Savings */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-purple-200 transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FAF5FF] text-purple-600 flex items-center justify-center">
              <PiggyBank className="w-5 h-5 text-purple-600" />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Net Savings & Surplus
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 mt-1">
            <h2 className="text-2xl sm:text-[26px] font-bold text-slate-900 font-mono tracking-tight">
              {formatAmount(totalSavings)}
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full whitespace-nowrap">
              {totalIncome > 0 ? (
                <span>{savingsRate}% savings rate</span>
              ) : (
                <span className="text-slate-400 font-normal">Net delta</span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Middle Bento Section - Row 1 (Spending Analytics, Budget Overview, Ask Khanak) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card 1: Spending Analytics (lg:col-span-5) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 text-base">Spending Analytics</h3>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-100">
                Categorized Breakdown
              </span>
            </div>

            {!hasData || expenseTxs.length === 0 ? (
              <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mb-3">
                  <PieIcon className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-700">No spending data yet</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Your spending analytics will appear after you add transactions.
                </p>
                <button
                  onClick={() => setIsImportModalOpen(true)}
                  className="mt-4 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
                >
                  Import Bank Statement
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-6">
                {/* Donut Chart */}
                <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 160 160" className="w-full h-full transform -rotate-90">
                    <circle
                      cx="80"
                      cy="80"
                      r="58"
                      fill="transparent"
                      stroke="#F1F5F9"
                      strokeWidth="24"
                    />
                    {spendingAnalytics.items.map((item) => (
                      <circle
                        key={item.category}
                        cx="80"
                        cy="80"
                        r="58"
                        fill="transparent"
                        stroke={item.color}
                        strokeWidth="24"
                        strokeDasharray={`${item.dashLength} ${spendingAnalytics.circumference}`}
                        strokeDashoffset={-item.offset}
                        className="transition-all duration-500"
                      />
                    ))}
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-base font-extrabold text-slate-900 font-mono">
                      {formatAmount(spendingAnalytics.totalSpent)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium -mt-0.5">
                      Total Outflow
                    </span>
                  </div>
                </div>

                {/* Legend List */}
                <div className="flex flex-col gap-1.5 w-full text-xs max-h-48 overflow-y-auto pr-1">
                  {spendingAnalytics.items.map((item) => (
                    <div key={item.category} className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-slate-600 text-xs font-medium truncate">
                          {item.category}
                        </span>
                      </div>
                      <span className="text-slate-800 font-semibold text-xs shrink-0 pl-1 font-mono">
                        {item.percentage}% ({formatAmount(item.spent)})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Budget Overview (lg:col-span-3) */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 text-base">Budget Envelopes</h3>
              <button
                onClick={() => onSelectTab('budgets')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
              >
                Manage →
              </button>
            </div>

            {budgets.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center justify-center">
                <Receipt className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-xs font-semibold text-slate-600">No active budgets yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5 max-w-[200px]">
                  Set envelope caps to control monthly outflow.
                </p>
                <button
                  onClick={() => onSelectTab('budgets')}
                  className="mt-3 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Create Envelope
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {budgets.slice(0, 4).map((budget) => {
                  const percentage = budget.limit > 0 ? Math.round((budget.spent / budget.limit) * 100) : 0;
                  const isNearLimit = percentage >= 85;
                  return (
                    <div key={budget.id} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">{budget.name}</span>
                        <span className="font-mono text-slate-500 text-[11px]">
                          {formatAmount(budget.spent)} / {formatAmount(budget.limit)}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isNearLimit ? 'bg-rose-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Card 3: Ask Khanak (lg:col-span-4) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-3.5">
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base leading-none">Ask Khanak</h3>
                <span className="text-[11px] text-slate-400 font-medium">
                  {hasData ? 'AI Finance Manager (Real Data)' : 'AI Finance Manager'}
                </span>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskKhanak(aiQuery);
              }}
              className="relative flex items-center mb-3"
            >
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder={hasData ? "Ask anything about your money..." : "Import records to unlock AI insights..."}
                className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 pr-10 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
              />
              <button
                type="submit"
                disabled={isAiLoading}
                className="absolute right-1.5 w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {isAiLoading ? (
                  <Sparkles className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </button>
            </form>

            {activeAiResponse && (
              <div className="mb-3 p-3 bg-emerald-50/80 border border-emerald-100 rounded-xl animate-in fade-in zoom-in-95">
                <div className="flex items-start justify-between gap-1">
                  <div className="flex items-center gap-1.5 text-emerald-800 font-semibold text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{activeAiResponse.query}</span>
                  </div>
                  <button
                    onClick={() => setActiveAiResponse(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs px-1"
                  >
                    ×
                  </button>
                </div>
                <p className="text-xs font-semibold text-slate-800 mt-1.5 leading-snug">
                  {activeAiResponse.answer}
                </p>
                <p className="text-[11px] text-slate-600 mt-1 leading-normal">
                  {activeAiResponse.details}
                </p>
              </div>
            )}

            <div>
              <span className="text-[11px] font-semibold text-slate-500 block mb-2">
                Suggested questions:
              </span>
              <div className="flex flex-col gap-1.5">
                {[
                  'What is my total inflow vs outflow?',
                  'How much have I spent on food & groceries?',
                  'What is my current net savings rate?',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      setAiQuery(prompt);
                      handleAskKhanak(prompt);
                    }}
                    className="text-left text-xs text-slate-700 bg-[#F1F5F9]/80 hover:bg-[#E2E8F0] px-3 py-1.5 rounded-lg border border-slate-100 transition-colors cursor-pointer truncate"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Middle Bento Section - Row 2 (Financial Health, Recent Transactions, Active Goals) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card 1: Financial Health Score (lg:col-span-4) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-900 text-base">Financial Health Score</h3>
              {hasData && (
                <button
                  onClick={onOpenHealthModal}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
                >
                  View Breakdown →
                </button>
              )}
            </div>

            {!hasData || !dynamicHealth ? (
              <div className="py-8 px-4 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mb-2">
                  <Activity className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-700">Insufficient Data</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-[220px]">
                  Add transactions to calculate your real financial health score.
                </p>
                <button
                  onClick={() => setIsImportModalOpen(true)}
                  className="mt-3 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Upload Statement
                </button>
              </div>
            ) : (
              <div className="flex items-start gap-4">
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="transparent"
                      stroke="#E2E8F0"
                      strokeWidth="9"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="transparent"
                      stroke={dynamicHealth.score >= 70 ? '#10B981' : dynamicHealth.score >= 50 ? '#F59E0B' : '#EF4444'}
                      strokeWidth="9"
                      strokeDasharray="251.3"
                      strokeDashoffset={251.3 * (1 - dynamicHealth.score / 100)}
                      strokeLinecap="round"
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-extrabold text-slate-900 leading-none">
                      {dynamicHealth.score}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      /100
                    </span>
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-center">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        dynamicHealth.score >= 70 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    <span
                      className={`font-bold text-sm ${
                        dynamicHealth.score >= 70 ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {dynamicHealth.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Calculated from your verified income, spending stability & savings ratios.
                  </p>

                  <div className="grid grid-cols-1 gap-1.5 mt-3">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-600">Savings Ratio</span>
                      <span className="font-mono font-bold text-slate-800">{dynamicHealth.savingsScore}/100</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-600">Expense Stability</span>
                      <span className="font-mono font-bold text-slate-800">{dynamicHealth.expenseScore}/100</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Recent Transactions (lg:col-span-4) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="font-bold text-slate-900 text-base">Recent Transactions</h3>
              <button
                onClick={() => onSelectTab('transactions')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
              >
                View All ({transactions.length}) →
              </button>
            </div>

            {transactions.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center justify-center">
                <Receipt className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-xs font-semibold text-slate-600">No transactions recorded</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Import a statement or add transactions to populate your ledger.
                </p>
                <button
                  onClick={() => setIsImportModalOpen(true)}
                  className="mt-3 px-3 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Import Transactions
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {transactions.slice(0, 5).map((t) => {
                  const isIncome = t.amount > 0;
                  const isTransfer = t.type === 'transfer';
                  return (
                    <div key={t.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
                            isTransfer
                              ? 'bg-blue-50 text-blue-700'
                              : isIncome
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-900 text-white'
                          }`}
                        >
                          {isTransfer ? '⇄' : isIncome ? <Wallet className="w-4 h-4" /> : (t.merchant || 'E').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-xs">{t.merchant}</h4>
                          <p className="text-[11px] text-slate-500">{t.category}</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span
                          className={`font-bold text-xs font-mono block ${
                            isTransfer
                              ? 'text-blue-600'
                              : isIncome
                              ? 'text-emerald-600'
                              : 'text-slate-900'
                          }`}
                        >
                          {isTransfer
                            ? formatAmount(Math.abs(t.amount))
                            : isIncome
                            ? `+ ${formatAmount(t.amount)}`
                            : `- ${formatAmount(Math.abs(t.amount))}`}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {t.date || 'Recent'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Card 3: Active Goals (lg:col-span-4) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 text-base">Active Goals</h3>
              <button
                onClick={() => onSelectTab('goals')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
              >
                Manage →
              </button>
            </div>

            {goals.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center justify-center">
                <Target className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-xs font-semibold text-slate-600">No active goals yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Create a sinking fund or savings target to track progress.
                </p>
                <button
                  onClick={() => onSelectTab('goals')}
                  className="mt-3 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Create Goal
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {goals.slice(0, 3).map((g) => {
                  const percentage = Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100);
                  return (
                    <div key={g.id} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-slate-900 text-xs">{g.title}</h4>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {formatAmount(g.currentAmount)} / {formatAmount(g.targetAmount)}
                          </p>
                        </div>
                        <span className="font-extrabold text-slate-900 text-xs font-mono">
                          {percentage}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Import Modal */}
      <ImportStatementModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        currency={currency}
        onImportComplete={() => {
          if (onRefreshData) onRefreshData();
        }}
      />
    </div>
  );
};
