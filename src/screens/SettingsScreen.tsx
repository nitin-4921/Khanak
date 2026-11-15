import React, { useState } from 'react';
import { CurrencyType } from '../types';
import { useAuth } from '../context/AuthContext';
import { getEffectiveAvatarUrl, NEUTRAL_AVATAR, MALE_CARTOON_AVATAR, FEMALE_CARTOON_AVATAR } from '../utils/avatar';
import { LogOut, User, Check, Edit2 } from 'lucide-react';

interface SettingsScreenProps {
  currency: CurrencyType;
  onChangeCurrency: (c: CurrencyType) => void;
  onOpenVaultModal: () => void;
  onOpenAdminPortal?: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  currency,
  onChangeCurrency,
  onOpenVaultModal,
  onOpenAdminPortal,
}) => {
  const { user, profile, logout, updateProfileData } = useAuth();
  const displayName = (profile?.name || user?.displayName || '').replace(/^(Dhriti|Financier)$/, '') || 'User';
  const displayEmail = profile?.email || user?.email || 'user@khanak.local';
  const currentGender = profile?.gender || 'unspecified';

  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(displayName);
  const [isSavingName, setIsSavingName] = useState(false);

  const avatarUrl = getEffectiveAvatarUrl({
    photoURL: profile?.photoURL || user?.photoURL,
    gender: currentGender,
    name: displayName,
  });

  const handleSaveName = async () => {
    const clean = editedName.trim();
    if (!clean) return;
    setIsSavingName(true);
    try {
      await updateProfileData({ name: clean });
      setIsEditingName(false);
      triggerToast('Name updated successfully.');
    } catch {
      triggerToast('Failed to update name.');
    } finally {
      setIsSavingName(false);
    }
  };

  const handleSelectGender = async (gender: 'male' | 'female' | 'other' | 'unspecified') => {
    try {
      await updateProfileData({ gender });
      triggerToast('Avatar style updated.');
    } catch {
      triggerToast('Failed to update avatar.');
    }
  };

  const [impulseDelay, setImpulseDelay] = useState(72);
  const [emergencyBuffer, setEmergencyBuffer] = useState(6.0);
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [autoReconcile, setAutoReconcile] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const feeds = [
    { name: 'HDFC Bank Salary Account', type: 'Open Banking API', status: 'Connected', lastSync: '12m ago' },
    { name: 'Zerodha Kite Investments', type: 'Brokerage Bridge', status: 'Connected', lastSync: 'Just now' },
    { name: 'Stripe International USD', type: 'Merchant Wire', status: 'Connected', lastSync: '1h ago' },
    { name: 'ICICI Liquid Direct Plan', type: 'Reserve Vault', status: 'Active', lastSync: '4m ago' },
  ];

  return (
    <div className="flex flex-col w-full gap-space-xl">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#111111] text-surface-container-lowest px-4 py-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <span className="material-symbols-outlined text-tertiary-fixed text-[22px]">check_circle</span>
          <span className="font-label-md text-sm">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-space-2xs">
        <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-outline uppercase tracking-wider text-[11px]">
          <span>Preferences</span>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-primary font-semibold">Settings & Vault</span>
        </div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
          System Settings & Vault Configuration
        </h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant text-[13px]">
          Manage encryption parameters, linked financial institutions, and behavioral algorithmic guardrails.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-bento-desktop">
        {/* Left Col: Profile & Feeds (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-space-bento-desktop">
          {/* Profile Card */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-space-md">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-space-md">
              <div className="flex items-center gap-space-md">
                <img
                  alt={displayName}
                  src={avatarUrl}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = NEUTRAL_AVATAR;
                  }}
                  className="w-16 h-16 rounded-full object-cover ring-2 ring-primary/20 shadow-md"
                />
                <div>
                  <div className="flex items-center gap-2">
                    {isEditingName ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editedName}
                          onChange={(e) => setEditedName(e.target.value)}
                          className="px-2.5 py-1 text-sm font-bold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                          placeholder="Enter your name"
                        />
                        <button
                          onClick={handleSaveName}
                          disabled={isSavingName}
                          className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                          title="Save name"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setEditedName(displayName);
                            setIsEditingName(false);
                          }}
                          className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
                          {displayName}
                        </h3>
                        <button
                          onClick={() => {
                            setEditedName(displayName);
                            setIsEditingName(true);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 transition-colors"
                          title="Edit name"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-primary-container/10 text-primary font-label-sm font-bold text-[10px]">
                      Pro Tier III
                    </span>
                  </div>
                  <span className="font-body-sm text-sm text-outline">{displayEmail}</span>
                  <div className="flex items-center gap-1 mt-1 text-[11px] text-tertiary font-semibold">
                    <span className="material-symbols-outlined text-[14px]">verified</span>
                    <span>Firestore Isolated Ledger</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => triggerToast('Profile credentials synced with cloud database.')}
                  className="px-4 py-2 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-xs font-semibold transition-colors cursor-pointer"
                >
                  Sync Data
                </button>
                <button
                  onClick={async () => {
                    await logout();
                  }}
                  className="px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-label-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>

            {/* Avatar Style & Gender Selection */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-600 mr-1">Avatar Appearance:</span>
              {user?.photoURL && (
                <button
                  onClick={() => handleSelectGender('unspecified')}
                  className={`px-3 py-1.5 rounded-xl border font-medium transition-all ${
                    !profile?.gender || profile.gender === 'unspecified'
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Google Photo
                </button>
              )}
              <button
                onClick={() => handleSelectGender('male')}
                className={`px-3 py-1.5 rounded-xl border font-medium transition-all flex items-center gap-1.5 ${
                  currentGender === 'male'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>Male (Cartoon)</span>
              </button>
              <button
                onClick={() => handleSelectGender('female')}
                className={`px-3 py-1.5 rounded-xl border font-medium transition-all flex items-center gap-1.5 ${
                  currentGender === 'female'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>Female (Cartoon)</span>
              </button>
              <button
                onClick={() => handleSelectGender('other')}
                className={`px-3 py-1.5 rounded-xl border font-medium transition-all flex items-center gap-1.5 ${
                  currentGender === 'other' || (!user?.photoURL && currentGender === 'unspecified')
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>Neutral</span>
              </button>
            </div>
          </div>

          {/* Connected Feeds */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Connected Banking Feeds & Open APIs
                </h3>
                <span className="font-body-sm text-body-sm text-outline text-[12px]">
                  Encrypted via AES-256 tokenization
                </span>
              </div>
              <button
                onClick={() => triggerToast('Syncing all 4 banking endpoints...')}
                className="flex items-center gap-1 text-primary font-label-md text-xs font-semibold hover:underline cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">sync</span>
                <span>Sync All</span>
              </button>
            </div>

            <div className="flex flex-col gap-space-xs">
              {feeds.map((feed) => (
                <div
                  key={feed.name}
                  className="p-3.5 rounded-xl bg-surface-container-low flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-surface-container text-primary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[18px]">account_balance</span>
                    </div>
                    <div>
                      <span className="font-label-md text-sm font-bold text-on-surface block">
                        {feed.name}
                      </span>
                      <span className="text-[11px] text-outline">
                        {feed.type} • Last sync: {feed.lastSync}
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-tertiary-container/20 text-tertiary font-label-sm text-[11px] font-bold">
                    {feed.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Vault & Guardrails (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-space-bento-desktop">
          {/* Vault Security Card */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-tertiary text-[22px]">shield</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Security Enclave
                </h3>
              </div>
              <button
                onClick={onOpenVaultModal}
                className="text-primary text-xs font-semibold hover:underline cursor-pointer"
              >
                Audit Specs
              </button>
            </div>

            <div className="p-3 rounded-xl bg-tertiary-fixed/15 flex items-center justify-between">
              <div>
                <span className="font-label-md text-xs font-bold text-on-surface block">
                  Hardware AES-256 Storage
                </span>
                <span className="text-[11px] text-tertiary font-semibold">
                  Zero plain-text financial credentials
                </span>
              </div>
              <span className="material-symbols-outlined text-tertiary text-[20px]">verified_user</span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-outline-variant/20 text-sm">
              <span className="text-on-surface font-medium">Biometric Unlock (FaceID / TouchID)</span>
              <input
                type="checkbox"
                checked={biometricEnabled}
                onChange={(e) => setBiometricEnabled(e.target.checked)}
                className="w-4 h-4 accent-primary rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between py-2 text-sm">
              <span className="text-on-surface font-medium">Auto-Reconcile Overnight</span>
              <input
                type="checkbox"
                checked={autoReconcile}
                onChange={(e) => setAutoReconcile(e.target.checked)}
                className="w-4 h-4 accent-primary rounded cursor-pointer"
              />
            </div>
          </div>

          {/* Behavioral Guardrail Parameters */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-space-md">
            <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Behavioral Guardrails
            </h3>

            {/* Currency Selector */}
            <div className="flex flex-col gap-1.5">
              <label className="font-label-sm text-outline text-xs">Primary Reporting Currency</label>
              <div className="grid grid-cols-3 gap-2">
                {(['INR', 'USD', 'EUR'] as CurrencyType[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      onChangeCurrency(c);
                      triggerToast(`Currency updated to ${c}`);
                    }}
                    className={`py-2 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                      currency === c
                        ? 'bg-primary-container text-on-primary shadow-xs'
                        : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    {c} {c === 'INR' ? '₹' : c === 'USD' ? '$' : '€'}
                  </button>
                ))}
              </div>
            </div>

            {/* Impulse Delay Threshold */}
            <div className="flex flex-col gap-1 pt-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-on-surface">Impulse Delay (Purchases &gt; ₹10k)</span>
                <span className="font-mono text-primary font-bold">{impulseDelay} Hours</span>
              </div>
              <input
                type="range"
                min={24}
                max={120}
                step={24}
                value={impulseDelay}
                onChange={(e) => setImpulseDelay(parseInt(e.target.value, 10))}
                className="w-full accent-primary h-2 bg-surface-container rounded-lg cursor-pointer"
              />
              <span className="text-[11px] text-outline">
                Enforces a mandatory cooling-off period before locking high-ticket orders.
              </span>
            </div>

            {/* Emergency Runway Buffer */}
            <div className="flex flex-col gap-1 pt-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-on-surface">Protected Runway Target</span>
                <span className="font-mono text-tertiary font-bold">{emergencyBuffer.toFixed(1)} Months</span>
              </div>
              <input
                type="range"
                min={3}
                max={12}
                step={0.5}
                value={emergencyBuffer}
                onChange={(e) => setEmergencyBuffer(parseFloat(e.target.value))}
                className="w-full accent-tertiary h-2 bg-surface-container rounded-lg cursor-pointer"
              />
              <span className="text-[11px] text-outline">
                The simulator will forbid drawdown that breaches this baseline.
              </span>
            </div>

            {/* Admin Console Card */}
            {onOpenAdminPortal && (
              <div className="mt-4 p-4 rounded-2xl bg-slate-900 border border-slate-800 text-white flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="font-bold text-xs tracking-tight">Platform Administration</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    RBAC
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Access the Khanak Administrative Console to monitor multi-tenant transactions, user records, and platform health.
                </p>
                <button
                  type="button"
                  onClick={onOpenAdminPortal}
                  className="mt-1 w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors cursor-pointer text-center"
                >
                  Launch Admin Console
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
