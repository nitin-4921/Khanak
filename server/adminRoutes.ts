import { Router, Request, Response, NextFunction } from 'express';
import { adminDb, AdminUser } from './adminDb.js';

export const adminRouter = Router();

// Extend Express Request
export interface AdminRequest extends Request {
  adminUser?: AdminUser;
}

// Security Middleware: Strictly enforce role-based authorization for all /api/admin/* routes
export function requireAdminAuth(req: AdminRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const customHeader = req.headers['x-admin-token'] as string | undefined;

  let token = customHeader;
  if (!token && authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  }

  if (!token) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Admin authorization token required. Please sign in via /admin/login.',
    });
    return;
  }

  const admin = adminDb.verifyAdminToken(token);
  if (!admin) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired administrative credentials.',
    });
    return;
  }

  if (admin.role !== 'ADMIN') {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Access denied: Administrator privileges required.',
    });
    return;
  }

  req.adminUser = admin;
  next();
}

// ----------------------------------------------------
// Public Admin Authentication Endpoints
// ----------------------------------------------------

// Admin Login
adminRouter.post('/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const authResult = adminDb.authenticateAdmin(email, password);
    if (!authResult) {
      res.status(401).json({ error: 'Invalid administrative credentials or insufficient privileges' });
      return;
    }

    res.json({
      success: true,
      token: authResult.token,
      admin: {
        id: authResult.admin.id,
        name: authResult.admin.name,
        email: authResult.admin.email,
        role: authResult.admin.role,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal administrative login failure' });
  }
});

// Admin Logout
adminRouter.post('/logout', (req: AdminRequest, res: Response) => {
  const token = req.headers['x-admin-token'] as string || req.headers.authorization?.replace('Bearer ', '');
  if (token) {
    adminDb.revokeAdminToken(token);
  }
  res.json({ success: true, message: 'Admin session terminated' });
});

// ----------------------------------------------------
// Protected Admin API Routes (requireAdminAuth Guard)
// ----------------------------------------------------

adminRouter.use(requireAdminAuth);

// Current Admin Info
adminRouter.get('/me', (req: AdminRequest, res: Response) => {
  res.json({ admin: req.adminUser });
});

// 1. Dashboard Overview
adminRouter.get('/dashboard', (_req: AdminRequest, res: Response) => {
  try {
    const data = adminDb.getDashboardMetrics();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve admin dashboard metrics' });
  }
});

// 2. User Management
adminRouter.get('/users', (req: AdminRequest, res: Response) => {
  try {
    const query = req.query.q as string | undefined;
    const status = req.query.status as string | undefined;
    const sortBy = req.query.sortBy as string | undefined;
    const sortDir = (req.query.sortDir as 'asc' | 'desc') || 'desc';
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;

    const result = adminDb.getUsers({ query, status, sortBy, sortDir, limit, offset });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch platform users' });
  }
});

adminRouter.get('/users/:id', (req: AdminRequest, res: Response) => {
  try {
    const userDetail = adminDb.getUserById(req.params.id);
    if (!userDetail) {
      res.status(404).json({ error: 'Platform user not found' });
      return;
    }
    // Record audit log for accessing user private ledger
    adminDb.recordAuditLog(req.adminUser!.email, 'VIEW_USER_LEDGER', `${userDetail.user.name} (${userDetail.user.id})`, '127.0.0.1');
    res.json(userDetail);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user detail' });
  }
});

adminRouter.put('/users/:id/status', (req: AdminRequest, res: Response) => {
  try {
    const { status } = req.body;
    if (status !== 'active' && status !== 'suspended') {
      res.status(400).json({ error: 'Status must be active or suspended' });
      return;
    }
    const updated = adminDb.updateUserStatus(req.params.id, status, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// 3. Transactions Monitoring
adminRouter.get('/transactions', (req: AdminRequest, res: Response) => {
  try {
    const query = req.query.q as string | undefined;
    const category = req.query.category as string | undefined;
    const status = req.query.status as string | undefined;
    const minAmount = req.query.min ? parseFloat(req.query.min as string) : undefined;
    const maxAmount = req.query.max ? parseFloat(req.query.max as string) : undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 15;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;

    const result = adminDb.getTransactions({ query, category, status, minAmount, maxAmount, limit, offset });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch platform transactions' });
  }
});

adminRouter.put('/transactions/:id/flag', (req: AdminRequest, res: Response) => {
  try {
    const { status } = req.body;
    if (status !== 'completed' && status !== 'flagged') {
      res.status(400).json({ error: 'Status must be completed or flagged' });
      return;
    }
    const updated = adminDb.flagTransaction(req.params.id, status, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update transaction flag status' });
  }
});

// 4. Financial Analytics
adminRouter.get('/analytics/financial', (req: AdminRequest, res: Response) => {
  try {
    const timeframe = (req.query.timeframe as '7d' | '30d' | '3m' | '6m' | '1y') || '30d';
    const analytics = adminDb.getFinancialAnalytics(timeframe);
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate financial analytics' });
  }
});

// 5. Goals Analytics
adminRouter.get('/goals', (_req: AdminRequest, res: Response) => {
  try {
    const goalsData = adminDb.getGoalAnalytics();
    res.json(goalsData);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch goal analytics' });
  }
});

// 6. Rewards Management
adminRouter.get('/rewards', (_req: AdminRequest, res: Response) => {
  try {
    const rewardsData = adminDb.getRewardsData();
    res.json(rewardsData);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch rewards statistics' });
  }
});

adminRouter.post('/rewards', (req: AdminRequest, res: Response) => {
  try {
    const { title, description, points, category, condition, active } = req.body;
    if (!title || !points) {
      res.status(400).json({ error: 'title and points are required' });
      return;
    }
    const created = adminDb.createRewardRule(
      {
        title,
        description: description || '',
        points: Number(points),
        category: category || 'Custom Achievement',
        condition: condition || 'automated_rule',
        active: active !== undefined ? Boolean(active) : true,
      },
      req.adminUser!.email
    );
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create reward rule' });
  }
});

// 7. AI Copilot Analytics
adminRouter.get('/ai/analytics', (_req: AdminRequest, res: Response) => {
  try {
    const aiData = adminDb.getAiAnalytics();
    res.json(aiData);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch AI usage analytics' });
  }
});

// 8. Financial Health Analytics
adminRouter.get('/financial-health', (_req: AdminRequest, res: Response) => {
  try {
    const healthData = adminDb.getFinancialHealthAnalytics();
    res.json(healthData);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch financial health metrics' });
  }
});

// 9. Categories Management
adminRouter.get('/categories', (_req: AdminRequest, res: Response) => {
  try {
    const categories = adminDb.getCategories();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch platform categories' });
  }
});

adminRouter.post('/categories', (req: AdminRequest, res: Response) => {
  try {
    const { name, color, icon, status } = req.body;
    if (!name) {
      res.status(400).json({ error: 'name is required' });
      return;
    }
    const created = adminDb.createCategory(
      {
        name,
        color: color || '#10B981',
        icon: icon || 'Tag',
        status: status || 'active',
      },
      req.adminUser!.email
    );
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create category' });
  }
});

adminRouter.put('/categories/:id', (req: AdminRequest, res: Response) => {
  try {
    const updated = adminDb.updateCategory(req.params.id, req.body, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// 10. System Overview
adminRouter.get('/system', (_req: AdminRequest, res: Response) => {
  try {
    const sys = adminDb.getSystemStatus();
    res.json(sys);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch system overview' });
  }
});

// 11. Audit Logs
adminRouter.get('/audit-logs', (req: AdminRequest, res: Response) => {
  try {
    const query = req.query.q as string | undefined;
    const action = req.query.action as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;

    const result = adminDb.getAuditLogs({ query, action, limit, offset });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});
