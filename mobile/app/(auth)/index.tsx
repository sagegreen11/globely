import { StyleSheet, Text } from "react-native";
import { Screen, palette } from "@/components/Screen";

export default function SignedOutScreen() {
  return (
    <Screen kicker="Signed out" title="Globe for the trip">
      <Text style={styles.body}>
        Supabase is configured, and no phone session is saved on this device. Registration, login, email verification, and password recovery are the next slice.
      </Text>
      <Text style={styles.body}>
        Home, Places, Trips, and You stay behind the signed-in tabs. Desktop Globe keeps its current host sign-in, and the two account systems stay separate until the bridge.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { color: palette.ink, fontSize: 16, lineHeight: 24 },
});
