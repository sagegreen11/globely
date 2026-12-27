import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { isEmailConfirmed } from "./auth";
import { isSupabaseConfigured, supabase } from "./supabase";

type SessionState = {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  verified: boolean;
  passwordRecovery: boolean;
  markPasswordRecovery: () => void;
  clearPasswordRecovery: () => void;
  signOut: () => Promise<string | null>;
};

const SessionContext = createContext<SessionState>({
  configured: false,
  loading: true,
  session: null,
  verified: false,
  passwordRecovery: false,
  markPasswordRecovery: () => {},
  clearPasswordRecovery: () => {},
  signOut: async () => "Supabase is not connected.",
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState(configured);
  const [session, setSession] = useState<Session | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  useEffect(() => {
    if (!configured || !supabase) {
      setLoading(false);
      setSession(null);
      setPasswordRecovery(false);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      setSession(null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setLoading(false);
      if (event === "PASSWORD_RECOVERY") setPasswordRecovery(true);
      if (event === "SIGNED_OUT") setPasswordRecovery(false);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [configured]);

  const value = useMemo<SessionState>(
    () => ({
      configured,
      loading,
      session,
      verified: isEmailConfirmed(session?.user),
      passwordRecovery,
      markPasswordRecovery: () => setPasswordRecovery(true),
      clearPasswordRecovery: () => setPasswordRecovery(false),
      signOut: async () => {
        if (!supabase) return "Supabase is not connected.";
        const { error } = await supabase.auth.signOut();
        return error?.message ?? null;
      },
    }),
    [configured, loading, session, passwordRecovery],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}
