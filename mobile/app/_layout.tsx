import { useEffect, useRef } from "react";
import { Caveat_500Medium } from "@expo-google-fonts/caveat";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces";
import { Outfit_400Regular, Outfit_600SemiBold } from "@expo-google-fonts/outfit";
import { useFonts } from "expo-font";
import { Stack, usePathname, useRouter, type Href } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { captureLaunchPath, isSignedInPath, signedInDestination } from "@/lib/launchPath";
import { SessionProvider, useSession } from "@/lib/session";
import { colors } from "@/theme";

captureLaunchPath();

export { ErrorBoundary } from "expo-router";

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  anchor: "index",
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Caveat_500Medium,
    Fraunces_600SemiBold,
    Outfit_400Regular,
    Outfit_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.mist }} />;
  }

  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </SessionProvider>
  );
}

function RootNavigator() {
  const router = useRouter();
  const pathname = usePathname();
  const { configured, loading, session, verified, passwordRecovery } = useSession();
  const signedIn = configured && !!session && verified && !passwordRecovery;
  const restored = useRef(false);

  useEffect(() => {
    if (loading || signedIn) return;
    if (isSignedInPath(pathname)) {
      router.replace(configured ? "/(auth)" : "/setup");
    }
  }, [configured, loading, pathname, router, signedIn]);

  useEffect(() => {
    if (loading || !signedIn || restored.current) return;
    restored.current = true;
    const destination = signedInDestination();
    if (destination !== "/(app)" && pathname !== destination) {
      router.replace(destination as Href);
    }
  }, [loading, pathname, router, signedIn]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.mist }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!configured} redirectTo="index">
        <Stack.Screen name="setup" />
      </Stack.Protected>
      <Stack.Screen name="auth/callback" />
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}
