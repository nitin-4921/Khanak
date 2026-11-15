import { Router, Request, Response } from 'express';
import multer from 'multer';
import { getUserDb } from './db.js';
import { askKhanakAI } from './gemini.js';
import {
  processCSVData,
  processPDFData,
  NormalizedImportTransaction,
  STANDARD_CATEGORIES,
} from './statementParser.js';

export const apiRouter = Router();

// Configure Multer for secure, in-memory file handling (10MB max, safe temporary buffer)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB maximum file size
  },
  fileFilter: (_req, file, cb) => {
    const ext = (file.originalname.split('.').pop() || '').toLowerCase();
    const allowedMime = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/csv',
      'text/plain',
      'application/pdf',
      'application/x-pdf',
      'application/octet-stream',
      'text/comma-separated-values',
      'text/x-csv',
      'application/x-csv',
    ];
    if (ext === 'csv' || ext === 'pdf' || allowedMime.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file format (.${ext || 'unknown'}). Please upload a .csv or .pdf file.`));
    }
  },
});

function getDbFromReq(req: Request) {
  const userId =
    (req.headers['x-user-id'] as string) ||
    req.headers.authorization?.replace('Bearer ', '') ||
    'default';
  const userName = (req.headers['x-user-name'] as string) || undefined;
  return getUserDb(userId, userName);
}

// Health check
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Categories list
apiRouter.get('/categories', (_req: Request, res: Response) => {
  res.json({ categories: STANDARD_CATEGORIES });
});

// Overview
apiRouter.get('/overview', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const overview = userDb.getOverview();
    const recentTransactions = userDb.getTransactions({ limit: 4 });
    const budgets = userDb.getBudgets();
    const goals = userDb.getGoals();
    const wishlist = userDb.getWishlist();

    res.json({
      ...overview,
      recentTransactions,
      budgets,
      goals,
      wishlist,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch overview data' });
  }
});

// Transactions Listing
apiRouter.get('/transactions', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const category = req.query.category as string | undefined;
    const query = req.query.q as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : undefined;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : undefined;

    const list = userDb.getTransactions({ category, query, limit, offset });
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// Single Transaction Creation (Manual)
apiRouter.post('/transactions', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { merchant, category, amount, method, date, time, icon, colorClass, referenceNumber, type } = req.body;
    const numAmount = parseFloat(amount);
    if (!merchant || amount === undefined || !category || isNaN(numAmount)) {
      res.status(400).json({ error: 'merchant, valid numeric amount, and category are required' });
      return;
    }

    const created = userDb.addTransaction({
      merchant,
      category,
      amount: numAmount,
      method: method || 'Manual Entry',
      date: date || new Date().toISOString().split('T')[0],
      time,
      icon,
      colorClass,
      referenceNumber,
      type,
      importSource: 'manual',
    });

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

// Update Transaction
apiRouter.patch('/transactions/:id', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { id } = req.params;
    const updated = userDb.updateTransaction(id, req.body);
    if (!updated) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

// Delete Transaction
apiRouter.delete('/transactions/:id', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { id } = req.params;
    const success = userDb.deleteTransaction(id);
    if (!success) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }
    res.json({ success: true, message: 'Transaction deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

// ==========================================
// CSV & PDF Transaction Import Pipeline
// ==========================================

// 1. Upload & Parse Statement (CSV or PDF)
apiRouter.post(
  '/transactions/import/parse',
  (req: Request, res: Response, next) => {
    // If request is application/json with csvContent, skip multer
    if (req.is('application/json')) {
      return next();
    }
    upload.single('file')(req, res, (err: any) => {
      if (err) {
        console.error('Multer file upload error:', err);
        return res.status(400).json({
          error: err.message || 'File upload failed. Please ensure the file is under 10MB.',
        });
      }
      next();
    });
  },
  async (req: Request, res: Response) => {
    try {
      const userDb = getDbFromReq(req);
      const existingFingerprints = userDb.getExistingFingerprints();

      let fileBuffer: Buffer | null = req.file ? req.file.buffer : null;
      let filename = req.file ? req.file.originalname.toLowerCase() : (req.body.fileName || 'statement.csv').toLowerCase();
      let fileSize = req.file ? req.file.size : 0;

      // Handle JSON payload with csvContent fallback
      if (!fileBuffer && req.body && req.body.csvContent) {
        fileBuffer = Buffer.from(req.body.csvContent, 'utf-8');
        fileSize = fileBuffer.length;
      }

      if (!fileBuffer) {
        res.status(400).json({ error: 'No file uploaded. Please upload a .csv or .pdf bank statement.' });
        return;
      }

      const isPDF = filename.endsWith('.pdf') || (req.file && req.file.mimetype.includes('pdf'));
      const isCSV = filename.endsWith('.csv') || (req.file && (req.file.mimetype.includes('csv') || req.file.mimetype.includes('excel'))) || Boolean(req.body?.csvContent);

      // Optional user-specified custom column mapping
      let customMapping: Record<string, string> | undefined;
      if (req.body.columnMapping) {
        try {
          customMapping = typeof req.body.columnMapping === 'string'
            ? JSON.parse(req.body.columnMapping)
            : req.body.columnMapping;
        } catch {
          // ignore
        }
      }

      if (isPDF) {
        const result = await processPDFData(fileBuffer, userDb.userId, existingFingerprints);
        res.json({
          success: true,
          fileName: req.file ? req.file.originalname : 'statement.pdf',
          fileType: 'pdf',
          fileSizeBytes: fileSize,
          result,
        });
        return;
      }

      if (isCSV || !isPDF) {
        const csvString = fileBuffer.toString('utf-8');
        const result = processCSVData(csvString, userDb.userId, customMapping, existingFingerprints);
        res.json({
          success: true,
          fileName: req.file ? req.file.originalname : (req.body.fileName || 'statement.csv'),
          fileType: 'csv',
          fileSizeBytes: fileSize,
          rawCsvPreview: csvString.slice(0, 5000),
          result,
        });
        return;
      }

      res.status(400).json({ error: 'Unsupported file format. Please upload .csv or .pdf.' });
    } catch (error: any) {
      console.error('Import parse error:', error);
      res.status(500).json({ error: error.message || 'Failed to process statement file' });
    }
  }
);

// 2. Re-parse CSV with User-Specified Column Mapping
apiRouter.post('/transactions/import/remap-csv', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { csvContent, columnMapping } = req.body;
    if (!csvContent || typeof csvContent !== 'string') {
      res.status(400).json({ error: 'csvContent is required' });
      return;
    }

    const existingFingerprints = userDb.getExistingFingerprints();
    const result = processCSVData(csvContent, userDb.userId, columnMapping, existingFingerprints);

    res.json({
      success: true,
      result,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to remap CSV' });
  }
});

// 3. Confirm and Save Selected Transactions to Authenticated User Ledger
apiRouter.post('/transactions/import/confirm', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const {
      transactions,
      fileName,
      fileType,
      totalDetected,
      totalSelected,
      duplicateCount,
      needsCorrectionCount,
    } = req.body;

    if (!Array.isArray(transactions) || transactions.length === 0) {
      res.status(400).json({ error: 'No transactions selected for import' });
      return;
    }

    // Validate and sanitize each transaction to ensure clean database insertion
    const validItems: any[] = [];
    transactions.forEach((tx: NormalizedImportTransaction) => {
      if (tx.selected && tx.isValid) {
        validItems.push({
          merchant: tx.merchant || 'Merchant',
          category: tx.category || 'Other',
          amount: Number(tx.amount),
          method: tx.type === 'income' ? 'Direct Deposit / Credit' : 'Bank Statement Import',
          date: tx.date || new Date().toISOString().split('T')[0],
          icon: tx.amount > 0 ? 'wallet' : 'receipt',
          colorClass: tx.amount > 0 ? 'text-emerald-500' : 'text-slate-800',
          referenceNumber: tx.referenceNumber,
          balance: tx.balance,
          type: tx.type || (tx.amount > 0 ? 'income' : 'expense'),
          importSource: fileType || 'csv',
          rawDescription: tx.description,
          fingerprint: tx.fingerprint,
        });
      }
    });

    if (validItems.length === 0) {
      res.status(400).json({ error: 'None of the provided transactions were marked as valid and selected' });
      return;
    }

    const { summary, imported } = userDb.batchImportTransactions(validItems, {
      fileName: fileName || 'statement',
      fileType: fileType || 'csv',
      totalDetected: totalDetected || transactions.length,
      totalSelected: totalSelected || validItems.length,
      importedCount: validItems.length,
      skippedCount: Math.max(0, (totalSelected || validItems.length) - validItems.length),
      duplicateCount: duplicateCount || 0,
      needsCorrectionCount: needsCorrectionCount || 0,
    });

    res.status(201).json({
      success: true,
      summary,
      importedCount: imported.length,
      overview: userDb.getOverview(),
    });
  } catch (error: any) {
    console.error('Import confirm error:', error);
    res.status(500).json({ error: error.message || 'Failed to save imported transactions' });
  }
});

// 4. View Import Batches History
apiRouter.get('/transactions/import/batches', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    res.json(userDb.getImportBatches());
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch import batches' });
  }
});

// 5. Seed Demo Fixtures (Explicit Action for Sandbox / Testing)
apiRouter.post('/transactions/seed-demo', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    userDb.seedDemoData();
    res.json({
      success: true,
      message: 'Demo fixtures loaded into sandbox',
      overview: userDb.getOverview(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to seed demo data' });
  }
});

// 6. Reset / Clear User Ledger
apiRouter.post('/transactions/clear', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    userDb.clearAllData();
    res.json({
      success: true,
      message: 'Financial profile cleared',
      overview: userDb.getOverview(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear data' });
  }
});

// Budgets
apiRouter.get('/budgets', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const list = userDb.getBudgets();
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch budgets' });
  }
});

apiRouter.put('/budgets/:id', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { id } = req.params;
    const { limit } = req.body;
    const numLimit = Number(limit);
    if (limit === undefined || limit === null || isNaN(numLimit) || numLimit < 0) {
      res.status(400).json({ error: 'valid non-negative limit is required' });
      return;
    }

    const updated = userDb.updateBudgetLimit(id, numLimit);
    if (!updated) {
      res.status(404).json({ error: 'Budget not found' });
      return;
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update budget' });
  }
});

// Goals
apiRouter.get('/goals', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const list = userDb.getGoals();
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch goals' });
  }
});

apiRouter.post('/goals', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { title, targetAmount, category, targetDate, monthlyAllocation, currency, icon } = req.body;
    const numTarget = Number(targetAmount);
    if (!title || targetAmount === undefined || isNaN(numTarget) || numTarget <= 0) {
      res.status(400).json({ error: 'title and valid positive targetAmount are required' });
      return;
    }

    const newGoal = userDb.addGoal({
      title,
      targetAmount: numTarget,
      category: category || 'Personal',
      targetDate,
      monthlyAllocation,
      currency: currency || 'INR',
      icon: icon || 'target',
    });

    res.status(201).json(newGoal);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create goal' });
  }
});

apiRouter.put('/goals/:id/deposit', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { id } = req.params;
    const { amount } = req.body;
    const numAmount = Number(amount);
    if (amount === undefined || amount === null || isNaN(numAmount) || numAmount <= 0) {
      res.status(400).json({ error: 'valid positive deposit amount is required' });
      return;
    }

    const updated = userDb.depositToGoal(id, numAmount);
    if (!updated) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to deposit to goal' });
  }
});

// Wishlist
apiRouter.get('/wishlist', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const list = userDb.getWishlist();
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch wishlist' });
  }
});

apiRouter.post('/wishlist', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { title, price, category } = req.body;
    const numPrice = Number(price);
    if (!title || price === undefined || isNaN(numPrice) || numPrice < 0) {
      res.status(400).json({ error: 'title and valid non-negative price are required' });
      return;
    }

    const newItem = userDb.addWishlistItem({
      title,
      price: numPrice,
      category,
    });
    res.status(201).json(newItem);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create wishlist item' });
  }
});

// Solvency Simulator
apiRouter.post('/simulate', (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { itemName, price, monthsDelay } = req.body;
    const numPrice = Number(price);
    if (!itemName || price === undefined || isNaN(numPrice) || numPrice < 0) {
      res.status(400).json({ error: 'itemName and valid non-negative price are required' });
      return;
    }

    const result = userDb.simulatePurchase(itemName, numPrice, Number(monthsDelay) || 0);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Simulation failed' });
  }
});

// Gemini AI Copilot Q&A
apiRouter.post('/ai/ask', async (req: Request, res: Response) => {
  try {
    const userDb = getDbFromReq(req);
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'prompt is required' });
      return;
    }

    const answer = await askKhanakAI(prompt, userDb);
    res.json({ answer });
  } catch (error) {
    res.status(500).json({ error: 'Failed to process AI request' });
  }
});
