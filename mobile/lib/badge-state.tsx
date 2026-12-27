import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { onBadgeAwarded } from "./badgeEvents";
import {
  newlyEarnedBadges,
  seenBadgeStorageKey,
  unlockNoticeText,
  type BadgeView,
} from "./badges";
import { listBadges } from "./data";
import { dataErrorMessage } from "./errors";
import { useSession } from "./session";
import { supabase } from "./supabase";

type BadgeState = {
  badges: BadgeView[];
  error: string | null;
  loading: boolean;
  notice: string | null;
  dismissNotice: () => void;
  reload: () => Promise<void>;
};

const BadgeContext = createContext<BadgeState>({
  badges: [],
  error: null,
  loading: false,
  notice: null,
  dismissNotice: () => {},
  reload: async () => {},
});

async function readSeen(userId: string): Promise<string[] | null> {
  const raw = await AsyncStorage.getItem(seenBadgeStorageKey(userId));
  if (raw == null) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

async function writeSeen(userId: string, ids: string[]) {
  await AsyncStorage.setItem(seenBadgeStorageKey(userId), JSON.stringify(ids));
}

export function BadgeProvider({ children }: { children: ReactNode }) {
  const { session, verified } = useSession();
  const userId = session?.user.id ?? "";
  const signedIn = Boolean(userId && verified);
  const [badges, setBadges] = useState<BadgeView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const seenRef = useRef<Set<string> | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((title: string) => {
    setNotice(unlockNoticeText(title));
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 4200);
  }, []);

  const reload = useCallback(async () => {
    if (!signedIn || !userId) {
      setBadges([]);
      setError(null);
      setLoading(false);
      seenRef.current = null;
      return;
    }
    setLoading(true);
    try {
      const next = await listBadges(userId);
      setBadges(next);
      setError(null);
      const earnedIds = next.filter((badge) => badge.earned).map((badge) => badge.id);
      if (seenRef.current == null) {
        const stored = await readSeen(userId);
        if (stored == null) {
          seenRef.current = new Set(earnedIds);
          await writeSeen(userId, earnedIds);
        } else {
          seenRef.current = new Set(stored);
        }
      }
      const fresh = newlyEarnedBadges(seenRef.current, next);
      if (fresh.length > 0) {
        showNotice(fresh[0].title);
        for (const badge of fresh) seenRef.current.add(badge.id);
        await writeSeen(userId, [...seenRef.current]);
      }
    } catch (err) {
      setError(dataErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [showNotice, signedIn, userId]);

  useEffect(() => {
    reload().catch(() => undefined);
  }, [reload]);

  useEffect(() => {
    const stop = onBadgeAwarded(() => {
      reload().catch(() => undefined);
    });
    return stop;
  }, [reload]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") reload().catch(() => undefined);
    });
    return () => sub.remove();
  }, [reload]);

  useEffect(() => {
    if (!supabase || !signedIn || !userId) return;
    const channel = supabase
      .channel(`user-badges-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "user_badges", filter: `user_id=eq.${userId}` },
        () => {
          reload().catch(() => undefined);
        },
      )
      .subscribe();
    return () => {
      supabase?.removeChannel(channel);
    };
  }, [reload, signedIn, userId]);

  useEffect(() => {
    return () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  const value = useMemo<BadgeState>(
    () => ({
      badges,
      error,
      loading,
      notice,
      dismissNotice: () => setNotice(null),
      reload,
    }),
    [badges, error, loading, notice, reload],
  );

  return <BadgeContext.Provider value={value}>{children}</BadgeContext.Provider>;
}

export function useBadges() {
  return useContext(BadgeContext);
}
