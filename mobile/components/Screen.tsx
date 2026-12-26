import { type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const colors = {
  cloud: "#f7fbfc",
  ocean: "#1b3a4b",
  teal: "#2f6f78",
  ink: "#24343c",
};

export function Screen({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={[styles.content, tablet && styles.contentTablet]}>
        <Text style={styles.kicker}>{kicker}</Text>
        <Text style={[styles.title, tablet && styles.titleTablet]}>{title}</Text>
        <View style={tablet ? styles.panelTablet : undefined}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cloud },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  contentTablet: { paddingHorizontal: 48, maxWidth: 980, width: "100%", alignSelf: "center" },
  kicker: { marginTop: 12, color: colors.teal, letterSpacing: 1.2, textTransform: "uppercase", fontSize: 12 },
  title: { color: colors.ocean, fontSize: 32, lineHeight: 36, fontWeight: "700" },
  titleTablet: { fontSize: 42, lineHeight: 46 },
  panelTablet: { maxWidth: 720 },
});

export const palette = colors;
