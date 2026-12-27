import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Preferences, Profile } from "@globe/shared";
import { dataErrorMessage } from "./errors";
import { useSession } from "./session";
import { supabase } from "./supabase";

type ProfileState = {
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  save: (patch: {
    display_name?: string;
    username?: string;
    bio?: string;
    photo_id?: string | null;
    preferences?: Preferences;
    onboarded?: boolean;
  }) => Promise<string | null>;
};

const ProfileContext = createContext<ProfileState>({
  profile: null,
  loading: true,
  error: null,
  refresh: async () => {},
  save: async () => "Profile is not ready.",
});

function slugName(name: string, id: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 16);
  const tail = id.replace(/[^a-z0-9]/gi, "").slice(-4) || "trip";
  return `${base || "traveler"}${tail}`.slice(0, 24);
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { session, verified } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!supabase || !session?.user || !verified) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const user = session.user;
    const existing = await supabase
      .from("profiles")
      .select("id, username, display_name, bio, photo_id, preferences, onboarded")
      .eq("id", user.id)
      .maybeSingle();
    if (existing.error) {
      setError(dataErrorMessage(existing.error));
      setProfile(null);
      setLoading(false);
      return;
    }
    if (existing.data) {
      setProfile({
        ...existing.data,
        preferences: (existing.data.preferences ?? {}) as Preferences,
      });
      setError(null);
      setLoading(false);
      return;
    }
    const display = (user.user_metadata?.display_name as string | undefined)?.trim() || user.email?.split("@")[0] || "Traveler";
    const inserted = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        username: slugName(display, user.id),
        display_name: display,
      })
      .select("id, username, display_name, bio, photo_id, preferences, onboarded")
      .maybeSingle();
    if (inserted.error) {
      setError(dataErrorMessage(inserted.error));
      setProfile(null);
    } else if (inserted.data) {
      setProfile({ ...inserted.data, preferences: (inserted.data.preferences ?? {}) as Preferences });
      setError(null);
    }
    setLoading(false);
  }, [session?.user, verified]);

  useEffect(() => {
    refresh().catch((err: unknown) => {
      setError(dataErrorMessage(err));
      setLoading(false);
    });
  }, [refresh]);

  const save = useCallback<ProfileState["save"]>(
    async (patch) => {
      if (!supabase || !session?.user) return "Sign in to save a profile.";
      const username = patch.username?.trim().toLowerCase();
      const update = {
        ...(patch.display_name !== undefined ? { display_name: patch.display_name.trim() || "Traveler" } : {}),
        ...(username ? { username } : {}),
        ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
        ...(patch.photo_id !== undefined ? { photo_id: patch.photo_id } : {}),
        ...(patch.preferences ? { preferences: patch.preferences } : {}),
        ...(patch.onboarded !== undefined ? { onboarded: patch.onboarded } : {}),
        updated_at: new Date().toISOString(),
      };
      const result = await supabase.from("profiles").update(update).eq("id", session.user.id);
      if (result.error) {
        if (/username|duplicate|unique/i.test(result.error.message)) {
          return "That username is already taken. Choose another, or skip to keep the current one.";
        }
        return dataErrorMessage(result.error);
      }
      await refresh();
      return null;
    },
    [refresh, session?.user],
  );

  const value = useMemo(
    () => ({ profile, loading, error, refresh, save }),
    [profile, loading, error, refresh, save],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  return useContext(ProfileContext);
}
