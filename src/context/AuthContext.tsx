import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, googleProvider } from '../firebase/config';
import { INITIAL_ADMIN_EMAILS } from '../data/defaults';
import { checkIsUserAdminDoc } from '../services/db';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  checkingAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  useEffect(() => {
    let revision = 0;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      const currentRevision = ++revision;
      setUser(nextUser);
      setIsAdmin(false);
      if (!nextUser) {
        setIsAdmin(false);
        setCheckingAdmin(false);
        setAuthReady(true);
        return;
      }

      setCheckingAdmin(true);
      const email = nextUser.email?.toLowerCase() || '';
      const isBootstrapAdmin =
        Boolean(nextUser.emailVerified) && INITIAL_ADMIN_EMAILS.includes(email);
      if (isBootstrapAdmin) {
        setIsAdmin(true);
      } else {
        const hasAdminDoc = await checkIsUserAdminDoc(nextUser.uid).catch(() => false);
        if (currentRevision !== revision) return;
        setIsAdmin(hasAdminDoc);
      }
      setCheckingAdmin(false);
      setAuthReady(true);
    });
    return () => { revision++; unsub(); };
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, authReady, isAdmin, checkingAdmin, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
