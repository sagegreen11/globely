import { Link, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DESTINATIONS, destinationById } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { Button, Copy, Hand, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { listTrips } from "@/lib/data";
import { useProfile } from "@/lib/profile";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";

export default function HomeScreen() {
  const router = useRouter();
  const { session } = useSession();
  const { profile, error: profileError } = useProfile();
  const userId = session?.user.id ?? "";
  const { data: trips, error } = useLoad(() => (userId ? listTrips(userId) : Promise.resolve([])), [userId]);
  const featured = [DESTINATIONS[0], DESTINATIONS[1], DESTINATIONS[8], DESTINATIONS[2], DESTINATIONS[4]].filter(Boolean);

  return (
    <Screen kicker="Shared travel journal" title="Keep the coast, the vote, and the photographs.">
      <Photo uri={DESTINATIONS[0]?.photo} height={220} />
      <Hand>the long way down, Amalfi</Hand>
      <Copy>Plan the days with the group, then keep the pages. Maps, budgets, chat, and a scrapbook that still takes tape.</Copy>
      <Link href="/new-trip" asChild>
        <Pressable style={styles.primary}><Text style={styles.primaryLabel}>Start a trip</Text></Pressable>
      </Link>
      <Link href="/places"><Text style={styles.link}>Browse places</Text></Link>
      <Hand>write the ferry time in the margin</Hand>
      {profileError ? <Notice tone="error">{profileError}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      <View style={styles.shortcuts}>
        <Link href="/places" style={styles.slip}><Text style={styles.kicker}>places</Text><Text style={styles.slipTitle}>Keep a coast</Text></Link>
        <Link href="/trips" style={styles.slip}><Text style={styles.kicker}>trips</Text><Text style={styles.slipTitle}>Open the plan</Text></Link>
        <Link href="/notes" style={styles.slip}><Text style={styles.kicker}>notes</Text><Text style={styles.slipTitle}>Read the slips</Text></Link>
      </View>
      <Text style={styles.section}>Trips in progress</Text>
      {!trips ? <Copy>Opening the trips already underway</Copy> : null}
      {trips && trips.length === 0 ? (
        <View style={styles.sheet}>
          <Text style={styles.kicker}>no trip yet</Text>
          <Text style={styles.slipTitle}>Start with one coast</Text>
          <Copy>Create a group, send the invite, and keep the photographs on the same page.</Copy>
          <Link href="/new-trip" asChild>
            <Pressable style={styles.primary}><Text style={styles.primaryLabel}>Start a trip</Text></Pressable>
          </Link>
        </View>
      ) : null}
      {trips?.map((trip) => {
        const place = destinationById(trip.destination_id ?? "");
        return (
          <Link key={trip.id} href={`/trip/${trip.id}`} asChild>
            <Pressable style={styles.trip}>
              <Photo uri={place?.photo} height={140} />
              <Text style={styles.kicker}>{place ? `${place.name}, ${place.country}` : "destination still open"}</Text>
              <Text style={styles.slipTitle}>{trip.name}</Text>
              <Copy>{place ? place.blurb : "Choose a coast, then keep the photographs."}</Copy>
              <Hand>open the trip journal</Hand>
            </Pressable>
          </Link>
        );
      })}
      <Text style={styles.section}>Coasts, cities, and the long way there</Text>
      {featured.map((destination) => (
        <Link key={destination.id} href={`/place/${destination.id}`} asChild>
          <Pressable>
            <Photo uri={destination.photo} height={180} />
            <Text style={styles.kicker}>{destination.country}</Text>
            <Text style={styles.slipTitle}>{destination.name}</Text>
            <Copy>{destination.blurb}</Copy>
          </Pressable>
        </Link>
      ))}
      {profile ? <Copy>Signed in as {profile.display_name}.</Copy> : null}
      <Button label="All places" tone="secondary" onPress={() => router.push("/places")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  primary: { backgroundColor: colors.ink, paddingVertical: 12, alignItems: "center" },
  primaryLabel: { color: colors.cloud, fontFamily: fonts.sansMedium, fontSize: 16 },
  link: { color: colors.deep, fontFamily: fonts.sansMedium, fontSize: 16 },
  shortcuts: { gap: 8 },
  slip: { backgroundColor: colors.cloud, padding: 12 },
  kicker: { color: colors.deep, letterSpacing: 1.2, textTransform: "uppercase", fontSize: 12, fontFamily: fonts.sansMedium },
  slipTitle: { color: colors.ink, fontFamily: fonts.display, fontSize: 24 },
  section: { color: colors.ink, fontFamily: fonts.display, fontSize: 28, marginTop: 8 },
  sheet: { backgroundColor: colors.cloud, padding: 14, gap: 8 },
  trip: { gap: 6 },
});
