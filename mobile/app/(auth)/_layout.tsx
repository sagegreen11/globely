import { useEffect } from "react";
import { Stack, useRouter } from "expo-router";
import { useSession } from "@/lib/session";

export default function AuthLayout() {
  const router = useRouter();
  const { session, verified, passwordRecovery } = useSession();

  useEffect(() => {
    if (passwordRecovery) {
      router.replace("/(auth)/reset");
      return;
    }
    if (session && !verified) router.replace("/(auth)/verify");
  }, [passwordRecovery, router, session, verified]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
