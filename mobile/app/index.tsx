import { Redirect } from "expo-router";
import { useSession } from "@/lib/session";

export default function Index() {
  const { configured, session } = useSession();
  if (!configured) return <Redirect href="/setup" />;
  if (!session) return <Redirect href="/(auth)" />;
  return <Redirect href="/(app)" />;
}
