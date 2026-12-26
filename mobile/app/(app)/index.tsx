import { StyleSheet, Text } from "react-native";
import { DESTINATIONS } from "@globe/shared";
import { Screen, palette } from "@/components/Screen";

export default function HomeScreen() {
  return (
    <Screen kicker="Home" title="The trip starts here">
      <Text style={styles.body}>
        Signed-in shell for iPhone and iPad. {DESTINATIONS.length} places are already in the shared catalog. Trip tools land in later slices.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { color: palette.ink, fontSize: 16, lineHeight: 24 },
});
