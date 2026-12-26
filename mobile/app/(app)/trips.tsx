import { StyleSheet, Text } from "react-native";
import { Screen, palette } from "@/components/Screen";

export default function TripsScreen() {
  return (
    <Screen kicker="Trips" title="Your groups">
      <Text style={styles.body}>Creating and joining trips comes after account screens. This tab is the signed-in placeholder.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { color: palette.ink, fontSize: 16, lineHeight: 24 },
});
