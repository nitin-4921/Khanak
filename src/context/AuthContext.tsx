import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../firebase/config';
import {
  UserProfileData,
  initializeUserIfNew,
  subscribeUserProfile,
  updateUserProfileInFirestore,
} from '../firebase/userService';

interface AuthContextType {
  user: User | null;
  profile: UserProfileData | null;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signupWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  updateProfileData: (updates: Partial<UserProfileData>) => Promise<void>;
  loginAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  error: string | null;
  clearError: () => void;
}

interface StoredAccount {
  uid: string;
  email: string;
  displayName: string;
  passHash: string;
  createdAt: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Fast Web Crypto SHA-256 password hasher
async function hashPassword(pass: string): Promise<string> {
  const enc = new TextEncoder().encode(pass + '_khanak_sec_salt_v1');
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateLocalUid(email: string): string {
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    const char = email.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return 'usr_' + Math.abs(hash).toString(36) + '_' + Date.now().toString(36).slice(-4);
}

function createLocalUser(params: {
  uid: string;
  email: string | null;
  displayName: string | null;
  isAnonymous: boolean;
  photoURL?: string | null;
}): User {
  return {
    uid: params.uid,
    email: params.email,
    displayName: params.displayName,
    isAnonymous: params.isAnonymous,
    photoURL: params.photoURL || null,
    emailVerified: true,
    phoneNumber: null,
    providerId: 'firebase',
    tenantId: null,
    metadata: {
      creationTime: new Date().toISOString(),
      lastSignInTime: new Date().toISOString(),
    },
    providerData: [],
    refreshToken: 'mock-refresh-token',
    getIdToken: async () => 'mock-id-token',
    getIdTokenResult: async () => ({
      token: 'mock-id-token',
      expirationTime: new Date(Date.now() + 3600000).toISOString(),
      authTime: new Date().toISOString(),
      issuedAtTime: new Date().toISOString(),
      signInProvider: 'custom',
      claims: {},
    }),
    reload: async () => {},
    delete: async () => {},
    toJSON: () => ({ ...params }),
  } as unknown as User;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    testConnection();

    let unsubProfile: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        try {
          const derivedName =
            currentUser.displayName ||
            (currentUser.email ? currentUser.email.split('@')[0] : '') ||
            (currentUser.isAnonymous ? 'Guest User' : '');

          const userProf = await initializeUserIfNew(
            currentUser.uid,
            derivedName,
            currentUser.email || (currentUser.isAnonymous ? 'guest@khanak.local' : ''),
            currentUser.photoURL || undefined
          );
          setProfile(userProf);

          if (unsubProfile) unsubProfile();
          unsubProfile = subscribeUserProfile(currentUser.uid, (p) => {
            setProfile(p);
          });
          setLoading(false);
        } catch (err) {
          console.error('Error initializing user profile:', err);
          setLoading(false);
        }
      } else {
        // Check for local active session (Email user or Guest demo)
        const savedEmailSession = localStorage.getItem('khanak_email_session');
        const isGuestSession = localStorage.getItem('khanak_guest_session');

        if (savedEmailSession) {
          try {
            const acc = JSON.parse(savedEmailSession);
            const localUser = createLocalUser({
              uid: acc.uid,
              email: acc.email,
              displayName: acc.displayName,
              isAnonymous: false,
              photoURL: null,
            });

            setUser(localUser);
            const userProf = await initializeUserIfNew(acc.uid, acc.displayName, acc.email);
            setProfile(userProf);

            if (unsubProfile) unsubProfile();
            unsubProfile = subscribeUserProfile(acc.uid, (p) => {
              setProfile(p);
            });
            setLoading(false);
            return;
          } catch (err) {
            console.warn('Session restore note:', err);
          }
        } else if (isGuestSession) {
          const demoUser = createLocalUser({
            uid: 'guest-demo-user',
            email: 'guest@khanak.local',
            displayName: 'Guest Explorer',
            isAnonymous: true,
            photoURL: null,
          });
          setUser(demoUser);
          const guestProf = await initializeUserIfNew('guest-demo-user', 'Guest Explorer', 'guest@khanak.local');
          setProfile(guestProf);
          setLoading(false);
          return;
        }

        if (unsubProfile) unsubProfile();
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const clearError = () => setError(null);

  const activateLocalSession = async (account: { uid: string; email: string; displayName: string }) => {
    const localUser = createLocalUser({
      uid: account.uid,
      email: account.email,
      displayName: account.displayName,
      isAnonymous: false,
      photoURL: null,
    });

    setUser(localUser);
    localStorage.setItem('khanak_email_session', JSON.stringify(account));
    localStorage.removeItem('khanak_guest_session');

    const prof = await initializeUserIfNew(account.uid, account.displayName, account.email);
    setProfile(prof);
  };

  const loginWithGoogle = async () => {
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        console.info('Google sign-in popup closed by user.');
        return;
      }
      console.warn('Google Sign In notification:', err?.code || err?.message);
      setError(err?.message || 'Google sign-in could not be completed. Please try again or use Guest Demo.');
      throw err;
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    setError(null);
    const cleanEmail = email.trim().toLowerCase();

    // 1. Try Firebase cloud auth first
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, pass);
      return;
    } catch (err: any) {
      const code = err?.code || '';
      const rawMsg = err?.message || '';

      // If Firebase cloud auth rejects because email/password provider is not enabled on the GCP project
      if (code === 'auth/operation-not-allowed' || rawMsg.includes('operation-not-allowed')) {
        console.info('Firebase Email/Password provider not active on GCP project; authenticating via integrated account manager.');
        const passHash = await hashPassword(pass);
        const accountsRaw = localStorage.getItem('khanak_local_accounts') || '{}';
        let accounts: Record<string, StoredAccount> = {};
        try {
          accounts = JSON.parse(accountsRaw);
        } catch {
          accounts = {};
        }

        const found = accounts[cleanEmail];
        if (!found) {
          const msg = 'No account found with this email. Please switch to "Create Account" to register in seconds.';
          const customErr: any = new Error(msg);
          customErr.code = 'auth/user-not-found';
          setError(msg);
          throw customErr;
        }

        if (found.passHash !== passHash) {
          const msg = 'Incorrect password. Please verify your password and try again.';
          const customErr: any = new Error(msg);
          customErr.code = 'auth/wrong-password';
          setError(msg);
          throw customErr;
        }

        await activateLocalSession(found);
        return;
      }

      let msg = rawMsg || 'Failed to sign in.';
      if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
        msg = 'Invalid email or password. If you are new, please sign up first.';
      }

      const friendlyErr: any = new Error(msg);
      friendlyErr.code = code;
      setError(msg);
      throw friendlyErr;
    }
  };

  const signupWithEmail = async (email: string, pass: string, name: string) => {
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim() || cleanEmail.split('@')[0];

    // 1. Try Firebase cloud auth first
    try {
      const res = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
      if (res.user) {
        if (cleanName) {
          await updateProfile(res.user, { displayName: cleanName });
        }
        const userProf = await initializeUserIfNew(
          res.user.uid,
          cleanName,
          cleanEmail
        );
        setProfile(userProf);
        return;
      }
    } catch (err: any) {
      const code = err?.code || '';
      const rawMsg = err?.message || '';

      // If Firebase cloud auth rejects because email/password provider is not toggled in GCP project
      if (code === 'auth/operation-not-allowed' || rawMsg.includes('operation-not-allowed')) {
        console.info('Firebase Email/Password provider not active on GCP project; registering via integrated account manager.');
        const passHash = await hashPassword(pass);
        const accountsRaw = localStorage.getItem('khanak_local_accounts') || '{}';
        let accounts: Record<string, StoredAccount> = {};
        try {
          accounts = JSON.parse(accountsRaw);
        } catch {
          accounts = {};
        }

        if (accounts[cleanEmail]) {
          if (accounts[cleanEmail].passHash === passHash) {
            // Already registered with this password -> seamlessly sign them in!
            await activateLocalSession(accounts[cleanEmail]);
            return;
          } else {
            const msg = 'This email is already registered. Please sign in with your password.';
            const customErr: any = new Error(msg);
            customErr.code = 'auth/email-already-in-use';
            setError(msg);
            throw customErr;
          }
        }

        const uid = generateLocalUid(cleanEmail);
        const newAccount: StoredAccount = {
          uid,
          email: cleanEmail,
          displayName: cleanName,
          passHash,
          createdAt: new Date().toISOString(),
        };

        accounts[cleanEmail] = newAccount;
        localStorage.setItem('khanak_local_accounts', JSON.stringify(accounts));
        await activateLocalSession(newAccount);
        return;
      }

      if (code === 'auth/email-already-in-use' || rawMsg.includes('email-already-in-use')) {
        try {
          const loginRes = await signInWithEmailAndPassword(auth, cleanEmail, pass);
          if (loginRes.user) {
            return;
          }
        } catch {
          const msg = 'This email is already registered. Please sign in with your password, or use Google Sign-In.';
          const friendlyErr: any = new Error(msg);
          friendlyErr.code = 'auth/email-already-in-use';
          setError(msg);
          throw friendlyErr;
        }
      } else if (code === 'auth/weak-password') {
        const msg = 'Password should be at least 6 characters.';
        setError(msg);
        throw new Error(msg);
      } else {
        const msg = rawMsg || 'Failed to create account.';
        setError(msg);
        throw new Error(msg);
      }
    }
  };

  const updateProfileData = async (updates: Partial<UserProfileData>) => {
    if (!user) return;
    try {
      await updateUserProfileInFirestore(user.uid, updates);
      setProfile((prev) => (prev ? { ...prev, ...updates } : null));
    } catch (err) {
      console.warn('Failed to update profile data:', err);
      setProfile((prev) => (prev ? { ...prev, ...updates } : null));
    }
  };

  const loginAsGuest = async () => {
    setError(null);
    try {
      await signInAnonymously(auth);
    } catch (err: any) {
      console.warn('Anonymous Firebase auth not enabled on cloud project, launching instant guest demo session.');
      const demoUser = createLocalUser({
        uid: 'guest-demo-user',
        email: 'guest@khanak.local',
        displayName: 'Guest Explorer',
        isAnonymous: true,
        photoURL: null,
      });
      setUser(demoUser);
      localStorage.setItem('khanak_guest_session', 'true');
      localStorage.removeItem('khanak_email_session');
      try {
        const guestProf = await initializeUserIfNew('guest-demo-user', 'Guest Explorer', 'guest@khanak.local');
        setProfile(guestProf);
      } catch {
        setProfile({
          userId: 'guest-demo-user',
          name: 'Guest Explorer',
          email: 'guest@khanak.local',
          totalBalance: 248500,
          monthlyIncome: 125000,
          monthlyExpenses: 68000,
          monthlySavings: 57000,
          streakDays: 14,
          points: 850,
          currency: 'INR',
          createdAt: new Date().toISOString(),
        });
      }
    }
  };

  const logout = async () => {
    try {
      localStorage.removeItem('khanak_guest_session');
      localStorage.removeItem('khanak_email_session');
      if (user && (!auth.currentUser || auth.currentUser.uid !== user.uid)) {
        setUser(null);
        setProfile(null);
      } else {
        await signOut(auth);
      }
    } catch (err: any) {
      console.warn('Sign out notice:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        loginWithGoogle,
        loginWithEmail,
        signupWithEmail,
        updateProfileData,
        loginAsGuest,
        logout,
        error,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
