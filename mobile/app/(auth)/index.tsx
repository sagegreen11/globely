import { useState } from "react";
import { useRouter } from "expo-router";
import { AuthButton, AuthCopy, AuthField, AuthLink, AuthNotice } from "@/components/AuthControls";
import { Screen } from "@/components/Screen";
import { authErrorMessage, hasErrors, normalizeEmail, SUPABASE_NOT_SENT_MESSAGE, SUPABASE_SETUP_MESSAGE, validateSignIn } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

export default function SignInScreen() {
  const router = useRouter();
  const { configured } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const nextErrors = validateSignIn(email, password);
    setErrors(nextErrors);
    setNotice(null);
    if (hasErrors(nextErrors)) return;
    if (!configured || !supabase) {
      setNotice(SUPABASE_NOT_SENT_MESSAGE);
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(email),
      password,
    });
    setBusy(false);
    if (!error) return;

    const message = authErrorMessage(error);
    setNotice(message);
    if (message === "Confirm your email before signing in.") {
      router.push({ pathname: "/(auth)/verify", params: { email: normalizeEmail(email) } });
    }
  }

  return (
    <Screen kicker="Globe" title="Sign in">
      <AuthCopy>Use the email and password for this phone account. Desktop Globe still uses its own host sign-in.</AuthCopy>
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
        returnKeyType="next"
      />
      <AuthField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoComplete="password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      {notice ? <AuthNotice tone="error">{notice}</AuthNotice> : null}
      <AuthButton label={busy ? "Signing in…" : "Sign in"} onPress={onSubmit} disabled={busy} />
      <AuthLink href="/(auth)/sign-up">Create an account</AuthLink>
      <AuthLink href="/(auth)/forgot">Forgot password</AuthLink>
      {!configured ? <AuthLink href="/setup">Back to setup</AuthLink> : null}
    </Screen>
  );
}
