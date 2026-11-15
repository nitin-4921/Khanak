import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BRAND_ASSETS } from '../data/initialData';
import { Mail, Lock, User, ArrowRight, ShieldCheck, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const { loginWithGoogle, loginWithEmail, signupWithEmail, loginAsGuest, error, clearError } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleGuestAuth = async () => {
    setLocalError(null);
    clearError();
    setLoading(true);
    try {
      await loginAsGuest();
    } catch (err: any) {
      setLocalError(err?.message || 'Could not start guest session');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!email || !password) {
      setLocalError('Please enter both email and password.');
      return;
    }
    if (isSignUp && !name.trim()) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        await signupWithEmail(email.trim(), password, name.trim());
      } else {
        await loginWithEmail(email.trim(), password);
      }
    } catch (err: any) {
      const code = err?.code || '';
      const msg = err?.message || '';

      if (code === 'auth/email-already-in-use' || msg.includes('already registered')) {
        // Automatically switch user to Sign In mode
        setIsSignUp(false);
        setLocalError('This email is already registered. Switched to Sign In — enter your password or continue with Google.');
      } else {
        setLocalError(msg || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setLocalError(null);
    clearError();
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setLocalError(err?.message || 'Google authentication was cancelled or failed.');
    } finally {
      setLoading(false);
    }
  };

  const activeError = localError || error;
  const isOperationNotAllowed = activeError && (activeError.includes('not enabled') || activeError.includes('operation-not-allowed'));
  const isEmailAlreadyRegistered = activeError && activeError.includes('already registered');

  return (
    <div className="min-h-screen w-full bg-[#FAFAF8] text-[#1E293B] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center gap-2.5 mb-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl shadow-sm">
              ₹
            </div>
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              Khanak
            </span>
          </div>
          <h1 className="text-xl font-semibold text-slate-800">
            {isSignUp ? 'Create your personal wealth ledger' : 'Welcome back to your finances'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isSignUp
              ? 'Each user gets a private, dedicated Firestore financial database.'
              : 'Sign in to access your envelopes, sinking funds, and live cashflow.'}
          </p>
        </div>

        {/* Card Container */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          {/* Google Sign-in Button */}
          <button
            id="google-signin-button"
            type="button"
            onClick={handleGoogleAuth}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-all shadow-xs cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.66-5.17 3.66-9.12z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.13C3.26 21.43 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.58H1.24C.45 8.15 0 9.92 0 12s.45 3.85 1.24 5.42l4.04-3.13z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.57 1.24 6.58l4.04 3.13c.95-2.83 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>{isSignUp ? 'Sign up with Google' : 'Continue with Google'}</span>
          </button>

          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200"></div>
            </div>
            <span className="relative bg-white px-3 text-xs font-medium text-slate-400 uppercase tracking-wider">
              or use email
            </span>
          </div>

          {/* Contextual Alert / Guidance */}
          {activeError && (
            <div
              className={`mb-4 p-3 rounded-xl text-xs flex items-start gap-2 ${
                isEmailAlreadyRegistered
                  ? 'bg-blue-50 border border-blue-200 text-blue-900'
                  : 'bg-rose-50 border border-rose-200 text-rose-700'
              }`}
            >
              {isEmailAlreadyRegistered ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-blue-600 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 leading-relaxed font-medium">{activeError}</div>
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-name-input"
                    type="text"
                    required={isSignUp}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nitin Sharma"
                    className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 transition-all bg-slate-50/50 focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-email-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 transition-all bg-slate-50/50 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-password-input"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 transition-all bg-slate-50/50 focus:bg-white"
                />
              </div>
            </div>

            <button
              id="auth-submit-button"
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Toggle between Login and Signup */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              {isSignUp ? 'Already have an account?' : "Don't have an account yet?"}{' '}
              <button
                id="toggle-auth-mode-button"
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setLocalError(null);
                  clearError();
                }}
                className="font-semibold text-slate-900 hover:underline cursor-pointer ml-1"
              >
                {isSignUp ? 'Log in' : 'Create account'}
              </button>
            </p>

            <div className="mt-4 pt-3 border-t border-slate-100">
              <button
                id="guest-demo-mode-button"
                type="button"
                onClick={handleGuestAuth}
                disabled={loading}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors py-1 px-2 rounded-lg hover:bg-slate-100 cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>🚀 Quick Preview: Explore with Guest Demo Account</span>
              </button>
            </div>
          </div>
        </div>

        {/* Feature badges */}
        <div className="mt-8 grid grid-cols-2 gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2 bg-white/70 p-2.5 rounded-xl border border-slate-200/50">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Zero-trust isolated user documents</span>
          </div>
          <div className="flex items-center gap-2 bg-white/70 p-2.5 rounded-xl border border-slate-200/50">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Gemini Copilot tailored to your cashflow</span>
          </div>
        </div>
      </div>
    </div>
  );
};
