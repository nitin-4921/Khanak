import React from 'react';
import { TabType } from '../types';
import {
  LayoutGrid,
  SlidersHorizontal,
  Clock,
  Rocket,
  Heart,
  Bot,
  HeartPulse,
  TrendingUp,
  Star,
  LineChart,
  Settings,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenAdminPortal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  onOpenAdminPortal,
}) => {
  const { user, profile, logout } = useAuth();
  const displayName = profile?.name || user?.displayName || 'User';
  const displayEmail = profile?.email || user?.email || '';
  const navItems: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'transactions', label: 'Transactions', icon: SlidersHorizontal },
    { id: 'budgets', label: 'Budgets', icon: Clock },
    { id: 'goals', label: 'Goals', icon: Rocket },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'copilot', label: 'AI Finance Manager', icon: Bot },
    { id: 'health', label: 'Financial Health', icon: HeartPulse },
    { id: 'forecast', label: 'Forecast', icon: TrendingUp },
    { id: 'rewards', label: 'Rewards', icon: Star },
    { id: 'simulator', label: 'Investment Simulator', icon: LineChart },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar aside */}
      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-white z-50 flex flex-col justify-between border-r border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-transform duration-300 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Logo Brand */}
          <div className="px-6 pt-6 pb-4 flex items-center justify-between">
            <div
              className="flex items-center gap-3 cursor-pointer group"
              onClick={() => onSelectTab('overview')}
            >
              {/* Sprout Leaves Logo Icon matching screenshot */}
              <div className="w-10 h-10 flex items-center justify-center relative">
                <svg
                  viewBox="0 0 44 44"
                  className="w-10 h-10 transform group-hover:scale-105 transition-transform"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 36C12 36 10 22 22 14C34 6 38 12 38 12C38 12 38 24 28 30C20 35 12 36 12 36Z"
                    fill="#10B981"
                  />
                  <path
                    d="M12 36C12 36 20 30 24 22C28 14 26 8 26 8C26 8 16 12 12 20C8 27 12 36 12 36Z"
                    fill="#059669"
                  />
                  <path
                    d="M20 36C20 36 18 28 24 22C30 16 34 16 34 16"
                    stroke="#D1FAE5"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div className="flex flex-col">
                <span className="font-extrabold text-slate-900 tracking-tight text-xl leading-none">
                  KHANAK
                </span>
                <span className="text-[11px] text-slate-400 font-medium tracking-normal mt-0.5">
                  The Sound of Money
                </span>
              </div>
            </div>

            {/* Mobile close button */}
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="px-4 py-2 flex flex-col gap-1">
            {navItems.map((item) => {
              // Also support alias mappings
              const isActive =
                currentTab === item.id ||
                (item.id === 'simulator' && currentTab === 'wishlist-simulator') ||
                (item.id === 'rewards' && currentTab === 'milestones');
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 text-left font-medium cursor-pointer ${
                    isActive
                      ? 'bg-[#E8F8F0] text-emerald-800 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] transition-colors ${
                      isActive ? 'text-emerald-700 stroke-[2.2]' : 'text-slate-500 stroke-[1.8]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Illustrated Promo Card */}
        <div className="p-4 mt-auto">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#E6F8F0] via-[#EEFAF4] to-[#E0F6EC] border border-emerald-100 p-4">
            {/* Background Wavy Ripples */}
            <div className="absolute -bottom-2 -left-2 -right-2 h-16 pointer-events-none opacity-40">
              <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="w-full h-full">
                <path
                  d="M0 30 Q 50 15, 100 30 T 200 30 L 200 60 L 0 60 Z"
                  fill="#A7F3D0"
                />
                <path
                  d="M0 40 Q 60 25, 120 40 T 200 40 L 200 60 L 0 60 Z"
                  fill="#6EE7B7"
                  opacity="0.6"
                />
              </svg>
            </div>

            {/* Plant Sprout with Coin Illustration on right */}
            <div className="absolute right-3 top-3 w-14 h-16 pointer-events-none flex items-center justify-center">
              <div className="relative">
                {/* Sprout leaves */}
                <div className="absolute -top-4 right-1 w-7 h-7">
                  <svg viewBox="0 0 30 30" fill="none" className="w-full h-full">
                    <path
                      d="M6 24C6 24 4 14 14 8C24 2 27 6 27 6C27 6 27 16 19 21C13 24 6 24 6 24Z"
                      fill="#10B981"
                    />
                    <path
                      d="M6 24C6 24 12 18 16 12C20 6 18 2 18 2"
                      stroke="#34D399"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
                {/* Golden Coin */}
                <div className="w-9 h-9 rounded-full bg-amber-400 border-2 border-amber-300 shadow-sm flex items-center justify-center text-white font-bold text-sm">
                  ₹
                </div>
              </div>
            </div>

            <div className="relative z-10 max-w-[130px]">
              <h4 className="text-slate-900 font-extrabold text-sm leading-tight">
                Small Steps <br />
                Bigger Tomorrows
              </h4>
              <p className="text-slate-500 font-medium text-[11px] mt-2">
                Save • Plan • Achieve
              </p>
            </div>
          </div>

          {/* Optional Admin Console Switcher */}
          {onOpenAdminPortal && (
            <button
              onClick={() => {
                onCloseMobile();
                onOpenAdminPortal();
              }}
              className="mt-2 w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:text-emerald-700 bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Admin Console</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-emerald-600 bg-emerald-100/60 px-1.5 py-0.2 rounded">
                Portal
              </span>
            </button>
          )}

          {/* User Account Bar with Logout */}
          {user && (
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate leading-tight">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {displayEmail || 'Connected'}
                  </p>
                </div>
              </div>
              <button
                onClick={async () => {
                  onCloseMobile();
                  await logout();
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Sign out / Switch account"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
