import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Copy, Field, Hand, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { dataErrorMessage } from "@/lib/errors";
import { pickPhoto, signedPhotoUrl, uploadPickedPhoto } from "@/lib/photos";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { colors, fonts } from "@/theme";
import { useEffect } from "react";

const PROMPTS = [
  "What did the light look like this morning?",
  "Which meal would you order again tomorrow?",
  "What small kindness happened in the group today?",
  "Where did you wander when nobody had a plan?",
  "What sound do you want to remember from today?",
  "Which photo almost did not happen?",
];

export default function JournalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const day = new Date().getUTCDate();
  const prompts = [0, 1, 2].map((offset) => PROMPTS[(day + offset) % PROMPTS.length]);
  const entries = useLoad(async () => {
    if (!supabase) throw new Error("Supabase is not connected.");
    const result = await supabase.from("journal_entries").select("*").eq("group_id", id).order("entry_date", { ascending: false });
    if (result.error) throw new Error(dataErrorMessage(result.error));
    return result.data ?? [];
  }, [id]);
  const notes = useLoad(async () => {
    if (!supabase) throw new Error("Supabase is not connected.");
    const result = await supabase.from("trip_notes").select("*").eq("group_id", id).order("updated_at", { ascending: false });
    if (result.error) throw new Error(dataErrorMessage(result.error));
    return result.data ?? [];
  }, [id]);
  const [body, setBody] = useState("");
  const [location, setLocation] = useState("");
  const [caption, setCaption] = useState("");
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    (entries.data ?? []).forEach((entry) => {
      if (!entry.photo_id) return;
      signedPhotoUrl(String(entry.photo_id)).then((url) => {
        if (url) setUrls((current) => ({ ...current, [String(entry.id)]: url }));
      }).catch(() => undefined);
    });
  }, [entries.data]);

  return (
    <Screen kicker="Kept pages" title="Journal">
      <TripNav id={id ?? ""} />
      <Hand>write the day before it fades</Hand>
      {entries.error ? <Notice tone="error">{entries.error}</Notice> : null}
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      <Text style={styles.heading}>Today's prompts, if you want them</Text>
      {prompts.map((prompt) => (
        <Button key={prompt} label={prompt} tone="secondary" onPress={() => setBody(prompt)} />
      ))}
      <Field label="A few lines from the day" value={body} onChangeText={setBody} multiline />
      <Field label="Location" value={location} onChangeText={setLocation} />
      <Field label="Photo caption" value={caption} onChangeText={setCaption} />
      <Button label={photoId ? "Photo attached" : "Add a photo"} tone="secondary" onPress={async () => {
        try {
          const asset = await pickPhoto(false);
          if (!asset || !userId) return;
          const uploaded = await uploadPickedPhoto(asset, userId, id);
          setPhotoId(uploaded.id);
        } catch (err) {
          setNotice(dataErrorMessage(err));
        }
      }} />
      <Button label="Save" onPress={async () => {
        if (!supabase || !body.trim()) {
          setNotice("Write a few lines before saving.");
          return;
        }
        const result = await supabase.from("journal_entries").insert({
          group_id: id,
          user_id: userId,
          body: body.trim(),
          entry_date: new Date().toISOString().slice(0, 10),
          location,
          caption,
          photo_id: photoId,
        });
        if (result.error) setNotice(dataErrorMessage(result.error));
        else {
          setBody("");
          setPhotoId(null);
          await entries.reload();
        }
      }} />
      <Text style={styles.heading}>Pages already written</Text>
      {entries.data && entries.data.length === 0 ? <Copy>The first page is still blank.</Copy> : null}
      {entries.data?.map((entry) => (
        <View key={String(entry.id)} style={styles.card}>
          <Copy>{String(entry.body)}</Copy>
          <Copy>{[entry.entry_date, entry.location].filter(Boolean).join(" · ")}</Copy>
          {urls[String(entry.id)] ? <Photo uri={urls[String(entry.id)]} height={140} /> : null}
        </View>
      ))}
      <Text style={styles.heading}>Expandable notes</Text>
      <Field label="Note title" value={title} onChangeText={setTitle} />
      <Field label="Keep this for later" value={noteBody} onChangeText={setNoteBody} multiline />
      <Button label="Add note" tone="secondary" onPress={async () => {
        if (!supabase) return;
        const result = await supabase.from("trip_notes").insert({
          group_id: id,
          title: title.trim() || "Note",
          body: noteBody,
          created_by: userId,
        });
        if (result.error) setNotice(dataErrorMessage(result.error));
        else {
          setTitle("");
          setNoteBody("");
          await notes.reload();
        }
      }} />
      {notes.data?.map((note) => (
        <View key={String(note.id)} style={styles.card}>
          <Text style={styles.heading}>{String(note.title)}</Text>
          {note.expanded ? <Copy>{String(note.body)}</Copy> : null}
          <Button label={note.expanded ? "Fold" : "Open"} tone="secondary" onPress={async () => {
            if (!supabase) return;
            await supabase.from("trip_notes").update({ expanded: !note.expanded, updated_at: new Date().toISOString() }).eq("id", note.id);
            await notes.reload();
          }} />
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 22 },
  card: { backgroundColor: colors.cloud, padding: 12, gap: 6 },
});
