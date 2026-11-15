export type TabType =
  | 'overview'
  | 'transactions'
  | 'budgets'
  | 'goals'
  | 'wishlist'
  | 'copilot'
  | 'health'
  | 'forecast'
  | 'rewards'
  | 'simulator'
  | 'settings'
  // backwards-compatible aliases
  | 'wishlist-simulator'
  | 'milestones';

export type CurrencyType = 'USD' | 'INR' | 'EUR';

export interface BudgetCategory {
  id: string;
  name: string;
  spent: number;
  limit: number;
  percentage: number;
  color: string;
  icon: string;
}

export interface WishlistItem {
  id: string;
  title: string;
  price: number;
  isAffordable: boolean;
  image?: string;
  category?: string;
}

export interface Transaction {
  id: string;
  merchant: string;
  category: string;
  method: string;
  amount: number; // positive = income, negative = expense
  date: string;
  time?: string;
  icon: string;
  colorClass?: string;
  referenceNumber?: string;
  balance?: number;
  type?: 'income' | 'expense' | 'transfer';
  importSource?: 'manual' | 'csv' | 'pdf' | 'demo';
  importBatchId?: string;
  rawDescription?: string;
  isDuplicate?: boolean;
  fingerprint?: string;
  userId?: string;
}

export interface ExtractedTransaction {
  id: string;
  date: string;
  rawDate?: string;
  description: string;
  merchant: string;
  amount: number;
  type: 'income' | 'expense' | 'transfer';
  category: string;
  referenceNumber?: string;
  balance?: number;
  selected: boolean;
  isValid: boolean;
  validationError?: string;
  isDuplicate?: boolean;
  fingerprint?: string;
  originalRow?: Record<string, any>;
}

export interface ImportSummary {
  batchId: string;
  fileName: string;
  fileType: 'csv' | 'pdf';
  totalDetected: number;
  totalSelected: number;
  importedCount: number;
  skippedCount: number;
  duplicateCount: number;
  needsCorrectionCount: number;
  timestamp: string;
}

export interface Goal {
  id: string;
  title: string;
  category: string;
  currentAmount: number;
  targetAmount: number;
  currency: 'USD' | 'INR';
  targetDate: string;
  monthlyAllocation: string;
  percentage: number;
  isOnTrack: boolean;
  type?: 'anchor' | 'standard';
  icon: string;
}

export interface SimulateTarget {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount?: number;
  remainingAmount?: number;
  category?: string;
  targetDate?: string;
  monthlyAllocation?: string;
  frequency?: string;
  sourceType: 'goal' | 'wishlist';
  icon?: string;
  image?: string;
}

export interface CopilotMessage {
  id: string;
  sender: 'user' | 'copilot';
  timestamp: string;
  content: string;
  isVerified?: boolean;
  bulletPoints?: {
    icon: string;
    iconColor: string;
    title: string;
    description: string;
  }[];
  actionProposal?: {
    title: string;
    subtitle: string;
    primaryAction: string;
    secondaryAction: string;
  };
}

export interface MilestoneItem {
  id: string;
  number: string;
  status: 'cleared' | 'active' | 'locked';
  date?: string;
  title: string;
  description: string;
  principal?: string;
  badge?: string;
  activeSprint?: {
    sprintName: string;
    timeRemaining: string;
    dayProgress: string;
    progressPercentage: number;
    rewardText: string;
  };
}

export interface PartnerReward {
  id: string;
  title: string;
  subtitle: string;
  pointsCost: number;
  icon: string;
  redeemed?: boolean;
}

export const STANDARD_CATEGORIES = [
  'Food & Dining',
  'Groceries',
  'Transportation',
  'Shopping',
  'Education',
  'Entertainment',
  'Healthcare',
  'Bills & Utilities',
  'Rent & Housing',
  'Travel',
  'Salary',
  'Freelance Income',
  'Investments',
  'Transfers',
  'Other',
  'Uncategorized',
] as const;

