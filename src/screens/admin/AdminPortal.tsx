import React, { useState, useEffect } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AdminLoginScreen } from './AdminLoginScreen';
import { AdminSidebar, AdminTab } from '../../components/admin/AdminSidebar';
import { AdminHeader } from '../../components/admin/AdminHeader';
import { AdminDashboardView } from './AdminDashboardView';
import { AdminUsersView } from './AdminUsersView';
import { AdminTransactionsView } from './AdminTransactionsView';
import { AdminAnalyticsView } from './AdminAnalyticsView';
import { AdminGoalsView } from './AdminGoalsView';
import { AdminRewardsView } from './AdminRewardsView';
import { AdminAiView } from './AdminAiView';
import { AdminFinancialHealthView } from './AdminFinancialHealthView';
import { AdminCategoriesView } from './AdminCategoriesView';
import { AdminSystemView } from './AdminSystemView';
import { AdminAuditLogsView } from './AdminAuditLogsView';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface AdminPortalProps {
  onExit: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onExit }) => {
  const { isAuthenticated, loading, adminUser } = useAdminAuth();

  // Read initial tab from path if available (e.g., /admin/users -> 'users')
  const getInitialTab = (): AdminTab => {
    const path = window.location.pathname;
    if (path.startsWith('/admin/')) {
      const sub = path.replace('/admin/', '').split('/')[0] as AdminTab;
      const validTabs: AdminTab[] = [
        'dashboard',
        'users',
        'transactions',
        'analytics',
        'goals',
        'rewards',
        'ai',
        'financial-health',
        'categories',
        'system',
        'audit-logs',
      ];
      if (validTabs.includes(sub)) return sub;
    }
    return 'dashboard';
  };

  const [currentTab, setCurrentTab] = useState<AdminTab>(getInitialTab);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Sync tab change with browser path
  const handleSelectTab = (tab: AdminTab) => {
    setCurrentTab(tab);
    window.history.pushState({}, '', `/admin/${tab}`);
  };

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setRefreshKey((prev) => prev + 1);
    setTimeout(() => setIsRefreshing(false), 600);
  };

  // 1. Session verification loading state
  if (loading) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-300 font-sans">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 shadow-inner animate-pulse">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-base font-bold text-white tracking-tight">Khanak Security Gateway</h2>
        <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-500" />
          Verifying administrative privileges & token...
        </p>
      </div>
    );
  }

  // 2. Unauthenticated: Render Admin Login Screen
  if (!isAuthenticated) {
    return <AdminLoginScreen onBackToApp={onExit} />;
  }

  // 3. Authenticated: Render Admin Layout
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
      {/* Sidebar Navigation */}
      <AdminSidebar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        onSwitchToUserApp={onExit}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Top Header */}
      <AdminHeader
        currentTab={currentTab}
        onToggleMobile={() => setMobileSidebarOpen(!mobileSidebarOpen)}
        onRefresh={handleManualRefresh}
        isRefreshing={isRefreshing}
      />

      {/* Main Administrative Views */}
      <main className="lg:pl-64 min-h-[calc(100vh-64px)] transition-all duration-200">
        <div key={refreshKey} className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
          {currentTab === 'dashboard' && <AdminDashboardView onNavigateTab={handleSelectTab} />}
          {currentTab === 'users' && <AdminUsersView />}
          {currentTab === 'transactions' && <AdminTransactionsView />}
          {currentTab === 'analytics' && <AdminAnalyticsView />}
          {currentTab === 'goals' && <AdminGoalsView />}
          {currentTab === 'rewards' && <AdminRewardsView />}
          {currentTab === 'ai' && <AdminAiView />}
          {currentTab === 'financial-health' && <AdminFinancialHealthView />}
          {currentTab === 'categories' && <AdminCategoriesView />}
          {currentTab === 'system' && <AdminSystemView />}
          {currentTab === 'audit-logs' && <AdminAuditLogsView />}
        </div>
      </main>
    </div>
  );
};
