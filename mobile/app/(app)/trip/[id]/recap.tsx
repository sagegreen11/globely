import { Share } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { destinationById } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Copy, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { dataErrorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";
import { colors, fonts } from "@/theme";

export default function RecapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recap = useLoad(async () => {
    if (!supabase) throw new Error("Supabase is not connected.");
    const group = await supabase.from("groups").select("name, destination_id").eq("id", id).maybeSingle();
    if (group.error) throw new Error(dataErrorMessage(group.error));
    const pages = await supabase.from("scrapbook_pages").select("id, title").eq("group_id", id);
    const journals = await supabase.from("journal_entries").select("body, user_id, entry_date").eq("group_id", id);
    const itinerary = await supabase.from("itinerary_items").select("title").eq("group_id", id);
    const photos = await supabase.from("gallery_photos").select("photo_id").eq("group_id", id);
    for (const result of [pages, journals, itinerary, photos]) {
      if (result.error) throw new Error(dataErrorMessage(result.error));
    }
    return {
      group: group.data,
      destination: destinationById(String(group.data?.destination_id ?? "")),
      pages: pages.data ?? [],
      journals: journals.data ?? [],
      itinerary: itinerary.data ?? [],
      photos: photos.data ?? [],
    };
  }, [id]);

  const data = recap.data;
  const summary = data
    ? `${data.group?.name ?? "Trip"} recap\n${data.pages.map((page) => page.title).join(", ")}\n${data.itinerary.map((item) => item.title).join(", ")}`
    : "";

  return (
    <Screen kicker="After the trip" title="Trip recap">
      <TripNav id={id ?? ""} />
      {recap.error ? <Notice tone="error">{recap.error}</Notice> : null}
      {!data ? <Copy>Gathering the pages…</Copy> : (
        <>
          <Copy>{String(data.group?.name ?? "Trip")}{data.destination ? ` · ${data.destination.name}` : ""}</Copy>
          {data.destination ? <Photo uri={data.destination.photo} height={200} /> : null}
          <Text style={styles.heading}>Scrapbook pages</Text>
          {data.pages.map((page) => <Copy key={String(page.id)}>{String(page.title)}</Copy>)}
          <Text style={styles.heading}>Journal</Text>
          {data.journals.length === 0 ? <Copy>No journal lines yet.</Copy> : data.journals.map((entry, index) => <Copy key={index}>{String(entry.body)}</Copy>)}
          <Text style={styles.heading}>Itinerary highlights</Text>
          {data.itinerary.length === 0 ? <Copy>No stops yet.</Copy> : data.itinerary.map((item, index) => <Copy key={index}>{String(item.title)}</Copy>)}
          <Button label="Share this recap" onPress={() => Share.share({ message: summary }).catch(() => undefined)} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 22 },
});
