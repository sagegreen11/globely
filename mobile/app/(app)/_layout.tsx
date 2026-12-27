import { SymbolView } from "expo-symbols";
import { Tabs, usePathname, useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useClientOnlyValue } from "@/components/useClientOnlyValue";
import { BadgeProvider, useBadges } from "@/lib/badge-state";
import { ProfileProvider, useProfile } from "@/lib/profile";
import { colors, fonts } from "@/theme";

export default function AppLayout() {
  return (
    <ProfileProvider>
      <BadgeProvider>
        <AppTabs />
      </BadgeProvider>
    </ProfileProvider>
  );
}

function AppTabs() {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  const { profile, loading } = useProfile();
  const badges = useBadges();
  const headerShown = useClientOnlyValue(false, true);

  useEffect(() => {
    if (!loading && profile && !profile.onboarded && pathname !== "/onboarding") {
      router.replace("/onboarding");
    }
  }, [loading, pathname, profile, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.mist }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <View style={styles.shell}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: "#1b3a4b",
          tabBarInactiveTintColor: "#7a9098",
          tabBarStyle: { backgroundColor: "#f7fbfc", height: tablet ? 72 : 64 },
          tabBarLabelStyle: { fontSize: tablet ? 14 : 12 },
          headerShown,
          headerStyle: { backgroundColor: "#f7fbfc" },
          headerTintColor: "#1b3a4b",
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color }) => (
              <SymbolView name={{ ios: "house", android: "home", web: "home" }} tintColor={color} size={tablet ? 28 : 24} />
            ),
          }}
        />
        <Tabs.Screen
          name="places"
          options={{
            title: "Places",
            tabBarIcon: ({ color }) => (
              <SymbolView name={{ ios: "map", android: "map", web: "map" }} tintColor={color} size={tablet ? 28 : 24} />
            ),
          }}
        />
        <Tabs.Screen
          name="trips"
          options={{
            title: "Trips",
            tabBarIcon: ({ color }) => (
              <SymbolView name={{ ios: "suitcase", android: "luggage", web: "luggage" }} tintColor={color} size={tablet ? 28 : 24} />
            ),
          }}
        />
        <Tabs.Screen
          name="notes"
          options={{
            title: "Notes",
            tabBarIcon: ({ color }) => (
              <SymbolView name={{ ios: "note.text", android: "notes", web: "notes" }} tintColor={color} size={tablet ? 28 : 24} />
            ),
          }}
        />
        <Tabs.Screen
          name="you"
          options={{
            title: "You",
            tabBarIcon: ({ color }) => (
              <SymbolView name={{ ios: "person", android: "person", web: "person" }} tintColor={color} size={tablet ? 28 : 24} />
            ),
          }}
        />
        <Tabs.Screen name="place/[id]" options={{ href: null, title: "Place" }} />
        <Tabs.Screen name="onboarding" options={{ href: null, title: "Onboarding" }} />
        <Tabs.Screen name="new-trip" options={{ href: null, title: "New trip" }} />
        <Tabs.Screen name="trip" options={{ href: null, title: "Trip" }} />
      </Tabs>
      {badges.notice ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss badge notice"
          onPress={badges.dismissNotice}
          style={styles.notice}
        >
          <Text style={styles.noticeText}>{badges.notice}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  notice: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 84,
    backgroundColor: colors.cloud,
    borderWidth: 1,
    borderColor: colors.glass,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  noticeText: { color: colors.ink, fontFamily: fonts.sans, fontSize: 15, lineHeight: 22 },
});
