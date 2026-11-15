import { Transaction, Goal, MilestoneItem, PartnerReward, BudgetCategory, WishlistItem } from '../types';
import { NEUTRAL_AVATAR } from '../utils/avatar';

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-swiggy',
    merchant: 'Swiggy',
    category: 'Food',
    method: 'UPI',
    amount: -450,
    date: 'Today',
    time: '2:15 PM',
    icon: 'restaurant',
    colorClass: 'text-amber-500 bg-amber-50',
  },
  {
    id: 'tx-amazon',
    merchant: 'Amazon',
    category: 'Shopping',
    method: 'Card',
    amount: -2000,
    date: 'Yesterday',
    icon: 'shopping_bag',
    colorClass: 'text-slate-800 bg-slate-100',
  },
  {
    id: 'tx-salary',
    merchant: 'Salary',
    category: 'Income',
    method: 'Direct Deposit',
    amount: 30000,
    date: '1 Jun 2025',
    icon: 'payments',
    colorClass: 'text-emerald-600 bg-emerald-50',
  },
  {
    id: 'tx-netflix',
    merchant: 'Netflix',
    category: 'Entertainment',
    method: 'Auto-Debit',
    amount: -649,
    date: '31 May 2025',
    icon: 'movie',
    colorClass: 'text-red-600 bg-red-50',
  },
  {
    id: 'tx-uber',
    merchant: 'Uber',
    category: 'Travel',
    method: 'UPI',
    amount: -500,
    date: '30 May 2025',
    icon: 'directions_car',
    colorClass: 'text-slate-900 bg-slate-100',
  },
  {
    id: 'tx-figma',
    merchant: 'Figma Pro',
    category: 'Bills & Utilities',
    method: 'Card',
    amount: -1250,
    date: '28 May 2025',
    icon: 'palette',
    colorClass: 'text-blue-600 bg-blue-50',
  },
  {
    id: 'tx-grocery',
    merchant: 'Blinkit',
    category: 'Food',
    method: 'UPI',
    amount: -820,
    date: '26 May 2025',
    icon: 'local_mall',
    colorClass: 'text-emerald-600 bg-emerald-50',
  },
];

export const INITIAL_BUDGETS: BudgetCategory[] = [
  {
    id: 'b-food',
    name: 'Food',
    spent: 3500,
    limit: 5000,
    percentage: 70,
    color: '#10B981', // green
    icon: 'restaurant',
  },
  {
    id: 'b-shopping',
    name: 'Shopping',
    spent: 2800,
    limit: 3000,
    percentage: 93,
    color: '#EF4444', // red (near limit)
    icon: 'shopping_bag',
  },
  {
    id: 'b-travel',
    name: 'Travel',
    spent: 1200,
    limit: 2000,
    percentage: 60,
    color: '#3B82F6', // blue
    icon: 'directions_car',
  },
  {
    id: 'b-entertainment',
    name: 'Entertainment',
    spent: 900,
    limit: 1500,
    percentage: 60,
    color: '#8B5CF6', // purple
    icon: 'sports_esports',
  },
  {
    id: 'b-others',
    name: 'Others',
    spent: 2050,
    limit: 3000,
    percentage: 68,
    color: '#64748B', // gray
    icon: 'more_horiz',
  },
];

export const SPENDING_ANALYTICS_DATA = [
  { category: 'Food', percentage: 26, amount: 4797, color: '#10B981' },
  { category: 'Shopping', percentage: 20, amount: 3690, color: '#EF4444' },
  { category: 'Travel', percentage: 14, amount: 2583, color: '#3B82F6' },
  { category: 'Entertainment', percentage: 10, amount: 1845, color: '#A855F7' },
  { category: 'Bills & Utilities', percentage: 18, amount: 3321, color: '#F97316' },
  { category: 'Others', percentage: 12, amount: 2214, color: '#94A3B8' },
];

export const INITIAL_GOALS: Goal[] = [
  {
    id: 'goal-macbook',
    title: 'MacBook Pro',
    category: 'Tech Gear',
    currentAmount: 84000,
    targetAmount: 120000,
    currency: 'INR',
    targetDate: '10 months left',
    monthlyAllocation: '₹12,000/mo',
    percentage: 70,
    isOnTrack: true,
    icon: 'laptop_mac',
  },
  {
    id: 'goal-goa',
    title: 'Goa Trip',
    category: 'Vacation',
    currentAmount: 25000,
    targetAmount: 50000,
    currency: 'INR',
    targetDate: '6 months left',
    monthlyAllocation: '₹4,166/mo',
    percentage: 50,
    isOnTrack: true,
    icon: 'flight',
  },
  {
    id: 'goal-iphone',
    title: 'iPhone 16',
    category: 'Tech Gear',
    currentAmount: 23000,
    targetAmount: 70000,
    currency: 'INR',
    targetDate: '12 months left',
    monthlyAllocation: '₹3,916/mo',
    percentage: 33,
    isOnTrack: true,
    icon: 'smartphone',
  },
];

export const INITIAL_WISHLIST: WishlistItem[] = [
  {
    id: 'w-iphone-16-pro',
    title: 'iPhone 16 Pro',
    price: 70000,
    isAffordable: false,
    category: 'Electronics',
  },
  {
    id: 'w-airpods-pro',
    title: 'AirPods Pro',
    price: 20000,
    isAffordable: true,
    category: 'Audio',
  },
  {
    id: 'w-backpack',
    title: 'Travel Backpack',
    price: 8000,
    isAffordable: true,
    category: 'Travel',
  },
];

export const INITIAL_REWARDS: {
  id: string;
  title: string;
  description: string;
  points: number;
  icon: string;
  badgeColor: string;
}[] = [
  {
    id: 'r-budget-master',
    title: 'Budget Master',
    description: 'Stayed within your Food budget for 3 months!',
    points: 100,
    icon: 'star',
    badgeColor: 'bg-amber-100 text-amber-600',
  },
  {
    id: 'r-savings-streak',
    title: 'Savings Streak',
    description: 'Saved for 5 consecutive months',
    points: 150,
    icon: 'local_fire_department',
    badgeColor: 'bg-orange-100 text-orange-600',
  },
  {
    id: 'r-goal-hunter',
    title: 'Goal Hunter',
    description: 'Reached 50% of your Goa Trip goal',
    points: 100,
    icon: 'adjust',
    badgeColor: 'bg-rose-100 text-rose-600',
  },
];

export const HEALTH_METRICS = [
  { label: 'Savings Ratio', score: 85 },
  { label: 'Budget Adherence', score: 82 },
  { label: 'Emergency Fund', score: 75 },
  { label: 'Goal Progress', score: 88 },
  { label: 'Expense Stability', score: 80 },
  { label: 'Debt Ratio', score: 90 },
  { label: 'Investment Readiness', score: 70 },
];

export const AI_PRESET_ANSWERS: Record<string, { answer: string; details: string }> = {
  'How much did I spend on food?': {
    answer: 'You have spent ₹3,500 on Food this month (70% of your ₹5,000 budget).',
    details: 'You still have ₹1,500 remaining for the rest of June. Last week your top food expenditure was ₹450 at Swiggy.',
  },
  'Can I afford a ₹70,000 phone?': {
    answer: 'Not right now without disrupting your emergency runway or MacBook goal.',
    details: 'Your liquid savings are ₹11,550/mo. Purchasing outright would consume 6.1 months of savings. Recommended: Sinking fund of ₹5,833/mo over 12 months.',
  },
  'Why did my expenses increase?': {
    answer: 'Expenses rose by +5.2% mainly due to Shopping (₹2,800/₹3,000 envelope utilized).',
    details: 'Amazon orders contributed ₹2,000 to this spike. Your food and travel envelopes remain within safe thresholds.',
  },
  'When will I reach my MacBook goal?': {
    answer: 'You are on track to complete your MacBook Pro goal by August 2025!',
    details: 'Current accumulation is ₹84,000 / ₹1,20,000 (70%). At ₹12,000/month, you will finish in approximately 3 more months.',
  },
};

export const INITIAL_MILESTONES: MilestoneItem[] = [
  {
    id: 'ms-1',
    number: '01',
    status: 'cleared',
    date: 'Sep 12, 2024',
    title: 'Emergency Base Established',
    description: 'Locked 3 months of mandatory runway into high-yield liquid funds.',
    principal: '₹75,000',
    badge: 'Milestone 01 • Cleared',
  },
  {
    id: 'ms-2',
    number: '02',
    status: 'cleared',
    date: 'Oct 01, 2024',
    title: 'Zero-Overspend Discipline Run',
    description: 'Completed 60 consecutive days within defined envelope budgets.',
    principal: '100% Adherence',
    badge: 'Milestone 02 • Cleared',
  },
  {
    id: 'ms-3',
    number: '03',
    status: 'active',
    title: '7-Day Zero Impulse Sprint',
    description: 'Keep variable discretionary purchases strictly under daily allocated cap.',
    badge: 'Active Sprint 03',
    activeSprint: {
      sprintName: 'Discretionary Dining Chill',
      timeRemaining: '4 Days Left',
      dayProgress: 'Day 3 of 7',
      progressPercentage: 42,
      rewardText: '+250 Health XP on completion',
    },
  },
];

export const INITIAL_PARTNER_REWARDS: PartnerReward[] = [
  {
    id: 'reward-apple',
    title: 'Apple Music',
    subtitle: '3 Months Free Individual',
    pointsCost: 500,
    icon: 'music_note',
  },
  {
    id: 'reward-subko',
    title: 'Subko Coffee Roasters',
    subtitle: '20% Off Artisanal Brews',
    pointsCost: 350,
    icon: 'local_cafe',
  },
  {
    id: 'reward-cult',
    title: 'Cult.fit Pass',
    subtitle: '1 Month All-Access Center',
    pointsCost: 600,
    icon: 'fitness_center',
  },
];

export const BRAND_ASSETS = {
  logo: 'https://lh3.googleusercontent.com/aida/AEtjO1UdTeIpTJ3500ER80LDibEhfSZ1xFbZ47t9ngoWhQUGKHifaxQmDpPpc9QsDqmSSejC13F-L5Zr0UYjKqzZQlklTLrckmTkdbto4y67w4qtpK6NQkRR3tc0Ih-qIqIv52OOab4Qtj3TeBF7o0flcb4awyAvSbu0PLAn5sumk9QbEx0WeyOINkYnqAHhw5aXJuXEDl6tjO-rjXLezoLSKiejUw81q-MLwSV47gZqfvNufZ-HwBhhN0haaXY',
  avatar: NEUTRAL_AVATAR,
  macbook: 'https://lh3.googleusercontent.com/aida-public/AB6AXuARbAseVTcotRQz7KEWmJbMM26XXUR-xev5Rpqv3ZU9G8to_BF71S-5jXZuwcPAvoKtRrLXrfIltNV3V0dJl32zjsfM72lRQhXJIBaROeJ0rhlpjFHAdA02NceYIk6TU3pkrw9-SCZ3MQA89uKKf5GD7V54lVQAE9JTS7OPRCgmkk_Qpg9oXPfaNa1XCjXKcNn7MgQAl0hYawspR11GpiVGZPwpYTTedVpl_8gBzibHBOg7M0Wmti2t',
  iphone: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?q=80&w=600&auto=format&fit=crop',
  airpods: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?q=80&w=600&auto=format&fit=crop',
  backpack: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=600&auto=format&fit=crop',
};
