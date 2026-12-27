import { useEffect, useState } from "react";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Platform } from "react-native";
import { AuthCopy, AuthLink, AuthNotice } from "@/components/AuthControls";
import { Screen } from "@/components/Screen";
import { authErrorMessage } from "@/lib/auth";
import { completeAuthLink } from "@/lib/auth-link";
import { useSession } from "@/lib/session";

export default function AuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { markPasswordRecovery } = useSession();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function finish(url: string | null) {
      const current = Platform.OS === "web" && typeof window !== "undefined" ? window.location.href : url;
      if (!current) {
        if (active) setNotice("This email link is missing its sign-in code.");
        return;
      }
      const resultUrl = current.includes("code=") || current.includes("access_token=") || current.includes("token_hash=") || current.includes("error")
        ? current
        : url;
      if (!resultUrl) {
        if (active) setNotice("This email link is missing its sign-in code.");
        return;
      }
      const result = await completeAuthLink(resultUrl);
      if (!active) return;
      if (result.error) {
        setNotice(authErrorMessage(result.error));
        return;
      }
      if (result.recovery) {
        markPasswordRecovery();
        router.replace("/(auth)/reset");
        return;
      }
      router.replace("/");
    }

    Linking.getInitialURL().then((url) => finish(url));
    const subscription = Linking.addEventListener("url", ({ url }) => {
      finish(url);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [markPasswordRecovery, params, router]);

  return (
    <Screen kicker="Globe" title="Opening your email link">
      <AuthCopy>Globe is finishing the confirmation or recovery link.</AuthCopy>
      {notice ? <AuthNotice tone="error">{notice}</AuthNotice> : null}
      <AuthLink href="/(auth)">Back to sign in</AuthLink>
    </Screen>
  );
}
