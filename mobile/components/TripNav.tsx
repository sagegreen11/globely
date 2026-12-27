import { Link, usePathname, type Href } from "expo-router";
import { ScrollView, StyleSheet, Text } from "react-native";
import { colors, fonts } from "@/theme";

const LINKS = [
  ["", "Home"],
  ["together", "Together"],
  ["vote", "Vote"],
  ["chat", "Chat"],
  ["plan", "Plan"],
  ["budget", "Budget"],
  ["scrapbook", "Scrapbook"],
  ["journal", "Journal"],
  ["gallery", "Gallery"],
  ["map", "Map"],
  ["recap", "Recap"],
] as const;

export function TripNav({ id }: { id: string }) {
  const pathname = usePathname();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {LINKS.map(([slug, label]) => {
        const href = slug ? `/trip/${id}/${slug}` : `/trip/${id}`;
        const active = slug ? pathname.includes(`/trip/${id}/${slug}`) : pathname === `/trip/${id}` || pathname.endsWith(`/trip/${id}`);
        return (
          <Link key={label} href={href as Href} style={[styles.link, active && styles.active]}>
            <Text style={[styles.label, active && styles.activeLabel]}>{label}</Text>
          </Link>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 4 },
  link: { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.cloud },
  active: { backgroundColor: colors.ink },
  label: { color: colors.ink, fontFamily: fonts.sansMedium, fontSize: 13 },
  activeLabel: { color: colors.cloud },
});
