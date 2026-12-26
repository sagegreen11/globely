import { SymbolView } from "expo-symbols";
import { Tabs } from "expo-router";
import { useWindowDimensions } from "react-native";
import { useClientOnlyValue } from "@/components/useClientOnlyValue";

export default function AppTabs() {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#1b3a4b",
        tabBarInactiveTintColor: "#7a9098",
        tabBarStyle: { backgroundColor: "#f7fbfc", height: tablet ? 72 : 64 },
        tabBarLabelStyle: { fontSize: tablet ? 14 : 12 },
        headerShown: useClientOnlyValue(false, true),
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
        name="you"
        options={{
          title: "You",
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: "person", android: "person", web: "person" }} tintColor={color} size={tablet ? 28 : 24} />
          ),
        }}
      />
    </Tabs>
  );
}
