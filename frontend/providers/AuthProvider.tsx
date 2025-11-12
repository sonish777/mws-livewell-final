// providers/AuthProvider.tsx
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User
} from "firebase/auth";
import React from "react";
import { auth } from "../lib/firebase";

type Ctx = {
  user: User | null | undefined; // undefined = loading
  signUp(email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
};

const AuthContext = React.createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null | undefined>(undefined);
   const [authReady, setAuthReady] = React.useState(false);

  React.useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u ?? null));
    setAuthReady(true);     
    return () => unsub();
  }, []);

  const value = React.useMemo<Ctx>(() => ({
    user,
    async signUp(email, password) {
      await createUserWithEmailAndPassword(auth, email, password);
    },
    async signIn(email, password) {
      await signInWithEmailAndPassword(auth, email, password);
    },
    async signOut() {
      await signOut(auth);
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
