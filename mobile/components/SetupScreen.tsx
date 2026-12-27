import { StyleSheet, Text } from "react-native";
import { AuthCopy, AuthLink } from "@/components/AuthControls";
import { Screen, palette } from "@/components/Screen";
import { fonts } from "@/theme";

export default function SetupScreen() {
  return (
    <Screen kicker="Globe" title="Connect Supabase to continue">
      <AuthCopy>
        This phone app reads the project URL and anon key from environment variables. They are not set, so Globe stays on this setup screen and still launches. Account forms stay available so email and password checks can run before those values are added.
      </AuthCopy>
      <Text style={styles.code}>EXPO_PUBLIC_SUPABASE_URL</Text>
      <Text style={styles.code}>EXPO_PUBLIC_SUPABASE_ANON_KEY</Text>
      <AuthCopy>
        Copy mobile/.env.example to mobile/.env, add those two values from the Supabase project, and restart Expo. Do not put a service role key in the app.
      </AuthCopy>
      <AuthCopy>
        Apply supabase/migrations/20261226120000_globe_schema.sql, then supabase/migrations/20261227040000_mobile_client_rpcs.sql, in that project before signing in. The first file also creates the private trip-photos bucket. Desktop Globe still uses its current host sign-in. Phone accounts stay separate until a later bridge.
      </AuthCopy>
      <AuthLink href="/(auth)">Open the account forms</AuthLink>
    </Screen>
  );
}

const styles = StyleSheet.create({
  code: {
    color: palette.ink,
    fontSize: 15,
    fontFamily: fonts.sansMedium,
    backgroundColor: "#d5e6ef",
    padding: 12,
  },
});
