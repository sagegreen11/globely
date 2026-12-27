import { useState } from "react";
import { AuthButton, AuthCopy, AuthField, AuthLink, AuthNotice } from "@/components/AuthControls";
import { Screen } from "@/components/Screen";
import { authRedirectUrl } from "@/lib/auth-redirect";
import { authErrorMessage, normalizeEmail, SUPABASE_NOT_SENT_MESSAGE, SUPABASE_SETUP_MESSAGE, validateEmail } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordScreen() {
  const { configured } = useSession();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const nextError = validateEmail(email);
    setEmailError(nextError ?? undefined);
    setNotice(null);
    setSent(false);
    if (nextError) return;
    if (!configured || !supabase) {
      setNotice(SUPABASE_NOT_SENT_MESSAGE);
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), {
      redirectTo: authRedirectUrl(),
    });
    setBusy(false);
    if (error) {
      setNotice(authErrorMessage(error));
      return;
    }
    setSent(true);
    setNotice("If that email has an account, a recovery link is on its way.");
  }

  return (
    <Screen kicker="Globe" title="Reset your password">
      <AuthCopy>Enter the account email. The recovery link opens Globe so you can choose a new password.</AuthCopy>
      {!configured ? <AuthNotice tone="info">{SUPABASE_SETUP_MESSAGE}</AuthNotice> : null}
      <AuthField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={emailError}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        onSubmitEditing={onSubmit}
      />
      {notice ? <AuthNotice tone={sent ? "info" : "error"}>{notice}</AuthNotice> : null}
      <AuthButton label={busy ? "Sending…" : "Send recovery link"} onPress={onSubmit} disabled={busy} />
      <AuthLink href="/(auth)/reset">I already opened the recovery link</AuthLink>
      <AuthLink href="/(auth)">Back to sign in</AuthLink>
    </Screen>
  );
}
