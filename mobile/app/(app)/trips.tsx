import { useState } from "react";
import { Link, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { destinationById } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { Button, Copy, Field, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { joinTrip, listTrips } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";

export default function TripsScreen() {
  const router = useRouter();
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const trips = useLoad(() => (userId ? listTrips(userId) : Promise.resolve([])), [userId]);
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onJoin() {
    setBusy(true);
    setNotice(null);
    try {
      const id = await joinTrip(code);
      router.push(`/trip/${id}`);
    } catch (err) {
      setNotice(dataErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen kicker="Your people" title="Trips in progress">
      <Copy>Open a trip to plan, vote, spend, and keep the photographs.</Copy>
      <Link href="/new-trip" asChild>
        <Pressable style={styles.primary}><Text style={styles.primaryLabel}>Create a group</Text></Pressable>
      </Link>
      {trips.error ? <Notice tone="error">{trips.error}</Notice> : null}
      {trips.loading ? <Copy>Opening the trips already underway</Copy> : null}
      {trips.data && trips.data.length === 0 ? <Copy>No trips yet. Create a group, then keep the photographs.</Copy> : null}
      {trips.data?.map((trip) => {
        const place = destinationById(trip.destination_id ?? "");
        return (
          <Link key={trip.id} href={`/trip/${trip.id}`} asChild>
            <Pressable style={styles.card}>
              <Photo uri={place?.photo} height={140} />
              <Text style={styles.kicker}>{place ? `${place.name}, ${place.country}` : "destination still open"}</Text>
              <Text style={styles.name}>{trip.name}</Text>
              <Copy>{trip.description || (place ? place.blurb : "Choose a coast, then keep the photographs.")}</Copy>
              <Copy>{trip.member_count} members · code {trip.invite_code}</Copy>
            </Pressable>
          </Link>
        );
      })}
      <Field label="Invitation code" value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="Invitation code" />
      <Button label={busy ? "Joining…" : "Join"} tone="secondary" onPress={onJoin} disabled={busy} />
      {notice ? <Notice tone="error">{notice}</Notice> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  primary: { backgroundColor: colors.ink, paddingVertical: 12, alignItems: "center" },
  primaryLabel: { color: colors.cloud, fontFamily: fonts.sansMedium, fontSize: 16 },
  card: { gap: 6 },
  kicker: { color: colors.deep, textTransform: "uppercase", letterSpacing: 1.2, fontSize: 12, fontFamily: fonts.sansMedium },
  name: { color: colors.ink, fontFamily: fonts.display, fontSize: 28 },
});
