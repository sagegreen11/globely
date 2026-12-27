import { type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts } from "@/theme";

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
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, tablet && styles.contentTablet]}
        >
          <View style={tablet ? styles.columnTablet : styles.column}>
            <Text style={styles.kicker}>{kicker}</Text>
            <Text style={[styles.title, tablet && styles.titleTablet]}>{title}</Text>
            <View style={styles.body}>{children}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: colors.mist },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  contentTablet: { paddingHorizontal: 48, alignItems: "center" },
  column: { width: "100%", gap: 10 },
  columnTablet: { width: "100%", maxWidth: 640, gap: 10 },
  kicker: {
    marginTop: 16,
    color: colors.deep,
    letterSpacing: 1.6,
    textTransform: "uppercase",
    fontSize: 12,
    fontFamily: fonts.sansMedium,
  },
  title: {
    color: colors.ink,
    fontSize: 36,
    lineHeight: 40,
    fontFamily: fonts.display,
    letterSpacing: -0.6,
  },
  titleTablet: { fontSize: 48, lineHeight: 52 },
  body: { gap: 14, marginTop: 8 },
});

export const palette = colors;
