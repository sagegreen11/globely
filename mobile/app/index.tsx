import { Redirect } from "expo-router";
import { useSession } from "@/lib/session";

export default function Index() {
  const { configured, session, verified, passwordRecovery } = useSession();
  if (configured && session && verified && !passwordRecovery) return <Redirect href="/(app)" />;
  if (passwordRecovery) return <Redirect href="/(auth)/reset" />;
  if (session && !verified) return <Redirect href="/(auth)/verify" />;
  if (!configured) return <Redirect href="/setup" />;
  return <Redirect href="/(auth)" />;
}
