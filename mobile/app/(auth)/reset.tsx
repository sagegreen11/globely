import { useState } from "react";
import { AuthButton, AuthCopy, AuthField, AuthLink, AuthNotice } from "@/components/AuthControls";
import { Screen } from "@/components/Screen";
import { authErrorMessage, hasErrors, SUPABASE_NOT_SENT_MESSAGE, SUPABASE_SETUP_MESSAGE, validateReset } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordScreen() {
  const { configured, session, clearPasswordRecovery } = useSession();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    const nextErrors = validateReset(password, confirm);
    setErrors(nextErrors);
    setNotice(null);
    if (hasErrors(nextErrors)) return;
    if (!configured || !supabase) {
      setNotice(SUPABASE_NOT_SENT_MESSAGE);
      return;
    }
    if (!session) {
      setNotice("Open the recovery link from your email on this device, then set the new password.");
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setNotice(authErrorMessage(error));
      return;
    }
    clearPasswordRecovery();
  }

  return (
    <Screen kicker="Globe" title="Choose a new password">
      <AuthCopy>Use at least 8 characters, with a letter and a number. The recovery link has to be opened on this device first.</AuthCopy>
      {!configured ? <AuthNotice tone="info">{SUPABASE_SETUP_MESSAGE}</AuthNotice> : null}
      <AuthField
        label="New password"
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
      <AuthButton label={busy ? "Saving…" : "Save new password"} onPress={onSubmit} disabled={busy} />
      <AuthLink href="/(auth)">Back to sign in</AuthLink>
    </Screen>
  );
}
