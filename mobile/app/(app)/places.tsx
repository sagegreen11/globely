import { StyleSheet, Text } from "react-native";
import { Screen, palette } from "@/components/Screen";

export default function PlacesScreen() {
  return (
    <Screen kicker="Places" title="Collected places">
      <Text style={styles.body}>Destination browsing is not in this slice. The shared catalog is ready for the later Places screen.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { color: palette.ink, fontSize: 16, lineHeight: 24 },
});
