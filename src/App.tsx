import React, { useState, useEffect } from 'react';
import { TabType, CurrencyType, Transaction, Goal, WishlistItem, BudgetCategory, SimulateTarget } from './types';
import { INITIAL_TRANSACTIONS, INITIAL_GOALS, INITIAL_BUDGETS, INITIAL_WISHLIST } from './data/initialData';
import { api } from './api/client';
import { useAuth } from './context/AuthContext';
import { AuthScreen } from './screens/AuthScreen';
import {
  subscribeUserTransactions,
  subscribeUserGoals,
  subscribeUserBudgets,
  subscribeUserWishlist,
  addTransactionToFirestore,
  addBudgetToFirestore,
  updateBudgetInFirestore,
  addGoalToFirestore,
  depositGoalInFirestore,
  addWishlistItemToFirestore,
} from './firebase/userService';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import {
  TransactionModal,
  CommandSpotlight,
  HealthModal,
  VaultModal,
  ProModal,
  NotificationsDrawer,
} from './components/Modals';
import { OverviewScreen } from './screens/OverviewScreen';
import { TransactionsScreen } from './screens/TransactionsScreen';
import { BudgetsScreen } from './screens/BudgetsScreen';
import { GoalsScreen } from './screens/GoalsScreen';
import { WishlistScreen } from './screens/WishlistScreen';
import { ForecastScreen } from './screens/ForecastScreen';
import { SimulatorScreen } from './screens/SimulatorScreen';
import { CopilotScreen } from './screens/CopilotScreen';
import { MilestonesScreen } from './screens/MilestonesScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { AdminPortal } from './screens/admin/AdminPortal';

export default function App() {
  const { user, profile, loading, updateProfileData } = useAuth();

  const [currentTab, setCurrentTab] = useState<TabType>('overview');
  const [currency, setCurrency] = useState<CurrencyType>('INR');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [budgets, setBudgets] = useState<BudgetCategory[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [simulationTarget, setSimulationTarget] = useState<SimulateTarget | null>(null);
  const [simulatorReturnTab, setSimulatorReturnTab] = useState<TabType>('goals');
  const [isAdminPortalActive, setIsAdminPortalActive] = useState<boolean>(() => {
    return window.location.pathname.startsWith('/admin');
  });

  const userEmail = (user?.email || profile?.email || '').trim().toLowerCase();
  const isAdminUser = Boolean(
    profile?.role === 'ADMIN' ||
    ['nitin1019b@gmail.com', 'admin@khanak.ai'].includes(userEmail)
  );

  const handleOpenAdminPortal = isAdminUser
    ? () => {
        setIsAdminPortalActive(true);
        window.history.pushState({}, '', '/admin/dashboard');
      }
    : undefined;

  useEffect(() => {
    const handlePopState = () => {
      setIsAdminPortalActive(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Modal states
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [commandSpotlightOpen, setCommandSpotlightOpen] = useState(false);
  const [healthModalOpen, setHealthModalOpen] = useState(false);
  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [quickActionModal, setQuickActionModal] = useState<{
    isOpen: boolean;
    type: 'add' | 'send' | 'request' | 'expense' | 'income';
  }>({
    isOpen: false,
    type: 'expense',
  });

  // Keep currency synced with profile if set
  useEffect(() => {
    if (profile?.currency && (profile.currency === 'INR' || profile.currency === 'USD' || profile.currency === 'EUR')) {
      setCurrency(profile.currency as CurrencyType);
    }
  }, [profile?.currency]);

  // Sync user context to server API and listen to user's real-time Firestore ledger
  useEffect(() => {
    if (!user) return;

    // Set server API session to route to this user's ledger
    const userName = profile?.name || user.displayName || (user.isAnonymous ? 'Guest' : 'Financier');
    api.setSession(user.uid, userName);

    let firestoreTxsEmitted = false;
    let firestoreGoalsEmitted = false;
    let firestoreBudgetsEmitted = false;
    let firestoreWishlistEmitted = false;

    // Subscribe to Firestore / localStorage for real-time multi-device sync
    const unsubTxs = subscribeUserTransactions(user.uid, (items) => {
      firestoreTxsEmitted = true;
      setTransactions(items || []);
    });

    const unsubGoals = subscribeUserGoals(user.uid, (items) => {
      firestoreGoalsEmitted = true;
      setGoals(items || []);
    });

    const unsubBudgets = subscribeUserBudgets(user.uid, (items) => {
      firestoreBudgetsEmitted = true;
      setBudgets(items || []);
    });

    const unsubWishlist = subscribeUserWishlist(user.uid, (items) => {
      firestoreWishlistEmitted = true;
      setWishlist(items || []);
    });

    // Initial fetch from backend
    api.getTransactions()
      .then((txData) => {
        if (!firestoreTxsEmitted && txData) setTransactions(txData);
      })
      .catch((err) => console.info('Backend initial sync notice:', err));

    api.getGoals()
      .then((goalsData) => {
        if (!firestoreGoalsEmitted && goalsData) setGoals(goalsData);
      })
      .catch((err) => console.info('Backend goals sync notice:', err));

    api.getBudgets()
      .then((budgetsData) => {
        if (!firestoreBudgetsEmitted && budgetsData) setBudgets(budgetsData);
      })
      .catch((err) => console.info('Backend budgets sync notice:', err));

    api.getWishlist()
      .then((wData) => {
        if (!firestoreWishlistEmitted && wData) setWishlist(wData);
      })
      .catch((err) => console.info('Backend wishlist sync notice:', err));

    return () => {
      unsubTxs();
      unsubGoals();
      unsubBudgets();
      unsubWishlist();
    };
  }, [user, profile?.name]);

  const refreshUserData = async () => {
    if (!user) return;
    try {
      const [txs, g, b, w] = await Promise.all([
        api.getTransactions(),
        api.getGoals(),
        api.getBudgets(),
        api.getWishlist(),
      ]);
      if (txs) setTransactions(txs);
      if (g) setGoals(g);
      if (b) setBudgets(b);
      if (w) setWishlist(w);
    } catch (e) {
      console.warn('Refresh error:', e);
    }
  };

  // Global ⌘K / Ctrl+K shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandSpotlightOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleAddTransaction = async (newTx: Transaction) => {
    // Optimistic UI update
    setTransactions((prev) => [newTx, ...prev]);

    // Save to user's isolated Firestore subcollection & update balance in Firestore/localStorage
    if (user) {
      try {
        await addTransactionToFirestore(user.uid, newTx);
      } catch (err) {
        console.warn('Firestore transaction sync notice:', err);
      }
    }

    // Sync with backend server
    try {
      await api.createTransaction({
        merchant: newTx.merchant,
        category: newTx.category,
        amount: newTx.amount,
        method: newTx.method,
        date: newTx.date,
        icon: newTx.icon,
        colorClass: newTx.colorClass,
      });
    } catch (err) {
      console.warn('Could not sync transaction with backend:', err);
    }
  };

  const handleOpenQuickAction = (type: 'add' | 'send' | 'request' | 'expense' | 'income' = 'expense') => {
    setQuickActionModal({ isOpen: true, type });
  };

  const handleUpdateBudgetLimit = async (id: string, limit: number) => {
    setBudgets((prev) =>
      prev.map((b) => (b.id === id ? { ...b, limit, percentage: Math.round((b.spent / limit) * 100) } : b))
    );
    if (user) {
      await updateBudgetInFirestore(user.uid, id, limit);
    }
    try {
      await api.updateBudgetLimit(id, limit);
    } catch (err) {
      console.warn('Backend budget sync notice:', err);
    }
  };

  const handleAddBudget = async (budget: BudgetCategory) => {
    setBudgets((prev) => [...prev, budget]);
    if (user) {
      await addBudgetToFirestore(user.uid, budget);
    }
  };

  const handleAddGoal = async (goal: Goal) => {
    setGoals((prev) => [goal, ...prev]);
    if (user) {
      await addGoalToFirestore(user.uid, goal);
    }
    try {
      await api.createGoal({
        title: goal.title,
        targetAmount: goal.targetAmount,
        category: goal.category,
        targetDate: goal.targetDate,
        monthlyAllocation: goal.monthlyAllocation,
        currency: goal.currency,
        icon: goal.icon,
      });
    } catch (err) {
      console.warn('Backend goal creation notice:', err);
    }
  };

  const handleDepositGoal = async (goalId: string, amount: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id === goalId) {
          const newCurr = Math.min(g.targetAmount, g.currentAmount + amount);
          return { ...g, currentAmount: newCurr, percentage: Math.round((newCurr / g.targetAmount) * 100) };
        }
        return g;
      })
    );
    if (user) {
      await depositGoalInFirestore(user.uid, goalId, amount);
    }
    try {
      await api.depositToGoal(goalId, amount);
    } catch (err) {
      console.warn('Backend goal deposit notice:', err);
    }
  };

  const handleOpenSimulatorFromGoal = (goal?: Goal) => {
    if (goal) {
      setSimulationTarget({
        id: goal.id,
        title: goal.title,
        targetAmount: goal.targetAmount,
        currentAmount: goal.currentAmount,
        remainingAmount: Math.max(0, goal.targetAmount - goal.currentAmount),
        category: goal.category,
        targetDate: goal.targetDate,
        monthlyAllocation: goal.monthlyAllocation,
        sourceType: 'goal',
        icon: goal.icon,
      });
    } else {
      setSimulationTarget(null);
    }
    setSimulatorReturnTab('goals');
    setCurrentTab('simulator');
  };

  const handleSimulateWishlistItem = (item: WishlistItem) => {
    setSimulationTarget({
      id: item.id,
      title: item.title,
      targetAmount: item.price,
      currentAmount: 0,
      remainingAmount: item.price,
      category: item.category,
      sourceType: 'wishlist',
      image: item.image,
    });
    setSimulatorReturnTab('wishlist');
    setCurrentTab('simulator');
  };

  const handleAddWishlistItem = async (item: WishlistItem) => {
    setWishlist((prev) => [item, ...prev]);
    if (user) {
      await addWishlistItemToFirestore(user.uid, item);
    }
  };

  // 0. Dedicated Admin Portal
  if (isAdminPortalActive) {
    return (
      <AdminAuthProvider>
        <AdminPortal
          onExit={() => {
            setIsAdminPortalActive(false);
            window.history.pushState({}, '', '/');
          }}
        />
      </AdminAuthProvider>
    );
  }

  // 1. Loading State
  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#FAFAF8] flex flex-col items-center justify-center p-6 text-slate-800 font-sans">
        <div className="relative flex items-center justify-center mb-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center text-2xl font-bold shadow-md animate-pulse">
            ₹
          </div>
          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 animate-ping" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">Khanak</h2>
        <p className="text-xs text-slate-500 mt-1 font-medium">
          Connecting to your personal financial ledger...
        </p>
      </div>
    );
  }

  // 2. Authentication Gate: Redirect unauthenticated visitors to Login/Signup
  if (!user) {
    return <AuthScreen />;
  }

  // 3. Authenticated App Experience
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onOpenAdminPortal={handleOpenAdminPortal}
      />

      {/* Top Header */}
      <Header
        currency={currency}
        onChangeCurrency={setCurrency}
        onOpenCommand={() => setCommandSpotlightOpen(true)}
        onOpenHealthModal={() => setHealthModalOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenProfile={() => setCurrentTab('settings')}
        onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
      />

      {/* Main Content Area */}
      <main className="lg:pl-64 pt-16 transition-all duration-300">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-7">
          {currentTab === 'overview' && (
            <OverviewScreen
              currency={currency}
              transactions={transactions}
              goals={goals}
              budgets={budgets}
              wishlist={wishlist}
              onSelectTab={setCurrentTab}
              onOpenQuickAction={handleOpenQuickAction}
              onOpenProModal={() => setProModalOpen(true)}
              onOpenHealthModal={() => setHealthModalOpen(true)}
              onRefreshData={refreshUserData}
            />
          )}

          {currentTab === 'transactions' && (
            <TransactionsScreen
              currency={currency}
              transactions={transactions}
              onOpenAddModal={(type?: 'expense' | 'income' | 'add' | 'send') => handleOpenQuickAction(type || 'expense')}
              onRefreshTransactions={refreshUserData}
            />
          )}

          {currentTab === 'budgets' && (
            <BudgetsScreen
              currency={currency}
              budgets={budgets}
              onUpdateLimit={handleUpdateBudgetLimit}
              onAddBudget={handleAddBudget}
            />
          )}

          {currentTab === 'goals' && (
            <GoalsScreen
              currency={currency}
              goals={goals}
              onOpenSimulator={handleOpenSimulatorFromGoal}
              onAddGoal={handleAddGoal}
              onDepositGoal={handleDepositGoal}
            />
          )}

          {currentTab === 'wishlist' && (
            <WishlistScreen
              currency={currency}
              wishlist={wishlist}
              onAddWishlistItem={handleAddWishlistItem}
              onSimulateItem={handleSimulateWishlistItem}
            />
          )}

          {currentTab === 'copilot' && <CopilotScreen />}

          {currentTab === 'health' && (
            <OverviewScreen
              currency={currency}
              transactions={transactions}
              goals={goals}
              budgets={budgets}
              wishlist={wishlist}
              onSelectTab={setCurrentTab}
              onOpenQuickAction={handleOpenQuickAction}
              onOpenHealthModal={() => setHealthModalOpen(true)}
            />
          )}

          {currentTab === 'forecast' && (
            <ForecastScreen currency={currency} />
          )}

          {(currentTab === 'rewards' || currentTab === 'milestones') && (
            <MilestonesScreen />
          )}

          {(currentTab === 'simulator' || currentTab === 'wishlist-simulator') && (
            <SimulatorScreen
              simulatedTarget={simulationTarget}
              goals={goals}
              wishlistItems={wishlist}
              currency={currency}
              onLockGoal={handleAddGoal}
              onBack={() => setCurrentTab(simulatorReturnTab)}
              returnTabName={simulatorReturnTab === 'goals' ? 'Goals' : simulatorReturnTab === 'wishlist' ? 'Wishlist' : 'Dashboard'}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsScreen
              currency={currency}
              onChangeCurrency={setCurrency}
              onOpenVaultModal={() => setVaultModalOpen(true)}
              onOpenAdminPortal={handleOpenAdminPortal}
            />
          )}
        </div>
      </main>

      {/* Modals & Drawers */}
      <TransactionModal
        isOpen={quickActionModal.isOpen}
        type={quickActionModal.type}
        onClose={() => setQuickActionModal({ ...quickActionModal, isOpen: false })}
        onAddTransaction={handleAddTransaction}
      />

      <CommandSpotlight
        isOpen={commandSpotlightOpen}
        onClose={() => setCommandSpotlightOpen(false)}
        onNavigate={setCurrentTab}
        transactions={transactions}
      />

      <HealthModal
        isOpen={healthModalOpen}
        onClose={() => setHealthModalOpen(false)}
      />

      <VaultModal
        isOpen={vaultModalOpen}
        onClose={() => setVaultModalOpen(false)}
      />

      <ProModal
        isOpen={proModalOpen}
        onClose={() => setProModalOpen(false)}
      />

      <NotificationsDrawer
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        onSelectTab={setCurrentTab}
      />
    </div>
  );
}
