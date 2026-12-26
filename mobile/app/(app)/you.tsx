import { StyleSheet, Text } from "react-native";
import { Screen, palette } from "@/components/Screen";
import { useSession } from "@/lib/session";

export default function YouScreen() {
  const { session } = useSession();
  return (
    <Screen kicker="You" title="Profile">
      <Text style={styles.body}>
        {session?.user.email ? `Signed in as ${session.user.email}.` : "Profile editing comes with the account slice."}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { color: palette.ink, fontSize: 16, lineHeight: 24 },
});
