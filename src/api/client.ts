import { Transaction, Goal, BudgetCategory, WishlistItem } from '../types';

export interface OverviewData {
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
  };
  healthScore: {
    score: number;
    status: string;
    breakdown: { label: string; score: number }[];
  };
  recentTransactions: Transaction[];
  budgets: BudgetCategory[];
  goals: Goal[];
  wishlist: WishlistItem[];
}

export interface SimulationResult {
  itemName: string;
  price: number;
  currentBalance: number;
  postPurchaseBalance: number;
  currentRunwayMonths: number;
  postRunwayMonths: number;
  runwayLossDays: number;
  impactOnMacBookGoalDays: number;
  isAffordableImmediate: boolean;
  solvencyScore: number;
  recommendedAction: string;
}

let activeUserId: string = 'default';
let activeUserName: string = 'User';

function getHeaders(customHeaders: Record<string, string> = {}): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-user-id': activeUserId,
    'x-user-name': activeUserName,
    ...customHeaders,
  };
}

export const api = {
  setSession(userId: string, userName?: string) {
    activeUserId = userId;
    if (userName) activeUserName = userName;
  },

  // Check health
  async checkHealth(): Promise<{ status: string; time: string }> {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error('Health check failed');
    return res.json();
  },

  // Get overview data
  async getOverview(): Promise<OverviewData> {
    const res = await fetch('/api/overview', {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch overview data');
    return res.json();
  },

  // Transactions
  async getTransactions(params?: { category?: string; q?: string; limit?: number }): Promise<Transaction[]> {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.q) searchParams.set('q', params.q);
    if (params?.limit) searchParams.set('limit', String(params.limit));

    const url = `/api/transactions${searchParams.toString() ? '?' + searchParams.toString() : ''}`;
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to fetch transactions');
    return res.json();
  },

  async createTransaction(tx: {
    merchant: string;
    category: string;
    amount: number;
    method?: string;
    date?: string;
    icon?: string;
    colorClass?: string;
  }): Promise<Transaction> {
    const res = await fetch('/api/transactions', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(tx),
    });
    if (!res.ok) throw new Error('Failed to create transaction');
    return res.json();
  },

  // Budgets
  async getBudgets(): Promise<BudgetCategory[]> {
    const res = await fetch('/api/budgets', { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to fetch budgets');
    return res.json();
  },

  async updateBudgetLimit(id: string, limit: number): Promise<BudgetCategory> {
    const res = await fetch(`/api/budgets/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ limit }),
    });
    if (!res.ok) throw new Error('Failed to update budget');
    return res.json();
  },

  // Goals
  async getGoals(): Promise<Goal[]> {
    const res = await fetch('/api/goals', { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to fetch goals');
    return res.json();
  },

  async createGoal(goal: {
    title: string;
    targetAmount: number;
    category?: string;
    targetDate?: string;
    monthlyAllocation?: string;
    currency?: 'INR' | 'USD';
    icon?: string;
  }): Promise<Goal> {
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(goal),
    });
    if (!res.ok) throw new Error('Failed to create goal');
    return res.json();
  },

  async depositToGoal(id: string, amount: number): Promise<Goal> {
    const res = await fetch(`/api/goals/${id}/deposit`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ amount }),
    });
    if (!res.ok) throw new Error('Failed to deposit to goal');
    return res.json();
  },

  // Wishlist
  async getWishlist(): Promise<WishlistItem[]> {
    const res = await fetch('/api/wishlist', { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to fetch wishlist');
    return res.json();
  },

  async addWishlistItem(item: { title: string; price: number; category?: string }): Promise<WishlistItem> {
    const res = await fetch('/api/wishlist', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(item),
    });
    if (!res.ok) throw new Error('Failed to add item to wishlist');
    return res.json();
  },

  // Solvency Simulator
  async simulatePurchase(data: { itemName: string; price: number; monthsDelay?: number }): Promise<SimulationResult> {
    const res = await fetch('/api/simulate', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to simulate purchase');
    return res.json();
  },

  // Ask Khanak AI (Gemini via server backend)
  async askAI(prompt: string): Promise<string> {
    const res = await fetch('/api/ai/ask', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) throw new Error('Failed to query AI');
    const data = await res.json();
    return data.answer;
  },

  // Bank Statement Import Pipeline (CSV / PDF)
  async parseStatement(
    file: File,
    columnMapping?: Record<string, string>
  ): Promise<{
    success: boolean;
    fileName: string;
    fileType: 'csv' | 'pdf';
    fileSizeBytes?: number;
    rawCsvPreview?: string;
    result: {
      transactions: any[];
      detectedColumns?: Record<string, string>;
      availableColumns?: string[];
      totalRows: number;
      validRows: number;
      errorRows: number;
      warnings: string[];
      fileType: 'csv' | 'pdf';
      isScanned?: boolean;
      requiresColumnMapping?: boolean;
    };
  }> {
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    let res: Response;

    if (isCsv) {
      try {
        const text = await file.text();
        res = await fetch('/api/transactions/import/parse', {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({
            csvContent: text,
            fileName: file.name,
            columnMapping,
          }),
        });
      } catch (err: any) {
        // Fallback to standard FormData
        const formData = new FormData();
        formData.append('file', file);
        if (columnMapping) {
          formData.append('columnMapping', JSON.stringify(columnMapping));
        }
        res = await fetch('/api/transactions/import/parse', {
          method: 'POST',
          headers: {
            'x-user-id': activeUserId,
            'x-user-name': activeUserName,
          },
          body: formData,
        });
      }
    } else {
      const formData = new FormData();
      formData.append('file', file);
      if (columnMapping) {
        formData.append('columnMapping', JSON.stringify(columnMapping));
      }
      res = await fetch('/api/transactions/import/parse', {
        method: 'POST',
        headers: {
          'x-user-id': activeUserId,
          'x-user-name': activeUserName,
        },
        body: formData,
      });
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const text = await res.text().catch(() => '');
      throw new Error(
        res.ok
          ? 'Server returned non-JSON response'
          : `Server error (${res.status}): ${text.slice(0, 100)}`
      );
    }

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to process statement file');
    }
    return data;
  },

  async remapCSV(
    csvContent: string,
    columnMapping: Record<string, string>
  ): Promise<{ success: boolean; result: any }> {
    const res = await fetch('/api/transactions/import/remap-csv', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ csvContent, columnMapping }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to re-map CSV columns');
    }
    return res.json();
  },

  async confirmImport(data: {
    transactions: any[];
    fileName: string;
    fileType: string;
    totalDetected: number;
    totalSelected: number;
    duplicateCount?: number;
    needsCorrectionCount?: number;
  }): Promise<{ success: boolean; summary: any; importedCount: number; overview?: any }> {
    const res = await fetch('/api/transactions/import/confirm', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save imported transactions');
    }
    return res.json();
  },

  async deleteTransaction(id: string): Promise<void> {
    const res = await fetch(`/api/transactions/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete transaction');
  },

  async updateTransaction(id: string, updates: Partial<Transaction>): Promise<Transaction> {
    const res = await fetch(`/api/transactions/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update transaction');
    return res.json();
  },

  async seedDemoData(): Promise<any> {
    const res = await fetch('/api/transactions/seed-demo', {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to seed demo data');
    return res.json();
  },

  async clearUserData(): Promise<any> {
    const res = await fetch('/api/transactions/clear', {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to clear data');
    return res.json();
  },
};
