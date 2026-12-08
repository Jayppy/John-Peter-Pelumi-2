import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../config/firebase';
import { ensureAdminRecord } from '../services/firestoreService';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  loginWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        try {
          const verifiedAdmin = await ensureAdminRecord();
          setIsAdmin(verifiedAdmin);
        } catch (err) {
          setIsAdmin(false);
          setAuthError(
            err instanceof Error ? err.message : 'Unable to verify administrator access.'
          );
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loginWithGoogle = async (): Promise<boolean> => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setUser(cred.user);
      const ok = await ensureAdminRecord();
      setIsAdmin(ok);
      if (!ok) {
        setAuthError(
          'This Google account is not authorized as an administrator for this platform.'
        );
        return false;
      }
      return true;
    } catch (err) {
      const code = (err as { code?: string } | null)?.code || '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `This domain (${window.location.hostname}) is not authorized in Firebase Authentication. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'The Google Sign-In popup was blocked by your browser. Please allow popups for this site and try again.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in was cancelled before completing Google authentication.');
      } else {
        const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
        setAuthError(msg);
      }
      return false;
    }
  };

  const logout = async (): Promise<void> => {
    await signOut(auth);
    setIsAdmin(false);
    setAuthError(null);
  };

  return (
    <AuthContext.Provider value={{ user, authReady, isAdmin, authError, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
