import { Transaction, Goal, BudgetCategory, WishlistItem, ImportSummary } from '../src/types';
import { INITIAL_TRANSACTIONS, INITIAL_BUDGETS, INITIAL_GOALS, INITIAL_WISHLIST } from '../src/data/initialData';

export interface FinancialOverview {
  user: {
    name: string;
    greeting: string;
    quote: string;
    date: string;
    streakDays: number;
    points: number;
  };
  metrics: {
    totalBalance: number;
    balanceGrowth: number;
    monthlyIncome: number;
    incomeGrowth: number;
    monthlyExpenses: number;
    expenseGrowth: number;
    monthlySavings: number;
    savingsGrowth: number;
    savingsRate: number;
    hasData: boolean;
  };
  healthScore: {
    score: number;
    status: 'Healthy' | 'Moderate' | 'Needs Attention' | 'Insufficient Data';
    breakdown: { label: string; score: number }[];
  } | null;
}

export class KhanakUserDatabase {
  public userId: string;
  public userName: string;
  private transactions: Transaction[] = [];
  private budgets: BudgetCategory[] = [];
  private goals: Goal[] = [];
  private wishlist: WishlistItem[] = [];
  private importBatches: ImportSummary[] = [];

  constructor(userId = 'default', userName = 'User') {
    this.userId = userId;
    this.userName = userName;

    // Zero-state initialization for real users:
    // Production accounts start with NO dummy transactions or artificial numbers.
    this.transactions = [];
    this.budgets = [];
    this.goals = [];
    this.wishlist = [];
    this.importBatches = [];
  }

  // Explicit demo loader for development or sandbox preview only
  public seedDemoData(): void {
    this.transactions = [...INITIAL_TRANSACTIONS];
    this.budgets = [...INITIAL_BUDGETS];
    this.goals = [...INITIAL_GOALS];
    this.wishlist = [...INITIAL_WISHLIST];
  }

  public clearAllData(): void {
    this.transactions = [];
    this.budgets = [];
    this.goals = [];
    this.wishlist = [];
    this.importBatches = [];
  }

  // Calculate real financial metrics from user's authentic records
  getOverview(): FinancialOverview {
    const hasData = this.transactions.length > 0;

    // Filter out transfers from pure income/expense totals to prevent duplicate counting
    const incomeTxs = this.transactions.filter(t => t.amount > 0 && t.type !== 'transfer');
    const expenseTxs = this.transactions.filter(t => t.amount < 0 && t.type !== 'transfer');

    const totalIncome = incomeTxs.reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = expenseTxs.reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const totalSavings = Math.max(0, totalIncome - totalExpenses);
    const totalBalance = this.transactions.reduce((sum, t) => sum + t.amount, 0);
    const savingsRate = totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0;

    // Calculate dynamic health score ONLY if user has real data
    let healthScore: FinancialOverview['healthScore'] = null;

    if (hasData) {
      // Metric 1: Savings Ratio Score (target 20%+)
      const savingsScore = Math.min(100, Math.round((savingsRate / 30) * 100));

      // Metric 2: Expense Ratio Score (lower expense/income is better)
      const expenseRatio = totalIncome > 0 ? (totalExpenses / totalIncome) : 1;
      const expenseScore = Math.max(20, Math.min(100, Math.round((1 - Math.min(1, expenseRatio)) * 100) + 20));

      // Metric 3: Budget Adherence Score
      let budgetScore = 75;
      if (this.budgets.length > 0) {
        const adheredBudgets = this.budgets.filter(b => b.spent <= b.limit).length;
        budgetScore = Math.round((adheredBudgets / this.budgets.length) * 100);
      }

      // Metric 4: Goal Progress Score
      let goalScore = 70;
      if (this.goals.length > 0) {
        const avgGoalPct = this.goals.reduce((s, g) => s + g.percentage, 0) / this.goals.length;
        goalScore = Math.round(Math.min(100, avgGoalPct));
      }

      const compositeScore = Math.round(
        (savingsScore * 0.35) +
        (expenseScore * 0.25) +
        (budgetScore * 0.20) +
        (goalScore * 0.20)
      );

      const status =
        compositeScore >= 75 ? 'Healthy' : compositeScore >= 50 ? 'Moderate' : 'Needs Attention';

      healthScore = {
        score: compositeScore,
        status,
        breakdown: [
          { label: 'Savings Ratio', score: savingsScore },
          { label: 'Expense Stability', score: expenseScore },
          { label: 'Budget Adherence', score: budgetScore },
          { label: 'Goal Progress', score: goalScore },
        ],
      };
    }

    return {
      user: {
        name: this.userName,
        greeting: `Welcome, ${this.userName}!`,
        quote: hasData
          ? 'Consistency is the engine of compounding.'
          : 'Your financial journey begins today.',
        date: new Intl.DateTimeFormat('en-US', {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(new Date()),
        streakDays: hasData ? Math.min(this.transactions.length, 7) : 0,
        points: hasData ? Math.min(1000, this.transactions.length * 25) : 0,
      },
      metrics: {
        totalBalance,
        balanceGrowth: 0,
        monthlyIncome: totalIncome,
        incomeGrowth: 0,
        monthlyExpenses: totalExpenses,
        expenseGrowth: 0,
        monthlySavings: totalSavings,
        savingsGrowth: 0,
        savingsRate,
        hasData,
      },
      healthScore,
    };
  }

  // Transactions Retrieval
  getTransactions(params?: { category?: string; query?: string; limit?: number; offset?: number }): Transaction[] {
    let list = [...this.transactions];
    if (params?.category && params.category !== 'All') {
      const cat = params.category.toLowerCase();
      list = list.filter((t) => (t.category || '').toLowerCase().includes(cat));
    }
    if (params?.query) {
      const q = params.query.toLowerCase();
      list = list.filter(
        (t) =>
          (t.merchant || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.referenceNumber || '').toLowerCase().includes(q)
      );
    }
    if (params?.offset) {
      list = list.slice(params.offset);
    }
    if (params?.limit) {
      list = list.slice(0, params.limit);
    }
    return list;
  }

  getExistingFingerprints(): Set<string> {
    const set = new Set<string>();
    this.transactions.forEach(t => {
      if (t.fingerprint) {
        set.add(t.fingerprint);
      }
    });
    return set;
  }

  addTransaction(tx: Omit<Transaction, 'id' | 'date'> & { date?: string; id?: string }): Transaction {
    const isIncome = Number(tx.amount) > 0;
    const newTx: Transaction = {
      id: tx.id || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: this.userId,
      merchant: tx.merchant || (isIncome ? 'Income Source' : 'Expense'),
      category: tx.category || (isIncome ? 'Income' : 'Other'),
      method: tx.method || (isIncome ? 'Direct Deposit' : 'Card'),
      amount: Number(tx.amount),
      date: tx.date || new Date().toISOString().split('T')[0],
      time: tx.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      icon: tx.icon || (isIncome ? 'wallet' : 'receipt'),
      colorClass: tx.colorClass || (isIncome ? 'text-emerald-500' : 'text-slate-800'),
      referenceNumber: tx.referenceNumber,
      balance: tx.balance,
      type: tx.type || (isIncome ? 'income' : 'expense'),
      importSource: tx.importSource || 'manual',
      importBatchId: tx.importBatchId,
      rawDescription: tx.rawDescription,
      fingerprint: tx.fingerprint,
    };

    this.transactions.unshift(newTx);
    this.recalculateBudgetSpending(newTx);
    return newTx;
  }

  batchImportTransactions(
    items: Omit<Transaction, 'id'>[],
    summary: Omit<ImportSummary, 'batchId' | 'timestamp'>
  ): { summary: ImportSummary; imported: Transaction[] } {
    const batchId = `batch-${Date.now()}`;
    const imported: Transaction[] = [];

    const existingFps = this.getExistingFingerprints();

    items.forEach((item, idx) => {
      // Final guard against duplicates
      if (item.fingerprint && existingFps.has(item.fingerprint)) {
        return;
      }

      const tx: Transaction = {
        ...item,
        id: `tx-imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        userId: this.userId,
        importBatchId: batchId,
        importSource: (item.importSource as any) || 'csv',
      };

      this.transactions.unshift(tx);
      imported.push(tx);
      if (tx.fingerprint) existingFps.add(tx.fingerprint);
      this.recalculateBudgetSpending(tx);
    });

    const finalSummary: ImportSummary = {
      ...summary,
      batchId,
      importedCount: imported.length,
      skippedCount: summary.totalSelected - imported.length,
      timestamp: new Date().toISOString(),
    };

    this.importBatches.unshift(finalSummary);

    return { summary: finalSummary, imported };
  }

  updateTransaction(id: string, updates: Partial<Transaction>): Transaction | null {
    const index = this.transactions.findIndex(t => t.id === id);
    if (index === -1) return null;

    this.transactions[index] = { ...this.transactions[index], ...updates };
    return this.transactions[index];
  }

  deleteTransaction(id: string): boolean {
    const initialLen = this.transactions.length;
    this.transactions = this.transactions.filter(t => t.id !== id);
    return this.transactions.length < initialLen;
  }

  getImportBatches(): ImportSummary[] {
    return [...this.importBatches];
  }

  private recalculateBudgetSpending(newTx: Transaction) {
    if (newTx.amount >= 0 || newTx.type === 'transfer') return;
    const cat = (newTx.category || '').toLowerCase();
    const matchingBudget = this.budgets.find(
      b => b.name.toLowerCase().includes(cat) || cat.includes(b.name.toLowerCase())
    );
    if (matchingBudget) {
      matchingBudget.spent += Math.abs(newTx.amount);
      matchingBudget.percentage = matchingBudget.limit > 0
        ? Math.round((matchingBudget.spent / matchingBudget.limit) * 100)
        : 0;
    }
  }

  // Budgets
  getBudgets(): BudgetCategory[] {
    return [...this.budgets];
  }

  setBudgets(budgets: BudgetCategory[]): void {
    this.budgets = budgets;
  }

  updateBudgetLimit(id: string, newLimit: number): BudgetCategory | null {
    const b = this.budgets.find((item) => item.id === id);
    if (!b) return null;
    b.limit = newLimit;
    b.percentage = newLimit > 0 ? Math.round((b.spent / newLimit) * 100) : 0;
    return { ...b };
  }

  // Goals
  getGoals(): Goal[] {
    return [...this.goals];
  }

  setGoals(goals: Goal[]): void {
    this.goals = goals;
  }

  addGoal(goal: Omit<Goal, 'id' | 'currentAmount' | 'percentage' | 'isOnTrack'>): Goal {
    const newGoal: Goal = {
      id: `g-${Date.now()}`,
      title: goal.title,
      category: goal.category || 'Personal Goal',
      currentAmount: 0,
      targetAmount: Number(goal.targetAmount),
      currency: goal.currency || 'INR',
      targetDate: goal.targetDate || '12 months left',
      monthlyAllocation: goal.monthlyAllocation || (Number(goal.targetAmount) > 0 ? `₹${Math.round(Number(goal.targetAmount) / 12).toLocaleString()}/mo` : '₹0/mo'),
      percentage: 0,
      isOnTrack: true,
      icon: goal.icon || 'target',
    };
    this.goals.unshift(newGoal);
    return newGoal;
  }

  depositToGoal(id: string, amount: number): Goal | null {
    const g = this.goals.find((item) => item.id === id);
    if (!g) return null;
    const depositAmt = Math.min(amount, Math.max(0, g.targetAmount - g.currentAmount));
    g.currentAmount += depositAmt;
    g.percentage = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 100;
    return { ...g };
  }

  // Wishlist
  getWishlist(): WishlistItem[] {
    return [...this.wishlist];
  }

  setWishlist(items: WishlistItem[]): void {
    this.wishlist = items;
  }

  addWishlistItem(item: Omit<WishlistItem, 'id' | 'isAffordable'>): WishlistItem {
    const overview = this.getOverview();
    const monthlySavings = overview.metrics.monthlySavings;
    const price = Number(item.price);
    const isAffordable = monthlySavings > 0 && price <= (monthlySavings * 1.5);
    const newItem: WishlistItem = {
      id: `w-${Date.now()}`,
      title: item.title,
      price,
      isAffordable,
      category: item.category || 'General',
    };
    this.wishlist.unshift(newItem);
    return newItem;
  }

  simulatePurchase(itemName: string, price: number, monthsDelay = 0) {
    const overview = this.getOverview();
    const totalBalance = overview.metrics.totalBalance;
    const monthlyExpenses = overview.metrics.monthlyExpenses;

    const currentRunwayMonths = (totalBalance / Math.max(1, monthlyExpenses)).toFixed(1);
    const postBalance = totalBalance - price;
    const postRunwayMonths = (Math.max(0, postBalance) / Math.max(1, monthlyExpenses)).toFixed(1);
    const runwayLossDays = Math.round((parseFloat(currentRunwayMonths) - parseFloat(postRunwayMonths)) * 30);
    const impactOnMacBookGoalDays = Math.round((price / 12000) * 30);

    const isAffordableImmediate = postBalance >= (monthlyExpenses * 2);
    const recommendedSinkingPlan = Math.round(price / Math.max(1, monthsDelay || 4));

    return {
      itemName,
      price,
      currentBalance: totalBalance,
      postPurchaseBalance: postBalance,
      currentRunwayMonths: parseFloat(currentRunwayMonths),
      postRunwayMonths: parseFloat(postRunwayMonths),
      runwayLossDays,
      impactOnMacBookGoalDays,
      isAffordableImmediate,
      solvencyScore: isAffordableImmediate ? 82 : 48,
      recommendedAction: isAffordableImmediate
        ? 'Approved: Liquid emergency reserves remain protected above 2x monthly expenses.'
        : `Deficit Risk: We advise creating a ${monthsDelay || 4}-month sinking envelope of ₹${recommendedSinkingPlan.toLocaleString('en-IN')}/mo rather than a single lump sum.`,
    };
  }
}

// User-partitioned storage mapping
const userStores = new Map<string, KhanakUserDatabase>();

export function getUserDb(userId = 'default', userName?: string): KhanakUserDatabase {
  if (!userStores.has(userId)) {
    userStores.set(userId, new KhanakUserDatabase(userId, userName || 'User'));
  }
  const store = userStores.get(userId)!;
  if (userName && store.userName !== userName) {
    store.userName = userName;
  }
  return store;
}

export const db = getUserDb('default');
