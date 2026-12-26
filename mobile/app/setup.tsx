import { StyleSheet, Text } from "react-native";
import { Screen, palette } from "@/components/Screen";

export default function SetupScreen() {
  return (
    <Screen kicker="Globe" title="Connect Supabase to continue">
      <Text style={styles.body}>
        This phone app reads the project URL and anon key from environment variables. They are not set, so Globe stays on this setup screen and still launches.
      </Text>
      <Text style={styles.code}>EXPO_PUBLIC_SUPABASE_URL</Text>
      <Text style={styles.code}>EXPO_PUBLIC_SUPABASE_ANON_KEY</Text>
      <Text style={styles.body}>
        Copy mobile/.env.example to mobile/.env, add those two values from the Supabase project, and restart Expo. Do not put a service role key in the app.
      </Text>
      <Text style={styles.body}>
        Apply supabase/migrations/20261226120000_globe_schema.sql in that project before signing in. Desktop Globe still uses its current host sign-in. Phone accounts stay separate until a later bridge.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { color: palette.ink, fontSize: 16, lineHeight: 24 },
  code: {
    color: palette.ocean,
    fontSize: 15,
    backgroundColor: "#e7f3f4",
    padding: 10,
  },
});
