import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Copy, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { awardBadge } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { pickPhoto, signedPhotoUrl, uploadPickedPhoto } from "@/lib/photos";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { colors } from "@/theme";

export default function GalleryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const shots = useLoad(async () => {
    if (!supabase) throw new Error("Supabase is not connected.");
    const result = await supabase.from("gallery_photos").select("*").eq("group_id", id).order("created_at", { ascending: false });
    if (result.error) throw new Error(dataErrorMessage(result.error));
    return result.data ?? [];
  }, [id]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    (shots.data ?? []).forEach((shot) => {
      signedPhotoUrl(String(shot.photo_id)).then((url) => {
        if (url) setUrls((current) => ({ ...current, [String(shot.id)]: url }));
      }).catch(() => undefined);
    });
  }, [shots.data]);

  async function add(fromCamera: boolean) {
    try {
      const asset = await pickPhoto(fromCamera);
      if (!asset || !supabase) return;
      const photo = await uploadPickedPhoto(asset, userId, id);
      const result = await supabase.from("gallery_photos").insert({
        group_id: id,
        photo_id: photo.id,
        caption: "",
        created_by: userId,
      });
      if (result.error) throw new Error(dataErrorMessage(result.error));
      await awardBadge("gallery-photo", id);
      await shots.reload();
    } catch (err) {
      setNotice(dataErrorMessage(err));
    }
  }

  return (
    <Screen kicker="Loose photographs" title="The trip, taped down">
      <TripNav id={id ?? ""} />
      {shots.error ? <Notice tone="error">{shots.error}</Notice> : null}
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      <Button label="Choose a photo" onPress={() => add(false)} />
      <Button label="Take a photo" tone="secondary" onPress={() => add(true)} />
      {shots.data && shots.data.length === 0 ? <Copy>The first photograph is still waiting.</Copy> : null}
      {shots.data?.map((shot) => (
        <View key={String(shot.id)} style={styles.card}>
          <Photo uri={urls[String(shot.id)]} height={200} />
          <Copy>{String(shot.caption || "from the trip")}</Copy>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.cloud, padding: 10, gap: 6 },
});
