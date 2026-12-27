import { type ReactNode } from "react";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { colors, fonts } from "@/theme";

export function Copy({ children }: { children: ReactNode }) {
  return <Text style={styles.copy}>{children}</Text>;
}

export function Hand({ children }: { children: ReactNode }) {
  return <Text style={styles.hand}>{children}</Text>;
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "error" }) {
  return <Text style={[styles.notice, tone === "error" && styles.noticeError]}>{children}</Text>;
}

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.coast} style={styles.input} accessibilityLabel={label} {...input} />
    </View>
  );
}

export function Button({
  label,
  onPress,
  disabled,
  tone = "primary",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "primary" | "secondary";
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        tone === "secondary" && styles.buttonSecondary,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonLabel, tone === "secondary" && styles.buttonLabelSecondary]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipLabel, on && styles.chipLabelOn]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function Photo({ uri, height = 180 }: { uri?: string | null; height?: number }) {
  if (!uri) return <View style={[styles.photoEmpty, { height }]} />;
  return <Image source={{ uri }} style={[styles.photo, { height }]} contentFit="cover" />;
}

const styles = StyleSheet.create({
  copy: { color: colors.ink, fontSize: 16, lineHeight: 24, fontFamily: fonts.sans },
  hand: { color: colors.espresso, fontSize: 22, lineHeight: 26, fontFamily: fonts.hand },
  notice: {
    color: colors.ink,
    backgroundColor: colors.cloud,
    padding: 12,
    fontFamily: fonts.sans,
    lineHeight: 22,
  },
  noticeError: { color: "#7a2e2e" },
  field: { gap: 6 },
  label: { color: colors.deep, fontFamily: fonts.sansMedium, fontSize: 13 },
  input: {
    borderWidth: 1,
    borderColor: colors.glass,
    backgroundColor: colors.cloud,
    color: colors.ink,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.sans,
    fontSize: 16,
  },
  button: {
    backgroundColor: colors.ink,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  buttonSecondary: { backgroundColor: colors.cloud, borderWidth: 1, borderColor: colors.ink },
  buttonLabel: { color: colors.cloud, fontFamily: fonts.sansMedium, fontSize: 16 },
  buttonLabelSecondary: { color: colors.ink },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  chip: {
    borderWidth: 1,
    borderColor: colors.coast,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.cloud,
  },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipLabel: { color: colors.ink, fontFamily: fonts.sans, textTransform: "capitalize" },
  chipLabelOn: { color: colors.cloud },
  card: { backgroundColor: colors.cloud, padding: 14, gap: 8 },
  photo: { width: "100%", backgroundColor: colors.glass },
  photoEmpty: { width: "100%", backgroundColor: colors.glass },
});
