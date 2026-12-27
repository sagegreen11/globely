import { useEffect } from "react";
import { useRouter, type Href } from "expo-router";
import { AuthCopy } from "@/components/AuthControls";
import { Screen } from "@/components/Screen";
import ResetPasswordScreen from "@/app/(auth)/reset";
import SignInScreen from "@/app/(auth)";
import VerifyScreen from "@/app/(auth)/verify";
import SetupScreen from "@/components/SetupScreen";
import { signedInDestination } from "@/lib/launchPath";
import { useSession } from "@/lib/session";
import * as Linking from "expo-linking";

export function LaunchScreen() {
  const router = useRouter();
  const { configured, session, verified, passwordRecovery } = useSession();
  const signedIn = configured && !!session && verified && !passwordRecovery;

  useEffect(() => {
    if (!signedIn) return;
    const current = signedInDestination();
    if (current !== "/(app)") {
      router.replace(current as Href);
      return;
    }
    let active = true;
    Linking.getInitialURL()
      .then((url) => {
        if (!active) return;
        router.replace(signedInDestination(url) as Href);
      })
      .catch(() => {
        if (active) router.replace("/(app)");
      });
    return () => {
      active = false;
    };
  }, [router, signedIn]);

  if (!configured) return <SetupScreen />;
  if (passwordRecovery) return <ResetPasswordScreen />;
  if (session && !verified) return <VerifyScreen />;
  if (signedIn) {
    return (
      <Screen kicker="Globe" title="Opening your trips">
        <AuthCopy>Opening Home, Places, Trips, Notes, and You.</AuthCopy>
      </Screen>
    );
  }
  return <SignInScreen />;
}
