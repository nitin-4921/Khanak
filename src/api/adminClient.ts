export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN';
  lastLogin?: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  age: number;
  occupation: string;
  monthlyIncome: number;
  monthlyExpenses: number;
  totalBalance: number;
  healthScore: number;
  goalCount: number;
  transactionCount: number;
  currency: string;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface PlatformTransaction {
  id: string;
  userId: string;
  userName: string;
  merchant: string;
  category: string;
  method: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  status: 'completed' | 'flagged';
}

export interface CategoryMetric {
  id: string;
  name: string;
  transactionCount: number;
  totalSpending: number;
  avgSpending: number;
  percentageOfTotal: number;
  color: string;
  icon: string;
  status: 'active' | 'archived';
}

export interface RewardRule {
  id: string;
  title: string;
  description: string;
  points: number;
  category: string;
  condition: string;
  active: boolean;
}

export interface AuditLogEntry {
  id: string;
  adminEmail: string;
  action: string;
  target: string;
  timestamp: string;
  ip: string;
  details?: string;
}

let adminToken: string | null = localStorage.getItem('khanak_admin_token');

function getAdminHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (adminToken) {
    headers['Authorization'] = `Bearer ${adminToken}`;
    headers['x-admin-token'] = adminToken;
  }
  return headers;
}

export const adminApi = {
  getToken(): string | null {
    return adminToken;
  },

  setToken(token: string | null) {
    adminToken = token;
    if (token) {
      localStorage.setItem('khanak_admin_token', token);
    } else {
      localStorage.removeItem('khanak_admin_token');
    }
  },

  async login(email: string, pass: string): Promise<{ token: string; admin: AdminUser }> {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || errData.message || 'Admin login failed');
    }
    const data = await res.json();
    this.setToken(data.token);
    return data;
  },

  async logout(): Promise<void> {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: getAdminHeaders(),
      });
    } catch {
      // ignore
    } finally {
      this.setToken(null);
    }
  },

  async getMe(): Promise<{ admin: AdminUser }> {
    const res = await fetch('/api/admin/me', { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Unauthorized');
    return res.json();
  },

  async getDashboard(): Promise<any> {
    const res = await fetch('/api/admin/dashboard', { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to load dashboard metrics');
    return res.json();
  },

  async getUsers(params?: { query?: string; status?: string; sortBy?: string; sortDir?: string; limit?: number; offset?: number }): Promise<{ total: number; users: PlatformUser[] }> {
    const q = new URLSearchParams();
    if (params?.query) q.set('q', params.query);
    if (params?.status) q.set('status', params.status);
    if (params?.sortBy) q.set('sortBy', params.sortBy);
    if (params?.sortDir) q.set('sortDir', params.sortDir);
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.offset) q.set('offset', String(params.offset));

    const res = await fetch(`/api/admin/users?${q.toString()}`, { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch platform users');
    return res.json();
  },

  async getUserById(id: string): Promise<any> {
    const res = await fetch(`/api/admin/users/${id}`, { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch user detail');
    return res.json();
  },

  async updateUserStatus(id: string, status: 'active' | 'suspended'): Promise<PlatformUser> {
    const res = await fetch(`/api/admin/users/${id}/status`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update user status');
    return res.json();
  },

  async getTransactions(params?: { query?: string; category?: string; status?: string; min?: number; max?: number; limit?: number; offset?: number }): Promise<{ total: number; transactions: PlatformTransaction[] }> {
    const q = new URLSearchParams();
    if (params?.query) q.set('q', params.query);
    if (params?.category) q.set('category', params.category);
    if (params?.status) q.set('status', params.status);
    if (params?.min !== undefined) q.set('min', String(params.min));
    if (params?.max !== undefined) q.set('max', String(params.max));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.offset) q.set('offset', String(params.offset));

    const res = await fetch(`/api/admin/transactions?${q.toString()}`, { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch platform transactions');
    return res.json();
  },

  async flagTransaction(id: string, status: 'completed' | 'flagged'): Promise<PlatformTransaction> {
    const res = await fetch(`/api/admin/transactions/${id}/flag`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update transaction status');
    return res.json();
  },

  async getFinancialAnalytics(timeframe: '7d' | '30d' | '3m' | '6m' | '1y' = '30d'): Promise<any> {
    const res = await fetch(`/api/admin/analytics/financial?timeframe=${timeframe}`, { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch financial analytics');
    return res.json();
  },

  async getGoalAnalytics(): Promise<any> {
    const res = await fetch('/api/admin/goals', { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch goal analytics');
    return res.json();
  },

  async getRewardsData(): Promise<any> {
    const res = await fetch('/api/admin/rewards', { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch rewards data');
    return res.json();
  },

  async createRewardRule(rule: Omit<RewardRule, 'id'>): Promise<RewardRule> {
    const res = await fetch('/api/admin/rewards', {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(rule),
    });
    if (!res.ok) throw new Error('Failed to create reward rule');
    return res.json();
  },

  async getAiAnalytics(): Promise<any> {
    const res = await fetch('/api/admin/ai/analytics', { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch AI analytics');
    return res.json();
  },

  async getFinancialHealthAnalytics(): Promise<any> {
    const res = await fetch('/api/admin/financial-health', { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch financial health analytics');
    return res.json();
  },

  async getCategories(): Promise<CategoryMetric[]> {
    const res = await fetch('/api/admin/categories', { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch categories');
    return res.json();
  },

  async createCategory(cat: { name: string; color?: string; icon?: string; status?: string }): Promise<CategoryMetric> {
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(cat),
    });
    if (!res.ok) throw new Error('Failed to create category');
    return res.json();
  },

  async updateCategory(id: string, updates: Partial<CategoryMetric>): Promise<CategoryMetric> {
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: 'PUT',
      headers: getAdminHeaders(),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update category');
    return res.json();
  },

  async getSystemStatus(): Promise<any> {
    const res = await fetch('/api/admin/system', { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch system overview');
    return res.json();
  },

  async getAuditLogs(params?: { query?: string; action?: string; limit?: number; offset?: number }): Promise<{ total: number; logs: AuditLogEntry[] }> {
    const q = new URLSearchParams();
    if (params?.query) q.set('q', params.query);
    if (params?.action) q.set('action', params.action);
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.offset) q.set('offset', String(params.offset));

    const res = await fetch(`/api/admin/audit-logs?${q.toString()}`, { headers: getAdminHeaders() });
    if (!res.ok) throw new Error('Failed to fetch audit logs');
    return res.json();
  },
};
