import { useMemo, useState } from "react";
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { DESTINATIONS } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { Button, Copy, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { addDestinationToTrip, listSaved, listTrips, setSaved } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";

const FILTERS = ["all", "beach", "city", "adventure", "cultural", "nature", "coastal"];

export default function PlacesScreen() {
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState<string | null>(null);
  const savedLoad = useLoad(() => (userId ? listSaved(userId) : Promise.resolve([])), [userId]);
  const tripsLoad = useLoad(() => (userId ? listTrips(userId) : Promise.resolve([])), [userId]);
  const saved = savedLoad.data ?? [];
  const trip = tripsLoad.data?.find((group) => group.destination_id) ?? tripsLoad.data?.[0];

  const shown = useMemo(
    () =>
      DESTINATIONS.filter((destination) => {
        const text = `${destination.name} ${destination.country} ${destination.blurb}`.toLowerCase();
        return text.includes(query.toLowerCase()) && (filter === "all" || destination.categories.includes(filter));
      }),
    [query, filter],
  );

  async function toggleKeep(id: string) {
    if (!userId) return;
    try {
      await setSaved(userId, id, !saved.includes(id));
      await savedLoad.reload();
    } catch (err) {
      setNotice(dataErrorMessage(err));
    }
  }

  async function addToTrip(id: string) {
    if (!userId || !trip) return;
    try {
      await addDestinationToTrip(trip.id, id, userId);
      setNotice(`Added to ${trip.name}.`);
    } catch (err) {
      setNotice(dataErrorMessage(err));
    }
  }

  return (
    <Screen kicker="Collected places" title="Places worth keeping">
      <Copy>Photographs first. Keep a coast, or send it to the trip you already started.</Copy>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Find a city or coast"
        placeholderTextColor={colors.coast}
        style={styles.search}
        accessibilityLabel="Find a city or coast"
      />
      <View style={styles.filters}>
        {FILTERS.map((item) => (
          <Pressable key={item} onPress={() => setFilter(item)} style={[styles.chip, filter === item && styles.chipOn]}>
            <Text style={[styles.chipLabel, filter === item && styles.chipLabelOn]}>{item}</Text>
          </Pressable>
        ))}
      </View>
      {savedLoad.error ? <Notice tone="error">{savedLoad.error}</Notice> : null}
      {notice ? <Notice>{notice}</Notice> : null}
      {shown.map((destination) => {
        const kept = saved.includes(destination.id);
        return (
          <View key={destination.id} style={styles.card}>
            <Link href={`/place/${destination.id}`}>
              <Photo uri={destination.photo} height={190} />
            </Link>
            <Text style={styles.kicker}>{destination.country}</Text>
            <Text style={styles.name}>{destination.name}</Text>
            <Copy>{destination.blurb}</Copy>
            <View style={styles.actions}>
              <Button label={kept ? "kept" : "keep"} tone="secondary" onPress={() => toggleKeep(destination.id)} />
              {trip ? <Button label="add to trip" tone="secondary" onPress={() => addToTrip(destination.id)} /> : null}
            </View>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    borderWidth: 1,
    borderColor: colors.glass,
    backgroundColor: colors.cloud,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.ink,
    fontFamily: fonts.sans,
  },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderColor: colors.coast, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.cloud },
  chipOn: { backgroundColor: colors.ink },
  chipLabel: { color: colors.ink, textTransform: "capitalize", fontFamily: fonts.sans },
  chipLabelOn: { color: colors.cloud },
  card: { gap: 6 },
  kicker: { color: colors.deep, textTransform: "uppercase", letterSpacing: 1.2, fontSize: 12, fontFamily: fonts.sansMedium },
  name: { color: colors.ink, fontFamily: fonts.display, fontSize: 28 },
  actions: { flexDirection: "row", gap: 8 },
});
