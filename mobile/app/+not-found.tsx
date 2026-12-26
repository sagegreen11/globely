import { Link, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Missing" }} />
      <View style={styles.container}>
        <Text style={styles.title}>This screen is not in Globe.</Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>Go to the start</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20, backgroundColor: "#f7fbfc" },
  title: { fontSize: 20, fontWeight: "700", color: "#1b3a4b" },
  link: { marginTop: 16, paddingVertical: 12 },
  linkText: { fontSize: 16, color: "#2f6f78" },
});
