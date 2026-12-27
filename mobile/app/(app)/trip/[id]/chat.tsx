import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Copy, Field, Notice } from "@/components/ui";
import { dataErrorMessage } from "@/lib/errors";
import { notifyTrip } from "@/lib/data";
import { pickPhoto, uploadPickedPhoto } from "@/lib/photos";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { colors, fonts } from "@/theme";

type Message = {
  id: string;
  sender_id: string;
  body: string;
  kind: string;
  pinned: boolean;
  deleted_at: string | null;
  created_at: string;
};

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const [messages, setMessages] = useState<Message[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    if (!supabase || !id) return;
    const result = await supabase.from("messages").select("id, sender_id, body, kind, pinned, deleted_at, created_at").eq("group_id", id).order("created_at");
    if (result.error) {
      setNotice(dataErrorMessage(result.error));
      return;
    }
    setMessages((result.data ?? []) as Message[]);
    const senderIds = [...new Set((result.data ?? []).map((row) => row.sender_id as string))];
    if (senderIds.length) {
      const profiles = await supabase.from("profiles").select("id, display_name").in("id", senderIds);
      const next: Record<string, string> = {};
      for (const profile of profiles.data ?? []) next[profile.id as string] = profile.display_name as string;
      setNames(next);
    }
    await supabase.from("message_reads").upsert({ group_id: id, user_id: userId, last_read_at: new Date().toISOString() });
  }

  useEffect(() => {
    load().catch((err) => setNotice(dataErrorMessage(err)));
    if (!supabase || !id) return;
    const channel = supabase
      .channel(`trip-chat-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `group_id=eq.${id}` }, () => {
        load().catch(() => undefined);
      })
      .subscribe();
    return () => {
      supabase?.removeChannel(channel);
    };
  }, [id, userId]);

  async function send(kind = "text", body = text) {
    if (!supabase || !userId || !body.trim()) return;
    const result = await supabase.from("messages").insert({
      group_id: id,
      sender_id: userId,
      body: body.trim(),
      kind,
    });
    if (result.error) setNotice(dataErrorMessage(result.error));
    else {
      setText("");
      await notifyTrip(id ?? "", "chat", "A new postcard landed in the group channel.");
      await load();
    }
  }

  async function sendPhoto() {
    if (!userId) return;
    try {
      const asset = await pickPhoto(false);
      if (!asset) return;
      const photo = await uploadPickedPhoto(asset, userId, id);
      await send("photo", photo.id);
    } catch (err) {
      setNotice(dataErrorMessage(err));
    }
  }

  return (
    <Screen kicker="Postcards back and forth" title="Group channel">
      <TripNav id={id ?? ""} />
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      {messages.filter((message) => !message.deleted_at).length === 0 ? <Copy>The first postcard is still unwritten.</Copy> : null}
      {messages.filter((message) => !message.deleted_at).map((message) => (
        <View key={message.id} style={[styles.bubble, message.pinned && styles.pinned]}>
          <Text style={styles.name}>{names[message.sender_id] ?? "Traveler"}{message.pinned ? " · pinned" : ""}</Text>
          <Copy>{message.kind === "photo" ? "Photo" : message.body}</Copy>
          <View style={styles.row}>
            <Button label="Pin" tone="secondary" onPress={async () => {
              if (!supabase) return;
              await supabase.from("messages").update({ pinned: !message.pinned }).eq("id", message.id);
              await load();
            }} />
            {message.sender_id === userId ? (
              <Button label="Delete" tone="secondary" onPress={async () => {
                if (!supabase) return;
                await supabase.from("messages").update({ deleted_at: new Date().toISOString(), body: "" }).eq("id", message.id);
                await load();
              }} />
            ) : null}
          </View>
        </View>
      ))}
      <Field label="Write to the group" value={text} onChangeText={async (value) => {
        setText(value);
        if (supabase && userId && id) {
          await supabase.from("typing").upsert({ group_id: id, user_id: userId, updated_at: new Date().toISOString() });
        }
      }} multiline />
      <Button label="Send" onPress={() => send()} />
      <Button label="Photo" tone="secondary" onPress={sendPhoto} />
      <Button label="Share Amalfi" tone="secondary" onPress={() => send("destination", "Amalfi Coast")} />
      <Button label="Share activity" tone="secondary" onPress={() => send("activity", text || "A day on the coast")} />
      <Button label="Share poll note" tone="secondary" onPress={() => send("poll", text || "Vote when you can.")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  bubble: { backgroundColor: colors.cloud, padding: 12, gap: 6 },
  pinned: { borderLeftWidth: 3, borderLeftColor: colors.ocean },
  name: { color: colors.deep, fontFamily: fonts.sansMedium },
  row: { flexDirection: "row", gap: 8 },
});
