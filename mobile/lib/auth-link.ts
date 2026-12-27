import type { EmailOtpType } from "@supabase/supabase-js";
import { readAuthLink } from "./auth-link-parse";
import { supabase } from "./supabase";

export type AuthLinkResult = {
  recovery: boolean;
  error: string | null;
};

export { readAuthLink };

export async function completeAuthLink(url: string): Promise<AuthLinkResult> {
  if (!supabase) {
    return { recovery: false, error: "Supabase is not connected, so this email link cannot be finished." };
  }

  const link = readAuthLink(url);
  if (link.error) return { recovery: link.type === "recovery", error: link.error };

  if (link.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(link.code);
    return { recovery: link.type === "recovery", error: error?.message ?? null };
  }

  if (link.accessToken && link.refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: link.accessToken,
      refresh_token: link.refreshToken,
    });
    return { recovery: link.type === "recovery", error: error?.message ?? null };
  }

  const type = link.type as EmailOtpType | null;
  if (link.tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type });
    return { recovery: type === "recovery", error: error?.message ?? null };
  }

  return { recovery: false, error: "This email link is missing its sign-in code." };
}
