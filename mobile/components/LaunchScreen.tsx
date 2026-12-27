import { useEffect } from "react";
import { useRouter } from "expo-router";
import { AuthCopy } from "@/components/AuthControls";
import { Screen } from "@/components/Screen";
import ResetPasswordScreen from "@/app/(auth)/reset";
import SignInScreen from "@/app/(auth)";
import VerifyScreen from "@/app/(auth)/verify";
import SetupScreen from "@/components/SetupScreen";
import { useSession } from "@/lib/session";

export function LaunchScreen() {
  const router = useRouter();
  const { configured, session, verified, passwordRecovery } = useSession();
  const signedIn = configured && !!session && verified && !passwordRecovery;

  useEffect(() => {
    if (signedIn) router.replace("/(app)");
  }, [router, signedIn]);

  if (!configured) return <SetupScreen />;
  if (passwordRecovery) return <ResetPasswordScreen />;
  if (session && !verified) return <VerifyScreen />;
  if (signedIn) {
    return (
      <Screen kicker="Globe" title="Opening your trips">
        <AuthCopy>The signed-in tabs are opening.</AuthCopy>
      </Screen>
    );
  }
  return <SignInScreen />;
}
