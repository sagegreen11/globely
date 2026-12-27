import { useState } from "react";
import { Link, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { Button, Chip, Copy, Field, Notice } from "@/components/ui";
import { createTrip } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { pickPhoto, uploadPickedPhoto } from "@/lib/photos";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";

export default function NewTripScreen() {
  const router = useRouter();
  const { session } = useSession();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [coverTone, setCoverTone] = useState("sand");
  const [pictureId, setPictureId] = useState<string | null>(null);
  const [coverId, setCoverId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload(kind: "picture" | "cover") {
    if (!session?.user.id) return;
    try {
      const asset = await pickPhoto(false);
      if (!asset) return;
      const photo = await uploadPickedPhoto(asset, session.user.id);
      if (kind === "picture") setPictureId(photo.id);
      else setCoverId(photo.id);
    } catch (err) {
      setNotice(dataErrorMessage(err));
    }
  }

  async function create() {
    if (!session?.user.id) return;
    setBusy(true);
    setNotice(null);
    try {
      const id = await createTrip(session.user.id, name, description, coverTone);
      if (pictureId || coverId) {
        const { updateTrip } = await import("@/lib/data");
        await updateTrip(id, { picture_id: pictureId, cover_id: coverId });
      }
      router.replace(`/trip/${id}`);
    } catch (err) {
      setNotice(dataErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen kicker="New trip" title="Gather the group">
      <Field label="Group name" value={name} onChangeText={setName} />
      <Field label="Description" value={description} onChangeText={setDescription} multiline />
      <Copy>Cover mood</Copy>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Chip label="Warm sand" on={coverTone === "sand"} onPress={() => setCoverTone("sand")} />
        <Chip label="Deep ocean" on={coverTone === "ocean"} onPress={() => setCoverTone("ocean")} />
        <Chip label="Seafoam" on={coverTone === "foam"} onPress={() => setCoverTone("foam")} />
      </View>
      <Button label={pictureId ? "Profile picture added" : "Profile picture"} tone="secondary" onPress={() => upload("picture")} />
      <Button label={coverId ? "Decorative cover added" : "Decorative cover"} tone="secondary" onPress={() => upload("cover")} />
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      <Button label={busy ? "Creating…" : "Create group"} onPress={create} disabled={busy} />
      <Link href="/trips"><Text style={styles.back}>Back to trips</Text></Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { color: colors.deep, fontFamily: fonts.sansMedium, fontSize: 16 },
});
