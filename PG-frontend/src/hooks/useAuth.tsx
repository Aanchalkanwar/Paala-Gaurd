import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { auth, type SignUpOutcome } from "@/services/auth";
import type { AuthUser } from "@/types";

export const LANGUAGES = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिन्दी (Hindi)" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "mr-IN", label: "मराठी (Marathi)" },
  { code: "te-IN", label: "తెలుగు (Telugu)" },
] as const;

const LANGUAGE_KEY = "paala.language";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  language: string;
  setLanguage: (code: string) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<SignUpOutcome>;
  confirmSignUp: (email: string, code: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguageState] = useState("en-IN");

  useEffect(() => {
    const saved = window.localStorage.getItem(LANGUAGE_KEY);
    if (saved) setLanguageState(saved);
    let active = true;
    auth.getCurrentUser().then((current) => {
      if (!active) return;
      setUser(current);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback((code: string) => {
    setLanguageState(code);
    window.localStorage.setItem(LANGUAGE_KEY, code);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      language,
      setLanguage,
      signIn: async (email, password) => setUser(await auth.signIn(email, password)),
      signUp: async (name, email, password) => {
        const outcome = await auth.signUp(name, email, password);
        if (outcome.status === "signed-in") setUser(await auth.getCurrentUser());
        return outcome;
      },
      confirmSignUp: async (email, code, password) => {
        await auth.confirmSignUp(email, code, password);
        setUser(await auth.getCurrentUser());
      },
      signOut: async () => {
        await auth.signOut();
        setUser(null);
      },
    }),
    [user, loading, language, setLanguage],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
