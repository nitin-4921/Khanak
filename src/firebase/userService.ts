import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { db, auth } from './config';
import { Transaction, Goal, BudgetCategory, WishlistItem } from '../types';

export interface UserProfileData {
  userId: string;
  name: string;
  email: string;
  photoURL?: string;
  gender?: 'male' | 'female' | 'other' | 'unspecified';
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlySavings: number;
  streakDays: number;
  points: number;
  currency: string;
  role?: 'USER' | 'ADMIN';
  createdAt: string;
}

const isCloudAuthed = (userId: string) => {
  return auth.currentUser && auth.currentUser.uid === userId;
};

// Initialize new user with a clean, empty financial profile (zero dummy data)
export async function initializeUserIfNew(
  userId: string,
  name: string,
  email: string,
  photoURL?: string
): Promise<UserProfileData> {
  if (isCloudAuthed(userId)) {
    const userRef = doc(db, 'users', userId);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const existingData = snap.data() as UserProfileData;
        const updates: Partial<UserProfileData> = {};
        if (name && (!existingData.name || existingData.name === 'User' || existingData.name === 'Dhriti')) {
          updates.name = name;
          existingData.name = name;
        }
        if (photoURL && (!existingData.photoURL || existingData.photoURL.includes('photo-1534528741775-53994a69daeb'))) {
          updates.photoURL = photoURL;
          existingData.photoURL = photoURL;
        }
        if (Object.keys(updates).length > 0) {
          await updateDoc(userRef, updates);
        }
        return existingData;
      }

      // Authentic zero-state initial profile in Firestore
      const initialProfile: UserProfileData = {
        userId,
        name: name || 'User',
        email: email || '',
        photoURL: photoURL || '',
        gender: 'unspecified',
        totalBalance: 0,
        monthlyIncome: 0,
        monthlyExpenses: 0,
        monthlySavings: 0,
        streakDays: 0,
        points: 0,
        currency: 'INR',
        createdAt: new Date().toISOString(),
      };

      await setDoc(userRef, initialProfile);
      return initialProfile;
    } catch (error) {
      console.warn('Firestore cloud initialization note (falling back to local store):', error);
    }
  }

  // Local persistent ledger for standalone Email / Guest accounts
  const localKey = 'khanak_profile_' + userId;
  const saved = localStorage.getItem(localKey);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (name && (!parsed.name || parsed.name === 'User')) {
        parsed.name = name;
        localStorage.setItem(localKey, JSON.stringify(parsed));
      }
      return parsed;
    } catch {
      // ignore
    }
  }

  // Zero-state profile for real user
  const localProfile: UserProfileData = {
    userId,
    name: name || 'User',
    email: email || '',
    photoURL: photoURL || '',
    gender: 'unspecified',
    totalBalance: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    monthlySavings: 0,
    streakDays: 0,
    points: 0,
    currency: 'INR',
    createdAt: new Date().toISOString(),
  };

  localStorage.setItem(localKey, JSON.stringify(localProfile));

  // Initialize empty arrays if not present
  if (!localStorage.getItem('khanak_txs_' + userId)) {
    localStorage.setItem('khanak_txs_' + userId, JSON.stringify([]));
  }
  if (!localStorage.getItem('khanak_budgets_' + userId)) {
    localStorage.setItem('khanak_budgets_' + userId, JSON.stringify([]));
  }
  if (!localStorage.getItem('khanak_goals_' + userId)) {
    localStorage.setItem('khanak_goals_' + userId, JSON.stringify([]));
  }
  if (!localStorage.getItem('khanak_wishlist_' + userId)) {
    localStorage.setItem('khanak_wishlist_' + userId, JSON.stringify([]));
  }

  return localProfile;
}

// Subscriptions
export function subscribeUserProfile(
  userId: string,
  callback: (profile: UserProfileData) => void
) {
  if (isCloudAuthed(userId)) {
    const userRef = doc(db, 'users', userId);
    return onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          callback(snap.data() as UserProfileData);
        }
      },
      (error) => {
        console.warn('User profile cloud sync note:', error);
      }
    );
  }

  const localKey = 'khanak_profile_' + userId;
  const saved = localStorage.getItem(localKey);
  if (saved) {
    try {
      callback(JSON.parse(saved));
    } catch {
      // ignore
    }
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === localKey && e.newValue) {
      try {
        callback(JSON.parse(e.newValue));
      } catch {
        // ignore
      }
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}

export function subscribeUserTransactions(
  userId: string,
  callback: (transactions: Transaction[]) => void
) {
  if (isCloudAuthed(userId)) {
    const colRef = collection(db, 'users', userId, 'transactions');
    return onSnapshot(
      colRef,
      (snap) => {
        const list: Transaction[] = [];
        snap.forEach((d) => list.push(d.data() as Transaction));
        callback(list);
      },
      (error) => {
        console.warn('Transactions cloud sync note:', error);
      }
    );
  }

  const localKey = 'khanak_txs_' + userId;
  const saved = localStorage.getItem(localKey);
  if (saved) {
    try {
      callback(JSON.parse(saved));
    } catch {
      callback([]);
    }
  } else {
    callback([]);
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === localKey && e.newValue) {
      try {
        callback(JSON.parse(e.newValue));
      } catch {
        // ignore
      }
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}

export function subscribeUserBudgets(
  userId: string,
  callback: (budgets: BudgetCategory[]) => void
) {
  if (isCloudAuthed(userId)) {
    const colRef = collection(db, 'users', userId, 'budgets');
    return onSnapshot(
      colRef,
      (snap) => {
        const list: BudgetCategory[] = [];
        snap.forEach((d) => list.push(d.data() as BudgetCategory));
        callback(list);
      },
      (error) => {
        console.warn('Budgets cloud sync note:', error);
      }
    );
  }

  const localKey = 'khanak_budgets_' + userId;
  const saved = localStorage.getItem(localKey);
  if (saved) {
    try {
      callback(JSON.parse(saved));
    } catch {
      callback([]);
    }
  } else {
    callback([]);
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === localKey && e.newValue) {
      try {
        callback(JSON.parse(e.newValue));
      } catch {
        // ignore
      }
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}

export function subscribeUserGoals(
  userId: string,
  callback: (goals: Goal[]) => void
) {
  if (isCloudAuthed(userId)) {
    const colRef = collection(db, 'users', userId, 'goals');
    return onSnapshot(
      colRef,
      (snap) => {
        const list: Goal[] = [];
        snap.forEach((d) => list.push(d.data() as Goal));
        callback(list);
      },
      (error) => {
        console.warn('Goals cloud sync note:', error);
      }
    );
  }

  const localKey = 'khanak_goals_' + userId;
  const saved = localStorage.getItem(localKey);
  if (saved) {
    try {
      callback(JSON.parse(saved));
    } catch {
      callback([]);
    }
  } else {
    callback([]);
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === localKey && e.newValue) {
      try {
        callback(JSON.parse(e.newValue));
      } catch {
        // ignore
      }
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}

export function subscribeUserWishlist(
  userId: string,
  callback: (wishlist: WishlistItem[]) => void
) {
  if (isCloudAuthed(userId)) {
    const colRef = collection(db, 'users', userId, 'wishlist');
    return onSnapshot(
      colRef,
      (snap) => {
        const list: WishlistItem[] = [];
        snap.forEach((d) => list.push(d.data() as WishlistItem));
        callback(list);
      },
      (error) => {
        console.warn('Wishlist cloud sync note:', error);
      }
    );
  }

  const localKey = 'khanak_wishlist_' + userId;
  const saved = localStorage.getItem(localKey);
  if (saved) {
    try {
      callback(JSON.parse(saved));
    } catch {
      callback([]);
    }
  } else {
    callback([]);
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === localKey && e.newValue) {
      try {
        callback(JSON.parse(e.newValue));
      } catch {
        // ignore
      }
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}

// Recalculate and update user totals based on current transaction ledger
export function recalculateTotals(transactions: Transaction[]) {
  const incomeTxs = transactions.filter(t => t.amount > 0 && t.type !== 'transfer');
  const expenseTxs = transactions.filter(t => t.amount < 0 && t.type !== 'transfer');

  const monthlyIncome = incomeTxs.reduce((sum, t) => sum + t.amount, 0);
  const monthlyExpenses = expenseTxs.reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const monthlySavings = Math.max(0, monthlyIncome - monthlyExpenses);
  const totalBalance = transactions.reduce((sum, t) => sum + t.amount, 0);

  return {
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    monthlySavings,
    streakDays: Math.min(transactions.length, 7),
    points: Math.min(1000, transactions.length * 25),
  };
}

// Mutations
export async function addTransactionToFirestore(userId: string, tx: Transaction) {
  if (isCloudAuthed(userId)) {
    try {
      const txRef = doc(db, 'users', userId, 'transactions', tx.id);
      await setDoc(txRef, { ...tx, userId });

      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const curr = userSnap.data() as UserProfileData;
        const newBal = (curr.totalBalance || 0) + tx.amount;
        const newExpenses = (tx.amount < 0 && tx.type !== 'transfer')
          ? (curr.monthlyExpenses || 0) + Math.abs(tx.amount)
          : curr.monthlyExpenses;
        const newIncome = (tx.amount > 0 && tx.type !== 'transfer')
          ? (curr.monthlyIncome || 0) + tx.amount
          : curr.monthlyIncome;

        await updateDoc(userRef, {
          totalBalance: newBal,
          monthlyExpenses: newExpenses,
          monthlyIncome: newIncome,
          monthlySavings: Math.max(0, newIncome - newExpenses),
          streakDays: Math.max(1, (curr.streakDays || 0) + 1),
          points: (curr.points || 0) + 25,
        });
      }
      return;
    } catch (error) {
      console.warn('Cloud transaction write note (saving locally):', error);
    }
  }

  // Local storage save
  const localKey = 'khanak_txs_' + userId;
  const existing = localStorage.getItem(localKey);
  let list: Transaction[] = [];
  if (existing) {
    try {
      list = JSON.parse(existing);
    } catch {
      list = [];
    }
  }
  list = [tx, ...list.filter((t) => t.id !== tx.id)];
  localStorage.setItem(localKey, JSON.stringify(list));

  // Update local profile balance
  const profKey = 'khanak_profile_' + userId;
  const profData = localStorage.getItem(profKey);
  if (profData) {
    try {
      const curr = JSON.parse(profData) as UserProfileData;
      const metrics = recalculateTotals(list);
      Object.assign(curr, metrics);
      localStorage.setItem(profKey, JSON.stringify(curr));
    } catch {
      // ignore
    }
  }
}

// Batch Add Transactions (used after CSV/PDF statement confirmation)
export async function batchAddTransactionsToFirestore(userId: string, txs: Transaction[]) {
  if (txs.length === 0) return;

  if (isCloudAuthed(userId)) {
    try {
      const batch = writeBatch(db);
      txs.forEach((tx) => {
        const txRef = doc(db, 'users', userId, 'transactions', tx.id);
        batch.set(txRef, { ...tx, userId });
      });
      await batch.commit();

      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const curr = userSnap.data() as UserProfileData;
        const deltaBal = txs.reduce((sum, t) => sum + t.amount, 0);
        const deltaExp = txs.filter(t => t.amount < 0 && t.type !== 'transfer').reduce((sum, t) => sum + Math.abs(t.amount), 0);
        const deltaInc = txs.filter(t => t.amount > 0 && t.type !== 'transfer').reduce((sum, t) => sum + t.amount, 0);

        const newBal = (curr.totalBalance || 0) + deltaBal;
        const newExpenses = (curr.monthlyExpenses || 0) + deltaExp;
        const newIncome = (curr.monthlyIncome || 0) + deltaInc;

        await updateDoc(userRef, {
          totalBalance: newBal,
          monthlyExpenses: newExpenses,
          monthlyIncome: newIncome,
          monthlySavings: Math.max(0, newIncome - newExpenses),
          streakDays: Math.min(7, (curr.streakDays || 0) + txs.length),
          points: (curr.points || 0) + (txs.length * 25),
        });
      }
      return;
    } catch (error) {
      console.warn('Batch cloud transaction write note (saving locally):', error);
    }
  }

  // Local storage save
  const localKey = 'khanak_txs_' + userId;
  const existing = localStorage.getItem(localKey);
  let list: Transaction[] = [];
  if (existing) {
    try {
      list = JSON.parse(existing);
    } catch {
      list = [];
    }
  }

  const existingIds = new Set(list.map(t => t.id));
  const newItems = txs.filter(t => !existingIds.has(t.id));
  const updatedList = [...newItems, ...list];
  localStorage.setItem(localKey, JSON.stringify(updatedList));

  const profKey = 'khanak_profile_' + userId;
  const profData = localStorage.getItem(profKey);
  if (profData) {
    try {
      const curr = JSON.parse(profData) as UserProfileData;
      const metrics = recalculateTotals(updatedList);
      Object.assign(curr, metrics);
      localStorage.setItem(profKey, JSON.stringify(curr));
    } catch {
      // ignore
    }
  }
}

// Delete Transaction
export async function deleteTransactionFromFirestore(userId: string, txId: string) {
  if (isCloudAuthed(userId)) {
    try {
      const txRef = doc(db, 'users', userId, 'transactions', txId);
      await deleteDoc(txRef);
    } catch (error) {
      console.warn('Delete cloud transaction note:', error);
    }
  }

  const localKey = 'khanak_txs_' + userId;
  const existing = localStorage.getItem(localKey);
  if (existing) {
    try {
      const list: Transaction[] = JSON.parse(existing);
      const filtered = list.filter(t => t.id !== txId);
      localStorage.setItem(localKey, JSON.stringify(filtered));

      const profKey = 'khanak_profile_' + userId;
      const profData = localStorage.getItem(profKey);
      if (profData) {
        const curr = JSON.parse(profData);
        Object.assign(curr, recalculateTotals(filtered));
        localStorage.setItem(profKey, JSON.stringify(curr));
      }
    } catch {
      // ignore
    }
  }
}

// Update Transaction
export async function updateTransactionInFirestore(
  userId: string,
  txId: string,
  updates: Partial<Transaction>
) {
  if (isCloudAuthed(userId)) {
    try {
      const txRef = doc(db, 'users', userId, 'transactions', txId);
      await updateDoc(txRef, updates);
    } catch (error) {
      console.warn('Update cloud transaction note:', error);
    }
  }

  const localKey = 'khanak_txs_' + userId;
  const existing = localStorage.getItem(localKey);
  if (existing) {
    try {
      const list: Transaction[] = JSON.parse(existing);
      const idx = list.findIndex(t => t.id !== txId);
      if (idx !== -1) {
        list[idx] = { ...list[idx], ...updates };
        localStorage.setItem(localKey, JSON.stringify(list));

        const profKey = 'khanak_profile_' + userId;
        const profData = localStorage.getItem(profKey);
        if (profData) {
          const curr = JSON.parse(profData);
          Object.assign(curr, recalculateTotals(list));
          localStorage.setItem(profKey, JSON.stringify(curr));
        }
      }
    } catch {
      // ignore
    }
  }
}

export async function addBudgetToFirestore(userId: string, budget: BudgetCategory) {
  if (isCloudAuthed(userId)) {
    try {
      const bRef = doc(db, 'users', userId, 'budgets', budget.id);
      await setDoc(bRef, { ...budget, userId });
      return;
    } catch (error) {
      console.warn('Cloud budget write note (saving locally):', error);
    }
  }

  const localKey = 'khanak_budgets_' + userId;
  const existing = localStorage.getItem(localKey);
  let list: BudgetCategory[] = [];
  if (existing) {
    try {
      list = JSON.parse(existing);
    } catch {
      list = [];
    }
  }
  list = [...list.filter((b) => b.id !== budget.id), budget];
  localStorage.setItem(localKey, JSON.stringify(list));
}

export async function updateBudgetInFirestore(userId: string, budgetId: string, limit: number) {
  if (isCloudAuthed(userId)) {
    try {
      const bRef = doc(db, 'users', userId, 'budgets', budgetId);
      const snap = await getDoc(bRef);
      if (snap.exists()) {
        const b = snap.data() as BudgetCategory;
        await updateDoc(bRef, {
          limit,
          percentage: limit > 0 ? Math.round((b.spent / limit) * 100) : 0,
        });
      }
      return;
    } catch (error) {
      console.warn('Cloud budget update note (updating locally):', error);
    }
  }

  const localKey = 'khanak_budgets_' + userId;
  const existing = localStorage.getItem(localKey);
  let list: BudgetCategory[] = [];
  if (existing) {
    try {
      list = JSON.parse(existing);
    } catch {
      list = [];
    }
  }

  const item = list.find((b) => b.id === budgetId);
  if (item) {
    item.limit = limit;
    item.percentage = limit > 0 ? Math.round((item.spent / limit) * 100) : 0;
  }
  localStorage.setItem(localKey, JSON.stringify(list));
}

export async function addGoalToFirestore(userId: string, goal: Goal) {
  if (isCloudAuthed(userId)) {
    try {
      const gRef = doc(db, 'users', userId, 'goals', goal.id);
      await setDoc(gRef, { ...goal, userId });
      return;
    } catch (error) {
      console.warn('Cloud goal write note (saving locally):', error);
    }
  }

  const localKey = 'khanak_goals_' + userId;
  const existing = localStorage.getItem(localKey);
  let list: Goal[] = [];
  if (existing) {
    try {
      list = JSON.parse(existing);
    } catch {
      list = [];
    }
  }
  list = [...list.filter((g) => g.id !== goal.id), goal];
  localStorage.setItem(localKey, JSON.stringify(list));
}

export async function depositGoalInFirestore(userId: string, goalId: string, amount: number) {
  if (isCloudAuthed(userId)) {
    try {
      const gRef = doc(db, 'users', userId, 'goals', goalId);
      const snap = await getDoc(gRef);
      if (snap.exists()) {
        const g = snap.data() as Goal;
        const currentAmount = Math.min(g.targetAmount, g.currentAmount + amount);
        const actualDeposit = Math.max(0, currentAmount - g.currentAmount);
        await updateDoc(gRef, {
          currentAmount,
          percentage: g.targetAmount > 0 ? Math.round((currentAmount / g.targetAmount) * 100) : 100,
        });

        // Deduct deposit amount from user's totalBalance in Firestore
        if (actualDeposit > 0) {
          const userRef = doc(db, 'users', userId);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const uData = userSnap.data() as UserProfileData;
            await updateDoc(userRef, {
              totalBalance: Math.max(0, (uData.totalBalance || 0) - actualDeposit),
            });
          }
        }
      }
      return;
    } catch (error) {
      console.warn('Cloud goal deposit note (updating locally):', error);
    }
  }

  const localKey = 'khanak_goals_' + userId;
  const existing = localStorage.getItem(localKey);
  let list: Goal[] = [];
  if (existing) {
    try {
      list = JSON.parse(existing);
    } catch {
      list = [];
    }
  }

  let actualDeposit = 0;
  const g = list.find((item) => item.id === goalId);
  if (g) {
    const newCurrent = Math.min(g.targetAmount, g.currentAmount + amount);
    actualDeposit = Math.max(0, newCurrent - g.currentAmount);
    g.currentAmount = newCurrent;
    g.percentage = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 100;
    localStorage.setItem(localKey, JSON.stringify(list));
  }

  // Deduct deposit from profile totalBalance in localStorage
  if (actualDeposit > 0) {
    const profKey = 'khanak_profile_' + userId;
    const profData = localStorage.getItem(profKey);
    if (profData) {
      try {
        const curr = JSON.parse(profData) as UserProfileData;
        curr.totalBalance = Math.max(0, (curr.totalBalance || 0) - actualDeposit);
        localStorage.setItem(profKey, JSON.stringify(curr));
      } catch {
        // ignore
      }
    }
  }
}

export async function addWishlistItemToFirestore(userId: string, item: WishlistItem) {
  if (isCloudAuthed(userId)) {
    try {
      const wRef = doc(db, 'users', userId, 'wishlist', item.id);
      await setDoc(wRef, { ...item, userId });
      return;
    } catch (error) {
      console.warn('Cloud wishlist write note (saving locally):', error);
    }
  }

  const localKey = 'khanak_wishlist_' + userId;
  const existing = localStorage.getItem(localKey);
  let list: WishlistItem[] = [];
  if (existing) {
    try {
      list = JSON.parse(existing);
    } catch {
      list = [];
    }
  }
  list = [...list.filter((w) => w.id !== item.id), item];
  localStorage.setItem(localKey, JSON.stringify(list));
}

export async function updateUserProfileInFirestore(
  userId: string,
  updates: Partial<UserProfileData>
) {
  if (isCloudAuthed(userId)) {
    const userRef = doc(db, 'users', userId);
    try {
      await updateDoc(userRef, updates);
      return;
    } catch (error) {
      console.warn('Cloud profile update note (updating locally):', error);
    }
  }

  const localKey = 'khanak_profile_' + userId;
  const saved = localStorage.getItem(localKey);
  if (saved) {
    try {
      const curr = JSON.parse(saved);
      const updated = { ...curr, ...updates };
      localStorage.setItem(localKey, JSON.stringify(updated));
    } catch {
      // ignore
    }
  }
}
