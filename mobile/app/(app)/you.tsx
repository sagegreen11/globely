import { useState } from "react";
import { AuthButton, AuthCopy, AuthNotice } from "@/components/AuthControls";
import { Screen } from "@/components/Screen";
import { authErrorMessage } from "@/lib/auth";
import { useSession } from "@/lib/session";

export default function YouScreen() {
  const { session, signOut } = useSession();
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSignOut() {
    setBusy(true);
    setNotice(null);
    const error = await signOut();
    setBusy(false);
    if (error) setNotice(authErrorMessage(error));
  }

  return (
    <Screen kicker="You" title="Profile">
      <AuthCopy>
        {session?.user.email ? `Signed in as ${session.user.email}.` : "No phone session is saved on this device."}
      </AuthCopy>
      <AuthCopy>Profile editing comes after this account slice. Signing out ends the session saved on this device.</AuthCopy>
      {notice ? <AuthNotice tone="error">{notice}</AuthNotice> : null}
      <AuthButton label={busy ? "Signing out…" : "Sign out"} onPress={onSignOut} disabled={busy} />
    </Screen>
  );
}
