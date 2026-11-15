import React from 'react';
import {
  LayoutDashboard,
  Users,
  Receipt,
  TrendingUp,
  Target,
  Trophy,
  Bot,
  Activity,
  Layers,
  Server,
  FileText,
  LogOut,
  ArrowLeft,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';

export type AdminTab =
  | 'dashboard'
  | 'users'
  | 'transactions'
  | 'analytics'
  | 'goals'
  | 'rewards'
  | 'ai'
  | 'financial-health'
  | 'categories'
  | 'system'
  | 'audit-logs';

interface AdminSidebarProps {
  currentTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onSwitchToUserApp: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentTab,
  onSelectTab,
  onSwitchToUserApp,
  mobileOpen,
  onCloseMobile,
}) => {
  const { adminUser, logout } = useAdminAuth();

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="w-4 h-4" /> },
    { id: 'transactions', label: 'Transactions', icon: <Receipt className="w-4 h-4" /> },
    { id: 'analytics', label: 'Financial Analytics', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'goals', label: 'Goals', icon: <Target className="w-4 h-4" /> },
    { id: 'rewards', label: 'Rewards', icon: <Trophy className="w-4 h-4" /> },
    { id: 'ai', label: 'AI Usage', icon: <Bot className="w-4 h-4" />, badge: 'Gemini' },
    { id: 'financial-health', label: 'Financial Health', icon: <Activity className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <Layers className="w-4 h-4" /> },
    { id: 'system', label: 'System Status', icon: <Server className="w-4 h-4" /> },
    { id: 'audit-logs', label: 'Audit Logs', icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 w-64 bg-slate-900 text-slate-200 border-r border-slate-800 z-50 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Branding */}
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-lg shadow-inner">
                ₹
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-white text-sm tracking-tight flex items-center gap-1.5">
                  KHANAK ADMIN
                </span>
                <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                  Platform Control
                </span>
              </div>
            </div>

            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="p-3 flex flex-col gap-1 overflow-y-auto max-h-[calc(100vh-210px)] scrollbar-thin scrollbar-thumb-slate-800">
            {navItems.map((item) => {
              const active = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-xs'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={active ? 'text-emerald-400' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-medium text-slate-300">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Profile & Actions */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/40 flex flex-col gap-2">
          {/* Back to User App Button */}
          <button
            onClick={onSwitchToUserApp}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer border border-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
            <span>Back to User App</span>
          </button>

          {/* Admin Profile Details */}
          <div className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800/80 flex items-center justify-between">
            <div className="flex flex-col min-w-0 pr-2">
              <span className="text-xs font-bold text-white truncate">
                {adminUser?.name || 'Administrator'}
              </span>
              <span className="text-[10px] text-slate-400 truncate">
                {adminUser?.email || 'admin@khanak.ai'}
              </span>
            </div>
            <div className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
              <ShieldAlert className="w-3 h-3" />
              <span>ADMIN</span>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={() => logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
