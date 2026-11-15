import React from 'react';
import { Menu, ShieldCheck, Activity, RefreshCw } from 'lucide-react';
import { AdminTab } from './AdminSidebar';

interface AdminHeaderProps {
  currentTab: AdminTab;
  onToggleMobile: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  currentTab,
  onToggleMobile,
  onRefresh,
  isRefreshing,
}) => {
  const tabTitles: Record<AdminTab, { title: string; subtitle: string }> = {
    dashboard: { title: 'Executive Overview', subtitle: 'Platform health, user volume, and cross-ledger telemetry' },
    users: { title: 'User Management', subtitle: 'Search, audit, inspect individual ledgers, and manage access' },
    transactions: { title: 'Transaction Monitoring', subtitle: 'Cross-platform real-time financial ledger activity & flags' },
    analytics: { title: 'Financial Analytics', subtitle: 'Multi-timeframe cashflow, user growth, and spending trajectories' },
    goals: { title: 'Goal Analytics', subtitle: 'Sinking funds, target volumes, and milestone completion metrics' },
    rewards: { title: 'Rewards Management', subtitle: 'Gamified achievement rules, challenges, and point economics' },
    ai: { title: 'AI Copilot Usage', subtitle: 'Gemini 2.5 Flash query performance, latency, and categorical demand' },
    'financial-health': { title: 'Financial Health Diagnostics', subtitle: 'Platform-wide deterministic health scores & tier distributions' },
    categories: { title: 'Category Analytics', subtitle: 'Envelope spending allocations, volume, and classification schemas' },
    system: { title: 'System Diagnostics', subtitle: 'Express Node.js, Cloud Firestore, and AI service health monitors' },
    'audit-logs': { title: 'Security Audit Logs', subtitle: 'Immutable administrative action history and access traces' },
  };

  const currentMeta = tabTitles[currentTab] || { title: 'Admin Console', subtitle: 'Platform control' };

  return (
    <header className="sticky top-0 right-0 left-0 lg:left-64 h-16 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 z-30 px-4 sm:px-6 flex items-center justify-between shadow-xs">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobile}
          className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-[11px] text-slate-400 font-medium">
            <span>Admin</span>
            <span>/</span>
            <span className="text-emerald-400 font-semibold uppercase tracking-wider">
              {currentTab}
            </span>
          </div>
          <h1 className="text-sm sm:text-base font-bold text-white tracking-tight leading-tight">
            {currentMeta.title}
          </h1>
        </div>
      </div>

      {/* Right Controls: Operational status & quick actions */}
      <div className="flex items-center gap-3">
        {/* System Health Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/80 text-[11px] font-semibold text-slate-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>All Systems Normal</span>
        </div>

        {/* Security Shield Badge */}
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>RBAC Enforced</span>
        </div>

        {/* Refresh Button */}
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh dashboard data"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        )}
      </div>
    </header>
  );
};
