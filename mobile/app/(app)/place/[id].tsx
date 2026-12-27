import { useLocalSearchParams, Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { DESTINATIONS, destinationById } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { Button, Copy, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { addDestinationToTrip, listSaved, listTrips, setSaved } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";
import { useState } from "react";

export default function PlaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const destination = destinationById(id ?? "");
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const [notice, setNotice] = useState<string | null>(null);
  const savedLoad = useLoad(() => (userId ? listSaved(userId) : Promise.resolve([])), [userId]);
  const tripsLoad = useLoad(() => (userId ? listTrips(userId) : Promise.resolve([])), [userId]);
  const trip = tripsLoad.data?.find((group) => group.destination_id) ?? tripsLoad.data?.[0];
  const kept = !!destination && (savedLoad.data ?? []).includes(destination.id);

  if (!destination) {
    return (
      <Screen kicker="Places" title="That place is not in the collection.">
        <Link href="/places"><Text style={styles.link}>Back to places</Text></Link>
      </Screen>
    );
  }

  const nearby = DESTINATIONS.filter((item) => item.id !== destination.id).slice(0, 3);

  return (
    <Screen kicker={destination.country} title={destination.name}>
      <Photo uri={destination.photo} height={240} />
      <Copy>{destination.blurb}</Copy>
      <Copy>{destination.budget}</Copy>
      <View style={styles.row}>
        <Button
          label={kept ? "kept" : "keep"}
          tone="secondary"
          onPress={async () => {
            try {
              await setSaved(userId, destination.id, !kept);
              await savedLoad.reload();
            } catch (err) {
              setNotice(dataErrorMessage(err));
            }
          }}
        />
        {trip ? (
          <Button
            label="add to trip"
            tone="secondary"
            onPress={async () => {
              try {
                await addDestinationToTrip(trip.id, destination.id, userId);
                setNotice(`Added to ${trip.name}.`);
              } catch (err) {
                setNotice(dataErrorMessage(err));
              }
            }}
          />
        ) : null}
      </View>
      {notice ? <Notice>{notice}</Notice> : null}
      <Text style={styles.heading}>Travel notes</Text>
      <Copy>{destination.overview}</Copy>
      <Copy>{destination.travel}</Copy>
      <Text style={styles.heading}>Attractions</Text>
      {destination.attractions.map((item) => <Copy key={item}>{item}</Copy>)}
      <Text style={styles.heading}>Food</Text>
      {destination.food.map((item) => <Copy key={item}>{item}</Copy>)}
      <Text style={styles.heading}>Culture</Text>
      {destination.culture.map((item) => <Copy key={item}>{item}</Copy>)}
      <Text style={styles.heading}>Activities</Text>
      {destination.activities.map((item) => <Copy key={item}>{item}</Copy>)}
      <Text style={styles.heading}>Fun facts</Text>
      {destination.facts.map((item) => <Copy key={item}>{item}</Copy>)}
      <Text style={styles.heading}>Nearby in the collection</Text>
      {nearby.map((item) => (
        <Link key={item.id} href={`/place/${item.id}`}><Text style={styles.link}>{item.name}</Text></Link>
      ))}
      <Link href="/places"><Text style={styles.link}>Back to places</Text></Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 24, marginTop: 6 },
  link: { color: colors.deep, fontFamily: fonts.sansMedium, fontSize: 16 },
  row: { flexDirection: "row", gap: 8 },
});
