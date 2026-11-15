import React, { useState, useRef, useEffect } from 'react';
import { CurrencyType } from '../types';
import { BRAND_ASSETS } from '../data/initialData';
import { useAuth } from '../context/AuthContext';
import { getEffectiveAvatarUrl, NEUTRAL_AVATAR } from '../utils/avatar';
import { Search, ChevronDown, Bell, Menu, LogOut, User as UserIcon, Shield, Activity } from 'lucide-react';

interface HeaderProps {
  currency: CurrencyType;
  onChangeCurrency: (curr: CurrencyType) => void;
  onOpenCommand: () => void;
  onOpenHealthModal: () => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onToggleMobileSidebar: () => void;
  unreadNotificationsCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  currency,
  onChangeCurrency,
  onOpenCommand,
  onOpenHealthModal,
  onOpenNotifications,
  onOpenProfile,
  onToggleMobileSidebar,
  unreadNotificationsCount = 2,
}) => {
  const { user, profile, logout } = useAuth();
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCurrencyDropdownOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currencyLabels: Record<CurrencyType, { label: string }> = {
    INR: { label: 'INR ₹' },
    USD: { label: 'USD $' },
    EUR: { label: 'EUR €' },
  };

  const displayName = profile?.name || user?.displayName || 'User';
  const displayEmail = profile?.email || user?.email || '';
  const avatarUrl = getEffectiveAvatarUrl({
    photoURL: profile?.photoURL || user?.photoURL,
    gender: profile?.gender,
    name: displayName,
  });

  return (
    <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-white/95 backdrop-blur-md border-b border-slate-100 z-40 px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-[0_1px_4px_rgba(0,0,0,0.02)]">
      {/* Left: Mobile Hamburger & Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Search Bar */}
        <div
          onClick={onOpenCommand}
          className="relative flex items-center w-full bg-[#F1F5F9]/80 hover:bg-[#E2E8F0]/80 rounded-xl px-4 py-2 cursor-pointer transition-colors group border border-transparent hover:border-slate-200"
        >
          <Search className="w-4 h-4 text-slate-400 mr-2.5 shrink-0 group-hover:text-slate-600 transition-colors" />
          <span className="w-full bg-transparent border-none outline-none text-xs sm:text-sm text-slate-400 select-none truncate">
            Search transactions, goals, or ask Khanak...
          </span>
          <kbd className="hidden sm:inline-block text-[10px] font-mono px-1.5 py-0.5 bg-white rounded border border-slate-200 text-slate-400 shadow-2xs">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3 sm:gap-4 pl-3">
        {/* Financial Health Score Pill Button */}
        <button
          onClick={onOpenHealthModal}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
          title="Open Financial Health Score Diagnostics"
        >
          <Activity className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
          <span>Health 84/100</span>
        </button>

        {/* Currency Switcher Pill */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setCurrencyDropdownOpen(!currencyDropdownOpen)}
            className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 transition-colors cursor-pointer text-xs font-semibold"
            title="Change reporting currency"
          >
            <span>{currencyLabels[currency].label}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {currencyDropdownOpen && (
            <div className="absolute right-0 mt-2 w-32 bg-white rounded-xl shadow-lg border border-slate-100 py-1 z-50 animate-in fade-in zoom-in-95">
              {(['INR', 'USD', 'EUR'] as CurrencyType[]).map((curr) => (
                <button
                  key={curr}
                  onClick={() => {
                    onChangeCurrency(curr);
                    setCurrencyDropdownOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer ${
                    currency === curr ? 'text-emerald-700 font-bold bg-emerald-50/60' : 'text-slate-700'
                  }`}
                >
                  <span>{currencyLabels[curr].label}</span>
                  {currency === curr && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications Bell */}
        <button
          onClick={onOpenNotifications}
          className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="View notifications"
        >
          <Bell className="w-5 h-5 text-slate-600" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
          )}
        </button>

        {/* Profile Dropdown with real auth status and sign-out */}
        <div className="relative" ref={profileMenuRef}>
          <button
            id="user-profile-menu-button"
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="flex items-center gap-2.5 pl-1 cursor-pointer hover:opacity-90 transition-opacity"
            title="Account options"
          >
            <img
              alt={displayName}
              src={avatarUrl}
              onError={(e) => {
                (e.target as HTMLImageElement).src = NEUTRAL_AVATAR;
              }}
              className="w-9 h-9 rounded-full object-cover ring-2 ring-emerald-100 shadow-2xs"
            />
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-800 leading-tight">
                Hi, {displayName}
              </span>
              <span className="text-[11px] text-slate-500 font-medium truncate max-w-[110px]">
                {displayEmail || 'Online'}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {profileDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95">
              <div className="px-4 py-3 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 leading-tight truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {displayEmail || 'Connected to Firestore'}
                </p>
                <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200/60">
                  <Shield className="w-3 h-3 text-emerald-600" />
                  <span>Private Isolated DB</span>
                </div>
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    onOpenHealthModal();
                  }}
                  className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Financial Health Score</span>
                </button>

                <button
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    onOpenProfile();
                  }}
                  className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                  <span>Account Settings</span>
                </button>

                <button
                  id="header-logout-button"
                  onClick={async () => {
                    setProfileDropdownOpen(false);
                    await logout();
                  }}
                  className="w-full px-4 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-500" />
                  <span>Sign Out / Switch Account</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
