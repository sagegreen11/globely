import { Link, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Copy, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { loadTrip } from "@/lib/data";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";

export default function TogetherScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const trip = useLoad(() => loadTrip(id ?? "", session?.user.id ?? ""), [id, session?.user.id]);
  const report = trip.data?.compatibility;

  return (
    <Screen kicker="Compatibility" title="How this group travels">
      <TripNav id={id ?? ""} />
      {trip.error ? <Notice tone="error">{trip.error}</Notice> : null}
      {!report ? <Copy>Reading preferences…</Copy> : (
        <>
          <Copy>{report.tone}</Copy>
          <Text style={styles.heading}>Shared interests</Text>
          {report.sharedInterests.length ? report.sharedInterests.map((item) => <Copy key={item.label}>{item.label} · {item.count}</Copy>) : <Copy>No shared interests yet.</Copy>}
          <Text style={styles.heading}>Common preferences</Text>
          {report.commonPreferences.length ? report.commonPreferences.map((item) => <Copy key={item.label}>{item.label}</Copy>) : <Copy>None yet.</Copy>}
          <Text style={styles.heading}>Differences</Text>
          {report.differences.length ? report.differences.map((item) => <Copy key={item}>{item}</Copy>) : <Copy>No sharp splits yet.</Copy>}
          <Text style={styles.heading}>Popular activities</Text>
          {report.popularActivities.map((item) => <Copy key={item.label}>{item.label} · {item.count}</Copy>)}
          <Text style={styles.heading}>Suggested destinations</Text>
          {report.suggestedDestinations.map((place) => (
            <Link key={place.id} href={`/place/${place.id}`}>
              <Photo uri={place.photo} height={140} />
              <Text style={styles.link}>{place.name}</Text>
            </Link>
          ))}
          <Text style={styles.heading}>Suggested experiences</Text>
          {report.suggestedExperiences.map((item) => <Copy key={item}>{item}</Copy>)}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 24 },
  link: { color: colors.deep, fontFamily: fonts.sansMedium, fontSize: 16 },
});
