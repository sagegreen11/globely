import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { DESTINATIONS } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { Copy, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { listNotifications, markNotificationsRead } from "@/lib/data";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";
import { useEffect } from "react";

export default function NotesScreen() {
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const notes = useLoad(() => (userId ? listNotifications(userId) : Promise.resolve([])), [userId]);

  useEffect(() => {
    if (userId) markNotificationsRead(userId).catch(() => undefined);
  }, [userId]);

  return (
    <Screen kicker="Loose notes" title="What the group left for you">
      <Copy>Votes, joins, and messages land here as paper slips.</Copy>
      {notes.error ? <Notice tone="error">{notes.error}</Notice> : null}
      {notes.data && notes.data.length === 0 ? (
        <Notice>Nothing new. When someone votes, writes, or joins, it lands here.</Notice>
      ) : null}
      {notes.data?.map((note) => (
        <View key={note.id as string} style={styles.slip}>
          <Text style={styles.kicker}>{String(note.kind)}</Text>
          <Copy>{String(note.body)}</Copy>
          {note.group_id ? <Link href={`/trip/${note.group_id}`}><Text style={styles.link}>Open trip</Text></Link> : null}
        </View>
      ))}
      {[DESTINATIONS[0], DESTINATIONS[8], DESTINATIONS[1]].map((destination) => (
        <View key={destination.id}>
          <Photo uri={destination.photo} height={140} />
          <Text style={styles.caption}>{destination.name}</Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  slip: { backgroundColor: colors.cloud, padding: 14, gap: 6 },
  kicker: { color: colors.deep, textTransform: "uppercase", letterSpacing: 1.2, fontSize: 12, fontFamily: fonts.sansMedium },
  link: { color: colors.deep, fontFamily: fonts.sansMedium },
  caption: { color: colors.espresso, fontFamily: fonts.hand, fontSize: 20, marginTop: 4 },
});
