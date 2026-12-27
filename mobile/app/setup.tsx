import SetupScreen from "@/components/SetupScreen";
import { LaunchScreen } from "@/components/LaunchScreen";
import { useSession } from "@/lib/session";

export default function SetupRoute() {
  const { configured } = useSession();
  if (configured) return <LaunchScreen />;
  return <SetupScreen />;
}
