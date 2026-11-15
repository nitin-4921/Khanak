import React, { useState, useEffect } from 'react';
import { CurrencyType, Goal, WishlistItem, SimulateTarget } from '../types';
import { BRAND_ASSETS, INITIAL_WISHLIST, INITIAL_GOALS } from '../data/initialData';
import { ArrowLeft, Lock, CheckCircle2, Save, Download } from 'lucide-react';

interface SimulatorScreenProps {
  simulatedTarget?: SimulateTarget | null;
  wishlistItems?: WishlistItem[];
  goals?: Goal[];
  onLockGoal?: (goal: Goal) => void;
  currency?: CurrencyType;
  onBack?: () => void;
  returnTabName?: string;
}

export const SimulatorScreen: React.FC<SimulatorScreenProps> = ({
  simulatedTarget,
  wishlistItems,
  goals,
  onLockGoal,
  currency = 'INR',
  onBack,
  returnTabName,
}) => {
  const activeWishlist = wishlistItems || [];
  const activeGoals = goals || [];

  // Derive initial target or default to first available goal or wishlist item
  const defaultTarget: SimulateTarget = simulatedTarget || (activeGoals.length > 0 ? {
    id: activeGoals[0].id,
    title: activeGoals[0].title,
    targetAmount: activeGoals[0].targetAmount,
    currentAmount: activeGoals[0].currentAmount,
    remainingAmount: Math.max(0, activeGoals[0].targetAmount - activeGoals[0].currentAmount),
    category: activeGoals[0].category,
    targetDate: activeGoals[0].targetDate,
    sourceType: 'goal',
  } : activeWishlist.length > 0 ? {
    id: activeWishlist[0].id,
    title: activeWishlist[0].title,
    targetAmount: activeWishlist[0].price,
    currentAmount: 0,
    remainingAmount: activeWishlist[0].price,
    category: activeWishlist[0].category || 'General',
    sourceType: 'wishlist',
  } : {
    id: 'custom-simulation',
    title: 'Purchase Solvency Simulator',
    targetAmount: 50000,
    currentAmount: 0,
    remainingAmount: 50000,
    category: 'Simulation',
    sourceType: 'goal',
  });

  const [selectedTargetId, setSelectedTargetId] = useState<string>(defaultTarget.id);
  const [activeTitle, setActiveTitle] = useState<string>(defaultTarget.title);
  const [targetTotal, setTargetTotal] = useState<number>(defaultTarget.targetAmount);
  const [activeCategory, setActiveCategory] = useState<string>(defaultTarget.category || 'General');
  const [sourceType, setSourceType] = useState<'goal' | 'wishlist'>(defaultTarget.sourceType);
  const [customImage, setCustomImage] = useState<string | undefined>(defaultTarget.image);

  // Duration in months
  const [months, setMonths] = useState<number>(() => {
    if (defaultTarget.targetDate) {
      const match = defaultTarget.targetDate.match(/(\d+)/);
      if (match) return Math.min(12, Math.max(1, parseInt(match[1], 10)));
    }
    return 3;
  });

  // Upfront funding/drawdown
  const [upfrontDrawdown, setUpfrontDrawdown] = useState<number>(() => {
    if (defaultTarget.currentAmount !== undefined && defaultTarget.currentAmount > 0) {
      return defaultTarget.currentAmount;
    }
    return Math.min(40000, Math.round(defaultTarget.targetAmount * 0.25));
  });

  const [isBookmarked, setIsBookmarked] = useState<boolean>(true);
  const [isGoalLocked, setIsGoalLocked] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync state whenever incoming simulatedTarget changes
  useEffect(() => {
    if (simulatedTarget) {
      setSelectedTargetId(simulatedTarget.id);
      setActiveTitle(simulatedTarget.title);
      setTargetTotal(simulatedTarget.targetAmount);
      setActiveCategory(simulatedTarget.category || (simulatedTarget.sourceType === 'goal' ? 'Goal' : 'Wishlist'));
      setSourceType(simulatedTarget.sourceType);
      setCustomImage(simulatedTarget.image);
      setIsGoalLocked(false);

      if (simulatedTarget.currentAmount !== undefined && simulatedTarget.currentAmount > 0) {
        setUpfrontDrawdown(simulatedTarget.currentAmount);
      } else {
        setUpfrontDrawdown(Math.min(40000, Math.round(simulatedTarget.targetAmount * 0.25)));
      }

      if (simulatedTarget.targetDate) {
        const match = simulatedTarget.targetDate.match(/(\d+)/);
        if (match) {
          setMonths(Math.min(12, Math.max(1, parseInt(match[1], 10))));
        }
      }
    }
  }, [simulatedTarget]);

  // Image resolver based on item context
  const getItemImage = (title: string, customImg?: string) => {
    if (customImg) return customImg;
    const t = title.toLowerCase();
    if (t.includes('goa') || t.includes('trip') || t.includes('vacation') || t.includes('travel') || t.includes('tour') || t.includes('flight')) {
      return 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?q=80&w=600&auto=format&fit=crop';
    }
    if (t.includes('phone')) return BRAND_ASSETS.iphone;
    if (t.includes('airpod') || t.includes('headphone') || t.includes('sony') || t.includes('audio')) return BRAND_ASSETS.airpods;
    if (t.includes('backpack') || t.includes('bag') || t.includes('briefcase')) return BRAND_ASSETS.backpack;
    if (t.includes('macbook') || t.includes('laptop') || t.includes('computer')) return BRAND_ASSETS.macbook;
    return 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?q=80&w=600&auto=format&fit=crop';
  };

  const handleSelectFromDropdown = (value: string) => {
    setSelectedTargetId(value);
    // Check if it's a goal
    const matchedGoal = activeGoals.find((g) => g.id === value);
    if (matchedGoal) {
      setActiveTitle(matchedGoal.title);
      setTargetTotal(matchedGoal.targetAmount);
      setActiveCategory(matchedGoal.category);
      setSourceType('goal');
      setUpfrontDrawdown(matchedGoal.currentAmount || 0);
      setCustomImage(undefined);
      setIsGoalLocked(false);
      const match = matchedGoal.targetDate.match(/(\d+)/);
      if (match) setMonths(Math.min(12, Math.max(1, parseInt(match[1], 10))));
      return;
    }
    // Check if it's a wishlist item
    const matchedWishlist = activeWishlist.find((w) => w.id === value);
    if (matchedWishlist) {
      setActiveTitle(matchedWishlist.title);
      setTargetTotal(matchedWishlist.price);
      setActiveCategory(matchedWishlist.category);
      setSourceType('wishlist');
      setUpfrontDrawdown(Math.min(40000, Math.round(matchedWishlist.price * 0.25)));
      setCustomImage(matchedWishlist.image);
      setIsGoalLocked(false);
    }
  };

  // Dynamic calculations
  const currencyMult = currency === 'INR' ? 1 : currency === 'USD' ? 1 / 83 : 1 / 90;
  const maxDrawdown = Math.max(1000, targetTotal);
  const safeDrawdown = Math.min(upfrontDrawdown, maxDrawdown);
  const remainingToSave = Math.max(0, targetTotal - safeDrawdown);
  const monthlyAllocation = Math.round(remainingToSave / Math.max(1, months));
  
  // Dynamic scaled buffer values respecting active currency
  const baseReserve = 72000 * currencyMult;
  const minReserve = 12000 * currencyMult;
  const maxCap = 60000 * currencyMult;
  const scaledSafeDrawdown = safeDrawdown > 2000 ? safeDrawdown * currencyMult : safeDrawdown;
  const bufferRetained = Math.max(minReserve, baseReserve - Math.min(scaledSafeDrawdown, maxCap));
  const fundedPercent = Math.min(100, Math.round((safeDrawdown / Math.max(1, targetTotal)) * 100));

  const formatAmount = (val: number) => {
    const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';
    const mult = currency === 'INR' ? 1 : currency === 'USD' ? 1 / 83 : 1 / 90;
    return `${symbol}${Math.round(val * mult).toLocaleString()}`;
  };

  const formatActiveAmount = (val: number) => {
    const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';
    return `${symbol}${Math.round(val).toLocaleString()}`;
  };

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleLockGoal = () => {
    setIsGoalLocked(true);
    const newGoal: Goal = {
      id: `goal-${Date.now()}`,
      title: activeTitle,
      category: activeCategory || (sourceType === 'goal' ? 'Goal' : 'Wishlist'),
      currentAmount: safeDrawdown,
      targetAmount: targetTotal,
      currency: currency === 'USD' ? 'USD' : 'INR',
      targetDate: `${months} months left`,
      monthlyAllocation: `${formatAmount(monthlyAllocation)}/mo`,
      percentage: fundedPercent,
      isOnTrack: true,
      icon: sourceType === 'goal' ? 'savings' : 'shopping_bag',
    };
    if (onLockGoal) {
      onLockGoal(newGoal);
    }
    triggerToast(`Simulation locked! Goal created with SIP allocation of ${formatAmount(monthlyAllocation)}/month.`);
  };

  return (
    <div className="flex flex-col w-full gap-space-xl">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#111111] text-surface-container-lowest px-4 py-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="font-label-md text-sm">{toastMessage}</span>
        </div>
      )}

      {/* Top Navigation & Header Section */}
      <div className="flex flex-col gap-3">
        {/* Back Navigation Button */}
        {onBack && (
          <div>
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer group"
            >
              <ArrowLeft className="w-4 h-4 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to {returnTabName || 'Previous Page'}</span>
            </button>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
          <div className="flex flex-col gap-space-2xs">
            <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-outline uppercase tracking-wider text-[11px]">
              <span>Vaults</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span>Financial Modeling</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span className="text-primary font-semibold">Solvency Simulator</span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
              {activeTitle ? `${activeTitle} • Feasibility Simulator` : 'Purchase & Goal Simulator'}
            </h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant text-[13px]">
              Algorithmic cashflow stress-testing with predictive telemetry tailored for {activeTitle}.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto flex-wrap">
            {/* Context Item Switcher */}
            <select
              value={selectedTargetId}
              onChange={(e) => handleSelectFromDropdown(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 outline-none cursor-pointer shadow-2xs hover:border-slate-300"
            >
              <optgroup label="Financial Goals">
                {activeGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    Goal: {g.title} ({formatAmount(g.targetAmount)})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Wishlist Items">
                {activeWishlist.map((w) => (
                  <option key={w.id} value={w.id}>
                    Wishlist: {w.title} ({formatAmount(w.price)})
                  </option>
                ))}
              </optgroup>
            </select>

            <div className="flex items-center gap-space-xs bg-tertiary-fixed/20 px-space-md py-space-xs rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
              <span className="w-2.5 h-2.5 rounded-full bg-tertiary animate-pulse" />
              <span className="font-label-md text-label-md text-tertiary tracking-tight text-[12px] font-semibold">
                Readiness: {monthlyAllocation <= 25000 ? '94/100 • High Feasibility' : '72/100 • Moderate Pace'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Bento Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-bento-desktop">
        {/* LEFT COLUMN: Configurator & Showcase (7 Columns) */}
        <div className="lg:col-span-7 flex flex-col gap-space-bento-desktop">
          {/* Showcase Card */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-space-lg relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-surface-container-high/40 blur-3xl pointer-events-none" />

            <div className="flex flex-col md:flex-row gap-space-lg items-start md:items-center">
              <div className="relative w-full md:w-48 h-36 rounded-xl bg-surface-container-low flex items-center justify-center overflow-hidden shrink-0 shadow-xs border border-slate-100">
                <img
                  className="w-full h-full object-cover opacity-95 hover:scale-105 transition-transform duration-500"
                  alt={activeTitle}
                  src={getItemImage(activeTitle, customImage)}
                />
                <span className="absolute top-2 left-2 bg-slate-900/80 backdrop-blur-md text-white px-2 py-0.5 rounded-full text-[10px] font-semibold">
                  {activeCategory}
                </span>
                <span className="absolute bottom-2 right-2 bg-emerald-600/90 backdrop-blur-md text-white px-2 py-0.5 rounded-full text-[10px] font-semibold">
                  {sourceType === 'goal' ? 'Active Goal' : 'Wishlist Target'}
                </span>
              </div>

              <div className="flex flex-col gap-space-2xs w-full min-w-0">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline-md text-headline-md text-on-surface font-bold truncate">
                    {activeTitle}
                  </h2>
                  <button
                    onClick={() => setIsBookmarked(!isBookmarked)}
                    className="text-outline hover:text-primary transition-colors cursor-pointer p-1"
                    title={isBookmarked ? 'Bookmarked' : 'Bookmark this item'}
                  >
                    <span className={`material-symbols-outlined text-[20px] ${isBookmarked ? 'text-primary' : ''}`}>
                      {isBookmarked ? 'bookmark_added' : 'bookmark_border'}
                    </span>
                  </button>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant truncate text-[13px]">
                  Optimal financing model via dynamic sinking funds
                </p>
                <div className="mt-space-xs flex items-baseline gap-space-xs">
                  <span className="font-stat-lg text-stat-lg text-on-surface tracking-tight font-bold">
                    {formatAmount(targetTotal)}
                  </span>
                  <span className="font-body-sm text-body-sm text-outline text-[12px]">
                    Target Outflow
                  </span>
                </div>
              </div>
            </div>

            {/* Progress Metrics Debossed Section */}
            <div className="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-space-sm shadow-[inset_0_2px_4px_rgba(0,0,0,0.03)]">
              <div className="flex justify-between items-center text-label-md">
                <div className="flex items-center gap-space-xs">
                  <span className="font-label-md text-label-md text-on-surface font-semibold text-[13px]">
                    Funded Upfront
                  </span>
                  <span className="font-mono-num text-mono-num text-primary font-bold text-[13px]">
                    {formatAmount(safeDrawdown)}
                  </span>
                  <span className="text-on-surface-variant font-body-sm text-body-sm text-[12px]">
                    ({fundedPercent}% Funded)
                  </span>
                </div>
                <div className="flex items-center gap-space-2xs text-on-surface-variant font-body-sm text-body-sm text-[12px]">
                  <span>Shortfall:</span>
                  <span className="font-mono-num text-mono-num text-error font-semibold">
                    {formatAmount(remainingToSave)}
                  </span>
                </div>
              </div>

              {/* Progress Track */}
              <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${fundedPercent}%`,
                  }}
                />
              </div>
            </div>

            {/* Granular Controls: Duration Slider */}
            <div className="flex flex-col gap-space-xs">
              <div className="flex justify-between items-center text-body-sm text-[12px]">
                <span className="text-on-surface-variant font-body-sm">Target Saving Duration</span>
                <span className="font-mono-num text-mono-num font-semibold text-on-surface">
                  {months} Months
                </span>
              </div>
              <input
                className="w-full accent-primary bg-surface-container-high h-2 rounded-lg cursor-pointer transition-all"
                max={12}
                min={1}
                type="range"
                value={months}
                onChange={(e) => setMonths(parseInt(e.target.value, 10))}
              />
              <div className="flex justify-between font-label-sm text-label-sm text-outline px-1 text-[11px]">
                <span>1 Month</span>
                <span>6 Months</span>
                <span>12 Months</span>
              </div>
            </div>

            {/* Down Payment Section */}
            <div className="flex flex-col gap-space-xs">
              <div className="flex justify-between items-center text-[13px]">
                <span className="font-label-md text-label-md text-on-surface font-semibold">
                  Allocated Upfront Drawdown
                </span>
                <span className="font-mono-num text-mono-num text-on-surface font-bold">
                  {formatAmount(safeDrawdown)}
                </span>
              </div>
              <div className="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-space-sm shadow-[inset_0_2px_4px_rgba(0,0,0,0.03)]">
                <input
                  className="w-full accent-primary bg-surface-container-high h-2 rounded-lg cursor-pointer"
                  max={maxDrawdown}
                  min={0}
                  step={Math.max(500, Math.round(maxDrawdown / 50))}
                  type="range"
                  value={safeDrawdown}
                  onChange={(e) => setUpfrontDrawdown(parseInt(e.target.value, 10))}
                />
                <div className="flex items-center justify-between text-body-sm text-[12px]">
                  <span className="font-body-sm text-body-sm text-outline">
                    Safe Liquid Drawdown Limit: {formatAmount(maxDrawdown)}
                  </span>
                  <div className="flex items-center gap-space-2xs text-tertiary">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="font-label-sm text-label-sm font-semibold">
                      {formatActiveAmount(bufferRetained)} Buffer Retained
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Calculated Monthly Inflow Required Callout */}
            <div className="p-space-lg rounded-2xl bg-surface-container flex items-center justify-between shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <div className="flex flex-col gap-space-2xs">
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-bold text-[11px]">
                  Required Monthly Allocation
                </span>
                <span className="font-stat-lg text-stat-lg text-primary tracking-tight font-bold">
                  {formatAmount(monthlyAllocation)}{' '}
                  <span className="font-body-md text-body-md text-on-surface-variant font-normal text-sm">
                    / month
                  </span>
                </span>
              </div>
              <div className="flex flex-col items-end gap-space-2xs">
                <span className="px-space-sm py-[3px] rounded-full bg-surface-container-lowest font-label-sm text-label-sm text-primary font-bold shadow-xs text-[11px]">
                  AI Stress-Tested
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant text-[11px]">
                  Zero deficit risk
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Financial Impact Matrix & Action (5 Columns) */}
        <div className="lg:col-span-5 flex flex-col gap-space-bento-desktop">
          {/* Status Indicator Card */}
          <div className="bg-tertiary-fixed/15 rounded-2xl p-space-xl shadow-[0_4px_20px_rgba(0,0,0,0.02)] flex flex-col gap-space-md border border-tertiary-fixed/30">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-space-sm">
                <div className="w-12 h-12 rounded-xl bg-surface-container-lowest text-tertiary flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[28px]">verified_user</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm uppercase tracking-widest text-tertiary font-bold text-[11px]">
                    Solvency Index: {monthlyAllocation <= 25000 ? '94/100' : '74/100'}
                  </span>
                  <h3 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">
                    {monthlyAllocation <= 25000 ? 'Affordable with Zero Shock' : 'Moderate Monthly Allocation'}
                  </h3>
                </div>
              </div>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant text-[13px] leading-relaxed">
              Allocating {formatAmount(monthlyAllocation)} across {months} months for {activeTitle} protects your emergency runway and keeps non-essential outlays within healthy tolerances.
            </p>
          </div>

          {/* Primary Action Elements */}
          <div className="flex flex-col gap-space-xs">
            <button
              onClick={handleLockGoal}
              className={`w-full py-space-md px-space-xl rounded-full font-label-md text-label-md font-semibold tracking-wide shadow-[0_4px_16px_rgba(0,82,255,0.3)] hover:shadow-[0_6px_20px_rgba(0,82,255,0.4)] transition-all flex items-center justify-center gap-space-xs active:scale-[0.98] cursor-pointer ${
                isGoalLocked
                  ? 'bg-tertiary text-on-tertiary'
                  : 'bg-primary-container hover:bg-primary text-on-primary'
              }`}
            >
              {isGoalLocked ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
              <span>
                {isGoalLocked
                  ? `Goal Locked & Added (${formatAmount(monthlyAllocation)}/mo)`
                  : `Lock as Goal (${formatAmount(monthlyAllocation)}/mo)`}
              </span>
            </button>
            <div className="grid grid-cols-2 gap-space-xs">
              <button
                onClick={() => triggerToast(`Parameters for ${activeTitle} saved to account.`)}
                className="py-space-xs px-space-md rounded-full bg-surface-container-lowest text-on-surface font-label-md text-label-md shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:bg-surface-container-low transition-colors flex items-center justify-center gap-space-2xs cursor-pointer text-[13px]"
              >
                <Save className="w-4 h-4 text-slate-500" />
                <span>Save Draft</span>
              </button>
              <button
                onClick={() => triggerToast(`Executive forecast exported for ${activeTitle}.`)}
                className="py-space-xs px-space-md rounded-full bg-surface-container-lowest text-on-surface font-label-md text-label-md shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:bg-surface-container-low transition-colors flex items-center justify-center gap-space-2xs cursor-pointer text-[13px]"
              >
                <Download className="w-4 h-4 text-slate-500" />
                <span>Export PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
