import { type ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { Link, type Href } from "expo-router";
import { colors, fonts } from "@/theme";

export function AuthField({
  label,
  error,
  ...input
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.coast}
        autoCorrect={false}
        style={[styles.input, error ? styles.inputError : null]}
        accessibilityLabel={label}
        {...input}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function AuthButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, pressed && styles.buttonPressed, disabled && styles.buttonDisabled]}
    >
      <Text style={styles.buttonLabel}>{label}</Text>
    </Pressable>
  );
}

export function AuthLink({ href, children }: { href: Href; children: ReactNode }) {
  return (
    <Link href={href} style={styles.link}>
      <Text style={styles.linkText}>{children}</Text>
    </Link>
  );
}

export function AuthNotice({ tone, children }: { tone: "error" | "info"; children: ReactNode }) {
  return <Text style={tone === "error" ? styles.noticeError : styles.noticeInfo}>{children}</Text>;
}

export function AuthCopy({ children }: { children: ReactNode }) {
  return <Text style={styles.copy}>{children}</Text>;
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { color: colors.deep, fontSize: 14, fontFamily: fonts.sansMedium },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.glass,
    backgroundColor: colors.paper,
    color: colors.ink,
    paddingHorizontal: 14,
    fontSize: 16,
    fontFamily: fonts.sans,
  },
  inputError: { borderColor: colors.espresso },
  error: { color: colors.espresso, fontSize: 14, lineHeight: 20, fontFamily: fonts.sans },
  button: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
  },
  buttonPressed: { opacity: 0.86 },
  buttonDisabled: { opacity: 0.55 },
  buttonLabel: { color: colors.cloud, fontSize: 16, fontFamily: fonts.sansMedium },
  link: { minHeight: 48, justifyContent: "center" },
  linkText: { color: colors.deep, fontSize: 16, fontFamily: fonts.sansMedium },
  noticeError: { color: colors.espresso, fontSize: 16, lineHeight: 24, fontFamily: fonts.sans },
  noticeInfo: { color: colors.deep, fontSize: 16, lineHeight: 24, fontFamily: fonts.sans },
  copy: { color: colors.ink, fontSize: 16, lineHeight: 24, fontFamily: fonts.sans },
});
