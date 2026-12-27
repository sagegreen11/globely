import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { AuthButton, AuthCopy, AuthField, AuthLink, AuthNotice } from "@/components/AuthControls";
import { Screen } from "@/components/Screen";
import { authRedirectUrl } from "@/lib/auth-redirect";
import { authErrorMessage, normalizeEmail, SUPABASE_NOT_SENT_MESSAGE, SUPABASE_SETUP_MESSAGE, validateEmail } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

export default function VerifyScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const { configured, session } = useSession();
  const [email, setEmail] = useState(typeof params.email === "string" ? params.email : session?.user.email ?? "");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onResend() {
    const nextError = validateEmail(email);
    setEmailError(nextError ?? undefined);
    setNotice(null);
    if (nextError) return;
    if (!configured || !supabase) {
      setNotice(SUPABASE_NOT_SENT_MESSAGE);
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: normalizeEmail(email),
      options: { emailRedirectTo: authRedirectUrl() },
    });
    setBusy(false);
    setNotice(error ? authErrorMessage(error) : "If that email still needs confirmation, a new link is on its way.");
  }

  return (
    <Screen kicker="Globe" title="Confirm your email">
      <AuthCopy>
        Open the confirmation link on this phone. Trips stay closed until the email is confirmed. If the link does not arrive, send it again.
      </AuthCopy>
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
      />
      {notice ? <AuthNotice tone={notice.startsWith("If that email") ? "info" : "error"}>{notice}</AuthNotice> : null}
      <AuthButton label={busy ? "Sending…" : "Send the link again"} onPress={onResend} disabled={busy} />
      <AuthLink href="/(auth)">Back to sign in</AuthLink>
    </Screen>
  );
}
