import { useState } from "react";
import { useRouter } from "expo-router";
import { AuthButton, AuthCopy, AuthField, AuthLink, AuthNotice } from "@/components/AuthControls";
import { Screen } from "@/components/Screen";
import { authRedirectUrl } from "@/lib/auth-redirect";
import {
  authErrorMessage,
  hasErrors,
  normalizeEmail,
  SUPABASE_NOT_SENT_MESSAGE,
  SUPABASE_SETUP_MESSAGE,
  validateSignUp,
} from "@/lib/auth";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

export default function SignUpScreen() {
  const router = useRouter();
  const { configured } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirm?: string }>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const nextErrors = validateSignUp(email, password, confirm);
    setErrors(nextErrors);
    setNotice(null);
    if (hasErrors(nextErrors)) return;
    if (!configured || !supabase) {
      setNotice(SUPABASE_NOT_SENT_MESSAGE);
      return;
    }

    setBusy(true);
    const normalized = normalizeEmail(email);
    const { data, error } = await supabase.auth.signUp({
      email: normalized,
      password,
      options: { emailRedirectTo: authRedirectUrl() },
    });
    setBusy(false);
    if (error) {
      setNotice(authErrorMessage(error));
      return;
    }
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setNotice("An account with this email already exists. Sign in or reset the password.");
      return;
    }
    if (!data.session) {
      router.replace({ pathname: "/(auth)/verify", params: { email: normalized } });
    }
  }

  return (
    <Screen kicker="Globe" title="Create an account">
      <AuthCopy>Registration uses email and a password. After you sign up, confirm the email before trips open.</AuthCopy>
      {!configured ? <AuthNotice tone="info">{SUPABASE_SETUP_MESSAGE}</AuthNotice> : null}
      <AuthField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <AuthField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <AuthField
        label="Confirm password"
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={onSubmit}
      />
      {notice ? <AuthNotice tone="error">{notice}</AuthNotice> : null}
      <AuthButton label={busy ? "Creating account…" : "Create account"} onPress={onSubmit} disabled={busy} />
      <AuthLink href="/(auth)">Already have an account? Sign in</AuthLink>
    </Screen>
  );
}
