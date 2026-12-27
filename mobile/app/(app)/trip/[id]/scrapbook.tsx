import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Copy, Notice } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { dataErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { colors, fonts } from "@/theme";
import { useState } from "react";

export default function ScrapbookIndexScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { session } = useSession();
  const pages = useLoad(async () => {
    if (!supabase) throw new Error("Supabase is not connected.");
    const result = await supabase.from("scrapbook_pages").select("id, title, trip_day, background").eq("group_id", id).order("created_at");
    if (result.error) throw new Error(dataErrorMessage(result.error));
    return result.data ?? [];
  }, [id]);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <Screen kicker="Bound pages" title="Scrapbook">
      <TripNav id={id ?? ""} />
      {pages.error ? <Notice tone="error">{pages.error}</Notice> : null}
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      <Button
        label="New page"
        onPress={async () => {
          if (!supabase || !session?.user.id) return;
          const created = await supabase.from("scrapbook_pages").insert({
            group_id: id,
            title: "New page",
            trip_day: (pages.data?.length ?? 0) + 1,
            background: "lined",
            objects: [],
            updated_by: session.user.id,
          }).select("id").maybeSingle();
          if (created.error || !created.data) setNotice(dataErrorMessage(created.error));
          else router.push(`/trip/${id}/scrapbook/${created.data.id}`);
        }}
      />
      {pages.data?.map((page) => (
        <View key={String(page.id)} style={styles.card}>
          <Text style={styles.kicker}>{page.trip_day ? `Day ${page.trip_day}` : "Undated"} · {String(page.background)}</Text>
          <Text style={styles.title}>{String(page.title)}</Text>
          <Link href={`/trip/${id}/scrapbook/${page.id}`}><Text style={styles.link}>Open page</Text></Link>
          <Button label="Delete" tone="secondary" onPress={async () => {
            if (!supabase) return;
            const result = await supabase.from("scrapbook_pages").delete().eq("id", page.id);
            if (result.error) setNotice(dataErrorMessage(result.error));
            else await pages.reload();
          }} />
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.cloud, padding: 14, gap: 8 },
  kicker: { color: colors.deep, textTransform: "uppercase", letterSpacing: 1.2, fontSize: 12, fontFamily: fonts.sansMedium },
  title: { color: colors.ink, fontFamily: fonts.display, fontSize: 26 },
  link: { color: colors.deep, fontFamily: fonts.sansMedium, fontSize: 16 },
});
